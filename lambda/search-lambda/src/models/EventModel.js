import { db } from "./config/db.js";
import { config } from "../constants/default_values.js";

const TABLE = "events";
const isId = (id) => /^\d+$/.test(String(id));

// Past the retention window an event simply doesn't exist for users, so nothing downstream
// (lookups, uploads, searches) ever touches an event whose photos have already expired.
const notExpired = (query) =>
  query.whereRaw("created_at > now() - make_interval(days => ?)", [config.eventRetentionDays]);

export const EventModel = {
  async findByCode(eventCode) {
    return notExpired(db(TABLE).where({ event_code: eventCode, is_deleted: false, is_active: true })).first();
  },

  async findByCreator(userId) {
    if (!isId(userId)) return [];
    return notExpired(db(TABLE).where({ created_by: userId, is_deleted: false, is_active: true })).orderBy(
      "created_at",
      "desc"
    );
  },

  async create(data) {
    const [event] = await db(TABLE).insert(data).returning("*");
    return event;
  },
};
