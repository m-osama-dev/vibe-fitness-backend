import express from "express";
import JoinRequest from "../models/JoinRequest.js";
import Member from "../models/Member.js";
import { requireAuth } from "../middleware/auth.js";
import { notifyAdmin, sendMemberEmail } from "../utils/sendEmail.js";
import { getPlanDuration } from "../utils/planDurations.js";
import { generateTempPassword } from "../utils/generatePassword.js";

const router = express.Router();

const VALID_STATUSES = ["pending_review", "pending_payment", "contacted", "paid", "rejected", "cancelled"];

// Public: create
router.post("/", async (req, res) => {
  try {
    const {
      name, fatherName, email, phone, address,
      emergencyContactName, emergencyContactPhone,
      healthDeclarationAccepted, plan,
      paymentIntent, transactionId, receiptImage, receiptPublicId,
    } = req.body;

    if (!name || !email || !phone || !plan || !paymentIntent) {
      return res.status(400).json({ error: "Name, email, phone, plan, and payment method are required" });
    }
    if (paymentIntent === "online" && !receiptImage) {
      return res.status(400).json({ error: "Please upload your payment receipt" });
    }

    const status = paymentIntent === "online" ? "pending_review" : "pending_payment";

    const joinRequest = await JoinRequest.create({
      name, fatherName, email, phone, address,
      emergencyContactName, emergencyContactPhone,
      healthDeclarationAccepted, plan,
      paymentIntent, transactionId, receiptImage, receiptPublicId,
      status,
    });

    notifyAdmin(
      "New join request — Vibe Fitness",
      `${name} applied for the "${plan}".\nEmail: ${email}\nPhone: ${phone}\nPayment: ${paymentIntent === "online" ? "Paid online, receipt attached" : "Will pay at the gym"}${transactionId ? `\nTransaction ID: ${transactionId}` : ""}`
    );

    res.status(201).json(joinRequest);
  } catch (err) {
    console.error("Join request error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Admin: list all
router.get("/", requireAuth, async (req, res) => {
  try {
    const requests = await JoinRequest.find().sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    console.error("List join requests error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Admin: update status / mark paid — this is where a Member account
// gets created the first time a request is marked "paid"
router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const { status, amountPaid, paymentMethod } = req.body;

    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const update = {};
    if (status !== undefined) update.status = status;
    if (amountPaid !== undefined) update.amountPaid = amountPaid;
    if (paymentMethod !== undefined) update.paymentMethod = paymentMethod;
    if (status === "paid") update.paidAt = new Date();

    const updated = await JoinRequest.findByIdAndUpdate(req.params.id, update, { returnDocument: "after" });
    if (!updated) return res.status(404).json({ error: "Join request not found" });

    // First time a request is marked paid: either activate an existing
    // account (someone who self-signed-up, then submitted a join request)
    // or create a brand-new one (a walk-in with no prior account).
    if (status === "paid") {
      const durationDays = getPlanDuration(updated.plan);
      const startDate = new Date();
      const expiryDate = new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

      const existingMember = await Member.findOne({ email: updated.email.toLowerCase() });

      if (existingMember) {
        existingMember.plan = updated.plan;
        existingMember.status = "active";
        existingMember.startDate = startDate;
        existingMember.expiryDate = expiryDate;
        existingMember.joinRequest = updated._id;
        await existingMember.save();

        sendMemberEmail(
          updated.email,
          "Your Vibe Fitness membership is now active",
          `Hi ${updated.name},\n\nYour ${updated.plan} is confirmed and active on your account.\n\nLog in any time at ${process.env.CLIENT_URL}/login to see your plan details.\n\nSee you at the gym!`
        );
      } else {
        const tempPassword = generateTempPassword();

        await Member.create({
          name: updated.name,
          email: updated.email,
          password: tempPassword,
          plan: updated.plan,
          status: "active",
          startDate,
          expiryDate,
          mustResetPassword: true,
          joinRequest: updated._id,
        });

        sendMemberEmail(
          updated.email,
          "Welcome to Vibe Fitness — your account is ready",
          `Hi ${updated.name},\n\nYour membership is confirmed! Here's how to access your account:\n\nLogin: ${process.env.CLIENT_URL}/login\nEmail: ${updated.email}\nTemporary password: ${tempPassword}\n\nYou'll be asked to set your own password on first login.\n\nSee you at the gym!`
        );
      }
    }

    res.json(updated);
  } catch (err) {
    console.error("Update join request error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Admin: reject
router.post("/:id/reject", requireAuth, async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ error: "A rejection reason is required" });

    const updated = await JoinRequest.findByIdAndUpdate(
      req.params.id,
      { status: "rejected", rejectionReason: reason },
      { returnDocument: "after" }
    );
    if (!updated) return res.status(404).json({ error: "Join request not found" });

    sendMemberEmail(
      updated.email,
      "Update on your Vibe Fitness application",
      `Hi ${updated.name},\n\nThanks for applying for the ${updated.plan}. Unfortunately we couldn't confirm your application right now:\n\n${reason}\n\nFeel free to reapply or reach out if you have questions.`
    );

    res.json(updated);
  } catch (err) {
    console.error("Reject join request error:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

export default router;