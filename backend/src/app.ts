import express, { type NextFunction, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();
import User from "./models/User.js";
import Session from "./models/Session.js";
import Contact from "./models/Contact.js";
import Interaction from "./models/Interaction.js";
import Reminder from "./models/Reminder.js";
import Group from "./models/Group.js";
import Tag from "./models/Tag.js";
import Notification from "./models/Notification.js";
import Recommendation from "./models/Recommendation.js";
import ScoreHistory from "./models/ScoreHistory.js";
import AuditLog from "./models/AuditLog.js";
import { authenticate, requireAdmin, type AuthRequest } from "./middleware/auth.js";
import { calculateRelationshipScore } from "./services/scoring.js";
import { parseContactCsv } from "./services/contactCsv.js";

export const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));

const accessSecret = () => process.env.JWT_ACCESS_SECRET || "development-access-secret";
const refreshSecret = () => process.env.JWT_REFRESH_SECRET || "development-refresh-secret";
const ok = (res: Response, data: unknown, meta?: unknown) => res.json({ success: true, data, ...(meta ? { meta } : {}) });
const uid = (req: AuthRequest) => String(req.user._id);
const ownerFilter = (req: AuthRequest, extra: Record<string, unknown> = {}): Record<string, unknown> => ({ ownerId: uid(req), ...extra });

async function findContactCsvDuplicates(ownerId: string, rows: ReturnType<typeof parseContactCsv>) {
  const validRows = rows.filter(row => row.errors.length === 0);
  const emails = [...new Set(validRows.map(row => row.contact.primaryEmail).filter((value): value is string => Boolean(value)))];
  const phones = [...new Set(validRows.map(row => row.contact.primaryPhone).filter((value): value is string => Boolean(value)))];
  const clauses: Record<string, unknown>[] = [];
  if (emails.length) clauses.push({ primaryEmail: { $in: emails } });
  if (phones.length) clauses.push({ primaryPhone: { $in: phones } });
  const existing = clauses.length ? await Contact.find({ ownerId, deletedAt: null, $or: clauses }).select("_id primaryEmail primaryPhone").lean() : [];
  const byEmail = new Map(existing.filter(contact => contact.primaryEmail).map(contact => [contact.primaryEmail!.toLowerCase(), String(contact._id)]));
  const byPhone = new Map(existing.filter(contact => contact.primaryPhone).map(contact => [contact.primaryPhone!, String(contact._id)]));
  const seen = new Set<string>();

  return rows.map(row => {
    const email = row.contact.primaryEmail?.toLowerCase();
    const phone = row.contact.primaryPhone;
    const existingContactId = (email && byEmail.get(email)) || (phone && byPhone.get(phone));
    const fileKeys = [email && `email:${email}`, phone && `phone:${phone}`].filter((key): key is string => Boolean(key));
    const duplicateInFile = fileKeys.some(key => seen.has(key));
    fileKeys.forEach(key => seen.add(key));
    return { ...row, existingContactId, duplicateInFile };
  });
}

async function issueTokens(res: Response, user: any) {
  const accessToken = jwt.sign({ sub: String(user._id), role: user.role }, accessSecret(), { expiresIn: "15m" });
  const refreshToken = crypto.randomBytes(48).toString("hex");
  const hashed = crypto.createHash("sha256").update(refreshToken).digest("hex");
  await Session.create({ userId: user._id, hashedRefreshToken: hashed, expiresAt: new Date(Date.now() + 30 * 86400000) });
  res.cookie("accessToken", accessToken, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  res.cookie("refreshToken", refreshToken, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/v1/auth" });
  return accessToken;
}

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "ConnectIQ API", database: mongoose.connection.readyState === 1 ? "connected" : "unavailable" }));
app.get("/api/ready", (_req, res) => res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({ ready: mongoose.connection.readyState === 1 }));

