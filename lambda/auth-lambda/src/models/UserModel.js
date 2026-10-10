import dynamoose from "./config/dynamoose.js";
import { config } from "../constants/default_values.js";

const userSchema = new dynamoose.Schema(
  {
    id: {
      type: String,
      hashKey: true,
      required: true,
    },
    email: {
      type: String,
      required: true,
      index: {
        name: "EmailIndex",
        type: "global",
      },
    },
    password_hash: {
      type: String,
      required: true,
    },
    name: String,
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
  config.usersTable,
  userSchema,
  {
    create: false,
    waitForActive: false,
  }
);
