import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "../db.js";
import { createToken, COOKIE_NAME, COOKIE_OPTS } from "../jwt.js";
import { uploadBase64Image, getPresignedUrl } from "../s3.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

// ── Validation schemas ────────────────────────────────────────────────────────

const registerSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().regex(/^[+\d][\d\s().\-]{4,}$/, "Enter a valid phone number"),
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

async function buildUserResponse(user) {
  let profilePhoto = null;

  if (user.profile_photo_key) {
    profilePhoto = user.profile_photo_key.startsWith("http")
      ? user.profile_photo_key
      : await getPresignedUrl(user.profile_photo_key);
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
  res.cookie(COOKIE_NAME, createToken(userId), COOKIE_OPTS);
}

// ── POST /api/auth/register ───────────────────────────────────────────────────

authRouter.post("/register", async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        detail: parsed.error.errors.map((e) => e.message).join(" "),
      });
    }

    const { firstName, lastName, email, phone, password, profilePhoto } = parsed.data;

    const existing = await db("users").where({ email }).first();
    if (existing) {
      return res.status(400).json({ detail: "An account with this email already exists." });
    }

    const password_hash = await bcrypt.hash(password, 12);
    const [inserted] = await db("users").insert({
      email,
      password_hash,
      first_name: firstName,
      last_name: lastName,
      phone,
      auth_type: "email",
      email_verified: false,
      is_active: true,
      is_deleted: false,
      created_at: new Date(),
      updated_at: new Date(),
    }).returning("id");

    const id = typeof inserted === "object" ? inserted.id : inserted;

    if (profilePhoto) {
      const key = await uploadBase64Image(profilePhoto, id);
      if (key) {
        await db("users").where({ id }).update({ profile_photo_key: key });
      }
    }

    const user = await db("users").where({ id }).first();
    setAuthCookie(res, id);
    return res.status(201).json(await buildUserResponse(user));
  } catch (err) {
    console.error("Register error:", err);
    return res.status(500).json({ detail: "Registration failed. Please try again." });
  }
});

// ── POST /api/auth/login ──────────────────────────────────────────────────────

authRouter.post("/login", async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ detail: "Invalid email or password." });
    }

    const { email, password } = parsed.data;

    const user = await db("users").where({ email, is_deleted: false }).first();

    if (!user || !user.password_hash || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ detail: "Invalid email or password." });
    }

    if (!user.is_active) {
      return res.status(403).json({ detail: "Account is disabled." });
    }

    setAuthCookie(res, user.id);
    return res.json(await buildUserResponse(user));
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ detail: "Login failed. Please try again." });
  }
});

// ── POST /api/auth/logout ─────────────────────────────────────────────────────

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME);
  return res.json({ message: "Logged out" });
});

// ── GET /api/auth/me ──────────────────────────────────────────────────────────

authRouter.get("/me", requireAuth, async (req, res) => {
  try {
    return res.json(await buildUserResponse(req.user));
  } catch (err) {
    console.error("Me error:", err);
    return res.status(500).json({ detail: "Failed to fetch user." });
  }
});