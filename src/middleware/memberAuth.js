import jwt from "jsonwebtoken";

export function requireMemberAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  const token = header.split(" ")[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.type !== "member") {
      return res.status(401).json({ error: "Invalid token type" });
    }
    req.member = payload;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}