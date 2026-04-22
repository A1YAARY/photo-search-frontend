import { Router } from "express";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { z } from "zod";
import { sql } from "../db.js";
import { createToken, COOKIE_NAME, COOKIE_OPTS } from "../jwt.js";
import { uploadBase64Image, getPresignedUrl } from "../s3.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

// ── Validation schemas ────────────────────────────────────────────────────────

const registerSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  email: z.string().email("Enter a valid email"),
  phone: z
    .string()
    .regex(/^[+\d][\d\s().\\-]{4,}$/, "Enter a valid phone number"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  profilePhoto: z.string().optional().nullable(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const googleSessionSchema = z.object({
  session_id: z.string().min(1),
});

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Serialize a DB row into the UserResponse shape the frontend expects.
 * Generates a presigned URL for S3-stored photos; passes through external URLs.
 */
async function buildUserResponse(user) {
  let profilePhoto = null;

  if (user.profile_photo_key) {
    if (user.profile_photo_key.startsWith("http")) {
      profilePhoto = user.profile_photo_key; // Google picture URL
    } else {
      profilePhoto = await getPresignedUrl(user.profile_photo_key);
    }
  }

  return {
    id: user.id,
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name,
    phone: user.phone ?? null,
    profilePhoto,
    authType: user.auth_type,
  };
}

function setAuthCookie(res, userId) {
  const token = createToken(userId);
  res.cookie(COOKIE_NAME, token, COOKIE_OPTS);
}

// ── POST /api/auth/register ───────────────────────────────────────────────────

authRouter.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    const messages = parsed.error.errors.map((e) => e.message).join(" ");
    return res.status(422).json({ detail: messages });
  }

  const { firstName, lastName, email, phone, password, profilePhoto } =
    parsed.data;

  // Check for duplicate email
  const [existing] = await sql`SELECT id FROM users WHERE email = ${email}`;
  if (existing) {
    return res
      .status(400)
      .json({ detail: "An account with this email already exists." });
  }

  const id = uuidv4();
  const hashedPassword = await bcrypt.hash(password, 12);

  // Insert user
  await sql`
    INSERT INTO users (id, email, hashed_password, first_name, last_name, phone, auth_type)
    VALUES (${id}, ${email}, ${hashedPassword}, ${firstName}, ${lastName}, ${phone}, 'email')
  `;

  // Upload profile photo if provided
  if (profilePhoto) {
    const key = await uploadBase64Image(profilePhoto, id);
    if (key) {
      await sql`UPDATE users SET profile_photo_key = ${key} WHERE id = ${id}`;
    }
  }

  const [user] = await sql`SELECT * FROM users WHERE id = ${id}`;
  setAuthCookie(res, id);

  return res.status(201).json(await buildUserResponse(user));
});

// ── POST /api/auth/login ──────────────────────────────────────────────────────

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ detail: "Invalid email or password." });
  }

  const { email, password } = parsed.data;

  const [user] = await sql`SELECT * FROM users WHERE email = ${email}`;

  if (
    !user ||
    !user.hashed_password ||
    !(await bcrypt.compare(password, user.hashed_password))
  ) {
    return res.status(401).json({ detail: "Invalid email or password." });
  }

  if (!user.is_active) {
    return res.status(403).json({ detail: "Account is disabled." });
  }

  setAuthCookie(res, user.id);
  return res.json(await buildUserResponse(user));
});

// ── POST /api/auth/logout ─────────────────────────────────────────────────────

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME);
  return res.json({ message: "Logged out" });
});

// ── GET /api/auth/me ──────────────────────────────────────────────────────────

authRouter.get("/me", requireAuth, async (req, res) => {
  return res.json(await buildUserResponse(req.user));
});

// ── POST /api/auth/google/session ─────────────────────────────────────────────
//
// The emergentagent.com auth service redirects the browser back with a
// session_id in the URL hash.  The frontend extracts it and POSTs it here.
// We verify it with emergentagent, upsert the user, then issue our own JWT.

authRouter.post("/google/session", async (req, res) => {
  const parsed = googleSessionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ detail: "session_id is required." });
  }

  const { session_id } = parsed.data;

  // Verify with emergentagent
  let profile;
  try {
    const response = await fetch(
      `https://auth.emergentagent.com/api/session?session_id=${encodeURIComponent(session_id)}`
    );
    if (!response.ok) throw new Error(`Status ${response.status}`);
    profile = await response.json();
  } catch (err) {
    console.error("OAuth session verification failed:", err.message);
    return res.status(401).json({ detail: "Could not verify Google session." });
  }

  const email = profile.email ?? "";
  const googleId = String(profile.sub || profile.id || "");
  const name = profile.name ?? "";
  const picture = profile.picture ?? "";

  if (!email) {
    return res
      .status(400)
      .json({ detail: "No email returned from OAuth provider." });
  }

  const [firstName, ...rest] = name.trim().split(" ");
  const lastName = rest.join(" ");

  // Upsert: find by google_id → fall back to email → create new
  let user =
    googleId
      ? (await sql`SELECT * FROM users WHERE google_id = ${googleId}`)[0]
      : null;

  if (!user) {
    user = (await sql`SELECT * FROM users WHERE email = ${email}`)[0];
  }

  if (user) {
    // Update any fields that may have changed
    await sql`
      UPDATE users SET
        google_id          = COALESCE(NULLIF(${googleId}, ''), google_id),
        auth_type          = 'google',
        profile_photo_key  = CASE WHEN profile_photo_key IS NULL AND ${picture} != ''
                               THEN ${picture} ELSE profile_photo_key END,
        first_name         = CASE WHEN first_name = '' AND ${firstName} != ''
                               THEN ${firstName} ELSE first_name END,
        last_name          = CASE WHEN last_name = '' AND ${lastName} != ''
                               THEN ${lastName} ELSE last_name END
      WHERE id = ${user.id}
    `;
    user = (await sql`SELECT * FROM users WHERE id = ${user.id}`)[0];
  } else {
    const id = uuidv4();
    await sql`
      INSERT INTO users (id, email, google_id, first_name, last_name, profile_photo_key, auth_type)
      VALUES (
        ${id},
        ${email},
        ${googleId || null},
        ${firstName || ""},
        ${lastName || ""},
        ${picture || null},
        'google'
      )
    `;
    user = (await sql`SELECT * FROM users WHERE id = ${id}`)[0];
  }

  setAuthCookie(res, user.id);
  return res.json(await buildUserResponse(user));
});
