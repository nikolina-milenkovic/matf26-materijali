import { GetCommand } from "@aws-sdk/lib-dynamodb";
import { db, TABLE_NAME } from "./db.js";
import { logRequest, json } from "./http.js";

const handler = async (event) => {
  logRequest(event);

  const { category, id } = event.pathParameters;

  const result = await db.send(new GetCommand({ TableName: TABLE_NAME, Key: { category, productId: id } }));

  if (!result.Item) {
    return json(404, { message: `Product ${id} not found in ${category}` });
  }

  return json(200, result.Item);
};

export { handler };
