import "dotenv/config";

/**
 * Knex configuration, used by the knex CLI (`npm run migrate`).
 *
 * DATABASE_URL is the Neon connection string. Use the direct (non-pooled)
 * endpoint for migrations; the pooled one is for the Lambdas.
 */

/** @type {import('knex').Knex.Config} */
const config = {
  client: "pg",
  connection: {
    connectionString: process.env.DATABASE_URL,
    // Neon only accepts TLS connections. Set DB_SSL=false for a local Postgres.
    ssl: process.env.DB_SSL === "false" ? false : { rejectUnauthorized: true },
  },
  pool: { min: 0, max: 2 },
  migrations: {
    directory: "./migrations",
    extension: "js",
  },
};

export default config;
