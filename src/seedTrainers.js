import "dotenv/config";
import { connectDB } from "./db.js";
import Trainer from "./models/Trainer.js";

const trainers = [
  { name: "Mike Ross", role: "Fitness Coach", image: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?fm=jpg&q=80&w=600&auto=format&fit=crop", order: 1, socials: { twitter: "", facebook: "", instagram: "" } },
  { name: "Steven Harvey", role: "Bodybuilding Coach", image: "https://images.unsplash.com/photo-1649068610862-ed43a08442cf?fm=jpg&q=80&w=600&auto=format&fit=crop", order: 2, socials: { twitter: "", facebook: "", instagram: "" } },
  { name: "Donna Paulens", role: "HIIT Coach", image: "https://images.unsplash.com/photo-1751456357787-fe644b095838?fm=jpg&q=80&w=600&auto=format&fit=crop", order: 3, socials: { twitter: "", facebook: "", instagram: "" } },
  { name: "Jessica Williams", role: "Fitness Coach", image: "https://images.unsplash.com/photo-1758223521209-f70658aa6bb6?fm=jpg&q=80&w=600&auto=format&fit=crop", order: 4, socials: { twitter: "", facebook: "", instagram: "" } },
];

async function seed() {
  await connectDB();
  const count = await Trainer.countDocuments();
  if (count > 0) {
    console.log(`Trainers already exist (${count}) — skipping seed.`);
    process.exit(0);
  }
  await Trainer.insertMany(trainers);
  console.log("Trainers seeded.");
  process.exit(0);
}

seed();