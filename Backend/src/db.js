import knex from "knex";
import { config } from "./config.js";

export const db = knex({
  client: "pg",
  connection: {
    connectionString: config.databaseUrl,
    ssl: { rejectUnauthorized: false }, // required for Neon
  },
  pool: { min: 0, max: 5 },
});

export async function initDb() {
  // Tables already exist — just verify the connection
  await db.raw("SELECT 1");
  console.log("✅ Database connected");
}