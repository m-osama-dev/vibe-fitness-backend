import express from "express";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import Member from "../models/Member.js";
import { requireMemberAuth } from "../middleware/memberAuth.js";
import { sendMemberEmail } from "../utils/sendEmail.js";
import cloudinary from "../config/cloudinary.js";

const router = express.Router();

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// Public: self-signup — creates a bare account, no plan yet.
router.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters." });
    }

    const existing = await Member.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ error: "An account with this email already exists." });
    }

    const member = await Member.create({
      name,
      email: email.toLowerCase(),
      password,
      mustResetPassword: false,
      status: "no_plan",
    });

    const token = jwt.sign(
      { id: member._id, email: member.email, name: member.name, type: "member" },
      process.env.JWT_SECRET,
      { expiresIn: "30d" }
    );

    res.status(201).json({
      token,
      member: {
        id: member._id,
        name: member.name,
        email: member.email,
        mustResetPassword: member.mustResetPassword,
        profilePicture: member.profilePicture,
      },
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const member = await Member.findOne({ email: email.toLowerCase() });
    if (!member) return res.status(401).json({ error: "Invalid credentials" });

    const match = await member.comparePassword(password);
    if (!match) return res.status(401).json({ error: "Invalid credentials" });

    const token = jwt.sign(
      { id: member._id, email: member.email, name: member.name, type: "member" },
      process.env.JWT_SECRET,
      { expiresIn: "30d" }
    );

    res.json({
      token,
      member: {
        id: member._id,
        name: member.name,
        email: member.email,
        mustResetPassword: member.mustResetPassword,
        profilePicture: member.profilePicture,
      },
    });
  } catch (err) {
    console.error("Member login error:", err);
    res.status(500).json({ error: "Server error during login" });
  }
});

// Set new password
router.post("/set-password", requireMemberAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: "New password must be at least 8 characters." });
    }

    const member = await Member.findById(req.member.id);
    if (!member) return res.status(404).json({ error: "Member not found" });

    if (!member.mustResetPassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: "Current password is required." });
      }
      const match = await member.comparePassword(currentPassword);
      if (!match) return res.status(401).json({ error: "Current password is incorrect." });
    }

    member.password = newPassword;
    member.mustResetPassword = false;
    await member.save();

    res.json({ ok: true });
  } catch (err) {
    console.error("Set password error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Forgot password
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    const member = await Member.findOne({ email: email?.toLowerCase() });

    if (member) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      member.resetTokenHash = hashToken(rawToken);
      member.resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000);
      await member.save();

      const resetUrl = `${process.env.CLIENT_URL}/member/reset-password?token=${rawToken}`;
      sendMemberEmail(
        member.email,
        "Reset your Vibe Fitness password",
        `Click the link below to reset your password. This link expires in 1 hour.\n\n${resetUrl}\n\nIf you didn't request this, you can ignore this email.`
      );
    }

    res.json({ ok: true, message: "If that email exists, a reset link has been sent." });
  } catch (err) {
    console.error("Forgot password error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Reset password via emailed token
router.post("/reset-password", async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: "A valid token and a password of at least 8 characters are required." });
    }

    const member = await Member.findOne({
      resetTokenHash: hashToken(token),
      resetTokenExpiry: { $gt: new Date() },
    });
    if (!member) {
      return res.status(400).json({ error: "This reset link is invalid or has expired." });
    }

    member.password = newPassword;
    member.mustResetPassword = false;
    member.resetTokenHash = null;
    member.resetTokenExpiry = null;
    await member.save();

    res.json({ ok: true });
  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Save/replace avatar — expects { url, publicId } from a prior
// POST /upload/member-avatar call. Cleans up the old Cloudinary image
// if one existed, so orphaned files don't pile up.
router.patch("/avatar", requireMemberAuth, async (req, res) => {
  try {
    const { url, publicId } = req.body;
    if (!url || !publicId) return res.status(400).json({ error: "Missing image data" });

    const member = await Member.findById(req.member.id);
    if (!member) return res.status(404).json({ error: "Member not found" });

    if (member.profilePicture?.publicId) {
      cloudinary.uploader.destroy(member.profilePicture.publicId).catch((err) =>
        console.error("Failed to delete old member avatar from Cloudinary:", err.message)
      );
    }

    member.profilePicture = { url, publicId };
    await member.save();

    res.json({ profilePicture: member.profilePicture });
  } catch (err) {
    console.error("Update member avatar error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Remove avatar entirely
router.delete("/avatar", requireMemberAuth, async (req, res) => {
  try {
    const member = await Member.findById(req.member.id);
    if (!member) return res.status(404).json({ error: "Member not found" });

    if (member.profilePicture?.publicId) {
      cloudinary.uploader.destroy(member.profilePicture.publicId).catch((err) =>
        console.error("Failed to delete member avatar from Cloudinary:", err.message)
      );
    }

    member.profilePicture = { url: "", publicId: "" };
    await member.save();

    res.json({ ok: true });
  } catch (err) {
    console.error("Delete member avatar error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Current member's own profile
router.get("/me", requireMemberAuth, async (req, res) => {
  const member = await Member.findById(req.member.id).select("-password -resetTokenHash -resetTokenExpiry");
  if (!member) return res.status(404).json({ error: "Member not found" });

  const now = new Date();
  const hasPlan = Boolean(member.expiryDate);
  const isExpired = hasPlan && member.expiryDate < now;
  const daysRemaining = hasPlan ? Math.ceil((member.expiryDate - now) / (1000 * 60 * 60 * 24)) : null;

  res.json({
    ...member.toObject(),
    computedStatus: !hasPlan ? "no_plan" : isExpired ? "expired" : "active",
    daysRemaining,
  });
});

export default router;