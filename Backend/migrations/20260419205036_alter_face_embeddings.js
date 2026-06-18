const { PUBLIC_SCHEMA } = require("../libs/dbConstants");

exports.up = async function(knex) {
  await knex.schema
    .withSchema(PUBLIC_SCHEMA)
    .alterTable('face_embeddings', (table) => {
      table.string('event_code'); 
      table.dropColumn('event_id');
    });
};

exports.down = async function(knex) {
  
};
