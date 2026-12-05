import { randomUUID } from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

const db = DynamoDBDocumentClient.from(new DynamoDBClient());

const handler = async (event) => {
  console.log("Body:", event.body);

  const { title } = JSON.parse(event.body);
  const todo = { id: randomUUID(), title, done: false };

  await db.send(new PutCommand({ TableName: process.env.TABLE_NAME, Item: todo }));

  return {
    statusCode: 201,
    body: JSON.stringify(todo),
  };
};

export { handler };
