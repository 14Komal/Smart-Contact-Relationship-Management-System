import mongoose from "mongoose";
import dotenv from "dotenv";
import { app } from "./app.js";

dotenv.config();
const port = Number(process.env.PORT || 5000);
const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/connectiq";

mongoose.connect(uri).then(() => {
  console.log("MongoDB connected");
  app.listen(port, () => console.log(`ConnectIQ API listening on http://localhost:${port}`));
}).catch(error => {
  console.error("MongoDB connection failed:", error.message);
  process.exit(1);
});
