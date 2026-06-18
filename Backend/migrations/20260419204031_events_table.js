
const { PUBLIC_SCHEMA } = require("../libs/dbConstants");
const { addDefaultColumns } = require("../utilities/MigrationUtilities");

exports.up = async function(knex) {
  await knex.schema
    .withSchema(PUBLIC_SCHEMA)
    .createTable('events', (table) => {
      table.increments('event_id').primary();

      table.text('name').notNullable();

      table.text('event_code').unique().notNullable();

      
      table.integer('bucket_image_count')
       addDefaultColumns(table, knex);
     
    });
};

exports.down = async function(knex) {
 
};
