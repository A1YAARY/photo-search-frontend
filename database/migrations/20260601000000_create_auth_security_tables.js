import { PUBLIC_SCHEMA, TABLES } from "../lib/dbConstants.js";

/** @param {import("knex").Knex} knex */
export async function up(knex) {
  // A fresh builder per statement: a reused knex schema builder replays earlier statements.
  const schema = () => knex.schema.withSchema(PUBLIC_SCHEMA);

  // One-time email codes for 2FA (login) and email verification (register).
  // Only an HMAC of the code is stored, never the code itself.
  await schema().createTable(TABLES.LOGIN_OTPS, (table) => {
    table.increments("id").primary();
    table.integer("user_id").notNullable().references("id").inTable(TABLES.USERS).onDelete("CASCADE");
    table.text("code_hash").notNullable();
    table.integer("attempts").notNullable().defaultTo(0);
    table.timestamp("expires_at", { useTz: true }).notNullable();
    table.timestamp("consumed_at", { useTz: true });
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.index(["user_id", "created_at"], "login_otps_user_created_idx");
  });

  // Failed password / OTP attempts, used to auto-block abusive IPs and lock out targeted emails.
  await schema().createTable(TABLES.AUTH_ATTEMPTS, (table) => {
    table.increments("id").primary();
    table.text("ip").notNullable();
    table.text("email");
    table.text("kind").notNullable(); // login | otp
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.index(["ip", "created_at"], "auth_attempts_ip_created_idx");
    table.index(["email", "created_at"], "auth_attempts_email_created_idx");
  });

  // blocked_until NULL = blocked permanently (manual blocks); otherwise a temporary auto-block.
  await schema().createTable(TABLES.BLOCKED_IPS, (table) => {
    table.text("ip").primary();
    table.text("reason");
    table.timestamp("blocked_until", { useTz: true });
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
}

/** @param {import("knex").Knex} knex */
export async function down(knex) {
  const schema = () => knex.schema.withSchema(PUBLIC_SCHEMA);
  await schema().dropTableIfExists(TABLES.BLOCKED_IPS);
  await schema().dropTableIfExists(TABLES.AUTH_ATTEMPTS);
  await schema().dropTableIfExists(TABLES.LOGIN_OTPS);
}
