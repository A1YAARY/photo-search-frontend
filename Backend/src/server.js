import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { config } from "./config.js";
import { initDb } from "./db.js";
import { authRouter } from "./routes/auth.js";
import { eventsRouter } from "./routes/events.js";
import { searchRouter } from "./routes/search.js";
import { photosRouter } from "./routes/photos.js";

const app = express();

// ── Middleware ─────────────────────────────────────────────────────────────────

app.use(
  cors({
    origin: [
      "http://localhost:3000",
      config.frontendUrl,
    ],
    credentials: true, // required for cookies
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "10mb" })); // 10 MB to handle base64 profile photos
app.use(cookieParser());

// ── Routes ────────────────────────────────────────────────────────────────────

app.use("/api/auth", authRouter);
app.use("/api/events", eventsRouter);
app.use("/api/search", searchRouter);
app.use("/api/photos", photosRouter);

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

// 404 catch-all
app.use((_req, res) => res.status(404).json({ detail: "Not found" }));

// Global error handler
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ detail: "Internal server error" });
});

// ── Start ─────────────────────────────────────────────────────────────────────

async function start() {
  await initDb();
  app.listen(config.port, () => {
    console.log(`🚀 FaceFind API running on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
