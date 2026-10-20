import { db } from "./config/db.js";

const TABLE = "login_otps";

export const OtpModel = {
  async create({ user_id, code_hash, expires_at }) {
    // Only the newest code is valid.
    await db(TABLE).where({ user_id }).whereNull("consumed_at").update({ consumed_at: db.fn.now() });
    const [row] = await db(TABLE).insert({ user_id, code_hash, expires_at }).returning("*");
    return row;
  },

  async findLatestActive(user_id) {
    return db(TABLE)
      .where({ user_id })
      .whereNull("consumed_at")
      .orderBy("id", "desc")
      .first();
  },

  async findLatest(user_id) {
    return db(TABLE).where({ user_id }).orderBy("id", "desc").first();
  },

  async incrementAttempts(id) {
    await db(TABLE).where({ id }).increment("attempts", 1);
  },

  /** Single-use: returns true only for the one caller that actually consumed it. */
  async consume(id) {
    const n = await db(TABLE).where({ id }).whereNull("consumed_at").update({ consumed_at: db.fn.now() });
    return n === 1;
  },
};
