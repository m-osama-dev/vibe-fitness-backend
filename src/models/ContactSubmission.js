import mongoose from "mongoose";

const contactSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String },
  message: { type: String, required: true },
  status: { type: String, enum: ["new", "responded", "archived"], default: "new" },
}, { timestamps: true });

export default mongoose.model("ContactSubmission", contactSchema);