const auth = express.Router();
auth.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 8) return res.status(400).json({ success: false, error: { message: "Name, valid email and a password of at least 8 characters are required" } });
    if (await User.findOne({ email: String(email).toLowerCase() })) return res.status(409).json({ success: false, error: { message: "An account already exists with this email" } });
    const user = await User.create({ name: String(name).trim(), email: String(email).toLowerCase().trim(), passwordHash: await bcrypt.hash(password, 12) });
    const accessToken = await issueTokens(res, user);
    ok(res, { accessToken, user: { id: user._id, name: user.name, email: user.email, role: user.role, preferences: user.preferences } });
  } catch (error) { next(error); }
});
auth.post("/login", async (req, res, next) => {
  try {
    const user = await User.findOne({ email: String(req.body.email).toLowerCase() }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(req.body.password || "", user.passwordHash))) return res.status(401).json({ success: false, error: { message: "Invalid email or password" } });
    if (user.accountStatus !== "active") return res.status(403).json({ success: false, error: { message: "Account is disabled" } });
    const accessToken = await issueTokens(res, user);
    ok(res, { accessToken, user: { id: user._id, name: user.name, email: user.email, role: user.role, preferences: user.preferences } });
  } catch (error) { next(error); }
});
auth.post("/logout", authenticate, async (req: AuthRequest, res) => {
  await Session.updateMany({ userId: uid(req) }, { revoked: true });
  res.clearCookie("accessToken");
  res.clearCookie("refreshToken", { path: "/api/v1/auth" });
  ok(res, { loggedOut: true });
});
auth.post("/refresh", async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) return res.status(401).json({ success: false, error: { message: "Refresh token required" } });
  const hashed = crypto.createHash("sha256").update(token).digest("hex");
  const session = await Session.findOne({ hashedRefreshToken: hashed, revoked: false, expiresAt: { $gt: new Date() } });
  if (!session) return res.status(401).json({ success: false, error: { message: "Invalid refresh token" } });
  session.revoked = true;
  await session.save();
  const user = await User.findById(session.userId);
  if (!user) return res.status(401).json({ success: false, error: { message: "User unavailable" } });
  ok(res, { accessToken: await issueTokens(res, user) });
});
auth.post("/forgot-password", (_req, res) => res.status(501).json({ success: false, error: { message: "Password reset email is unavailable because SMTP is not configured" } }));
auth.post("/reset-password", (_req, res) => res.status(501).json({ success: false, error: { message: "Password reset is unavailable because SMTP is not configured" } }));
auth.get("/me", authenticate, (req: AuthRequest, res) => ok(res, req.user));

app.use("/api/v1/auth", auth);

const api = express.Router();
api.use(authenticate);

api.post("/contacts/import/preview", async (req: AuthRequest, res) => {
  if (typeof req.body.csv !== "string" || req.body.csv.length > 1_000_000) {
    return res.status(400).json({ success: false, error: { message: "Provide CSV text smaller than 1 MB" } });
  }
  try {
    const rows = await findContactCsvDuplicates(uid(req), parseContactCsv(req.body.csv));
    ok(res, {
      rows,
      validCount: rows.filter(row => row.errors.length === 0 && !row.duplicateInFile).length,
      invalidCount: rows.filter(row => row.errors.length > 0).length,
      duplicateCount: rows.filter(row => row.existingContactId || row.duplicateInFile).length
    });
  } catch (error) {
    res.status(400).json({ success: false, error: { message: error instanceof Error ? error.message : "Could not read CSV" } });
  }
});
api.post("/contacts/import", async (req: AuthRequest, res) => {
  if (typeof req.body.csv !== "string" || req.body.csv.length > 1_000_000) {
    return res.status(400).json({ success: false, error: { message: "Provide CSV text smaller than 1 MB" } });
  }
  if (!["skip", "update"].includes(req.body.duplicateMode)) {
    return res.status(400).json({ success: false, error: { message: "Choose whether to skip or update duplicates" } });
  }
  try {
    const rows = await findContactCsvDuplicates(uid(req), parseContactCsv(req.body.csv));
    const inserts: Record<string, unknown>[] = [];
    const updates: Array<{ updateOne: { filter: Record<string, unknown>; update: { $set: Record<string, unknown> } } }> = [];
    let skipped = 0;
    let invalid = 0;
    for (const row of rows) {
      if (row.errors.length || row.duplicateInFile) {
        row.errors.length ? invalid++ : skipped++;
      } else if (row.existingContactId) {
        if (req.body.duplicateMode === "update") {
          updates.push({ updateOne: { filter: { _id: row.existingContactId, ownerId: uid(req) }, update: { $set: row.contact } } });
        } else skipped++;
      } else {
        inserts.push({ ...row.contact, ownerId: uid(req) });
      }
    }
    if (updates.length) await Contact.bulkWrite(updates);
    if (inserts.length) await Contact.insertMany(inserts);
    ok(res, { created: inserts.length, updated: updates.length, skipped, invalid });
  } catch (error) {
    res.status(400).json({ success: false, error: { message: error instanceof Error ? error.message : "Could not import CSV" } });
  }
});

