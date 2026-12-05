import { chargers } from "./chargers-data.js";
import { logRequest, json } from "./http.js";

const handler = async (event) => {
  logRequest(event);

  const id = event.pathParameters?.id;
  const charger = chargers.find((c) => c.id === id);

  if (!charger) {
    return json(404, { message: `Charger ${id} not found` });
  }

  return json(200, charger);
};

export { handler };
