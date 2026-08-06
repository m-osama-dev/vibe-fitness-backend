import express from "express";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import Member from "../models/Member.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const normalizedEmail = email.toLowerCase();

    const admin = await Admin.findOne({ email: normalizedEmail });
    if (admin) {
      const match = await admin.comparePassword(password);
      if (!match) return res.status(401).json({ error: "Invalid credentials" });

      const token = jwt.sign(
        { id: admin._id, email: admin.email, name: admin.name, type: "admin" },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
      );
      return res.json({
        role: "admin",
        token,
        admin: { id: admin._id, name: admin.name, email: admin.email, profilePicture: admin.profilePicture },
      });
    }

    const member = await Member.findOne({ email: normalizedEmail });
    if (member) {
      const match = await member.comparePassword(password);
      if (!match) return res.status(401).json({ error: "Invalid credentials" });

      const token = jwt.sign(
        { id: member._id, email: member.email, name: member.name, type: "member" },
        process.env.JWT_SECRET,
        { expiresIn: "30d" }
      );
      return res.json({
        role: "member",
        token,
        member: {
          id: member._id,
          name: member.name,
          email: member.email,
          mustResetPassword: member.mustResetPassword,
          profilePicture: member.profilePicture,
        },
      });
    }

    return res.status(401).json({ error: "Invalid credentials" });
  } catch (err) {
    console.error("Unified login error:", err);
    res.status(500).json({ error: "Server error during login" });
  }
});

export default router;