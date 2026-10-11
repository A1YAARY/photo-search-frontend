import { db } from "./config/db.js";

const TABLE = "users";
const isId = (id) => /^\d+$/.test(String(id));

export const UserModel = {
  async findByEmail(email) {
    return db(TABLE).where({ email, is_deleted: false }).first();
  },

  async findById(id) {
    if (!isId(id)) return undefined;
    return db(TABLE).where({ id, is_deleted: false }).first();
  },

  async create(data) {
    const [user] = await db(TABLE).insert(data).returning("*");
    return user;
  },

  async update(id, data) {
    const [user] = await db(TABLE)
      .where({ id })
      .update({ ...data, updated_at: db.fn.now() })
      .returning("*");
    return user;
  },
};
