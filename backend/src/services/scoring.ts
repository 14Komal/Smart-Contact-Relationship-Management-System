import Interaction from "../models/Interaction.js";
import Reminder from "../models/Reminder.js";

export async function calculateRelationshipScore(ownerId: string, contactId: string, preferredFrequency = 30) {
  const interactions = await Interaction.find({ ownerId, contactId }).sort({ date: -1 }).lean();
  if (!interactions.length) {
    return { score: null, insufficientData: true, factors: { recency: 0, frequency: 0, completion: 0, consistency: 0, quality: 0 } };
  }
  const now = Date.now();
  const latest = interactions[0]?.date ? new Date(interactions[0].date).getTime() : now;
  const daysSince = Math.max(0, (now - latest) / 86400000);
  const recency = Math.round(Math.max(0, 30 * (1 - daysSince / 180)));
  const in90 = interactions.filter(i => (now - new Date(i.date).getTime()) <= 90 * 86400000).length;
  const frequency = Math.round(Math.min(25, in90 * 5));
  const reminders = await Reminder.find({ ownerId, contactId }).lean();
  const completed = reminders.filter(r => r.status === "completed").length;
  const completion = reminders.length ? Math.round(20 * completed / reminders.length) : 10;
  const consistency = daysSince <= preferredFrequency ? 15 : Math.max(0, Math.round(15 * (1 - (daysSince - preferredFrequency) / 180)));
  const quality = Math.round(interactions.slice(0, 10).reduce((sum, i) => sum + (i.sentiment === "positive" ? 10 : i.sentiment === "neutral" ? 6 : 2), 0) / Math.max(1, Math.min(10, interactions.length)));
  const score = Math.min(100, recency + frequency + completion + consistency + quality);
  return { score, insufficientData: false, factors: { recency, frequency, completion, consistency, quality } };
}
