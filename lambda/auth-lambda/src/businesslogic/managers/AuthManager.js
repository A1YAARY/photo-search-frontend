import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { UserModel } from "../../models/UserModel.js";
import { InvalidRequestError } from "../../errorhandlers/InvalidRequestError.js";
import { NotFoundError } from "../../errorhandlers/NotFoundError.js";
import { AppError } from "../../errorhandlers/AppError.js";
import { OtpModel } from "../../models/OtpModel.js";
import { uploadBase64Image, getPresignedUrl } from "../../s3.js";
import { sendOtpEmail } from "../../email.js";
import { createMfaToken, verifyMfaToken } from "../../jwt.js";
import { config } from "../../constants/default_values.js";
import { securityManager } from "./SecurityManager.js";

// Compared against when the email is unknown so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

const maskEmail = (email) => {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 1)}***@${domain}`;
};

const hashCode = (userId, code) =>
  crypto.createHmac("sha256", config.jwtSecret).update(`${userId}:${code}`).digest("hex");

const safeEqual = (a, b) => {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
};

class AuthManager {
  async register({ firstName, lastName, email, phone, password, profilePhoto }) {
    if (!email || !password || !firstName || !lastName) {
      throw new InvalidRequestError("First name, last name, email, and password are required.");
    }

    if (await UserModel.findByEmail(email)) {
      throw new InvalidRequestError("An account with this email already exists.");
    }

    const password_hash = await bcrypt.hash(password, 12);

    let user;
    try {
      user = await UserModel.create({
        email,
        password_hash,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone: phone || null,
        auth_type: "email",
      });
    } catch (err) {
      // Two simultaneous registrations for the same email: the unique index decides.
      if (err.code === "23505") {
        throw new InvalidRequestError("An account with this email already exists.");
      }
      throw err;
    }

    if (profilePhoto) {
      // The S3 key is built from the id, which only exists once the row is inserted.
      const profile_photo_key = await uploadBase64Image(profilePhoto, String(user.id));
      if (profile_photo_key) {
        user = await UserModel.update(user.id, { profile_photo_key });
      }
    }

    // Registration also ends in the email code, which doubles as email verification.
    return this.startOtpChallenge(user);
  }

  async login({ email, password }, ip) {
    if (!email || !password) {
      throw new InvalidRequestError("Email and password are required.");
    }

    await securityManager.assertAllowed(ip, email);

    const user = await UserModel.findByEmail(email);
    const hash = user?.password_hash || DUMMY_HASH;
    const passwordOk = await bcrypt.compare(password, hash);
    if (!user || !user.password_hash || !passwordOk) {
      await securityManager.recordFailure(ip, email, "login");
      throw new AppError("Invalid email or password.", 401);
    }

    if (user.is_active === false) {
      throw new AppError("Account is disabled.", 403);
    }

    // Password alone never yields a session: an emailed code is required next.
    return this.startOtpChallenge(user);
  }

  /** Create + email a fresh code and hand back the token that proves the password step passed. */
  async startOtpChallenge(user) {
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    await OtpModel.create({
      user_id: user.id,
      code_hash: hashCode(user.id, code),
      expires_at: new Date(Date.now() + config.otpTtlMinutes * 60 * 1000),
    });
    await sendOtpEmail(user.email, code);

    return {
      mfaRequired: true,
      mfaToken: createMfaToken(user.id),
      email: maskEmail(user.email),
      resendAfterSeconds: config.otpResendCooldownSeconds,
    };
  }

  async verifyOtp({ mfaToken, code }, ip) {
    await securityManager.assertAllowed(ip);

    const payload = mfaToken ? verifyMfaToken(mfaToken) : null;
    if (!payload || !/^\d{6}$/.test(String(code || ""))) {
      throw new AppError("Invalid or expired verification. Please sign in again.", 401);
    }

    const user = await UserModel.findById(payload.sub);
    if (!user || user.is_active === false) {
      throw new AppError("Invalid or expired verification. Please sign in again.", 401);
    }
    await securityManager.assertAllowed(ip, user.email);

    const otp = await OtpModel.findLatestActive(user.id);
    if (!otp || new Date(otp.expires_at) < new Date()) {
      throw new AppError("This code has expired. Request a new one.", 401);
    }
    if (otp.attempts >= config.otpMaxAttempts) {
      throw new AppError("Too many incorrect codes. Request a new one.", 429);
    }

    // Count the attempt before comparing so parallel guesses can't dodge the limit.
    await OtpModel.incrementAttempts(otp.id);

    if (!safeEqual(hashCode(user.id, String(code)), otp.code_hash)) {
      await securityManager.recordFailure(ip, user.email, "otp");
      throw new AppError("Incorrect code.", 401);
    }

    if (!(await OtpModel.consume(otp.id))) {
      throw new AppError("This code has already been used.", 401);
    }

    await securityManager.recordSuccess(user.email);
    if (!user.email_verified) {
      await UserModel.update(user.id, { email_verified: true });
    }

    return this.buildUserResponse(user);
  }

  async resendOtp({ mfaToken }, ip) {
    await securityManager.assertAllowed(ip);

    const payload = mfaToken ? verifyMfaToken(mfaToken) : null;
    const user = payload ? await UserModel.findById(payload.sub) : null;
    if (!user || user.is_active === false) {
      throw new AppError("Invalid or expired verification. Please sign in again.", 401);
    }

    const last = await OtpModel.findLatest(user.id);
    if (last) {
      const waitMs = config.otpResendCooldownSeconds * 1000 - (Date.now() - new Date(last.created_at).getTime());
      if (waitMs > 0) {
        throw new AppError(`Please wait ${Math.ceil(waitMs / 1000)}s before requesting another code.`, 429);
      }
    }

    return this.startOtpChallenge(user);
  }

  async getUserById(id) {
    const user = await UserModel.findById(id);
    if (!user) {
      throw new NotFoundError("User not found.");
    }
    return this.buildUserResponse(user);
  }

  async buildUserResponse(user) {
    let profilePhoto = null;
    if (user.profile_photo_key) {
      profilePhoto = user.profile_photo_key.startsWith("http")
        ? user.profile_photo_key
        : await getPresignedUrl(user.profile_photo_key);
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.first_name || "",
      lastName: user.last_name || "",
      phone: user.phone ?? null,
      profilePhoto,
      authType: user.auth_type || "email",
    };
  }
}

export const authManager = new AuthManager();
export { AuthManager };
