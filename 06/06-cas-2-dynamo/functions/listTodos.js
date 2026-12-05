import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";

const db = DynamoDBDocumentClient.from(new DynamoDBClient());

const handler = async () => {
  const result = await db.send(new ScanCommand({ TableName: process.env.TABLE_NAME }));

  console.log("Found todos:", result.Items.length);

  return {
    statusCode: 200,
    body: JSON.stringify(result.Items),
  };
};

export { handler };
