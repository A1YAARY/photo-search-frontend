import {
  getUploadPresignedUrl,
  getUploadPost,
  getPrefixUsageBytes,
  listPrefixObjects,
  getPresignedUrl,
} from "../../s3.js";
import { config } from "../../constants/default_values.js";
import { InvalidRequestError } from "../../errorhandlers/InvalidRequestError.js";
import { AppError } from "../../errorhandlers/AppError.js";

const MAX_FILES_PER_REQUEST = 500;
const MB = 1024 * 1024;
// Event codes are unique (DB constraint), so the code alone names the event's folder.
// Everyone who knows the code searches the same photos, whoever uploaded them.
const EVENT_CODE_RE = /^[A-Za-z0-9_-]{3,40}$/;
const eventPrefix = (eventCode) => `events/photosearch-m-${eventCode}/`;

class PhotoManager {
  /** How much of the event's storage allowance is already used. */
  async getUsage({ eventCode }) {
    if (!eventCode || !EVENT_CODE_RE.test(eventCode)) {
      throw new InvalidRequestError("A valid eventCode is required.");
    }
    const usedBytes = await getPrefixUsageBytes(eventPrefix(eventCode));
    return { usedBytes, limitBytes: config.eventUploadLimitBytes };
  }

  /** Photos already uploaded to the event, newest first, each with a 1-hour view URL. */
  async listPhotos({ eventCode }) {
    if (!eventCode || !EVENT_CODE_RE.test(eventCode)) {
      throw new InvalidRequestError("A valid eventCode is required.");
    }
    const prefix = eventPrefix(eventCode);
    const objects = (await listPrefixObjects(prefix)).filter((o) => o.size > 0);
    objects.sort((a, b) => b.lastModified - a.lastModified);

    const photos = await Promise.all(
      objects.map(async (o) => ({
        key: o.key,
        // keys are "<prefix><timestamp>_<index>_<original name>"
        name: o.key.slice(prefix.length).replace(/^\d+_\d+_/, ""),
        size: o.size,
        uploadedAt: o.lastModified,
        url: await getPresignedUrl(o.key),
      }))
    );
    return { photos };
  }

  async getUploadUrls({ files, eventCode }) {
    if (!Array.isArray(files) || files.length === 0 || !eventCode) {
      throw new InvalidRequestError("Files array and eventCode are required.");
    }
    if (files.length > MAX_FILES_PER_REQUEST) {
      throw new InvalidRequestError(`Upload at most ${MAX_FILES_PER_REQUEST} photos at a time.`);
    }

    for (const file of files) {
      if (!file.name || !file.type?.startsWith("image/")) {
        throw new InvalidRequestError("Only image files can be uploaded.");
      }
      if (!Number.isFinite(file.size) || file.size <= 0) {
        throw new InvalidRequestError(`Missing size for "${file.name}".`);
      }
    }

    // Enforce the per-event allowance against what is actually stored, not a counter.
    const addedBytes = files.reduce((sum, f) => sum + f.size, 0);
    const { usedBytes, limitBytes } = await this.getUsage({ eventCode });
    if (usedBytes + addedBytes > limitBytes) {
      const left = Math.max(0, limitBytes - usedBytes);
      throw new AppError(
        `This event is limited to ${Math.round(limitBytes / MB)} MB of photos. ` +
          `${(usedBytes / MB).toFixed(1)} MB used, ${(left / MB).toFixed(1)} MB left, ` +
          `and this upload adds ${(addedBytes / MB).toFixed(1)} MB.`,
        413
      );
    }

    const prefix = eventPrefix(eventCode);
    const urls = await Promise.all(
      files.map(async (file, index) => {
        const key = `${prefix}${Date.now()}_${index}_${file.name}`;
        const post = await getUploadPost(key, file.type, file.size);
        return { key, url: post.url, fields: post.fields };
      })
    );

    return { urls, usage: { usedBytes, addedBytes, limitBytes } };
  }

  async getScreenshotUploadUrls({ files, eventCode }) {
    if (!Array.isArray(files) || !eventCode) {
      throw new InvalidRequestError("Files array and eventCode are required.");
    }

    const urls = await Promise.all(
      files.map(async (file, index) => {
        if (!file.name || !file.type) {
          throw new InvalidRequestError("Invalid file object in payload.");
        }

        const key = `screenshots/${Date.now()}_${index}_${file.name}`;
        const url = await getUploadPresignedUrl(key, file.type);

        return {
          key,
          url,
        };
      })
    );

    return { urls };
  }
}

export const photoManager = new PhotoManager();
export { PhotoManager };
