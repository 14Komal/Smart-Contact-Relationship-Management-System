import mongoose, { Schema } from "mongoose";

const interactionSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  contactId: { type: Schema.Types.ObjectId, ref: "Contact", required: true, index: true },
  type: { type: String, required: true },
  date: { type: Date, required: true, default: Date.now, index: true },
  duration: { type: Number, default: 0 },
  subject: { type: String, default: "" },
  notes: { type: String, default: "" },
  outcome: String,
  sentiment: { type: String, enum: ["positive", "neutral", "negative"], default: "neutral" },
  followUpRequired: { type: Boolean, default: false },
  followUpDate: Date,
  externalReference: String
}, { timestamps: true });
interactionSchema.index({ ownerId: 1, contactId: 1, date: -1 });

export default mongoose.model("Interaction", interactionSchema);
