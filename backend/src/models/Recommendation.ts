import mongoose, { Schema } from "mongoose";
const recommendationSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  contactId: { type: Schema.Types.ObjectId, ref: "Contact" },
  type: { type: String, required: true },
  reason: { type: String, required: true },
  priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
  status: { type: String, enum: ["active", "dismissed", "snoozed"], default: "active" }
}, { timestamps: true });
recommendationSchema.index({ ownerId: 1, status: 1, createdAt: -1 });
export default mongoose.model("Recommendation", recommendationSchema);
