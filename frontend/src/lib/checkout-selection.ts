import type { CartItem } from "@/stores/cart.store";
import { getCartItemKey } from "@/stores/cart.store";

const CHECKOUT_ITEMS_KEY = "checkoutItems";
const CHECKOUT_EXPIRES_KEY = "checkoutItemsExpiresAt";
const CHECKOUT_CONTEXT_KEY = "checkoutContext";
const CHECKOUT_TTL_MS = 30 * 60 * 1000;

export interface CheckoutContext {
  source?: "web" | "chat" | "chat_ai" | "landing_page" | "product_page";
  intent?: "checkout" | "buy_now" | "quote" | "ai_suggestion" | "chat_checkout";
  sessionId?: string;
}

export function saveCheckoutItems(items: CartItem[], context?: CheckoutContext) {
  if (typeof window === "undefined") return;

  const sessionId = context?.sessionId || getOrCreateCheckoutSessionId();
  const normalizedItems = items
    .filter((item) => item.productId && item.quantity > 0)
    .map((item) => ({
      ...item,
      quantity: Math.max(1, item.quantity || 1),
      source: item.source || context?.source || "web",
      intent: item.intent || context?.intent || "checkout",
      checkoutSessionId: item.checkoutSessionId || sessionId,
      addedAt: item.addedAt || new Date().toISOString(),
    }));

  if (!normalizedItems.length) {
    clearCheckoutItems();
    return;
  }

  localStorage.setItem(CHECKOUT_ITEMS_KEY, JSON.stringify(normalizedItems));
  localStorage.setItem(CHECKOUT_EXPIRES_KEY, String(Date.now() + CHECKOUT_TTL_MS));
  localStorage.setItem(CHECKOUT_CONTEXT_KEY, JSON.stringify({
    source: context?.source || "web",
    intent: context?.intent || "checkout",
    sessionId,
  }));
}

export function clearCheckoutItems() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(CHECKOUT_ITEMS_KEY);
  localStorage.removeItem(CHECKOUT_EXPIRES_KEY);
  localStorage.removeItem(CHECKOUT_CONTEXT_KEY);
}

export function getCheckoutContext(): Required<CheckoutContext> {
  if (typeof window === "undefined") {
    return { source: "web", intent: "checkout", sessionId: "" };
  }

  try {
    const parsed = JSON.parse(localStorage.getItem(CHECKOUT_CONTEXT_KEY) || "{}") as CheckoutContext;
    return {
      source: parsed.source || "web",
      intent: parsed.intent || "checkout",
      sessionId: parsed.sessionId || getOrCreateCheckoutSessionId(),
    };
  } catch {
    return { source: "web", intent: "checkout", sessionId: getOrCreateCheckoutSessionId() };
  }
}

export function getCheckoutItemsFromStorage(cartItems: CartItem[]) {
  if (typeof window === "undefined") return cartItems;

  const raw = localStorage.getItem(CHECKOUT_ITEMS_KEY);
  if (!raw) return cartItems;

  const expiresAt = Number(localStorage.getItem(CHECKOUT_EXPIRES_KEY) || 0);
  if (expiresAt > 0 && expiresAt < Date.now()) {
    clearCheckoutItems();
    return cartItems;
  }

  try {
    const parsed = JSON.parse(raw) as CartItem[];
    if (!Array.isArray(parsed) || parsed.length === 0) return cartItems;

    const cartByKey = new Map(cartItems.map((item) => [getCartItemKey(item.productId, item.variantId), item]));
    const selectedItems = parsed
      .filter((item) => item.productId && item.quantity > 0)
      .map((item) => {
        const cartItem = cartByKey.get(getCartItemKey(item.productId, item.variantId));
        return {
          ...item,
          ...cartItem,
          quantity: Math.max(1, item.quantity || cartItem?.quantity || 1),
          product: item.product || cartItem?.product,
          source: item.source || cartItem?.source || "web",
          intent: item.intent || cartItem?.intent || "checkout",
        };
      })
      .filter((item) => item.productId && item.product) as CartItem[];

    return selectedItems.length ? selectedItems : cartItems;
  } catch {
    clearCheckoutItems();
    return cartItems;
  }
}

function getOrCreateCheckoutSessionId() {
  if (typeof window === "undefined") return "";

  const key = "checkoutSessionId";
  const existing = localStorage.getItem(key);
  if (existing) return existing;

  const next = `co_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  localStorage.setItem(key, next);
  return next;
}
