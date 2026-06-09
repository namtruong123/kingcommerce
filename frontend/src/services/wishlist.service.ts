import apiClient from "@/lib/api";

export interface WishlistItem {
  id: string;
  productId: string;
  productName: string;
  productThumbnail: string;
  price: number;
  createdAt: string;
}

export const wishlistService = {
  async getWishlist() {
    const response = await apiClient.get<WishlistItem[]>("/Wishlist");
    return response.data;
  },

  async addToWishlist(productId: string) {
    const response = await apiClient.post<WishlistItem>("/Wishlist/add", { productId });
    return response.data;
  },

  async removeFromWishlist(productId: string) {
    await apiClient.post(`/Wishlist/remove/${productId}`);
  },
};
