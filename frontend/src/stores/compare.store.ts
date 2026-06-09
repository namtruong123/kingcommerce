import { create } from "zustand";
import { Product } from "@/services/product.service";
import { useNotificationStore } from "@/stores/notification.store";

const STORAGE_KEY = "kingcommerce-compare-products";
const MAX_COMPARE_ITEMS = 4;

interface CompareState {
  items: Product[];
  isReady: boolean;
  hydrate: () => void;
  isCompared: (productId: string) => boolean;
  addToCompare: (product: Product) => void;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
}

export const useCompareStore = create<CompareState>((set, get) => ({
  items: [],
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
      set({ items: Array.isArray(parsed) ? parsed.slice(0, MAX_COMPARE_ITEMS) : [], isReady: true });
    } catch {
      set({ items: [], isReady: true });
    }
  },

  isCompared: (productId) => get().items.some((item) => item.id === productId),

  addToCompare: (product) => {
    const current = get().items;
    if (current.some((item) => item.id === product.id)) {
      useNotificationStore.getState().addNotification({
        title: "Đã có trong so sánh",
        message: "Sản phẩm này đã nằm trong danh sách so sánh.",
        type: "info",
        duration: 2200,
      });
      return;
    }

    if (current.length >= MAX_COMPARE_ITEMS) {
      useNotificationStore.getState().addNotification({
        title: "Tối đa 4 sản phẩm",
        message: "Vui lòng bỏ bớt một sản phẩm trước khi thêm sản phẩm mới vào so sánh.",
        type: "warning",
        duration: 3200,
      });
      return;
    }

    const nextItems = [...current, product];
    set({ items: nextItems, isReady: true });
    persistCompare(nextItems);
    useNotificationStore.getState().addNotification({
      title: "Đã thêm vào so sánh",
      message: `${product.name} đã được thêm vào bảng so sánh.`,
      type: "success",
      duration: 2500,
    });
  },

  removeFromCompare: (productId) => {
    const nextItems = get().items.filter((item) => item.id !== productId);
    set({ items: nextItems, isReady: true });
    persistCompare(nextItems);
  },

  clearCompare: () => {
    set({ items: [], isReady: true });
    persistCompare([]);
  },
}));

function persistCompare(items: Product[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

