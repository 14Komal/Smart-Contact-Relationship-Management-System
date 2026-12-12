import mongoose, { Schema } from "mongoose";
const scoreHistorySchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  contactId: { type: Schema.Types.ObjectId, ref: "Contact", required: true, index: true },
  score: Number,
  factorBreakdown: { recency: Number, frequency: Number, completion: Number, consistency: Number, quality: Number },
  insufficientData: { type: Boolean, default: false }
}, { timestamps: true });
scoreHistorySchema.index({ ownerId: 1, contactId: 1, createdAt: -1 });
export default mongoose.model("RelationshipScoreHistory", scoreHistorySchema);
