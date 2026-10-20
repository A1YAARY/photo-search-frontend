import jwt from "jsonwebtoken";
import { config } from "./constants/default_values.js";

export const COOKIE_NAME = "Eventpix_token";

const MFA_TTL = "15m";

function secret() {
  if (!config.jwtSecret) throw new Error("JWT_SECRET is not configured");
  return config.jwtSecret;
}

/** Full session token, only issued after the password AND the email code check out. */
export function createToken(user) {
  return jwt.sign({ sub: String(user.id), email: user.email, typ: "session" }, secret(), {
    algorithm: "HS256",
    expiresIn: config.jwtExpiresIn,
  });
}

/** Short-lived proof that the password step passed; only good for /verify-otp and /resend-otp. */
export function createMfaToken(userId) {
  return jwt.sign({ sub: String(userId), typ: "mfa" }, secret(), {
    algorithm: "HS256",
    expiresIn: MFA_TTL,
  });
}

function verify(token, typ) {
  try {
    const payload = jwt.verify(token, secret(), { algorithms: ["HS256"] });
    return payload.typ === typ ? payload : null;
  } catch {
    return null;
  }
}

export const verifySessionToken = (token) => verify(token, "session");
export const verifyMfaToken = (token) => verify(token, "mfa");

/** Pull the session token from `Authorization: Bearer` or the cookie. */
export function tokenFromEvent(event) {
  const auth = event.headers?.authorization || event.headers?.Authorization;
  if (auth?.startsWith("Bearer ")) return auth.slice(7);

  const cookieHeader = event.headers?.cookie || (event.cookies || []).join("; ");
  const match = cookieHeader?.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`));
  return match ? match[1] : null;
}

export const sessionCookie = (token) =>
  `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${7 * 24 * 60 * 60}`;
