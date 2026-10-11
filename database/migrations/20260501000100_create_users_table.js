import { PUBLIC_SCHEMA, TABLES } from "../lib/dbConstants.js";
import { addDefaultColumns } from "../lib/MigrationUtilities.js";

/** @param {import("knex").Knex} knex */
export async function up(knex) {
  await knex.schema.withSchema(PUBLIC_SCHEMA).createTable(TABLES.USERS, (table) => {
    table.increments("id").primary();
    table.text("email").notNullable().unique();
    // Null for accounts created through Google sign-in.
    table.text("password_hash");
    table.boolean("email_verified").notNullable().defaultTo(false);
    table.text("first_name");
    table.text("last_name");
    table.text("phone");
    table.text("profile_photo_key");
    table.text("google_id").unique();
    table.text("auth_type").notNullable().defaultTo("email");
    addDefaultColumns(table, knex);
  });
}

/** @param {import("knex").Knex} knex */
export async function down(knex) {
  await knex.schema.withSchema(PUBLIC_SCHEMA).dropTableIfExists(TABLES.USERS);
}
