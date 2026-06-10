import api from "./axios";

export type OrderItem = {
  productId: number;
  quantity: number;
};

export type OrderData = {
  items: OrderItem[];
  totalPrice?: number;
};

export const createOrder = async (orderData: OrderData) => {
  const response = await api.post("/orders", orderData);
  return response.data;
};

export const getOrders = async () => {
  const response = await api.get("/orders");
  return response.data;
};