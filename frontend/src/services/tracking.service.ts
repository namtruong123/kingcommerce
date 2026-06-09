import apiClient from "@/lib/api";
import type { OrderTracking } from "@/types/order";

export interface UpdateTrackingDto {
  trackingNumber?: string;
  carrier?: string;
  carrierUrl?: string;
  status?: string;
  currentLocation?: string;
  shippedDate?: string | null;
  deliveredDate?: string | null;
  estimatedDeliveryDate?: string | null;
}

export const trackingService = {
  async getOrderTracking(orderId: string) {
    const response = await apiClient.get<OrderTracking>(`/orders/${orderId}/tracking`);
    return response.data;
  },

  async updateTracking(orderId: string, data: UpdateTrackingDto) {
    const response = await apiClient.post<OrderTracking>(`/orders/${orderId}/tracking`, data);
    return response.data;
  },
};
