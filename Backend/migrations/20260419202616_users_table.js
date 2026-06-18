// 002_users.js
const { PUBLIC_SCHEMA } = require("../libs/dbConstants");
const { addDefaultColumns } = require("../utilities/MigrationUtilities");

exports.up = async function(knex) {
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

exports.down = async function(knex) {
};
