import mongoose, { Schema } from "mongoose";
const notificationSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type: { type: String, required: true },
  message: { type: String, required: true },
  relatedEntity: { entityType: String, entityId: Schema.Types.ObjectId },
  read: { type: Boolean, default: false, index: true }
}, { timestamps: true });
notificationSchema.index({ ownerId: 1, createdAt: -1 });
export default mongoose.model("Notification", notificationSchema);
