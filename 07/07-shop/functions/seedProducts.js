import { products } from "./products-data.js";

const handler = async () => {
  console.log("seedProducts called, nothing written yet. Products in the file:", products.length);

  return { seeded: 0 };
};

export { handler };