api.get("/contacts", async (req: AuthRequest, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const filter: Record<string, unknown> = ownerFilter(req, { deletedAt: null, archived: req.query.archived === "true" });
  if (req.query.search) {
    const q = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [{ firstName: { $regex: q, $options: "i" } }, { lastName: { $regex: q, $options: "i" } }, { primaryEmail: { $regex: q, $options: "i" } }, { organization: { $regex: q, $options: "i" } }];
  }
  if (req.query.category) filter.category = req.query.category;
  if (req.query.favorite === "true") filter.favorite = true;
  const [items, total] = await Promise.all([Contact.find(filter).sort({ firstName: 1 }).skip((page - 1) * limit).limit(limit), Contact.countDocuments(filter)]);
  ok(res, items, { page, limit, total, pages: Math.ceil(total / limit) });
});
api.post("/contacts", async (req: AuthRequest, res) => {
  const contact = await Contact.create({ ...req.body, ownerId: uid(req) });
  ok(res, contact);
});
api.get("/contacts/:id", async (req: AuthRequest, res) => {
  const contact = await Contact.findOne(ownerFilter(req, { _id: req.params.id, deletedAt: null }));
  if (!contact) return res.status(404).json({ success: false, error: { message: "Contact not found" } });
  const [interactions, reminders, score, scoreHistory] = await Promise.all([
    Interaction.find(ownerFilter(req, { contactId: contact._id })).sort({ date: -1 }).limit(50),
    Reminder.find(ownerFilter(req, { contactId: contact._id })).sort({ dueAt: 1 }),
    calculateRelationshipScore(uid(req), String(contact._id), contact.preferredFrequency),
    ScoreHistory.find(ownerFilter(req, { contactId: contact._id })).sort({ createdAt: -1 }).limit(12).lean()
  ]);
  ok(res, { contact, interactions, reminders, relationshipScore: score, scoreHistory });
});
api.patch("/contacts/:id", async (req: AuthRequest, res) => {
  const contact = await Contact.findOneAndUpdate(ownerFilter(req, { _id: req.params.id }), { $set: req.body }, { new: true, runValidators: true });
  if (!contact) return res.status(404).json({ success: false, error: { message: "Contact not found" } });
  ok(res, contact);
});
api.delete("/contacts/:id", async (req: AuthRequest, res) => {
  const contact = await Contact.findOneAndUpdate(ownerFilter(req, { _id: req.params.id }), { $set: { deletedAt: new Date() } }, { new: true });
  if (!contact) return res.status(404).json({ success: false, error: { message: "Contact not found" } });
  ok(res, { id: contact._id, deleted: true });
});
api.post("/contacts/:id/restore", async (req: AuthRequest, res) => {
  const contact = await Contact.findOneAndUpdate(ownerFilter(req, { _id: req.params.id }), { $set: { deletedAt: null } }, { new: true });
  if (!contact) return res.status(404).json({ success: false, error: { message: "Contact not found" } });
  ok(res, contact);
});
api.patch("/contacts/:id/favorite", async (req: AuthRequest, res) => {
  const contact = await Contact.findOneAndUpdate(ownerFilter(req, { _id: req.params.id }), { $set: { favorite: req.body.favorite } }, { new: true });
  if (!contact) return res.status(404).json({ success: false, error: { message: "Contact not found" } });
  ok(res, contact);
});
api.patch("/contacts/:id/archive", async (req: AuthRequest, res) => {
  const contact = await Contact.findOneAndUpdate(ownerFilter(req, { _id: req.params.id }), { $set: { archived: req.body.archived } }, { new: true });
  if (!contact) return res.status(404).json({ success: false, error: { message: "Contact not found" } });
  ok(res, contact);
});
api.post("/contacts/bulk", async (req: AuthRequest, res) => {
  const { ids, action, value } = req.body;
  if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ success: false, error: { message: "At least one contact is required" } });
  const update = action === "delete" ? { deletedAt: new Date() } : action === "archive" ? { archived: value !== false } : action === "favorite" ? { favorite: value !== false } : action === "tag" ? { $addToSet: { tags: value } } : null;
  if (!update) return res.status(400).json({ success: false, error: { message: "Unsupported bulk action" } });
  const result = action === "tag" ? await Contact.updateMany(ownerFilter(req, { _id: { $in: ids } }), update) : await Contact.updateMany(ownerFilter(req, { _id: { $in: ids } }), { $set: update });
  ok(res, { modified: result.modifiedCount });
});
api.post("/contacts/merge", async (req: AuthRequest, res) => {
  const { keepId, mergeId } = req.body;
  const keeper = await Contact.findOne(ownerFilter(req, { _id: keepId }));
  const duplicate = await Contact.findOne(ownerFilter(req, { _id: mergeId }));
  if (!keeper || !duplicate) return res.status(404).json({ success: false, error: { message: "One or both contacts were not found" } });
  await Interaction.updateMany(ownerFilter(req, { contactId: duplicate._id }), { $set: { contactId: keeper._id } });
  await Reminder.updateMany(ownerFilter(req, { contactId: duplicate._id }), { $set: { contactId: keeper._id } });
  await Contact.deleteOne({ _id: duplicate._id, ownerId: uid(req) });
  ok(res, keeper);
});

