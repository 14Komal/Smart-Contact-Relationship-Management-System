import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import User from "../src/models/User.js";
dotenv.config();
const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/connectiq";
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD before bootstrapping an administrator");
await mongoose.connect(uri);
const existing = await User.findOne({ email: email.toLowerCase() });
if (existing) {
  existing.role = "admin";
  existing.accountStatus = "active";
  await existing.save();
  console.log("Existing account promoted to administrator");
} else {
  await User.create({ name:"Administrator", email:email.toLowerCase(), passwordHash:await bcrypt.hash(password,12), role:"admin", accountStatus:"active" });
  console.log("Administrator account created");
}
await mongoose.disconnect();
