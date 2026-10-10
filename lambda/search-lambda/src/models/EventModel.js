import dynamoose from "./config/dynamoose.js";
import { config } from "../constants/default_values.js";

const eventSchema = new dynamoose.Schema(
  {
    event_code: {
      type: String,
      hashKey: true,
      required: true,
    },
    event_id: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    created_by: {
      type: String,
      required: true,
      index: {
        name: "CreatedByIndex",
        type: "global",
      },
    },
    bucket_image_count: {
      type: Number,
      default: 0,
    },
    is_active: {
      type: Boolean,
      default: true,
    },
    is_deleted: {
      type: Boolean,
      default: false,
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
  config.eventsTable,
  eventSchema,
  {
    create: false,
    waitForActive: false,
  }
);
