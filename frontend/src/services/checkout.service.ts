import apiClient from "@/lib/api";
import type { CartItem } from "@/stores/cart.store";

export interface CheckoutCustomerPayload {
  firstName: string;
  lastName: string;
  companyName: string;
  phone: string;
  email: string;
  country: string;
  province: string;
  district: string;
  ward: string;
  address: string;
  addressNote: string;
  shippingMethod: string;
  paymentMethod: string;
  needInvoice: boolean;
  invoiceCompanyName: string;
  taxCode: string;
  invoiceAddress: string;
  invoiceEmail: string;
  note: string;
}

export interface CheckoutOrderPayload {
  customer: CheckoutCustomerPayload;
  items: Array<{
    productId: string;
    productVariantId?: string | null;
    quantity: number;
  }>;
  shippingFee: number;
  voucherCode?: string | null;
  source?: "web" | "chat" | "chat_ai" | "landing_page" | "product_page";
  intent?: "checkout" | "buy_now" | "quote" | "ai_suggestion" | "chat_checkout";
  checkoutSessionId?: string;
}

export interface CheckoutOrderResponse {
  id: string;
  orderCode: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  shippingAddress?: string;
  items?: Array<{
    id: string;
    productId: string;
    productName: string;
    productCode?: string;
    productThumbnail: string;
    productVariantName?: string | null;
    quantity: number;
    price: number;
    totalPrice?: number;
  }>;
  subTotal?: number;
  shippingFee?: number;
  discountAmount?: number;
  totalAmount: number;
  status: number | string;
  paymentStatus: number | string;
  createdAt?: string;
}

export interface VoucherValidationResponse {
  isValid: boolean;
  code: string;
  discountAmount: number;
  message: string;
}

export interface CheckoutValidationResponse {
  isValid: boolean;
  subTotal: number;
  shippingFee: number;
  discountAmount: number;
  totalAmount: number;
  message: string;
  warnings: string[];
  items: Array<{
    productId: string;
    productVariantId?: string | null;
    productName: string;
    productCode: string;
    requestedQuantity: number;
    availableStock: number;
    unitPrice: number;
    isAvailable: boolean;
    message: string;
  }>;
}

export const checkoutService = {
  async createOrder(payload: CheckoutOrderPayload) {
    const response = await apiClient.post<CheckoutOrderResponse>("/orders/checkout", payload);
    return response.data;
  },

  async validateOrder(payload: CheckoutOrderPayload) {
    const response = await apiClient.post<CheckoutValidationResponse>("/orders/checkout/validate", payload);
    return response.data;
  },

  async getOrderByCode(orderCode: string) {
    const response = await apiClient.get<CheckoutOrderResponse>(`/orders/checkout/${encodeURIComponent(orderCode.trim())}`);
    return response.data;
  },

  async validateVoucher(code: string, items: CartItem[], orderAmount: number) {
    const response = await apiClient.post<VoucherValidationResponse>("/Voucher/validate", {
      code,
      orderAmount,
      items: items.map((item) => ({
        productId: item.productId,
        productVariantId: item.variantId,
        categoryId: item.product?.categoryId,
        brandId: item.product?.brandId,
        price: item.product?.price ?? 0,
        quantity: item.quantity,
      })),
    });
    return response.data;
  },
};
