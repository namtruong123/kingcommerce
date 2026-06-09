"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AccountShell } from "@/components/account/AccountShell";
import { WishlistCard } from "@/components/wishlist/WishlistCard";
import { getProductPageHref } from "@/lib/product-routes";
import { productService } from "@/services/product.service";
import { wishlistService, type WishlistItem } from "@/services/wishlist.service";
import { useCartStore } from "@/stores/cart.store";

export default function AccountWishlistPage() {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadWishlist = async () => {
    try {
      setLoading(true);
      setError("");
      setItems(await wishlistService.getWishlist());
    } catch (err) {
      console.error("Failed to load wishlist", err);
      setError("Không thể tải danh sách yêu thích.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWishlist();
  }, []);

  const moveToCart = async (productId: string) => {
    try {
      const product = await productService.getProductById(productId);
      const added = addItem(productId, 1, undefined, product);
      if (!added) {
        router.push(getProductPageHref(product));
      }
    } catch (err) {
      console.error("Failed to move wishlist item to cart", err);
      setError("Không thể thêm sản phẩm vào giỏ hàng. Vui lòng thử lại.");
    }
  };

  return (
    <AccountShell title="Danh sách yêu thích">
      {loading ? (
        <div className="rounded-md border border-slate-200 bg-white p-8 text-center text-sm font-bold text-slate-500">Đang tải danh sách yêu thích...</div>
      ) : error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-600">{error}</div>
      ) : items.length ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {items.map((item) => (
            <WishlistCard
              key={item.id}
              item={item}
              onRemove={async (productId) => {
                await wishlistService.removeFromWishlist(productId);
                await loadWishlist();
              }}
              onMoveToCart={moveToCart}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-slate-300 bg-white p-8 text-center text-sm font-bold text-slate-500">Bạn chưa thêm sản phẩm yêu thích nào.</div>
      )}
    </AccountShell>
  );
}
