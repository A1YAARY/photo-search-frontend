export const PUBLIC_SCHEMA = "public";

export const TABLES = {
  USERS: "users",
  EVENTS: "events",
  FACE_EMBEDDINGS: "face_embeddings",
};

// Dimension of the InsightFace buffalo_l (w600k_r50) recognition embedding.
export const EMBEDDING_DIMENSIONS = 512;

export const TABLE_DEFAULTS = {
  COLUMNS: {
    CREATED_BY: "created_by",
    LAST_MODIFIED_BY: "last_modified_by",
    IS_DELETED: "is_deleted",
    IS_ACTIVE: "is_active",
    CREATED_AT: "created_at",
    UPDATED_AT: "updated_at",
  },
};
