import { authManager } from "./src/businesslogic/managers/AuthManager.js";
import { ErrorHandler } from "./src/errorhandlers/ErrorHandler.js";
import { createToken, verifySessionToken, tokenFromEvent, sessionCookie, COOKIE_NAME } from "./src/jwt.js";

function buildResponse(statusCode, body, cookies = []) {
  const response = {
    statusCode,
    headers: {
      "content-type": "application/json",
      "access-control-allow-origin": "*",
      "access-control-allow-credentials": "true",
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  };

  // HTTP API (payload v2) wants cookies as an array, not a set-cookie header.
  if (cookies.length > 0) response.cookies = cookies;
  return response;
}

// Only API Gateway's own view of the caller is trusted; X-Forwarded-For is client-controlled.
const clientIp = (event) =>
  event.requestContext?.http?.sourceIp || event.requestContext?.identity?.sourceIp || "unknown";

/** A completed login/registration: issue the real session. */
function sessionResponse(statusCode, user) {
  const token = createToken(user);
  return buildResponse(statusCode, { ...user, token }, [sessionCookie(token)]);
}

export const handler = async (event) => {
  try {
    if ((event.httpMethod || event.requestContext?.http?.method) === "OPTIONS") {
      return { statusCode: 204, headers: {}, body: "" };
    }

    const httpMethod = event.httpMethod || event.requestContext?.http?.method;
    const path = event.path || event.requestContext?.http?.path;
    const body = event.body ? (typeof event.body === "string" ? JSON.parse(event.body) : event.body) : {};
    const ip = clientIp(event);

    if (path.endsWith("/register") && httpMethod === "POST") {
      return buildResponse(202, await authManager.register(body));
    }

    if (path.endsWith("/login") && httpMethod === "POST") {
      return buildResponse(200, await authManager.login(body, ip));
    }

    if (path.endsWith("/verify-otp") && httpMethod === "POST") {
      return sessionResponse(200, await authManager.verifyOtp(body, ip));
    }

    if (path.endsWith("/resend-otp") && httpMethod === "POST") {
      return buildResponse(200, await authManager.resendOtp(body, ip));
    }

    if (path.endsWith("/logout") && httpMethod === "POST") {
      const cookieStr = `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0`;
      return buildResponse(200, { message: "Logged out" }, [cookieStr]);
    }

    if (path.endsWith("/me") && httpMethod === "GET") {
      const token = tokenFromEvent(event);
      const claims = token ? verifySessionToken(token) : null;
      if (!claims) {
        return buildResponse(401, { detail: "Unauthorized" });
      }
      const user = await authManager.getUserById(claims.sub);
      return buildResponse(200, user);
    }

    return buildResponse(404, { detail: "Endpoint not found" });
  } catch (err) {
    return ErrorHandler.handle(err);
  }
};
