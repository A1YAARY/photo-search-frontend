import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: process.env.PORT || 5001,
  awsRegion: process.env.AWS_REGION || "ap-south-1",
  s3BucketName: process.env.S3_BUCKET_NAME || "eventpix-photos",
  // No fallback: a guessable default would let anyone forge sessions if the env var is missing.
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: "7d",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",
  databaseUrl: process.env.DATABASE_URL,
  // Events older than this (events.created_at) are hidden from every API.
  eventRetentionDays: Number(process.env.EVENT_RETENTION_DAYS || 15),
};
