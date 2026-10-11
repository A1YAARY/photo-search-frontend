import { EventModel } from "../../models/EventModel.js";
import { FaceEmbeddingModel } from "../../models/FaceEmbeddingModel.js";
import { InvalidRequestError } from "../../errorhandlers/InvalidRequestError.js";
import { NotFoundError } from "../../errorhandlers/NotFoundError.js";
import { getPresignedUrl } from "../../s3.js";

class SearchManager {
  async searchFace({ photo, eventCode }) {
    if (!photo || !eventCode) {
      throw new InvalidRequestError("Photo and Event Code are required.");
    }

    const event = await EventModel.findByCode(eventCode);
    if (!event) {
      throw new NotFoundError("Event not found.");
    }

    const matches = await FaceEmbeddingModel.listByEventCode(event.event_code, 20);

    const results = await Promise.all(
      matches.map(async (m) => ({
        id: m.face_search_id,
        url: await getPresignedUrl(m.s3_key),
      }))
    );

    return results;
  }
}

export const searchManager = new SearchManager();
export { SearchManager };