const crud = (model: any) => ({
  list: async (req: AuthRequest, res: Response) => {
    const page = Math.max(1, Number(req.query.page) || 1), limit = Math.min(100, Number(req.query.limit) || 20);
    const filter = ownerFilter(req);
    if (req.query.status) filter.status = req.query.status;
    const [items, total] = await Promise.all([model.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), model.countDocuments(filter)]);
    ok(res, items, { page, limit, total, pages: Math.ceil(total / limit) });
  }
});

api.get("/interactions", crud(Interaction).list);
api.post("/interactions", async (req: AuthRequest, res) => {
  const contact = await Contact.findOne(ownerFilter(req, { _id: req.body.contactId }));
  if (!contact) return res.status(404).json({ success: false, error: { message: "Contact not found" } });
  const interaction = await Interaction.create({ ...req.body, ownerId: uid(req) });
  await Contact.updateOne({ _id: contact._id }, { $set: { lastInteractionDate: interaction.date, nextFollowUpDate: req.body.followUpDate || contact.nextFollowUpDate } });
  const score = await calculateRelationshipScore(uid(req), String(contact._id), contact.preferredFrequency);
  await ScoreHistory.create({ ownerId: uid(req), contactId: contact._id, score: score.score, factorBreakdown: score.factors, insufficientData: score.insufficientData });
  await Contact.updateOne({ _id: contact._id }, { $set: { relationshipScore: score.score } });
  ok(res, interaction);
});
api.get("/interactions/:id", async (req: AuthRequest, res) => ok(res, await Interaction.findOne(ownerFilter(req, { _id: req.params.id }))));
api.patch("/interactions/:id", async (req: AuthRequest, res) => {
  const item = await Interaction.findOneAndUpdate(ownerFilter(req, { _id: req.params.id }), { $set: req.body }, { new: true, runValidators: true });
  if (!item) return res.status(404).json({ success: false, error: { message: "Interaction not found" } });
  ok(res, item);
});
api.delete("/interactions/:id", async (req: AuthRequest, res) => {
  const item = await Interaction.findOneAndDelete(ownerFilter(req, { _id: req.params.id }));
  if (!item) return res.status(404).json({ success: false, error: { message: "Interaction not found" } });
  ok(res, { deleted: true });
});

