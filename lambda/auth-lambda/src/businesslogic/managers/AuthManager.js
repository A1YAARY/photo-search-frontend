import bcrypt from "bcryptjs";
import { UserModel } from "../../models/UserModel.js";
import { InvalidRequestError } from "../../errorhandlers/InvalidRequestError.js";
import { NotFoundError } from "../../errorhandlers/NotFoundError.js";
import { AppError } from "../../errorhandlers/AppError.js";
import { uploadBase64Image, getPresignedUrl } from "../../s3.js";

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

    return this.buildUserResponse(user);
  }

  async login({ email, password }) {
    if (!email || !password) {
      throw new InvalidRequestError("Email and password are required.");
    }

    const user = await UserModel.findByEmail(email);
    if (!user || !user.password_hash || !(await bcrypt.compare(password, user.password_hash))) {
      throw new AppError("Invalid email or password.", 401);
    }

    if (user.is_active === false) {
      throw new AppError("Account is disabled.", 403);
    }

    return this.buildUserResponse(user);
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
