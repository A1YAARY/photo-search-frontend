import { authManager } from "./src/businesslogic/managers/AuthManager.js";
import { ErrorHandler } from "./src/errorhandlers/ErrorHandler.js";
import { createToken, COOKIE_NAME } from "./src/jwt.js";

function buildResponse(statusCode, body, cookies = []) {
  const headers = {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
    "access-control-allow-credentials": "true",
  };

  if (cookies.length > 0) {
    headers["set-cookie"] = cookies.join("; ");
  }

  return {
    statusCode,
    headers,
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
    const body = event.body ? (typeof event.body === "string" ? JSON.parse(event.body) : event.body) : {};

    if (path.endsWith("/register") && httpMethod === "POST") {
      const user = await authManager.register(body);
      const token = createToken(user.id);
      const cookieStr = `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax`;
      return buildResponse(201, user, [cookieStr]);
    }

    if (path.endsWith("/login") && httpMethod === "POST") {
      const user = await authManager.login(body);
      const token = createToken(user.id);
      const cookieStr = `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax`;
      return buildResponse(200, user, [cookieStr]);
    }

    if (path.endsWith("/logout") && httpMethod === "POST") {
      const cookieStr = `${COOKIE_NAME}=; Path=/; HttpOnly; Max-Age=0`;
      return buildResponse(200, { message: "Logged out" }, [cookieStr]);
    }

    if (path.endsWith("/me") && httpMethod === "GET") {
      const userId = event.requestContext?.authorizer?.claims?.sub || event.headers?.["x-user-id"];
      if (!userId) {
        return buildResponse(401, { detail: "Unauthorized" });
      }
      const user = await authManager.getUserById(userId);
      return buildResponse(200, user);
    }

    return buildResponse(404, { detail: "Endpoint not found" });
  } catch (err) {
    return ErrorHandler.handle(err);
  }
};
