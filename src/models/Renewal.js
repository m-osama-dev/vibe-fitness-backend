import mongoose from "mongoose";

const renewalSchema = new mongoose.Schema({
  member: { type: mongoose.Schema.Types.ObjectId, ref: "Member", required: true },
  plan: { type: String, required: true },
  paymentIntent: { type: String, enum: ["online", "gym"], required: true },
  transactionId: { type: String, default: "" },
  receiptImage: { type: String, default: "" },
  receiptPublicId: { type: String, default: "" },
  status: {
    type: String,
    enum: ["pending_review", "pending_payment", "approved", "rejected"],
    default: "pending_payment",
  },
  rejectionReason: { type: String, default: "" },
  previousExpiry: { type: Date, required: true },
  newExpiry: { type: Date },
}, { timestamps: true });

export default mongoose.model("Renewal", renewalSchema);