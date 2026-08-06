import express from "express";
import streamifier from "streamifier";
import { upload } from "../middleware/upload.js";
import { requireAuth } from "../middleware/auth.js";
import { requireMemberAuth } from "../middleware/memberAuth.js";
import cloudinary from "../config/cloudinary.js";

const router = express.Router();

router.post("/", requireAuth, upload.single("photo"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const stream = cloudinary.uploader.upload_stream(
    { folder: "vibe-fitness/trainers" },
    (error, result) => {
      if (error) {
        console.error("Cloudinary upload error:", error);
        return res.status(500).json({ error: "Upload failed" });
      }
      res.json({ url: result.secure_url, publicId: result.public_id });
    }
  );

  streamifier.createReadStream(req.file.buffer).pipe(stream);
});

// Public receipt upload — no admin auth required, since visitors submitting
// the Join form aren't logged in. Kept in its own Cloudinary folder.
router.post("/receipt", upload.single("receipt"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const stream = cloudinary.uploader.upload_stream(
    { folder: "vibe-fitness/receipts" },
    (error, result) => {
      if (error) {
        console.error("Cloudinary receipt upload error:", error);
        return res.status(500).json({ error: "Upload failed" });
      }
      res.json({ url: result.secure_url, publicId: result.public_id });
    }
  );

  streamifier.createReadStream(req.file.buffer).pipe(stream);
});

// Member avatar — uploads to Cloudinary only; saving it onto the Member
// record happens in a separate PATCH /member-auth/avatar call.
router.post("/member-avatar", requireMemberAuth, upload.single("avatar"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const stream = cloudinary.uploader.upload_stream(
    { folder: "vibe-fitness/member-avatars" },
    (error, result) => {
      if (error) {
        console.error("Cloudinary member avatar upload error:", error);
        return res.status(500).json({ error: "Upload failed" });
      }
      res.json({ url: result.secure_url, publicId: result.public_id });
    }
  );

  streamifier.createReadStream(req.file.buffer).pipe(stream);
});

// Admin avatar — same pattern, own folder
router.post("/admin-avatar", requireAuth, upload.single("avatar"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const stream = cloudinary.uploader.upload_stream(
    { folder: "vibe-fitness/admin-avatars" },
    (error, result) => {
      if (error) {
        console.error("Cloudinary admin avatar upload error:", error);
        return res.status(500).json({ error: "Upload failed" });
      }
      res.json({ url: result.secure_url, publicId: result.public_id });
    }
  );

  streamifier.createReadStream(req.file.buffer).pipe(stream);
});

export default router;