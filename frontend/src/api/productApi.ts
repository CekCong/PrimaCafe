import backend_api from "./axios";

export const getAllProducts = async () => {
  const res = await backend_api.get("/products");
  return res.data;
};

export const getProductById = async (id :number) => {
  const res = await backend_api.get(`/products/${id}`);
  return res.data;
};