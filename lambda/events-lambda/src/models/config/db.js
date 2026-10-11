import knex from "knex";
import { config } from "../../constants/default_values.js";

// One connection per Lambda container, reused across invocations. Point DATABASE_URL at
// Neon's pooled (-pooler) endpoint so many concurrent containers don't exhaust connections.
export const db = knex({
  client: "pg",
  connection: {
    connectionString: config.databaseUrl,
    // DB_SSL=false only for a local Postgres; Neon requires TLS.
    ssl: process.env.DB_SSL === "false" ? false : { rejectUnauthorized: true },
  },
  pool: { min: 0, max: 1 },
});
