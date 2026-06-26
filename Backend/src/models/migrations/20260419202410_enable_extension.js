import { PUBLIC_SCHEMA } from "../libs/dbConstants.js";
import  { addDefaultColumns } from "../utilities/MigrationUtilities.js";

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function up (knex) {
  await knex.raw(`CREATE EXTENSION IF NOT EXISTS vector`);
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function down (knex) {
  
};
