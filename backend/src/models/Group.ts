import mongoose, { Schema } from "mongoose";
const groupSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  color: { type: String, default: "#6366f1" }
}, { timestamps: true });
groupSchema.index({ ownerId: 1, name: 1 }, { unique: true });
export default mongoose.model("Group", groupSchema);
