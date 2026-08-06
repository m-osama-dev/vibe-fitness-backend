import crypto from "crypto";

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$";

// Crypto-secure temp password — avoids Math.random(), which isn't
// safe for anything that gates account access.
export function generateTempPassword(length = 12) {
  const bytes = crypto.randomBytes(length);
  let password = "";
  for (let i = 0; i < length; i++) {
    password += CHARS[bytes[i] % CHARS.length];
  }
  return password;
}