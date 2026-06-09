import apiClient from "@/lib/api";
import type { Order } from "@/types/order";

export const orderService = {
  async getUserOrders() {
    const response = await apiClient.get<Order[]>("/v1/Order");
    return response.data;
  },

  async getOrderDetail(orderId: string) {
    const response = await apiClient.get<Order>(`/v1/Order/${orderId}`);
    return response.data;
  },

  async getOrderByCode(orderCode: string) {
    const response = await apiClient.get<Order>(`/orders/checkout/${encodeURIComponent(orderCode)}`);
    return response.data;
  },

  async cancelOrder(orderId: string) {
    const response = await apiClient.put<Order>(`/v1/Order/${orderId}/cancel`);
    return response.data;
  },
};
