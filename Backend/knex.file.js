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
    ssl: false, 
  },
  pool: { min: 0, max: 5 },
  migrations: {
    directory: "./src/models/migrations",
    extension: "js",
  },
};

export default config;