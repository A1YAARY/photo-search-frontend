export const PUBLIC_SCHEMA = "public";

export const FIELD_TYPE = {
    STRING: "string",
    INTEGER: "integer",
    BIGINT: "bigint",
    DOUBLE: "double",
    BOOLEAN: "boolean",
    ENUM: "enum",
    JSONB: "jsonb",
    DATE: "date",
    DATETIME: "date-time"
}

export const COMMON_FIELDS = {
    COLUMNS: {
        NAME: {
            KEY: "name",
            TYPE: FIELD_TYPE.STRING
        },
        DISPLAY_NAME: {
            KEY: "display_name",
            TYPE: FIELD_TYPE.STRING
        },
        UNIQUE_NAME: {
            KEY: "unique_name",
            TYPE: FIELD_TYPE.STRING
        }
    }
};

export const TABLE_DEFAULTS = {
    COLUMNS: {
        CREATED_BY: {
            KEY: "created_by",
            TYPE: FIELD_TYPE.INTEGER
        },
        LAST_MODIFIED_BY: {
            KEY: "last_modified_by",
            TYPE: FIELD_TYPE.INTEGER
        },
        IS_DELETED: {
            KEY: "is_deleted",
            TYPE: FIELD_TYPE.BOOLEAN
        },
        CREATED_AT: {
            KEY: "created_at",
            TYPE: FIELD_TYPE.DATETIME
        },
        UPDATED_AT: {
            KEY: "updated_at",
            TYPE: FIELD_TYPE.DATETIME
        },
        IS_ACTIVE: {
            KEY: "is_active",
            TYPE: FIELD_TYPE.BOOLEAN,
        },
    }
};



