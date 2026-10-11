import { db } from "./config/db.js";

const TABLE = "face_embeddings";

export const FaceEmbeddingModel = {
  /** Active faces for an event. The embedding itself is not needed here. */
  async listByEventCode(eventCode, limit = 20) {
    return db(TABLE)
      .select("face_search_id", "s3_key")
      .where({ event_code: eventCode, is_deleted: false, is_active: true })
      .orderBy("face_search_id")
      .limit(limit);
  },
};
