// 002_users.js
import  { PUBLIC_SCHEMA } from "../libs/dbConstants.js";
import  { addDefaultColumns } from "../utilities/MigrationUtilities.js";

export async function up (knex) {
  await knex.schema
    .withSchema(PUBLIC_SCHEMA)
    .createTable('users', (table) => {
      table.increments('id').primary();
      table.text('email').notNullable().unique();
      table.text('password_hash').notNullable();
      table.boolean('email_verified').defaultTo(false);
      addDefaultColumns(table, knex);

    });
};

export   async function down (knex) {
};
