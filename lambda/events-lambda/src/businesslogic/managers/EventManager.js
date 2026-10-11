import { EventModel } from "../../models/EventModel.js";
import { config } from "../../constants/default_values.js";
import { InvalidRequestError } from "../../errorhandlers/InvalidRequestError.js";
import { NotFoundError } from "../../errorhandlers/NotFoundError.js";

const DAY_MS = 24 * 60 * 60 * 1000;
// When the event stops being visible: events.created_at + retention.
const expiresAt = (createdAt) => new Date(new Date(createdAt).getTime() + config.eventRetentionDays * DAY_MS).toISOString();

class EventManager {
  async getEventByCode(code) {
    if (!code) {
      throw new InvalidRequestError("Event code is required.");
    }

    const event = await EventModel.findByCode(code);
    if (!event) {
      throw new NotFoundError("Event not found.");
    }

    return {
      id: event.event_id,
      name: event.name,
      code: event.event_code,
      imageCount: event.bucket_image_count || 0,
      expiresAt: expiresAt(event.created_at),
    };
  }

  async getUserEvents(userId) {
    if (!userId) {
      throw new InvalidRequestError("User ID is required.");
    }

    const events = await EventModel.findByCreator(userId);

    return {
      events: events.map((e) => ({
        id: e.event_id,
        name: e.name,
        code: e.event_code,
        imageCount: e.bucket_image_count || 0,
        expiresAt: expiresAt(e.created_at),
      })),
    };
  }

  async createEvent({ name, code, userId }) {
    if (!name || !code) {
      throw new InvalidRequestError("Name and Code are required.");
    }

    // The code becomes part of the S3 folder that holds the event's photos.
    if (!/^[A-Za-z0-9_-]{3,40}$/.test(code)) {
      throw new InvalidRequestError("Event code must be 3-40 letters, numbers, - or _.");
    }

    if (!/^\d+$/.test(String(userId))) {
      throw new InvalidRequestError("A valid user is required to create an event.");
    }

    let newEvent;
    try {
      newEvent = await EventModel.create({
        event_code: code,
        name,
        created_by: userId,
      });
    } catch (err) {
      // event_code has a unique index
      if (err.code === "23505") {
        throw new InvalidRequestError("Event code already exists.");
      }
      throw err;
    }

    return {
      id: newEvent.event_id,
      name: newEvent.name,
      code: newEvent.event_code,
      expiresAt: expiresAt(newEvent.created_at),
    };
  }
}

export const eventManager = new EventManager();
export { EventManager };
