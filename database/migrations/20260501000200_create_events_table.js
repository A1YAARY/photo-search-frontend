import { PUBLIC_SCHEMA, TABLES } from "../lib/dbConstants.js";
import { addDefaultColumns } from "../lib/MigrationUtilities.js";

/** @param {import("knex").Knex} knex */
export async function up(knex) {
  await knex.schema.withSchema(PUBLIC_SCHEMA).createTable(TABLES.EVENTS, (table) => {
    table.increments("event_id").primary();
    table.text("name").notNullable();
    table.text("event_code").notNullable().unique();
    table.integer("bucket_image_count").notNullable().defaultTo(0);
    addDefaultColumns(table, knex);

    // "my events" lookup
    table.index(["created_by"], "events_created_by_idx");
  });
}

/** @param {import("knex").Knex} knex */
export async function down(knex) {
  await knex.schema.withSchema(PUBLIC_SCHEMA).dropTableIfExists(TABLES.EVENTS);
}
