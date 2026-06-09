import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5171/api";

const publicChatClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

export interface ChatMessage {
  id: string;
  senderType: "Customer" | "Admin" | string;
  senderName: string;
  body: string;
  attachmentType?: string;
  attachmentJson?: string | null;
  createdAt: string;
  readAt?: string | null;
}

export interface CustomerChatConversation {
  id: string;
  accessToken: string;
  customerName: string;
  status: string;
  createdAt: string;
  lastMessageAt: string;
  rating?: number | null;
  ratingComment?: string;
  ratedAt?: string | null;
  messages: ChatMessage[];
}

export interface CreateCustomerChatPayload {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  message: string;
  attachmentType?: string;
  attachmentJson?: string;
}

export interface ChatAttachmentPayload {
  attachmentType?: string;
  attachmentJson?: string;
}

export interface ChatOrderPayload {
  accessToken: string;
  productId: string;
  productVariantId?: string | null;
  quantity: number;
  address: string;
  addressNote: string;
  province: string;
  district: string;
  ward: string;
  shippingMethod: "pickup" | "inner_city" | "nationwide" | string;
  paymentMethod: "cod" | "bank" | "online" | string;
  note: string;
  voucherCode?: string | null;
}

export interface ChatOrderResult {
  order: {
    id: string;
    orderCode: string;
    totalAmount: number;
    status: number | string;
  };
  conversation: CustomerChatConversation;
}

export const supportChatService = {
  async createConversation(payload: CreateCustomerChatPayload) {
    const response = await publicChatClient.post<CustomerChatConversation>(
      "/support-chat/conversations",
      payload
    );
    return response.data;
  },

  async getConversation(id: string, accessToken: string) {
    const response = await publicChatClient.get<CustomerChatConversation>(
      `/support-chat/conversations/${id}`,
      { params: { accessToken } }
    );
    return response.data;
  },

  async sendMessage(id: string, accessToken: string, body: string, attachment?: ChatAttachmentPayload) {
    const response = await publicChatClient.post<CustomerChatConversation>(
      `/support-chat/conversations/${id}/messages`,
      { accessToken, body, ...attachment }
    );
    return response.data;
  },

  async rateConversation(id: string, accessToken: string, rating: number, comment: string) {
    const response = await publicChatClient.post<CustomerChatConversation>(
      `/support-chat/conversations/${id}/rating`,
      { accessToken, rating, comment }
    );
    return response.data;
  },

  async createOrder(id: string, payload: ChatOrderPayload) {
    const response = await publicChatClient.post<ChatOrderResult>(
      `/support-chat/conversations/${id}/orders`,
      payload
    );
    return response.data;
  },
};
