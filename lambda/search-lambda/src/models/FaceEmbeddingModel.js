import dynamoose from "./config/dynamoose.js";
import { config } from "../constants/default_values.js";

const faceEmbeddingSchema = new dynamoose.Schema(
  {
    face_search_id: {
      type: String,
      hashKey: true,
      required: true,
    },
    event_code: {
      type: String,
      required: true,
      index: {
        name: "EventCodeEmbeddingsIndex",
        type: "global",
      },
    },
    s3_key: {
      type: String,
      required: true,
    },
    embedding: {
      type: Array,
      schema: [Number],
    },
    is_active: {
      type: Boolean,
      default: true,
    },
    created_at: {
      type: String,
      default: () => new Date().toISOString(),
    },
  },
  {
    saveUnknown: true,
    timestamps: false,
  }
);

export default dynamoose.model(
  config.faceEmbeddingsTable,
  faceEmbeddingSchema,
  {
    create: false,
    waitForActive: false,
  }
);
