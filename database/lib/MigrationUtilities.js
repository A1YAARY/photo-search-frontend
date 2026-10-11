import { TABLE_DEFAULTS } from "./dbConstants.js";

const C = TABLE_DEFAULTS.COLUMNS;

/** Audit/soft-delete columns shared by every table. */
export const addDefaultColumns = (table, knex) => {
  table.integer(C.CREATED_BY);
  table.integer(C.LAST_MODIFIED_BY);
  table.boolean(C.IS_DELETED).notNullable().defaultTo(false);
  table.boolean(C.IS_ACTIVE).notNullable().defaultTo(true);
  table.timestamp(C.CREATED_AT, { useTz: true }).notNullable().defaultTo(knex.fn.now());
  table.timestamp(C.UPDATED_AT, { useTz: true }).notNullable().defaultTo(knex.fn.now());
};
