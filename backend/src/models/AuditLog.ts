import mongoose, { Schema } from "mongoose";
const auditSchema = new Schema({
  actorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  action: { type: String, required: true },
  entityType: String,
  entityId: Schema.Types.ObjectId,
  safeMetadata: { type: Map, of: String }
}, { timestamps: true });
export default mongoose.model("AuditLog", auditSchema);
