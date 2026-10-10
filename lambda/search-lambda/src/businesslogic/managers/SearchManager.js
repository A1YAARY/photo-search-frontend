import EventModel from "../../models/EventModel.js";
import FaceEmbeddingModel from "../../models/FaceEmbeddingModel.js";
import { InvalidRequestError } from "../../errorhandlers/InvalidRequestError.js";
import { NotFoundError } from "../../errorhandlers/NotFoundError.js";
import { getPresignedUrl } from "../../s3.js";

class SearchManager {
  async searchFace({ photo, eventCode }) {
    if (!photo || !eventCode) {
      throw new InvalidRequestError("Photo and Event Code are required.");
    }

    const event = await EventModel.get(eventCode);
    if (!event || !event.is_active || event.is_deleted) {
      throw new NotFoundError("Event not found.");
    }

    // Query face embeddings for the event
    const matches = await FaceEmbeddingModel.query("event_code").eq(event.event_code).exec();
    const activeMatches = matches.filter((m) => m.is_active !== false).slice(0, 20);

    const results = await Promise.all(
      activeMatches.map(async (m) => ({
        id: m.face_search_id,
        url: await getPresignedUrl(m.s3_key),
      }))
    );

    return results;
  }
}

export const searchManager = new SearchManager();
export { SearchManager };
