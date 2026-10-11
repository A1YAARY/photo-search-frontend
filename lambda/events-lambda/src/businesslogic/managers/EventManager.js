import { EventModel } from "../../models/EventModel.js";
import { InvalidRequestError } from "../../errorhandlers/InvalidRequestError.js";
import { NotFoundError } from "../../errorhandlers/NotFoundError.js";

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
      })),
    };
  }

  async createEvent({ name, code, userId }) {
    if (!name || !code) {
      throw new InvalidRequestError("Name and Code are required.");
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
    };
  }
}

export const eventManager = new EventManager();
export { EventManager };