api.get("/reminders", async (req: AuthRequest, res, next) => {
  try {
    const now = new Date();
    const activeStatuses = ["pending", "upcoming", "overdue"];
    await Promise.all([
      Reminder.updateMany(ownerFilter(req, { status: { $in: activeStatuses }, dueAt: { $lt: now } }), { $set: { status: "overdue" } }),
      Reminder.updateMany(ownerFilter(req, { status: { $in: activeStatuses }, dueAt: { $gte: now } }), { $set: { status: "upcoming" } }),
      Reminder.updateMany(ownerFilter(req, { status: "snoozed", snoozeUntil: { $lte: now }, dueAt: { $lt: now } }), { $set: { status: "overdue" } }),
      Reminder.updateMany(ownerFilter(req, { status: "snoozed", snoozeUntil: { $lte: now }, dueAt: { $gte: now } }), { $set: { status: "upcoming" } })
    ]);
    await crud(Reminder).list(req, res);
  } catch (error) {
    next(error);
  }
});
api.post("/reminders", async (req: AuthRequest, res) => {
  if (req.body.contactId && !await Contact.exists(ownerFilter(req, { _id: req.body.contactId, deletedAt: null }))) {
    return res.status(404).json({ success: false, error: { message: "Contact not found" } });
  }
  ok(res, await Reminder.create({ ...req.body, ownerId: uid(req) }));
});
api.patch("/reminders/:id", async (req: AuthRequest, res) => {
  const allowedFields = ["title", "description", "contactId", "dueAt", "priority", "type", "recurrence", "status"];
  const updates = Object.fromEntries(allowedFields.filter(field => field in req.body).map(field => [field, req.body[field]]));
  if (updates.contactId && !await Contact.exists(ownerFilter(req, { _id: updates.contactId, deletedAt: null }))) {
    return res.status(404).json({ success: false, error: { message: "Contact not found" } });
  }
  const item = await Reminder.findOneAndUpdate(ownerFilter(req, { _id: req.params.id }), { $set: updates }, { new: true, runValidators: true });
  if (!item) return res.status(404).json({ success: false, error: { message: "Reminder not found" } });
  ok(res, item);
});
api.delete("/reminders/:id", async (req: AuthRequest, res) => {
  if (!await Reminder.findOneAndDelete(ownerFilter(req, { _id: req.params.id }))) return res.status(404).json({ success: false, error: { message: "Reminder not found" } });
  ok(res, { deleted: true });
});
api.post("/reminders/:id/complete", async (req: AuthRequest, res) => {
  const reminder = await Reminder.findOneAndUpdate(ownerFilter(req, { _id: req.params.id }), { $set: { status: "completed", completionDate: new Date() } }, { new: true });
  if (!reminder) return res.status(404).json({ success: false, error: { message: "Reminder not found" } });
  let nextReminder = null;
  if (reminder.recurrence !== "none") {
    let nextDue = new Date(reminder.dueAt);
    const advance = (date: Date) => {
      const next = new Date(date);
      if (reminder.recurrence === "daily") next.setDate(next.getDate() + 1);
      if (reminder.recurrence === "weekly") next.setDate(next.getDate() + 7);
      if (reminder.recurrence === "monthly") {
        const monthDay = next.getDate();
        next.setDate(1);
        next.setMonth(next.getMonth() + 1);
        const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
        next.setDate(Math.min(monthDay, lastDay));
      }
      if (reminder.recurrence === "yearly") {
        const month = next.getMonth(), day = next.getDate();
        next.setFullYear(next.getFullYear() + 1, month, 1);
        next.setDate(Math.min(day, new Date(next.getFullYear(), month + 1, 0).getDate()));
      }
      return next;
    };
    const now = new Date();
    do { nextDue = advance(nextDue); } while (nextDue <= now);
    nextReminder = await Reminder.create({
      ownerId: reminder.ownerId,
      contactId: reminder.contactId,
      title: reminder.title,
      description: reminder.description,
      dueAt: nextDue,
      priority: reminder.priority,
      type: reminder.type,
      recurrence: reminder.recurrence,
      status: "upcoming"
    });
  }
  ok(res, { completed: reminder, nextReminder });
});
api.post("/reminders/:id/snooze", async (req: AuthRequest, res) => {
  const until = req.body.snoozeUntil ? new Date(req.body.snoozeUntil) : new Date(Date.now() + 24 * 3600000);
  ok(res, await Reminder.findOneAndUpdate(ownerFilter(req, { _id: req.params.id }), { $set: { status: "snoozed", snoozeUntil: until } }, { new: true }));
});

