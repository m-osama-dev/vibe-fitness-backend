import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const memberSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },

  plan: { type: String, default: "" },
  status: { type: String, enum: ["no_plan", "active", "expired"], default: "no_plan" },
  startDate: { type: Date, default: null },
  expiryDate: { type: Date, default: null },

  profilePicture: {
    url: { type: String, default: "" },
    publicId: { type: String, default: "" },
  },

  mustResetPassword: { type: Boolean, default: true },

  resetTokenHash: { type: String, default: null },
  resetTokenExpiry: { type: Date, default: null },

  joinRequest: { type: mongoose.Schema.Types.ObjectId, ref: "JoinRequest" },
}, { timestamps: true });

memberSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

memberSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

export default mongoose.model("Member", memberSchema);