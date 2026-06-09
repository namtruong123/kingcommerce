import apiClient from "@/lib/api";
import type { Address, CreateAddressDto } from "@/types/address";

const ADDRESS_ENDPOINT = "/Address";

export const addressService = {
  async getUserAddresses() {
    const response = await apiClient.get<Address[]>(ADDRESS_ENDPOINT);
    return response.data;
  },

  async createAddress(data: CreateAddressDto) {
    const response = await apiClient.post<Address>(ADDRESS_ENDPOINT, data);
    return response.data;
  },

  async updateAddress(id: string, data: CreateAddressDto) {
    const response = await apiClient.put<Address>(`${ADDRESS_ENDPOINT}/${id}`, data);
    return response.data;
  },

  async deleteAddress(id: string) {
    await apiClient.delete(`${ADDRESS_ENDPOINT}/${id}`);
  },

  async setDefaultAddress(id: string) {
    const response = await apiClient.post<Address>(`${ADDRESS_ENDPOINT}/${id}/set-default`);
    return response.data;
  },
};
