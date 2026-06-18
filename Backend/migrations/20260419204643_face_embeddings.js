// 005_media_embeddings.js
const { PUBLIC_SCHEMA } = require("../libs/dbConstants");
const { addDefaultColumns } = require("../utilities/MigrationUtilities");

exports.up = async function(knex) {
  await knex.schema.withSchema(PUBLIC_SCHEMA).createTable('face_embeddings', (table) => {
      table.increments('face_search_id').primary();

      // Event reference
      table.integer('event_id') .notNullable().references('event_id').inTable(`${PUBLIC_SCHEMA}.events`)
        .onDelete('CASCADE');

      // S3 file reference
      table.text('s3_key').notNullable();

      // Face index within image
      table.integer('face_index');

      // Embedding (core)
      table.specificType('embedding', 'vector(512)').notNullable();

      addDefaultColumns(table,knex)
      
    });

  // Vector index (CRITICAL)
  await knex.raw(`
    CREATE INDEX face_embeddings_embedding_idx
    ON ${PUBLIC_SCHEMA}.face_embeddings
    USING ivfflat (embedding vector_cosine_ops)
    WITH (lists = 100);
  `);

  // Filter by event fast
  await knex.raw(`
    CREATE INDEX face_embeddings_event_id_idx
    ON ${PUBLIC_SCHEMA}.face_embeddings(event_id);
  `);

  
};

exports.down = async function(knex) {
  
};
