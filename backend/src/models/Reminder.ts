import mongoose, { Schema } from "mongoose";

const reminderSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  contactId: { type: Schema.Types.ObjectId, ref: "Contact" },
  title: { type: String, required: true },
  description: { type: String, default: "" },
  dueAt: { type: Date, required: true, index: true },
  priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
  type: { type: String, default: "follow_up" },
  recurrence: { type: String, enum: ["none", "daily", "weekly", "monthly", "yearly"], default: "none" },
  status: { type: String, enum: ["pending", "upcoming", "overdue", "completed", "snoozed", "cancelled"], default: "pending", index: true },
  completionDate: Date,
  snoozeUntil: Date
}, { timestamps: true });
reminderSchema.index({ ownerId: 1, dueAt: 1, status: 1 });

export default mongoose.model("Reminder", reminderSchema);
