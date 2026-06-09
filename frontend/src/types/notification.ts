export type NotificationType =
  | "OrderConfirmed"
  | "PaymentReceived"
  | "ShipmentUpdated"
  | "Delivered"
  | "ReviewRequest"
  | "PromotionAlert"
  | string;

export interface AccountNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: string;
  isRead: boolean;
  createdAt: string;
  readAt?: string | null;
}
