import mongoose, { Schema } from "mongoose";
const tagSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true },
  color: { type: String, default: "#8b5cf6" }
}, { timestamps: true });
tagSchema.index({ ownerId: 1, name: 1 }, { unique: true });
export default mongoose.model("Tag", tagSchema);
