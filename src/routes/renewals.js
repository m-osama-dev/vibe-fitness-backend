import express from "express";
import Renewal from "../models/Renewal.js";
import Member from "../models/Member.js";
import { requireAuth } from "../middleware/auth.js";
import { requireMemberAuth } from "../middleware/memberAuth.js";
import { computeRenewalExpiry } from "../utils/planDurations.js";
import { notifyAdmin, sendMemberEmail } from "../utils/sendEmail.js";

const router = express.Router();

// Member: submit a renewal request
router.post("/", requireMemberAuth, async (req, res) => {
  try {
    const { paymentIntent, transactionId, receiptImage, receiptPublicId } = req.body;
    const member = await Member.findById(req.member.id);
    if (!member) return res.status(404).json({ error: "Member not found" });

    if (paymentIntent === "online" && !receiptImage) {
      return res.status(400).json({ error: "Please upload your payment receipt" });
    }

    const status = paymentIntent === "online" ? "pending_review" : "pending_payment";

    const renewal = await Renewal.create({
      member: member._id,
      plan: member.plan,
      paymentIntent,
      transactionId,
      receiptImage,
      receiptPublicId,
      status,
      previousExpiry: member.expiryDate,
    });

    notifyAdmin(
      "Membership renewal request — Vibe Fitness",
      `${member.name} requested to renew their ${member.plan}.\nEmail: ${member.email}\nPayment: ${paymentIntent === "online" ? "Paid online, receipt attached" : "Will pay at the gym"}`
    );

    res.status(201).json(renewal);
  } catch (err) {
    console.error("Renewal request error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Member: see their own renewal history
router.get("/mine", requireMemberAuth, async (req, res) => {
  const renewals = await Renewal.find({ member: req.member.id }).sort({ createdAt: -1 });
  res.json(renewals);
});

// Admin: list all renewal requests
router.get("/", requireAuth, async (req, res) => {
  const renewals = await Renewal.find().populate("member", "name email plan expiryDate").sort({ createdAt: -1 });
  res.json(renewals);
});

// Admin: approve — extends the member's expiry using the confirmed date logic
router.post("/:id/approve", requireAuth, async (req, res) => {
  try {
    const renewal = await Renewal.findById(req.params.id).populate("member");
    if (!renewal) return res.status(404).json({ error: "Renewal not found" });
    if (renewal.status === "approved") return res.status(400).json({ error: "Already approved" });

    const member = renewal.member;
    const newExpiry = computeRenewalExpiry(member.expiryDate, member.plan);

    member.expiryDate = newExpiry;
    member.status = "active";
    await member.save();

    renewal.status = "approved";
    renewal.newExpiry = newExpiry;
    await renewal.save();

    sendMemberEmail(
      member.email,
      "Your Vibe Fitness membership has been renewed",
      `Hi ${member.name},\n\nYour ${member.plan} has been renewed. Your new expiry date is ${newExpiry.toDateString()}.\n\nSee you at the gym!`
    );

    res.json(renewal);
  } catch (err) {
    console.error("Renewal approve error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Admin: reject
router.post("/:id/reject", requireAuth, async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ error: "A rejection reason is required" });

    const renewal = await Renewal.findByIdAndUpdate(
      req.params.id,
      { status: "rejected", rejectionReason: reason },
      { returnDocument: "after" }
    ).populate("member");
    if (!renewal) return res.status(404).json({ error: "Renewal not found" });

    sendMemberEmail(
      renewal.member.email,
      "Update on your Vibe Fitness renewal",
      `Hi ${renewal.member.name},\n\nWe couldn't confirm your renewal request:\n\n${reason}\n\nPlease reach out or try again.`
    );

    res.json(renewal);
  } catch (err) {
    console.error("Renewal reject error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

export default router;