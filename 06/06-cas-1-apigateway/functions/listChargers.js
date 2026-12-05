import { chargers } from "./chargers-data.js";
import { logRequest, json } from "./http.js";

const handler = async (event) => {
  logRequest(event);

  const city = event.queryStringParameters?.city;

  const result = city
    ? chargers.filter((charger) => charger.city.toLowerCase() === city.toLowerCase())
    : chargers;

  return json(200, { count: result.length, chargers: result });
};

export { handler };
