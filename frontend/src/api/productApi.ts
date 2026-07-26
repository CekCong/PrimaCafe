import backend_api from "./axios";

export type Product = {
  id: number;
  name: string;
  description: string;
  price: number;
  image_url: string;
  availability: boolean;
  category: string;
};

export const getAllProducts = async (): Promise<Product[]> => {
  const res = await backend_api.get<Product[]>("/products");
  return res.data;
};

export const getProductById = async (id: number): Promise<Product> => {
  const res = await backend_api.get<Product>(`/products/${id}`);
  return res.data;
};

export const updateProductAvailability = async (
  id: number,
  availability: boolean,
): Promise<Product> => {
  const res = await backend_api.patch<{ product: Product }>(
    `/products/${id}/availability`,
    { availability },
  );
  return res.data.product;
};
