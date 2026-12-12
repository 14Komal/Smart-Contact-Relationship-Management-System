import mongoose, { Schema } from "mongoose";

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["user", "admin"], default: "user", index: true },
  avatar: String,
  timezone: { type: String, default: "UTC" },
  accountStatus: { type: String, enum: ["active", "disabled"], default: "active" },
  emailVerified: { type: Boolean, default: false },
  preferences: {
    theme: { type: String, enum: ["light", "dark", "system"], default: "system" },
    dateFormat: { type: String, default: "MMM D, YYYY" },
    defaultFollowUpFrequency: { type: Number, default: 30 },
    aiConsent: { type: Boolean, default: false },
    notifications: { type: Boolean, default: true }
  }
}, { timestamps: true });

export default mongoose.model("User", userSchema);