for (const [path, model] of [["groups", Group], ["tags", Tag]] as Array<[string, any]>) {
  api.get(`/${path}`, crud(model).list);
  api.post(`/${path}`, async (req: AuthRequest, res) => ok(res, await model.create({ ...req.body, ownerId: uid(req) })));
  api.patch(`/${path}/:id`, async (req: AuthRequest, res) => ok(res, await model.findOneAndUpdate(ownerFilter(req, { _id: req.params.id }), { $set: req.body }, { new: true, runValidators: true })));
  api.delete(`/${path}/:id`, async (req: AuthRequest, res) => {
    const item = await model.findOneAndDelete(ownerFilter(req, { _id: req.params.id }));
    if (!item) return res.status(404).json({ success: false, error: { message: "Record not found" } });
    ok(res, { deleted: true });
  });
}

api.get("/dashboard", async (req: AuthRequest, res) => {
  const owner = ownerFilter(req);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [contacts, interactions, reminders, notifications] = await Promise.all([
    Contact.find(ownerFilter(req, { deletedAt: null, archived: false })).lean(),
    Interaction.find(owner).sort({ date: -1 }).lean(),
    Reminder.find(owner).lean(),
    Notification.find(owner).sort({ createdAt: -1 }).limit(20).lean()
  ]);
  const overdue = reminders.filter(r => r.status !== "completed" && r.status !== "cancelled" && new Date(r.dueAt) < now).length;
  const upcoming = reminders.filter(r => r.status !== "completed" && r.status !== "cancelled" && new Date(r.dueAt) >= now).length;
  const scores = contacts.map(c => c.relationshipScore).filter((n): n is number => typeof n === "number");
  const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const categoryDistribution = contacts.reduce((acc: Record<string, number>, c) => { acc[c.category || "Other"] = (acc[c.category || "Other"] || 0) + 1; return acc; }, {});
  const contactById = new Map(contacts.map(contact => [String(contact._id), contact]));
  const priorityContacts = contacts
    .filter(contact => contact.priority === "high")
    .sort((a, b) => {
      const aDate = a.lastInteractionDate ? new Date(a.lastInteractionDate).getTime() : 0;
      const bDate = b.lastInteractionDate ? new Date(b.lastInteractionDate).getTime() : 0;
      return aDate - bDate;
    })
    .slice(0, 6);
  const upcomingReminders = reminders
    .filter(reminder => !["completed", "cancelled"].includes(reminder.status) && new Date(reminder.dueAt) >= now)
    .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())
    .slice(0, 6)
    .map(reminder => {
      const contact = reminder.contactId ? contactById.get(String(reminder.contactId)) : undefined;
      return { ...reminder, contactName: contact ? `${contact.firstName} ${contact.lastName}`.trim() : undefined };
    });
  ok(res, {
    summary: { totalContacts: contacts.length, activeRelationships: scores.filter(s => s >= 60).length, attention: scores.filter(s => s < 60).length, upcomingFollowUps: upcoming, overdue, interactionsThisMonth: interactions.filter(i => new Date(i.date) >= monthStart).length, averageRelationshipScore: avgScore },
    recentInteractions: interactions.slice(0, 8).map(interaction => {
      const contact = contactById.get(String(interaction.contactId));
      return { ...interaction, contactName: contact ? `${contact.firstName} ${contact.lastName}`.trim() : undefined };
    }),
    priorityContacts,
    upcomingReminders,
    overdueReminders: reminders.filter(r => !["completed", "cancelled"].includes(r.status) && new Date(r.dueAt) < now).sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()).slice(0, 6),
    recentlyAdded: contacts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 8),
    categoryDistribution: Object.entries(categoryDistribution).map(([name, value]) => ({ name, value })),
    notifications
  });
});

