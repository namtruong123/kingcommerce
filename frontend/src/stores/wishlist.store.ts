import { create } from "zustand";
import { wishlistService } from "@/services/wishlist.service";
import { useNotificationStore } from "@/stores/notification.store";

const STORAGE_KEY = "kingcommerce-wishlist-product-ids";

interface WishlistState {
  productIds: string[];
  isReady: boolean;
  hydrate: () => void;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string, productName?: string) => Promise<void>;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  productIds: [],
  isReady: false,

  hydrate: () => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      set({ isReady: true });
      return;
    }

    try {
      const parsed = JSON.parse(saved);
      set({ productIds: Array.isArray(parsed) ? parsed.filter(Boolean) : [], isReady: true });
    } catch {
      set({ productIds: [], isReady: true });
    }
  },

  isWishlisted: (productId) => get().productIds.includes(productId),

  toggleWishlist: async (productId, productName) => {
    const exists = get().productIds.includes(productId);
    const nextIds = exists ? get().productIds.filter((id) => id !== productId) : [...get().productIds, productId];
    set({ productIds: nextIds, isReady: true });

    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextIds));
    }

    useNotificationStore.getState().addNotification({
      title: exists ? "Đã bỏ yêu thích" : "Đã thêm yêu thích",
      message: productName ? `${productName} ${exists ? "đã được bỏ khỏi" : "đã được thêm vào"} danh sách yêu thích.` : "Danh sách yêu thích đã được cập nhật.",
      type: exists ? "info" : "success",
      duration: 2500,
    });

    try {
      if (exists) {
        await wishlistService.removeFromWishlist(productId);
      } else {
        await wishlistService.addToWishlist(productId);
      }
    } catch {
      // Khách chưa đăng nhập vẫn giữ wishlist cục bộ để không làm gián đoạn trải nghiệm mua hàng.
    }
  },
}));

