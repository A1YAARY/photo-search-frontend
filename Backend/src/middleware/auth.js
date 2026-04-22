import { db } from "../db.js";
import { verifyToken, COOKIE_NAME } from "../jwt.js";

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return res.status(401).json({ detail: "Not authenticated" });

  const userId = verifyToken(token);
  if (!userId) return res.status(401).json({ detail: "Invalid or expired token" });

  const user = await db("users").where({ id: userId, is_active: true, is_deleted: false }).first();
  if (!user) return res.status(401).json({ detail: "User not found" });

  req.user = user;
  next();
}