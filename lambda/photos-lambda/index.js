import { photoManager } from "./src/businesslogic/managers/PhotoManager.js";
import { ErrorHandler } from "./src/errorhandlers/ErrorHandler.js";

function buildResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "content-type": "application/json",
      "access-control-allow-origin": "*",
      "access-control-allow-credentials": "true",
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  };
}

export const handler = async (event) => {
  try {
    if ((event.httpMethod || event.requestContext?.http?.method) === "OPTIONS") {
      return { statusCode: 204, headers: {}, body: "" };
    }

    const path = event.path || event.requestContext?.http?.path;
    const body = event.body ? (typeof event.body === "string" ? JSON.parse(event.body) : event.body) : {};
    const userEmail = event.requestContext?.authorizer?.claims?.email || event.headers?.["x-user-email"];

    if (path.endsWith("/get-upload-urls")) {
      if (!userEmail) return buildResponse(401, { detail: "Unauthorized" });
      const result = await photoManager.getUploadUrls({ ...body, userEmail });
      return buildResponse(200, result);
    }

    if (path.endsWith("/usage")) {
      if (!userEmail) return buildResponse(401, { detail: "Unauthorized" });
      const result = await photoManager.getUsage({ ...body, userEmail });
      return buildResponse(200, result);
    }

    if (path.endsWith("/list")) {
      if (!userEmail) return buildResponse(401, { detail: "Unauthorized" });
      const result = await photoManager.listPhotos(body);
      return buildResponse(200, result);
    }

    if (path.endsWith("/get-screenshots")) {
      const result = await photoManager.getScreenshotUploadUrls(body);
      return buildResponse(200, result);
    }

    return buildResponse(404, { detail: "Endpoint not found" });
  } catch (err) {
    return ErrorHandler.handle(err);
  }
};
