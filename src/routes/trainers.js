import express from "express";
import Trainer from "../models/Trainer.js";
import { requireAuth } from "../middleware/auth.js";
import cloudinary from "../config/cloudinary.js";

const router = express.Router();

async function deleteCloudinaryImage(publicId) {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error("Failed to delete Cloudinary image:", publicId, err.message);
  }
}

router.get("/", async (req, res) => {
  const trainers = await Trainer.find().sort({ order: 1, createdAt: 1 });
  res.json(trainers);
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const { name, role, image, imagePublicId, order, socials } = req.body;
    if (!name || !role || !image) {
      return res.status(400).json({ error: "Name, role, and image are required" });
    }
    const trainer = await Trainer.create({
      name, role, image, imagePublicId, order: order || 0, socials,
    });
    res.status(201).json(trainer);
  } catch (err) {
    res.status(500).json({ error: "Something went wrong" });
  }
});

router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const existing = await Trainer.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: "Trainer not found" });

    const { name, role, image, imagePublicId, order, socials } = req.body;

    const updated = await Trainer.findByIdAndUpdate(
      req.params.id,
      { name, role, image, imagePublicId, order, socials },
      { returnDocument: "after" }
    );

    if (imagePublicId && existing.imagePublicId && imagePublicId !== existing.imagePublicId) {
      deleteCloudinaryImage(existing.imagePublicId);
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: "Something went wrong" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const trainer = await Trainer.findByIdAndDelete(req.params.id);
    if (trainer) {
      deleteCloudinaryImage(trainer.imagePublicId);
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Something went wrong" });
  }
});

export default router;