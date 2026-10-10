import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import UserModel from "../../models/UserModel.js";
import { InvalidRequestError } from "../../errorhandlers/InvalidRequestError.js";
import { NotFoundError } from "../../errorhandlers/NotFoundError.js";
import { AppError } from "../../errorhandlers/AppError.js";
import { uploadBase64Image, getPresignedUrl } from "../../s3.js";

class AuthManager {
  async register({ firstName, lastName, email, phone, password, profilePhoto }) {
    if (!email || !password || !firstName || !lastName) {
      throw new InvalidRequestError("First name, last name, email, and password are required.");
    }

    const [existing] = await UserModel.query("email").eq(email).exec();
    if (existing) {
      throw new InvalidRequestError("An account with this email already exists.");
    }

    const id = uuidv4();
    const password_hash = await bcrypt.hash(password, 12);
    let profile_photo_key = null;

    if (profilePhoto) {
      profile_photo_key = await uploadBase64Image(profilePhoto, id);
    }

    const user = await UserModel.create({
      id,
      email,
      password_hash,
      name: `${firstName} ${lastName}`.trim(),
      phone: phone || null,
      profile_photo_key,
      auth_type: "email",
      is_active: true,
      created_at: new Date().toISOString(),
    });

    return this.buildUserResponse(user);
  }

  async login({ email, password }) {
    if (!email || !password) {
      throw new InvalidRequestError("Email and password are required.");
    }

    const [user] = await UserModel.query("email").eq(email).exec();
    if (!user || !user.password_hash || !(await bcrypt.compare(password, user.password_hash))) {
      throw new AppError("Invalid email or password.", 401);
    }

    if (user.is_active === false) {
      throw new AppError("Account is disabled.", 403);
    }

    return this.buildUserResponse(user);
  }

  async getUserById(id) {
    const user = await UserModel.get(id);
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

    const nameParts = (user.name || "").split(" ");
    const firstName = nameParts[0] || "";
    const lastName = nameParts.slice(1).join(" ") || "";

    return {
      id: user.id,
      email: user.email,
      firstName,
      lastName,
      phone: user.phone ?? null,
      profilePhoto,
      authType: user.auth_type || "email",
    };
  }
}

export const authManager = new AuthManager();
export { AuthManager };
