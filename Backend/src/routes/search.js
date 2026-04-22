import { Router } from "express";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { getPresignedUrl } from "../s3.js";

export const searchRouter = Router();

// ── POST /api/search ──────────────────────────────────────────────────────────
// Handles face search within a specific event
searchRouter.post("/", requireAuth, async (req, res) => {
  try {
    const { photo, eventCode } = req.body; // photo is base64 from frontend

    if (!photo || !eventCode) {
      return res.status(400).json({ detail: "Photo and Event Code are required." });
    }

    // 1. Validate Event
    const event = await db("events")
      .where({ event_code: eventCode.toUpperCase(), is_active: true })
      .first();
    
    if (!event) {
      return res.status(404).json({ detail: "Event not found." });
    }

    // 2. [AI LOGIC PLACEHOLDER]
    // In a production app, you would:
    // a) Generate embedding from 'photo' using face-api.js or Rekognition
    // b) Query 'face_embeddings' using pgvector: 
    //    SELECT s3_key FROM face_embeddings WHERE event_code = ? ORDER BY embedding <=> ? LIMIT 20
    
    // For now, we return all photos associated with the event as a demonstration
    const matches = await db("face_embeddings")
      .where({ event_code: event.event_code, is_active: true })
      .limit(20);

    const results = await Promise.all(
      matches.map(async (m) => ({
        id: m.face_search_id,
        url: await getPresignedUrl(m.s3_key),
      }))
    );

    return res.json(results);
  } catch (err) {
    console.error("Search error:", err);
    return res.status(500).json({ detail: "Search failed. Please try again." });
  }
});