api.get("/analytics", async (req: AuthRequest, res) => {
  const owner = ownerFilter(req);
  const contacts = await Contact.find(ownerFilter(req, { deletedAt: null })).lean();
  const interactions = await Interaction.find(owner).lean();
  const reminders = await Reminder.find(owner).lean();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(); d.setMonth(d.getMonth() - (5 - i));
    const key = d.toLocaleString("en", { month: "short" });
    return { name: key, interactions: interactions.filter(x => new Date(x.date).getMonth() === d.getMonth() && new Date(x.date).getFullYear() === d.getFullYear()).length };
  });
  const types = interactions.reduce((acc: Record<string, number>, i) => { acc[i.type] = (acc[i.type] || 0) + 1; return acc; }, {});
  const categories = contacts.reduce((acc: Record<string, number>, c) => { acc[c.category || "Other"] = (acc[c.category || "Other"] || 0) + 1; return acc; }, {});
  ok(res, {
    monthlyInteractions: months,
    interactionTypes: Object.entries(types).map(([name, value]) => ({ name, value })),
    categoryDistribution: Object.entries(categories).map(([name, value]) => ({ name, value })),
    followUpCompletion: Math.round(reminders.filter(r => r.status === "completed").length / Math.max(1, reminders.length) * 100),
    scoreDistribution: {
      strong: contacts.filter(c => (c.relationshipScore || 0) >= 80).length,
      healthy: contacts.filter(c => (c.relationshipScore || 0) >= 60 && (c.relationshipScore || 0) < 80).length,
      attention: contacts.filter(c => (c.relationshipScore || 0) >= 40 && (c.relationshipScore || 0) < 60).length,
      inactive: contacts.filter(c => (c.relationshipScore || 0) > 0 && (c.relationshipScore || 0) < 40).length
    }
  });
});

api.get("/recommendations", async (req: AuthRequest, res) => {
  const active = await Recommendation.find(ownerFilter(req, { status: "active" })).sort({ priority: -1, createdAt: -1 }).limit(30);
  ok(res, active);
});
api.patch("/recommendations/:id", async (req: AuthRequest, res) => ok(res, await Recommendation.findOneAndUpdate(ownerFilter(req, { _id: req.params.id }), { $set: { status: req.body.status } }, { new: true })));

api.get("/notifications", async (req: AuthRequest, res) => ok(res, await Notification.find(ownerFilter(req)).sort({ createdAt: -1 }).limit(100)));
api.patch("/notifications/:id/read", async (req: AuthRequest, res) => ok(res, await Notification.findOneAndUpdate(ownerFilter(req, { _id: req.params.id }), { $set: { read: true } }, { new: true })));
api.post("/notifications/read-all", async (req: AuthRequest, res) => ok(res, await Notification.updateMany(ownerFilter(req), { $set: { read: true } })));

api.get("/search", async (req: AuthRequest, res) => {
  const q = String(req.query.q || "").trim();
  if (!q) return ok(res, []);
  const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const [contacts, groups, interactions, reminders] = await Promise.all([
    Contact.find(ownerFilter(req, { deletedAt: null, $or: [{ firstName: rx }, { lastName: rx }, { primaryEmail: rx }, { organization: rx }] })).limit(10),
    Group.find(ownerFilter(req, { $or: [{ name: rx }, { description: rx }] })).limit(5),
    Interaction.find(ownerFilter(req, { $or: [{ subject: rx }, { notes: rx }] })).limit(10),
    Reminder.find(ownerFilter(req, { $or: [{ title: rx }, { description: rx }] })).limit(10)
  ]);
  ok(res, [
    ...contacts.map(x => ({ type: "Contact", title: `${x.firstName} ${x.lastName}`.trim(), id: x._id })),
    ...groups.map(x => ({ type: "Group", title: x.name, id: x._id })),
    ...interactions.map(x => ({ type: "Interaction", title: x.subject || x.type, id: x._id })),
    ...reminders.map(x => ({ type: "Reminder", title: x.title, id: x._id }))
  ]);
});

