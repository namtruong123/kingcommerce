import apiClient from "@/lib/api";

export interface PaymentResult {
  id: string;
  orderId: string;
  orderCode: string;
  provider: string;
  transactionCode: string;
  amount: number;
  status: string;
  paymentUrl?: string;
  message?: string;
}

export const paymentService = {
  async initiatePayment(orderId: string, method = "vnpay", returnUrl?: string) {
    const response = await apiClient.post<PaymentResult>("/payments/initiate", {
      orderId,
      method,
      returnUrl,
    });
    return response.data;
  },

  async checkPaymentStatus(transactionId: string) {
    const response = await apiClient.get<PaymentResult>(`/payments/${transactionId}`);
    return response.data;
  },
};
