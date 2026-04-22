import { neon } from "@neondatabase/serverless";
import { config } from "./config.js";

// Single shared SQL client (Neon's serverless driver handles pooling internally)
export const sql = neon(config.databaseUrl);

/**
 * Run all CREATE TABLE IF NOT EXISTS statements on startup.
 * Safe to call every time — fully idempotent.
 */
export async function initDb() {
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT        PRIMARY KEY,
      email         TEXT        UNIQUE NOT NULL,
      hashed_password TEXT,
      first_name    TEXT        NOT NULL DEFAULT '',
      last_name     TEXT        NOT NULL DEFAULT '',
      phone         TEXT,
      profile_photo_key TEXT,
      auth_type     TEXT        NOT NULL DEFAULT 'email',
      google_id     TEXT        UNIQUE,
      is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  // Keep updated_at fresh automatically
  await sql`
    CREATE OR REPLACE FUNCTION set_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
    $$ LANGUAGE plpgsql
  `;

  await sql`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_trigger WHERE tgname = 'users_updated_at'
      ) THEN
        CREATE TRIGGER users_updated_at
        BEFORE UPDATE ON users
        FOR EACH ROW EXECUTE FUNCTION set_updated_at();
      END IF;
    END $$
  `;

  console.log("✅ Database ready");
}
