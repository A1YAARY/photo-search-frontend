import { searchManager } from "./src/businesslogic/managers/SearchManager.js";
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
    const body = event.body ? (typeof event.body === "string" ? JSON.parse(event.body) : event.body) : {};
    const results = await searchManager.searchFace(body);
    return buildResponse(200, results);
  } catch (err) {
    return ErrorHandler.handle(err);
  }
};
