/** @param {import("knex").Knex} knex */
export async function up(knex) {
  await knex.raw("CREATE EXTENSION IF NOT EXISTS vector");
}

/** @param {import("knex").Knex} knex */
export async function down() {
  // Extensions are left installed; other databases objects may depend on them.
}
