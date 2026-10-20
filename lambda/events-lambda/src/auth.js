import crypto from "node:crypto";
import { config } from "./constants/default_values.js";

const b64urlDecode = (s) => Buffer.from(s, "base64url");

/**
 * Verifies the HS256 session JWT issued by auth-lambda (Authorization: Bearer, or the cookie)
 * and returns its claims, or null. Identity must come from here, never from client headers.
 * Kept dependency-free so each lambda zip stays small; keep in sync with auth-lambda/src/jwt.js.
 */
export function getSession(event) {
  if (!config.jwtSecret) return null;

  const auth = event.headers?.authorization || event.headers?.Authorization;
  let token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) {
    const cookieHeader = event.headers?.cookie || (event.cookies || []).join("; ");
    token = cookieHeader?.match(/(?:^|;\s*)Eventpix_token=([^;]+)/)?.[1] || null;
  }
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(b64urlDecode(parts[0]).toString());
    if (header.alg !== "HS256") return null;

    const expected = crypto.createHmac("sha256", config.jwtSecret).update(`${parts[0]}.${parts[1]}`).digest();
    const actual = b64urlDecode(parts[2]);
    if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;

    const claims = JSON.parse(b64urlDecode(parts[1]).toString());
    if (claims.typ !== "session") return null;
    if (!claims.exp || claims.exp * 1000 < Date.now()) return null;
    return claims;
  } catch {
    return null;
  }
}
