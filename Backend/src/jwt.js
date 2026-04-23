import jwt from "jsonwebtoken";
import { config } from "./config.js";

export const COOKIE_NAME = "Eventpix_token";

export function createToken(userId) {
  return jwt.sign({ sub: userId }, config.jwt.secret, {
    algorithm: "HS256",
    expiresIn: `${config.jwt.expireDays}d`,
  });
}

export function verifyToken(token) {
  try {
    const payload = jwt.verify(token, config.jwt.secret, { algorithms: ["HS256"] });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

/** Cookie options shared by all set/clear calls */
export const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 7 * 1000, // 7 days in ms
};
