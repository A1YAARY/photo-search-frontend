import { Router } from "express";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

export const eventsRouter = Router();

// ── GET /api/events/:code ─────────────────────────────────────────────────────
// Validates if an event code exists
eventsRouter.get("/:code", requireAuth, async (req, res) => {
  try {
    const { code } = req.params;
    const event = await db("events")
      .where({ event_code: code, is_active: true, is_deleted: false })
      .first();

    if (!event) {
      return res.status(404).json({ detail: "Event not found." });
    }

    return res.json({
      id: event.event_id,
      name: event.name,
      code: event.event_code,
      imageCount: event.bucket_image_count,
    });
  } catch (err) {
    console.error("Event fetch error:", err);
    return res.status(500).json({ detail: "Failed to fetch event." });
  }
});

eventsRouter.get("/", requireAuth, async (req, res) => {
  try {
    const events = await db("events")
      .where({
        is_active: true,
        is_deleted: false,
        created_by: req.user.id
      })
      .select("event_id", "name", "event_code", "bucket_image_count");

    return res.json({
      events: events.map(e => ({
        id: e.event_id,
        name: e.name,
        code: e.event_code,
        imageCount: e.bucket_image_count
      }))
    });

  } catch (err) {
    console.error("Event fetch error:", err);
    return res.status(500).json({ detail: "Failed to fetch events." });
  }
});


// ── POST /api/events ─────────────────────────────────────────────────────────
// Creates a new event
eventsRouter.post("/", requireAuth, async (req, res) => {
  try {
    const { name, code } = req.body;

    if (!name || !code) {
      return res.status(400).json({ detail: "Name and Code are required." });
    }

    const existing = await db("events").where({ event_code: code }).first();
    if (existing) {
      return res.status(409).json({ detail: "Event code already exists." });
    }

    const [id] = await db("events")
      .insert({
        name,
        event_code: code,
        created_by: req.user.id,
        bucket_image_count: 0,
        is_active: true,
      })
      .returning("event_id");

    return res.status(201).json({ id, name, code: code });
  } catch (err) {
    console.error("Event creation error:", err);
    return res.status(500).json({ detail: "Failed to create event." });
  }
});
