import { sql } from "./db.js";
import { verifyToken, COOKIE_NAME } from "./jwt.js";

/**
 * Express middleware — requires a valid JWT cookie.
 * Attaches req.user on success, returns 401 otherwise.
 */
export async function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ detail: "Not authenticated" });
  }

  const userId = verifyToken(token);
  if (!userId) {
    return res.status(401).json({ detail: "Invalid or expired token" });
  }

  const [user] = await sql`
    SELECT * FROM users WHERE id = ${userId} AND is_active = TRUE LIMIT 1
  `;

  if (!user) {
    return res.status(401).json({ detail: "User not found" });
  }

  req.user = user;
  next();
}
