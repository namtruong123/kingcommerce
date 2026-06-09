"use client";

import React from "react";
import { Product } from "@/services/product.service";
import { Cpu, GitCompare, Heart, MessageCircle, Share2, Star } from "lucide-react";
import { useCompareStore } from "@/stores/compare.store";
import { useNotificationStore } from "@/stores/notification.store";
import { useWishlistStore } from "@/stores/wishlist.store";
import { useLocalization } from "@/lib/i18n/useLocalization";
import { localizeCatalogText } from "@/lib/i18n/catalog-localization";

interface ProductInfoProps {
  product: Product;
}

export const ProductInfo: React.FC<ProductInfoProps> = ({ product }) => {
  const hydrateWishlist = useWishlistStore((state) => state.hydrate);
  const wishlistReady = useWishlistStore((state) => state.isReady);
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const addToCompare = useCompareStore((state) => state.addToCompare);
  const isCompared = useCompareStore((state) => state.isCompared(product.id));
  const addNotification = useNotificationStore((state) => state.addNotification);
  const { language, t } = useLocalization();
  const rating = Number(product.rating || 0);
  const isWishlisted = wishlistIds.includes(product.id);
  const displayName = localizeCatalogText(product.name, language);
  const displayCategory = localizeCatalogText(product.category || t("product.defaultCategory", "Technology devices"), language);
  const badges = [
    product.isHot ? "Hot Deal" : "",
    product.isSale ? t("product.goodPrice") : "",
    product.badge,
    ...(product.badges || []),
  ].filter(Boolean);

  React.useEffect(() => {
    if (!wishlistReady) hydrateWishlist();
  }, [hydrateWishlist, wishlistReady]);

  const askAboutProduct = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("kingcommerce:open-support-chat"));
    }
    addNotification({
      title: t("support.opened", "Support opened"),
      message: t("support.productMessage", "You can send this product to a consultant in the chat box."),
      type: "info",
      duration: 2500,
    });
  };

  return (
    <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      {badges.length ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {badges.map((badge) => (
            <span key={badge} className="rounded-sm bg-blue-50 px-2 py-1 text-xs font-extrabold text-[#4169e1]">
              {badge}
            </span>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold leading-tight text-slate-950 md:text-3xl">{displayName}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-slate-600">
            <span>
              {t("product.brand", "Brand")}: <strong className="text-[#4169e1]">{product.brand || "Huy Phát"}</strong>
            </span>
            <span>
              {t("product.category", "Category")}: <strong className="text-slate-900">{displayCategory}</strong>
            </span>
            <span className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, index) => (
                <Star
                  key={index}
                  className={`h-4 w-4 ${
                    index < Math.round(rating) ? "fill-yellow-400 text-yellow-400" : "text-slate-300"
                  }`}
                />
              ))}
              <strong className="text-slate-900">{rating.toFixed(1)}</strong>
              <span>({product.reviewCount || 0} {t("product.reviews", "reviews")})</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 text-xs font-bold text-slate-600 sm:min-w-[320px]">
          <ActionItem
            icon={<Heart className={`h-5 w-5 ${isWishlisted ? "fill-[#4169e1] text-[#4169e1]" : ""}`} />}
            label={isWishlisted ? t("product.liked", "Liked") : t("product.favorite", "Favorite")}
            active={isWishlisted}
            onClick={() => void toggleWishlist(product.id, product.name)}
          />
          <ActionItem icon={<MessageCircle className="h-5 w-5" />} label={t("product.ask", "Ask")} onClick={askAboutProduct} />
          <ActionItem icon={<Cpu className="h-5 w-5" />} label={t("product.specs", "Specs")} onClick={() => document.getElementById("product-specifications")?.scrollIntoView({ behavior: "smooth", block: "start" })} />
          <ActionItem
            icon={<GitCompare className="h-5 w-5" />}
            label={isCompared ? t("product.compared", "Compared") : t("product.compare")}
            active={isCompared}
            onClick={() => addToCompare(product)}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-500">
        <span>{t("product.code", "Product code")}: <strong className="text-slate-800">{product.productCode || product.id}</strong></span>
        <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:inline-block" />
        <span className={product.stock > 0 ? "text-emerald-700" : "text-[#4169e1]"}>
          {product.stock > 0 ? t("product.stockCount", "In stock: {count} products", { count: product.stock }) : t("product.preorder", "Temporarily out of stock, preorder available")}
        </span>
        <button type="button" className="ml-auto flex items-center gap-1 font-bold text-[#4169e1] hover:underline">
          <Share2 className="h-4 w-4" />
          {t("product.share", "Share")}
        </button>
      </div>
    </section>
  );
};

function ActionItem({ icon, label, onClick, active }: { icon: React.ReactNode; label: string; onClick?: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-14 flex-col items-center justify-center gap-1 rounded-md border bg-white transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#4169e1] ${
        active ? "border-blue-200 text-[#4169e1]" : "border-slate-200 text-slate-600"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
