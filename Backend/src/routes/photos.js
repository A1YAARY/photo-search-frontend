import { Router } from "express";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadToS3,getUploadPresignedUrl } from "../s3.js";

export const photosRouter = Router();

// ── POST /api/photos/upload ──────────────────────────────────────────────────
// Allows uploading photos to an event
// photosRouter.post("/upload", requireAuth, async (req, res) => {
//   try {
//     const { photos, eventCode } = req.body; // photos is an array of base64 strings

//     if (!photos || !Array.isArray(photos) || !eventCode) {
//       return res.status(400).json({ detail: "Photos array and Event Code are required." });
//     }

//     // 1. Validate Event
//     const event = await db("events")
//       .where({ event_code: eventCode.toUpperCase(), is_active: true })
//       .first();
    
//     if (!event) {
//       return res.status(404).json({ detail: "Event not found." });
//     }

//     // 2. Upload and Save
//     const results = await Promise.all(
//       photos.map(async (base64, index) => {
//         const s3Key = `events/photo-search-m-${eventCode}/photo_${Date.now()}_${index}.jpg`;
//         await uploadToS3(base64, s3Key);
        
//         const [id] = await db("face_embeddings")
//           .insert({
//             s3_key: s3Key,
//             event_code: eventCode.toUpperCase(),
//             face_index: index,
//             // embedding: ... (optional for now)
//             created_by: req.user.id,
//           })
//           .returning("face_search_id");
        
//         return { id, s3Key };
//       })
//     );

//     // 3. Update event count
//     await db("events")
//       .where({ event_id: event.event_id })
//       .increment("bucket_image_count", photos.length);

//     return res.json({ message: `Successfully uploaded ${photos.length} photos.`, results });
//   } catch (err) {
//     console.error("Upload error:", err);
//     return res.status(500).json({ detail: "Failed to upload photos." });
//   }
// });


photosRouter.post("/get-upload-urls", requireAuth, async (req, res) => {
  try {
    const { files, eventCode } = req.body;

    

    if (!Array.isArray(files) || !eventCode) {
      return res.status(400).json({ detail: "Files array and eventCode required" });
    }

    const urls = await Promise.all(
      files.map(async (file, index) => {
        if (!file.name || !file.type) {
          throw new Error("Invalid file object");
        }

        // ✅ Preserve folder structure + make unique
        const key = `events/photosearch-m-${req.user.email}-${eventCode}/${Date.now()}_${index}_${file.name}`;

        // ✅ IMPORTANT: use upload presigned URL (PUT)
        const url = await getUploadPresignedUrl(key, file.type);

        return {
          key,
          url,
        };
      })
    );

    return res.json({ urls });

  } catch (err) {
    console.error("Presign error:", err);
    res.status(500).json({ detail: "Error generating URLs" });
  }
});

photosRouter.post("/get-screenshots", requireAuth, async (req, res) => {
  try {
    const { files, eventCode } = req.body;

    

    if (!Array.isArray(files) || !eventCode) {
      return res.status(400).json({ detail: "Files array and eventCode required" });
    }

    const urls = await Promise.all(
      files.map(async (file, index) => {
        if (!file.name || !file.type) {
          throw new Error("Invalid file object");
        }

        // ✅ Preserve folder structure + make unique
        const key = `screenshots/${Date.now()}_${index}_${file.name}`;

        // ✅ IMPORTANT: use upload presigned URL (PUT)
        const url = await getUploadPresignedUrl(key, file.type);

        return {
          key,
          url,
        };
      })
    );

    return res.json({ urls });

  } catch (err) {
    console.error("Presign error:", err);
    res.status(500).json({ detail: "Error generating URLs" });
  }
});




