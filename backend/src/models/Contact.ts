import mongoose, { Schema } from "mongoose";

const contactSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, trim: true, default: "" },
  nickname: String,
  primaryEmail: { type: String, trim: true, lowercase: true },
  secondaryEmail: String,
  primaryPhone: String,
  secondaryPhone: String,
  organization: String,
  jobTitle: String,
  department: String,
  industry: String,
  address: String,
  city: String,
  state: String,
  country: String,
  linkedIn: String,
  website: String,
  socialLinks: [{ label: String, url: String }],
  birthday: Date,
  anniversary: Date,
  category: { type: String, default: "Professional connections", index: true },
  priority: { type: String, enum: ["low", "medium", "high"], default: "medium", index: true },
  preferredChannel: { type: String, default: "email" },
  preferredFrequency: { type: Number, default: 30 },
  dateFirstMet: Date,
  lastInteractionDate: Date,
  nextFollowUpDate: Date,
  notes: { type: String, default: "" },
  tags: [{ type: Schema.Types.ObjectId, ref: "Tag" }],
  groups: [{ type: Schema.Types.ObjectId, ref: "Group" }],
  favorite: { type: Boolean, default: false, index: true },
  archived: { type: Boolean, default: false, index: true },
  deletedAt: { type: Date, default: null, index: true },
  relationshipScore: { type: Number, default: null },
  customFields: { type: Map, of: String, default: {} }
}, { timestamps: true });

contactSchema.index({ ownerId: 1, firstName: 1, lastName: 1 });
contactSchema.index({ ownerId: 1, primaryEmail: 1 });
contactSchema.index({ ownerId: 1, deletedAt: 1, archived: 1 });

export default mongoose.model("Contact", contactSchema);
