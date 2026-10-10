import "dotenv/config";
import dynamoose from "dynamoose";
import { DynamoDB } from "@aws-sdk/client-dynamodb";
import { config } from "../../constants/default_values.js";

const ddb = new DynamoDB({
  region: config.awsRegion,
});

dynamoose.aws.ddb.set(ddb);

export default dynamoose;
