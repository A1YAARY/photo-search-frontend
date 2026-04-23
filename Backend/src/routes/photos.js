import { Router } from "express";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadToS3,getUploadPresignedUrl } from "../s3.js";

export const photosRouter = Router();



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

        // Preserve folder structure + make unique
        const key = `events/photosearch-m-${req.user.email}-${eventCode}/${Date.now()}_${index}_${file.name}`;

        // IMPORTANT: use upload presigned URL (PUT)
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

        //  Preserve folder structure + make unique
        const key = `screenshots/${Date.now()}_${index}_${file.name}`;

        //  IMPORTANT: use upload presigned URL (PUT)
        const url = await getUploadPresignedUrl(key, file.type);

        return {key,url};
      })
    );

    return res.json({ urls });

  } catch (err) {
    console.error("Presign error:", err);
    res.status(500).json({ detail: "Error generating URLs" });
  }
});






