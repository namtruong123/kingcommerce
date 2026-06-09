export type PaymentStatus = "Pending" | "Paid" | "Failed" | "Refunded" | string;
export type OrderStatus = "Pending" | "Confirmed" | "Paid" | "Processing" | "Shipping" | "Completed" | "Cancelled" | "Refunded" | string;
export type TrackingStatus = "Pending" | "InTransit" | "OutForDelivery" | "Delivered" | "Failed" | "Shipping" | string;

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  productCode?: string;
  productThumbnail?: string;
  productVariantId?: string | null;
  productVariantName?: string | null;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  orderCode: string;
  userId?: string | null;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  shippingAddress?: string;
  paymentMethod?: string;
  shippingMethod?: string;
  subTotal: number;
  shippingFee: number;
  discountAmount: number;
  totalAmount: number;
  status: OrderStatus | number;
  paymentStatus: PaymentStatus | number;
  createdAt: string;
  updatedAt?: string | null;
  items: OrderItem[];
}

export interface TrackingEvent {
  id: string;
  eventTime: string;
  status: string;
  location: string;
  description: string;
}

export interface OrderTracking {
  id?: string;
  orderId: string;
  orderCode: string;
  trackingNumber?: string;
  carrier?: string;
  carrierUrl?: string;
  status: TrackingStatus;
  currentLocation?: string;
  shippedDate?: string | null;
  deliveredDate?: string | null;
  estimatedDeliveryDate?: string | null;
  events: TrackingEvent[];
}
