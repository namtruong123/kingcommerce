import { useCartStore } from "@/stores/cart.store";

/**
 * Hook to manage shopping cart
 */
export const useCart = () => {
  return useCartStore();
};
