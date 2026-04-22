import "dotenv/config";

/**
 * Knex configuration
 * Used by: knex CLI (migrations) and the app's db.js
 */

/** @type {import('knex').Knex.Config} */
const config = {
  client: "pg",
  connection: {
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }, // required for Neon
  },
  pool: { min: 0, max: 5 },
  migrations: {
    directory: "./migrations",
    extension: "js",
  },
};

export default config;