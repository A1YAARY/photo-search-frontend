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

  // Email 2FA via SMTP (for Gmail, use an App Password, never the account password).
  smtpHost: process.env.SMTP_HOST,
  smtpPort: Number(process.env.SMTP_PORT || 465),
  smtpSecure: process.env.SMTP_SECURE !== "false",
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
  emailFrom: process.env.EMAIL_FROM || process.env.SMTP_USER,
  // Local dev only: log the code instead of sending an email.
  otpDevLog: process.env.OTP_DEV_LOG === "true",
  otpTtlMinutes: Number(process.env.OTP_TTL_MINUTES || 10),
  otpMaxAttempts: Number(process.env.OTP_MAX_ATTEMPTS || 5),
  otpResendCooldownSeconds: Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 60),

  // IP blocking: an IP with this many failures inside the window is blocked for blockMinutes.
  ipFailureLimit: Number(process.env.IP_FAILURE_LIMIT || 10),
  ipFailureWindowMinutes: Number(process.env.IP_FAILURE_WINDOW_MINUTES || 15),
  ipBlockMinutes: Number(process.env.IP_BLOCK_MINUTES || 60),
  // Per-email lockout, so a botnet rotating IPs still can't brute-force one account.
  emailFailureLimit: Number(process.env.EMAIL_FAILURE_LIMIT || 5),
};
