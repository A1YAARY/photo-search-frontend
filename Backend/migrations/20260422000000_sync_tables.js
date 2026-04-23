/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function up(knex) {
  // 1. Ensure extensions exist (needed for embeddings and UUIDs if used elsewhere)
  await knex.raw('CREATE EXTENSION IF NOT EXISTS "vector"');

  // 2. Add missing columns to 'users' table
  // These are required by the Eventpix app logic (Register/Login/Google Auth)
  await knex.schema.alterTable("users", (table) => {
    table.string("first_name").nullable();
    table.string("last_name").nullable();
    table.string("phone").nullable();
    table.string("profile_photo_key").nullable();
    table.string("google_id").unique().nullable();
    table.string("auth_type").notNullable().defaultTo("email");
  });

  // Note: We assume 'events' and 'face_embeddings' already have the columns 
  // you listed (event_id, name, event_code, etc. and face_search_id, s3_key, embedding, etc.)
  // and the default columns (created_by, is_deleted, etc.) are already present.
}

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function down(knex) {
  await knex.schema.alterTable("users", (table) => {
    table.dropColumn("first_name");
    table.dropColumn("last_name");
    table.dropColumn("phone");
    table.dropColumn("profile_photo_key");
    table.dropColumn("google_id");
    table.dropColumn("auth_type");
  });
}