api.get("/calendar", async (req: AuthRequest, res) => {
  const owner = ownerFilter(req);
  const [reminders, interactions, contacts] = await Promise.all([Reminder.find(owner).lean(), Interaction.find(owner).lean(), Contact.find(ownerFilter(req, { deletedAt: null })).lean()]);
  const events = [
    ...reminders.map(r => ({ id: r._id, title: r.title, start: r.dueAt, type: "reminder", color: r.priority === "high" ? "#ef4444" : "#6366f1" })),
    ...interactions.map(i => ({ id: i._id, title: i.subject || i.type, start: i.date, type: "interaction", color: "#10b981" })),
    ...contacts.flatMap(c => [c.birthday ? { id: c._id, title: `${c.firstName}'s birthday`, start: c.birthday, type: "birthday", color: "#f59e0b", recurring: true } : null, c.anniversary ? { id: c._id, title: `${c.firstName}'s anniversary`, start: c.anniversary, type: "anniversary", color: "#ec4899", recurring: true } : null].filter(Boolean))
  ];
  ok(res, events);
});

api.get("/export/contacts", async (req: AuthRequest, res) => {
  const contacts = await Contact.find(ownerFilter(req, { deletedAt: null })).lean();
  const safe = (value: unknown) => {
    let text = String(value ?? "").replace(/"/g, '""');
    if (/^[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text}"`;
  };
  const headers = ["First Name", "Last Name", "Email", "Phone", "Organization", "Job Title", "Category", "Notes"];
  const rows = contacts.map(c => [c.firstName, c.lastName, c.primaryEmail, c.primaryPhone, c.organization, c.jobTitle, c.category, c.notes].map(safe).join(","));
  res.header("Content-Type", "text/csv");
  res.attachment("connectiq-contacts.csv");
  res.send([headers.join(","), ...rows].join("\n"));
});

api.post("/ai/assistant", async (req: AuthRequest, res) => {
  const user = req.user;
  if (!user.preferences?.aiConsent) return res.status(403).json({ success: false, error: { message: "AI privacy consent is required before using the assistant" } });
  if (!process.env.GROQ_API_KEY && !process.env.GEMINI_API_KEY) {
    const action = String(req.body.action || "follow-up");
    const fallback: Record<string, string> = {
      "follow-up": "Hi! I wanted to reconnect and see how things are going. Would you be open to a quick catch-up?",
      birthday: "Happy birthday! Wishing you a wonderful year ahead.",
      meeting: "Thank you for the conversation. Here are the next steps to keep in mind.",
      networking: "Hi, it was great connecting with you. I would enjoy continuing our conversation."
    };
    return ok(res, { provider: "rule-based", message: fallback[action] || fallback["follow-up"], note: "AI provider not configured" });
  }
  res.status(503).json({ success: false, error: { message: "An AI provider is configured, but provider integration is not available in this build" } });
});

api.patch("/settings", async (req: AuthRequest, res) => {
  const user = await User.findByIdAndUpdate(uid(req), { $set: { preferences: { ...req.user.preferences?.toObject?.(), ...req.body.preferences }, timezone: req.body.timezone || req.user.timezone } }, { new: true });
  ok(res, user);
});

api.get("/admin/users", requireAdmin, async (_req: AuthRequest, res) => ok(res, await User.find().select("name email role accountStatus createdAt").sort({ createdAt: -1 })));
api.patch("/admin/users/:id/status", requireAdmin, async (req: AuthRequest, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { $set: { accountStatus: req.body.accountStatus } }, { new: true }).select("name email role accountStatus");
  await AuditLog.create({ actorId: uid(req as AuthRequest), action: "account_status_changed", entityType: "User", entityId: user?._id, safeMetadata: { status: req.body.accountStatus } });
  ok(res, user);
});

app.use("/api/v1", api);

app.use((err: any, _req: express.Request, res: Response, _next: NextFunction) => {
  console.error(JSON.stringify({ message: err?.message || "Unexpected error" }));
  const status = err?.status || 500;
  res.status(status).json({ success: false, error: { message: status === 500 ? "Internal server error" : err.message } });
});
