import express from "express";
import ContactSubmission from "../models/ContactSubmission.js";
import { requireAuth } from "../middleware/auth.js";
import { notifyAdmin } from "../utils/sendEmail.js";

const router = express.Router();

// Public: create
router.post("/", async (req, res) => {
  try {
    const { name, email, phone, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ error: "Name, email, and message are required" });
    }
    const submission = await ContactSubmission.create({ name, email, phone, message });
    notifyAdmin("New contact message — FitCore", `${name} (${email}, ${phone || "no phone"}):\n\n${message}`);
    res.status(201).json(submission);
  } catch (err) {
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Admin: list all
router.get("/", requireAuth, async (req, res) => {
  const submissions = await ContactSubmission.find().sort({ createdAt: -1 });
  res.json(submissions);
});

// Admin: update status
router.patch("/:id", requireAuth, async (req, res) => {
  const { status } = req.body;
const updated = await ContactSubmission.findByIdAndUpdate(req.params.id, { status }, { returnDocument: "after" });  res.json(updated);
});

// Admin: delete
router.delete("/:id", requireAuth, async (req, res) => {
  await ContactSubmission.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

export default router;