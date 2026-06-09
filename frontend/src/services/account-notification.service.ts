import apiClient from "@/lib/api";
import type { AccountNotification } from "@/types/notification";

export const accountNotificationService = {
  async getNotifications(unreadOnly = false) {
    const response = await apiClient.get<AccountNotification[]>("/notifications", {
      params: { unreadOnly },
    });
    return response.data;
  },

  async markAsRead(id: string) {
    await apiClient.put(`/notifications/${id}/read`);
  },

  async markAllAsRead() {
    await apiClient.put("/notifications/read-all");
  },

  async deleteNotification(id: string) {
    await apiClient.delete(`/notifications/${id}`);
  },
};
