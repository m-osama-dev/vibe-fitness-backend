import mongoose from "mongoose";

const joinSchema = new mongoose.Schema({
  name: { type: String, required: true },
  fatherName: { type: String, default: "" },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String, default: "" },
  emergencyContactName: { type: String, default: "" },
  emergencyContactPhone: { type: String, default: "" },
  healthDeclarationAccepted: { type: Boolean, default: false },

  plan: { type: String, enum: ["Basic Plan", "Regular Plan", "Premium Plan"], required: true },

  paymentIntent: { type: String, enum: ["online", "gym"], required: true },
  transactionId: { type: String, default: "" },
  receiptImage: { type: String, default: "" },
  receiptPublicId: { type: String, default: "" },

  status: {
    type: String,
    enum: ["pending_review", "pending_payment", "contacted", "paid", "rejected", "cancelled"],
    default: "pending_payment",
  },
  rejectionReason: { type: String, default: "" },

  amountPaid: { type: Number, default: 0 },
  paymentMethod: { type: String, enum: ["", "JazzCash", "Easypaisa", "Bank Transfer", "Cash"], default: "" },
  paidAt: { type: Date },
}, { timestamps: true });

export default mongoose.model("JoinRequest", joinSchema);