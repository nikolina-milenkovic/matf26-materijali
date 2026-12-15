import { logRequest, json } from "./http.js";

const handler = async (event) => {
  logRequest(event);

  return json(200, { message: "listProducts called, nothing read yet", products: [] });
};

export { handler };
