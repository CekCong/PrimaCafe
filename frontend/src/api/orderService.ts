import api from "./axios";

export type OrderItem = {
  product_id: number;
  name: string;
  quantity: number;
  price: number;
};

export type Order = {
  order_id: number;
  status: string;
  total: number;
  created_at: string;
  items: OrderItem[];
};

export type OrderSummary = Pick<Order, "order_id" | "status" | "total" | "items">;

export type StaffOrder = Order & {
  member_id: number;
  member_name: string;
  member_phone: string | number;
  member_balance: number;
  payment_method: "cash" | "credit" | null;
  cash_received: number | null;
  change: number | null;
};

export type OrderScope = "today" | "all";
export type StaffOrderStatus = "Pending" | "Paid" | "Served";

export const getOrderHistory = async (memberId: number): Promise<Order[]> => {
  const response = await api.get<Order[]>(`/orders/member/${memberId}`);
  return response.data;
};

export const getStaffOrders = async (
  scope: OrderScope,
): Promise<StaffOrder[]> => {
  const response = await api.get<StaffOrder[]>("/orders/staff", {
    params: { scope },
  });
  return response.data;
};

export const updateOrderStatus = async (
  orderId: number,
  status: Exclude<StaffOrderStatus, "Paid">,
): Promise<{
  order: { order_id: number; status: StaffOrderStatus };
  pointsAdded: number;
}> => {
  const response = await api.patch<{
    order: { order_id: number; status: StaffOrderStatus };
    points_added: number;
  }>(`/orders/${orderId}/status`, { status });

  return {
    order: response.data.order,
    pointsAdded: Number(response.data.points_added),
  };
};

export type OrderPaymentMethod = "cash" | "credit";

export type OrderPaymentResult = {
  order: {
    order_id: number;
    status: StaffOrderStatus;
    payment_method: OrderPaymentMethod;
    cash_received: number | null;
    change: number | null;
  };
  paymentMethod: OrderPaymentMethod;
  cashReceived: number | null;
  change: number | null;
  pointsAdded: number;
  remainingBalance: number;
};

export const payForOrder = async (
  orderId: number,
  paymentMethod: OrderPaymentMethod,
  cashReceived?: number,
): Promise<OrderPaymentResult> => {
  const response = await api.post<{
    order: {
      order_id: number;
      status: StaffOrderStatus;
      payment_method: OrderPaymentMethod;
      cash_received: number | null;
      change: number | null;
    };
    payment_method: OrderPaymentMethod;
    cash_received: number | null;
    change: number | null;
    points_added: number;
    remaining_balance: number;
  }>(`/orders/${orderId}/pay`, {
    payment_method: paymentMethod,
    cash_received: cashReceived,
  });

  return {
    order: response.data.order,
    paymentMethod: response.data.payment_method,
    cashReceived: response.data.cash_received,
    change: response.data.change,
    pointsAdded: Number(response.data.points_added),
    remainingBalance: Number(response.data.remaining_balance),
  };
};
