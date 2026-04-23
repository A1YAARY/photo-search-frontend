import "dotenv/config";

function require_env(key) {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required environment variable: ${key}`);
  return val;
}

export const config = {
  port: parseInt(process.env.PORT || "8000", 10),
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",

  databaseUrl: require_env("DATABASE_URL"),

  jwt: {
    secret: require_env("JWT_SECRET"),
    expireDays: parseInt(process.env.JWT_EXPIRE_DAYS || "7", 10),
  },

  aws: {
    accessKeyId: require_env("AWS_ACCESS_KEY_ID"),
    secretAccessKey: require_env("AWS_SECRET_ACCESS_KEY"),
    region: process.env.AWS_REGION || "ap-south-1",
    bucketName: require_env("S3_BUCKET_NAME"),
  },
};
