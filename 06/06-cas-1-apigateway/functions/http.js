const logRequest = (event) => {
  console.log("Request:", event.requestContext?.http?.method, event.rawPath);
  console.log("Query params:", event.queryStringParameters ?? {});
  console.log("Path params:", event.pathParameters ?? {});
  console.log("Body:", event.body ?? null);
};

const json = (statusCode, data) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});

export { logRequest, json };
