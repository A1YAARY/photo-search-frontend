import { AppError } from "./AppError.js";

export class ErrorHandler {
  static handle(err, res = null) {
    console.error(`[Error] ${err.name || "Error"}: ${err.message}`, err);

    const statusCode = err instanceof AppError ? err.statusCode : 500;
    const responsePayload = {
      detail: err.message || "An unexpected error occurred",
    };

    if (res) {
      return res.status(statusCode).json(responsePayload);
    }

    return {
      statusCode,
      headers: {
        "content-type": "application/json",
        "access-control-allow-origin": "*",
      },
      body: JSON.stringify(responsePayload),
    };
  }
}
