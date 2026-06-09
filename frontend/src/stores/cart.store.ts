import { create } from "zustand";
import { Product } from "@/services/product.service";
import { useNotificationStore } from "@/stores/notification.store";
import {
  applyVariantToProduct,
  getCartItemUnitPrice,
  getMissingVariantLabel,
  getVariantById,
  requiresVariantSelection,
} from "@/lib/product-normalization";

export interface CartItem {
  productId: string;
  quantity: number;
  product?: Product;
  variantId?: string;
  selectedOptions?: Record<string, string>;
  source?: "web" | "chat" | "chat_ai" | "landing_page" | "product_page";
  intent?: "checkout" | "buy_now" | "quote" | "ai_suggestion" | "chat_checkout";
  checkoutSessionId?: string;
  addedAt?: string;
}

export const getCartItemKey = (productId: string, variantId?: string | null) =>
  `${productId}:${variantId || "default"}`;

interface CartState {
  items: CartItem[];
  isLoading: boolean;
  error: string | null;

  addItem: (productId: string, quantity: number, variantId?: string, product?: Product, meta?: Pick<CartItem, "source" | "intent" | "checkoutSessionId">) => boolean;
  removeItem: (productId: string, variantId?: string | null) => void;
  updateQuantity: (productId: string, quantity: number, variantId?: string | null) => void;
  clearCart: () => void;
  setError: (error: string | null) => void;

  getTotalItems: () => number;
  getTotalPrice: () => number;
  getItem: (productId: string, variantId?: string | null) => CartItem | undefined;
}

function persistCart(items: CartItem[]) {
  if (typeof window !== "undefined") {
    localStorage.setItem("cart", JSON.stringify(items));
  }
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  isLoading: false,
  error: null,

  addItem: (productId, quantity, variantId, product, meta) => {
    if (requiresVariantSelection(product) && !variantId) {
      const variantLabel = getMissingVariantLabel(product);
      useNotificationStore.getState().addNotification({
        title: "Chưa chọn phân loại",
        message: `Vui lòng chọn ${variantLabel.toLowerCase()} trước khi thêm vào giỏ hàng.`,
        type: "warning",
        duration: 3500,
      });
      return false;
    }

    const safeQuantity = Math.max(1, quantity || 1);
    const selectedVariant = getVariantById(product, variantId);
    const cartProduct = product ? applyVariantToProduct(product, selectedVariant) : undefined;

    set((state) => {
      const itemKey = getCartItemKey(productId, variantId);
      const existingItem = state.items.find((item) => getCartItemKey(item.productId, item.variantId) === itemKey);

      const newItems = existingItem
        ? state.items.map((item) =>
            getCartItemKey(item.productId, item.variantId) === itemKey
              ? {
                  ...item,
                  quantity: item.quantity + safeQuantity,
                  product: cartProduct ?? item.product,
                  source: meta?.source ?? item.source ?? "web",
                  intent: meta?.intent ?? item.intent ?? "checkout",
                  checkoutSessionId: meta?.checkoutSessionId ?? item.checkoutSessionId,
                }
              : item
          )
        : [
            ...state.items,
            {
              productId,
              quantity: safeQuantity,
              variantId,
              product: cartProduct,
              source: meta?.source ?? "web",
              intent: meta?.intent ?? "checkout",
              checkoutSessionId: meta?.checkoutSessionId,
              addedAt: new Date().toISOString(),
              selectedOptions: selectedVariant?.optionValues?.length
                ? { "Phân loại": selectedVariant.optionValues.join(" / ") }
                : undefined,
            },
          ];

      persistCart(newItems);
      return { items: newItems };
    });

    useNotificationStore.getState().addNotification({
      title: "Đã thêm vào giỏ hàng",
      message: product?.name ? `${product.name} đã được thêm vào giỏ hàng.` : "Sản phẩm đã được thêm vào giỏ hàng.",
      type: "success",
      duration: 3000,
    });

    return true;
  },

  removeItem: (productId, variantId) => {
    set((state) => {
      const itemKey = getCartItemKey(productId, variantId);
      const newItems = state.items.filter((item) => getCartItemKey(item.productId, item.variantId) !== itemKey);
      persistCart(newItems);

      if (newItems.length !== state.items.length) {
        useNotificationStore.getState().addNotification({
          title: "Đã xóa khỏi giỏ hàng",
          message: "Sản phẩm đã được xóa khỏi giỏ hàng.",
          type: "info",
          duration: 2500,
        });
      }

      return { items: newItems };
    });
  },

  updateQuantity: (productId, quantity, variantId) => {
    set((state) => {
      const itemKey = getCartItemKey(productId, variantId);
      const newItems = state.items
        .map((item) =>
          getCartItemKey(item.productId, item.variantId) === itemKey
            ? { ...item, quantity: Math.max(1, quantity) }
            : item
        )
        .filter((item) => item.quantity > 0);

      persistCart(newItems);
      return { items: newItems };
    });
  },

  clearCart: () => {
    set({ items: [] });
    if (typeof window !== "undefined") {
      localStorage.removeItem("cart");
    }
  },

  setError: (error) => set({ error }),

  getTotalItems: () => get().items.reduce((total, item) => total + item.quantity, 0),

  getTotalPrice: () =>
    get().items.reduce((total, item) => total + getCartItemUnitPrice(item) * item.quantity, 0),

  getItem: (productId, variantId) => {
    const itemKey = getCartItemKey(productId, variantId);
    return get().items.find((item) => getCartItemKey(item.productId, item.variantId) === itemKey);
  },
}));

if (typeof window !== "undefined") {
  const savedCart = localStorage.getItem("cart");
  if (savedCart) {
    try {
      const parsedCart = JSON.parse(savedCart);
      useCartStore.setState({ items: Array.isArray(parsedCart) ? parsedCart : [] });
    } catch (error) {
      console.error("Failed to restore cart from localStorage:", error);
      localStorage.removeItem("cart");
    }
  }
}
