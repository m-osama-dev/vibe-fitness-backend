import mongoose from "mongoose";

const trainerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  role: { type: String, required: true },
  image: { type: String, required: true },
  imagePublicId: { type: String, default: "" },
  order: { type: Number, default: 0 },
  socials: {
    twitter: { type: String, default: "" },
    facebook: { type: String, default: "" },
    instagram: { type: String, default: "" },
  },
}, { timestamps: true });

export default mongoose.model("Trainer", trainerSchema);