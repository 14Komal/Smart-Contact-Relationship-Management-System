import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "../src/models/User.js";
import Contact from "../src/models/Contact.js";

dotenv.config();
const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/connectiq";

await mongoose.connect(uri);

const demo = await User.findOne({ email: "demo@example.com" });
if (!demo) throw new Error("Demo user not found. Run: npm run seed");

const firstNames = [
  "Ari", "Blake", "Case", "Devon", "Ellis", "Finch", "Galen", "Harper",
  "Ivy", "Jules", "Kieran", "Lena", "Milo", "Nova", "Orion", "Priya",
  "Remy", "Sage", "Theo", "Uma", "Vera", "Wren", "Xavier", "Yael",
  "Zara", "Basil", "Clove", "Dune", "Eden", "Flora", "Grove", "Halo",
  "Indigo", "Juniper", "Kai", "Lark", "Maven", "Nimbus", "Oak", "Piper",
  "Quartz", "River", "Sol", "Tide", "Vale", "Willow", "Yonder", "Zephyr",
  "Arden", "Lumi"
];
const lastNames = [
  "Example", "Sample", "Demo", "Fiction", "Test", "Illustration", "Mock",
  "Fictoria", "Prototype", "Imaginary"
];
const categories = [
  "Family", "Friends", "Colleagues", "Clients", "Recruiters", "Mentors",
  "Business partners", "Alumni", "Professional connections", "Other"
];
const organizations = [
  "Northwind Example", "Contoso Sample", "Fictional Harbor", "Demo Labs",
  "Example University", "Imaginary Studios", "Prototype Systems"
];
const priorities = ["low", "medium", "high"] as const;

const contacts = firstNames.map((firstName, index) => {
  const lastName = lastNames[index % lastNames.length];
  return {
    ownerId: demo._id,
    firstName,
    lastName,
    nickname: `Demo ${index + 1}`,
    primaryEmail: `dummy.${firstName.toLowerCase()}.${index + 1}@example.com`,
    primaryPhone: `+1-555-21${String(index).padStart(2, "0")}`,
    organization: organizations[index % organizations.length],
    jobTitle: ["Analyst", "Engineer", "Designer", "Consultant", "Recruiter", "Manager"][index % 6],
    department: ["Operations", "Technology", "Product", "People", "Design", "Sales"][index % 6],
    industry: ["Technology", "Education", "Healthcare", "Finance", "Creative"][index % 5],
    city: ["Exampleville", "Sampletown", "Fiction City", "Demo Bay"][index % 4],
    country: "Fictional",
    category: categories[index % categories.length],
    priority: priorities[index % priorities.length],
    preferredChannel: index % 2 ? "email" : "phone",
    preferredFrequency: [14, 30, 45, 60][index % 4],
    birthday: new Date(1990 + (index % 18), index % 12, (index % 27) + 1),
    notes: "Synthetic dummy contact created for demonstration only.",
    favorite: index % 8 === 0,
    archived: false,
    deletedAt: null,
    relationshipScore: 40 + ((index * 7) % 61)
  };
});

await Contact.insertMany(contacts);
console.log("Inserted 50 dummy contacts into the demo workspace.");

await mongoose.disconnect();
