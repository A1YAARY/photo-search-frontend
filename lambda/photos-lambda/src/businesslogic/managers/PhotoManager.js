import { getUploadPresignedUrl } from "../../s3.js";
import { InvalidRequestError } from "../../errorhandlers/InvalidRequestError.js";

class PhotoManager {
  async getUploadUrls({ files, eventCode, userEmail }) {
    if (!Array.isArray(files) || !eventCode) {
      throw new InvalidRequestError("Files array and eventCode are required.");
    }

    const urls = await Promise.all(
      files.map(async (file, index) => {
        if (!file.name || !file.type) {
          throw new InvalidRequestError("Invalid file object in payload.");
        }

        const key = `events/photosearch-m-${userEmail}-${eventCode}/${Date.now()}_${index}_${file.name}`;
        const url = await getUploadPresignedUrl(key, file.type);

        return {
          key,
          url,
        };
      })
    );

    return { urls };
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
