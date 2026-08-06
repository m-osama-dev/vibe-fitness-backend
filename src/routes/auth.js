import express from "express";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import { requireAuth } from "../middleware/auth.js";
import cloudinary from "../config/cloudinary.js";

const router = express.Router();

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin) return res.status(401).json({ error: "Invalid credentials" });

    const match = await admin.comparePassword(password);
    if (!match) return res.status(401).json({ error: "Invalid credentials" });

    const token = jwt.sign(
      { id: admin._id, email: admin.email, name: admin.name },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );
    res.json({
      token,
      admin: { id: admin._id, name: admin.name, email: admin.email, profilePicture: admin.profilePicture },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Server error during login" });
  }
});

// Current admin's own profile
router.get("/me", requireAuth, async (req, res) => {
  const admin = await Admin.findById(req.admin.id).select("-password");
  if (!admin) return res.status(404).json({ error: "Admin not found" });
  res.json(admin);
});

// Change password (requires current password)
router.post("/change-password", requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: "Current password and a new password of at least 8 characters are required." });
    }

    const admin = await Admin.findById(req.admin.id);
    if (!admin) return res.status(404).json({ error: "Admin not found" });

    const match = await admin.comparePassword(currentPassword);
    if (!match) return res.status(401).json({ error: "Current password is incorrect." });

    admin.password = newPassword;
    await admin.save();

    res.json({ ok: true });
  } catch (err) {
    console.error("Admin change password error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Save/replace admin avatar
router.patch("/avatar", requireAuth, async (req, res) => {
  try {
    const { url, publicId } = req.body;
    if (!url || !publicId) return res.status(400).json({ error: "Missing image data" });

    const admin = await Admin.findById(req.admin.id);
    if (!admin) return res.status(404).json({ error: "Admin not found" });

    if (admin.profilePicture?.publicId) {
      cloudinary.uploader.destroy(admin.profilePicture.publicId).catch((err) =>
        console.error("Failed to delete old admin avatar from Cloudinary:", err.message)
      );
    }

    admin.profilePicture = { url, publicId };
    await admin.save();

    res.json({ profilePicture: admin.profilePicture });
  } catch (err) {
    console.error("Update admin avatar error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Remove admin avatar
router.delete("/avatar", requireAuth, async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.id);
    if (!admin) return res.status(404).json({ error: "Admin not found" });

    if (admin.profilePicture?.publicId) {
      cloudinary.uploader.destroy(admin.profilePicture.publicId).catch((err) =>
        console.error("Failed to delete admin avatar from Cloudinary:", err.message)
      );
    }

    admin.profilePicture = { url: "", publicId: "" };
    await admin.save();

    res.json({ ok: true });
  } catch (err) {
    console.error("Delete admin avatar error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

export default router;