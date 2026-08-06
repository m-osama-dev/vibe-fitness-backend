import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./db.js";
import authRoutes from "./routes/auth.js";
import contactRoutes from "./routes/contact.js";
import joinRoutes from "./routes/join.js";
import trainerRoutes from "./routes/trainers.js";
import uploadRoutes from "./routes/upload.js";
import memberAuthRoutes from "./routes/memberAuth.js";
import renewalRoutes from "./routes/renewals.js";
import unifiedAuthRoutes from "./routes/unifiedAuth.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/join", joinRoutes);
app.use("/api/trainers", trainerRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/member-auth", memberAuthRoutes);
app.use("/api/renewals", renewalRoutes);
app.use("/api/login", unifiedAuthRoutes);

app.get("/", (req, res) => res.json({ status: "Vibe-Fitness API running" }));

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});