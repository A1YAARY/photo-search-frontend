import { db } from "./config/db.js";

const TABLE = "events";
const isId = (id) => /^\d+$/.test(String(id));

export const EventModel = {
  async findByCode(eventCode) {
    return db(TABLE).where({ event_code: eventCode, is_deleted: false, is_active: true }).first();
  },

  async findByCreator(userId) {
    if (!isId(userId)) return [];
    return db(TABLE)
      .where({ created_by: userId, is_deleted: false, is_active: true })
      .orderBy("created_at", "desc");
  },

  async create(data) {
    const [event] = await db(TABLE).insert(data).returning("*");
    return event;
  },
};
