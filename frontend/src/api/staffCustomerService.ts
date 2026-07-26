import api from "./axios";

export type StaffCustomer = {
  id: number;
  phone: string | number;
  name: string;
  balance: number;
  points: number;
  membership_tier: string;
  created_at: string;
};

export type StaffCustomerUpdate = Pick<
  StaffCustomer,
  "phone" | "name" | "membership_tier"
>;

export const getCustomerByPhone = async (
  phone: string,
): Promise<StaffCustomer> => {
  const response = await api.get<{ customer: StaffCustomer }>(
    `/staff/customers/${phone}`,
  );
  return response.data.customer;
};

export const updateStaffCustomer = async (
  memberId: number,
  customer: StaffCustomerUpdate,
): Promise<StaffCustomer> => {
  const response = await api.patch<{ customer: StaffCustomer }>(
    `/staff/customers/${memberId}`,
    customer,
  );
  return response.data.customer;
};

export const deductCustomerPoints = async (
  memberId: number,
  amount: number,
): Promise<StaffCustomer> => {
  const response = await api.post<{ customer: StaffCustomer }>(
    `/staff/customers/${memberId}/deduct-points`,
    { amount },
  );
  return response.data.customer;
};

export const topUpCustomerCash = async (
  memberId: number,
  amount: number,
): Promise<StaffCustomer> => {
  const response = await api.post<{ customer: StaffCustomer }>(
    `/staff/customers/${memberId}/top-up-cash`,
    { amount },
  );
  return response.data.customer;
};
