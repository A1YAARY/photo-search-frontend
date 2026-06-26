
import  { PUBLIC_SCHEMA } from "../libs/dbConstants";
import  { addDefaultColumns } from "../utilities/MigrationUtilities";

export  async function up (knex) {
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

export async function down (knex) {
 
};
