import { randomUUID } from "node:crypto";
import { logRequest, json } from "./http.js";

const handler = async (event) => {
  logRequest(event);

  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body ?? "", "base64").toString("utf8")
    : event.body;

  let input;
  try {
    input = JSON.parse(rawBody ?? "");
  } catch {
    return json(400, { message: "Body must be valid JSON" });
  }

  if (!input.name || !input.city) {
    return json(400, { message: "Fields 'name' and 'city' are required" });
  }

  const charger = {
    id: randomUUID(),
    name: input.name,
    city: input.city,
    powerKw: input.powerKw ?? 22,
    status: "available",
  };

  return json(201, charger);
};

export { handler };
