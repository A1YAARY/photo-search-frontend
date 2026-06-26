import { PUBLIC_SCHEMA }  from "../libs/dbConstants.js";

export async function up (knex) {
  await knex.schema
    .withSchema(PUBLIC_SCHEMA)
    .alterTable('face_embeddings', (table) => {
      table.string('event_code'); 
      table.dropColumn('event_id');
    });
};

export async function down(knex) {
  
};
