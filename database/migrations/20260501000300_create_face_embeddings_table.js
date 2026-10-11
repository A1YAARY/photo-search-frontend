import { PUBLIC_SCHEMA, TABLES, EMBEDDING_DIMENSIONS } from "../lib/dbConstants.js";
import { addDefaultColumns } from "../lib/MigrationUtilities.js";

/** @param {import("knex").Knex} knex */
export async function up(knex) {
  await knex.schema.withSchema(PUBLIC_SCHEMA).createTable(TABLES.FACE_EMBEDDINGS, (table) => {
    table.bigIncrements("face_search_id").primary();

    // Same value the processor derives from the S3 key and the search sends.
    table.text("event_code").notNullable();

    table.text("s3_key").notNullable();
    // Position of the face within the image (0-based).
    table.integer("face_index").notNullable().defaultTo(0);
    table.specificType("embedding", `vector(${EMBEDDING_DIMENSIONS})`).notNullable();
    addDefaultColumns(table, knex);

    // SQS delivers at least once: re-processing an image must overwrite, not duplicate.
    table.unique(["s3_key", "face_index"], { indexName: "face_embeddings_s3_key_face_index_uq" });
    // Every search filters by event first.
    table.index(["event_code"], "face_embeddings_event_code_idx");
  });

  // Deliberately no ANN index (ivfflat/hnsw) yet. Searches are scoped to one event, and an
  // approximate index applied before the event_code filter can return too few rows. An exact
  // scan over a single event's faces is fast and always correct; add an HNSW index
  // (vector_cosine_ops) only once individual events reach ~100k faces.
}

/** @param {import("knex").Knex} knex */
export async function down(knex) {
  await knex.schema.withSchema(PUBLIC_SCHEMA).dropTableIfExists(TABLES.FACE_EMBEDDINGS);
}
