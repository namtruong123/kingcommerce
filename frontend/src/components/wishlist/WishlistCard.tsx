"use client";

import Image from "next/image";
import Link from "next/link";
import { HeartOff, ShoppingCart } from "lucide-react";
import type { WishlistItem } from "@/services/wishlist.service";
import { useLocalization } from "@/lib/i18n/useLocalization";

export function WishlistCard({
  item,
  onRemove,
  onMoveToCart,
}: {
  item: WishlistItem;
  onRemove: (productId: string) => void;
  onMoveToCart: (productId: string) => void;
}) {
  const { formatCurrency, t } = useLocalization();

  return (
    <article className="flex gap-4 rounded-md border border-slate-200 bg-white p-3 shadow-sm">
      <Link href={`/san-pham/${item.productId}`} className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-md bg-slate-50">
        <Image src={item.productThumbnail || "/placeholder-product.png"} alt={item.productName} fill className="object-contain p-2" sizes="96px" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/san-pham/${item.productId}`} className="line-clamp-2 text-sm font-black text-slate-950 hover:text-[#4169e1]">
          {item.productName}
        </Link>
        <p className="mt-2 text-base font-black text-[#4169e1]">{formatCurrency(item.price)}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onMoveToCart(item.productId)}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-[#ff9418] px-3 text-sm font-extrabold text-white"
          >
            <ShoppingCart className="h-4 w-4" />
            {t("product.addToCart")}
          </button>
          <button
            type="button"
            onClick={() => onRemove(item.productId)}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 text-sm font-extrabold text-red-600"
          >
            <HeartOff className="h-4 w-4" />
            Xóa
          </button>
        </div>
      </div>
    </article>
  );
}
