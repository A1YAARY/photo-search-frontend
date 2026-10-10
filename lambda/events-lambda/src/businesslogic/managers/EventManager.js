import { v4 as uuidv4 } from "uuid";
import EventModel from "../../models/EventModel.js";
import { InvalidRequestError } from "../../errorhandlers/InvalidRequestError.js";
import { NotFoundError } from "../../errorhandlers/NotFoundError.js";

class EventManager {
  async getEventByCode(code) {
    if (!code) {
      throw new InvalidRequestError("Event code is required.");
    }

    const event = await EventModel.get(code);
    if (!event || !event.is_active || event.is_deleted) {
      throw new NotFoundError("Event not found.");
    }

    return {
      id: event.event_id,
      name: event.name,
      code: event.event_code,
      imageCount: event.bucket_image_count || 0,
    };
  }

  async getUserEvents(userId) {
    if (!userId) {
      throw new InvalidRequestError("User ID is required.");
    }

    const events = await EventModel.query("created_by").eq(userId).exec();
    const activeEvents = events.filter((e) => e.is_active !== false && !e.is_deleted);

    return {
      events: activeEvents.map((e) => ({
        id: e.event_id,
        name: e.name,
        code: e.event_code,
        imageCount: e.bucket_image_count || 0,
      })),
    };
  }

  async createEvent({ name, code, userId }) {
    if (!name || !code) {
      throw new InvalidRequestError("Name and Code are required.");
    }

    const existing = await EventModel.get(code);
    if (existing) {
      throw new InvalidRequestError("Event code already exists.");
    }

    const eventId = uuidv4();
    const newEvent = await EventModel.create({
      event_code: code,
      event_id: eventId,
      name,
      created_by: userId,
      bucket_image_count: 0,
      is_active: true,
      is_deleted: false,
      created_at: new Date().toISOString(),
    });

    return {
      id: newEvent.event_id,
      name: newEvent.name,
      code: newEvent.event_code,
    };
  }
}

export const eventManager = new EventManager();
export { EventManager };
