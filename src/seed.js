import "dotenv/config";
import { connectDB } from "./db.js";
import Admin from "./models/Admin.js";

async function seed() {
  await connectDB();
  const existing = await Admin.findOne({ email: process.env.ADMIN_EMAIL.toLowerCase() });
  if (existing) {
    console.log("Admin already exists:", existing.email);
    process.exit(0);
  }
  const admin = await Admin.create({
    name: "Admin",
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  console.log("Admin created:", admin.email);
  process.exit(0);
}

seed();