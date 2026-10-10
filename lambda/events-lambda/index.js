import { eventManager } from "./src/businesslogic/managers/EventManager.js";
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

    const httpMethod = event.httpMethod || event.requestContext?.http?.method;
    const path = event.path || event.requestContext?.http?.path;
    const pathParameters = event.pathParameters || {};
    const body = event.body ? (typeof event.body === "string" ? JSON.parse(event.body) : event.body) : {};
    const userId = event.requestContext?.authorizer?.claims?.sub || event.headers?.["x-user-id"];

    if (pathParameters.proxy && httpMethod === "GET") {
      const eventData = await eventManager.getEventByCode(pathParameters.proxy);
      return buildResponse(200, eventData);
    }

    if (httpMethod === "GET") {
      if (!userId) return buildResponse(401, { detail: "Unauthorized" });
      const eventsList = await eventManager.getUserEvents(userId);
      return buildResponse(200, eventsList);
    }

    if (httpMethod === "POST") {
      if (!userId) return buildResponse(401, { detail: "Unauthorized" });
      const created = await eventManager.createEvent({ ...body, userId });
      return buildResponse(201, created);
    }

    return buildResponse(404, { detail: "Endpoint not found" });
  } catch (err) {
    return ErrorHandler.handle(err);
  }
};
