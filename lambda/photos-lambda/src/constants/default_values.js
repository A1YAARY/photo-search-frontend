import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: process.env.PORT || 5001,
  awsRegion: process.env.AWS_REGION || "ap-south-1",
  s3BucketName: process.env.S3_BUCKET_NAME || "eventpix-photos",
  jwtSecret: process.env.JWT_SECRET || "default_jwt_secret_dev",
  jwtExpiresIn: "7d",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",
  usersTable: process.env.USERS_TABLE || "Users",
  eventsTable: process.env.EVENTS_TABLE || "Events",
  photosTable: process.env.PHOTOS_TABLE || "Photos",
  faceEmbeddingsTable: process.env.FACE_EMBEDDINGS_TABLE || "FaceEmbeddings",
};
