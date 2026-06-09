"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { GitCompare, Heart, PackageCheck, ShoppingCart, Star, X } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { getProductPageHref } from "@/lib/product-routes";
import { productService, type Product } from "@/services/product.service";
import { useCompareStore } from "@/stores/compare.store";
import { useWishlistStore } from "@/stores/wishlist.store";
import { useLocalization } from "@/lib/i18n/useLocalization";
import { localizeCatalogText } from "@/lib/i18n/catalog-localization";

interface ProductQuickViewModalProps {
  product: Product | null;
  open: boolean;
  onClose: () => void;
}

export function ProductQuickViewModal({ product, open, onClose }: ProductQuickViewModalProps) {
  const [selectedImage, setSelectedImage] = React.useState("");
  const [detailProduct, setDetailProduct] = React.useState<Product | null>(null);
  const { addItem } = useCart();
  const { formatCurrency, language, t } = useLocalization();
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const addToCompare = useCompareStore((state) => state.addToCompare);

  const displayProduct = detailProduct || product;
  const galleryImages = React.useMemo(() => (displayProduct ? getProductImages(displayProduct) : []), [displayProduct]);

  React.useEffect(() => {
    setSelectedImage(galleryImages[0] || "");
  }, [galleryImages]);

  React.useEffect(() => {
    if (!open || !product?.id) return;
    let ignore = false;
    setDetailProduct(null);

    productService
      .getProductById(product.id)
      .then((fullProduct) => {
        if (!ignore) setDetailProduct(fullProduct);
      })
      .catch(() => {
        if (!ignore) setDetailProduct(null);
      });

    return () => {
      ignore = true;
    };
  }, [open, product?.id]);

  if (!open || !displayProduct) return null;

  const productHref = getProductPageHref(displayProduct);
  const image = selectedImage || galleryImages[0] || "/placeholder.png";
  const displayName = localizeCatalogText(displayProduct.name, language);
  const isWishlisted = wishlistIds.includes(displayProduct.id);
  const hasDiscount = Boolean(displayProduct.originalPrice && displayProduct.originalPrice > displayProduct.price);
  const quickSpecs = [
    displayProduct.productCode ? `${t("product.code", "Product code")}: ${displayProduct.productCode}` : "",
    displayProduct.brand ? `${t("product.brand", "Brand")}: ${displayProduct.brand}` : "",
    displayProduct.category ? `${t("product.category", "Category")}: ${localizeCatalogText(displayProduct.category, language)}` : "",
    ...(displayProduct.attributes || []).slice(0, 4).map((item) => `${item.name}: ${item.value}`),
  ].filter(Boolean);

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/55 px-3 py-6">
      <button className="absolute inset-0 cursor-default" onClick={onClose} aria-label={t("product.closeQuickView", "Close quick view")} />
      <section className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-md border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <p className="text-xs font-black uppercase text-[#4169e1]">{t("product.quickView", "Quick view")}</p>
            <h2 className="line-clamp-1 text-lg font-black text-slate-950">{displayName}</h2>
          </div>
          <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label={t("common.close", "Close")}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-5 p-4 md:grid-cols-[320px_minmax(0,1fr)]">
          <div className="min-w-0 space-y-3">
            <div className="relative aspect-square overflow-hidden rounded-md border border-slate-200 bg-slate-50">
              <Image src={image} alt={displayName} fill sizes="320px" className="object-contain p-5" />
              {displayProduct.discountPercent || displayProduct.discount ? (
                <span className="absolute left-3 top-3 rounded-sm bg-[#ff9418] px-2 py-1 text-xs font-black text-white">
                  {t("product.discount", "Discount")} {displayProduct.discountPercent ?? displayProduct.discount}%
                </span>
              ) : null}
            </div>

            {galleryImages.length > 1 ? (
              <div className="grid grid-cols-5 gap-2">
                {galleryImages.slice(0, 10).map((galleryImage, index) => (
                  <button
                    key={`${galleryImage}-${index}`}
                    type="button"
                    onClick={() => setSelectedImage(galleryImage)}
                    className={`relative aspect-square overflow-hidden rounded-md border bg-white transition ${
                      image === galleryImage ? "border-[#4169e1] ring-2 ring-blue-100" : "border-slate-200 hover:border-blue-200"
                    }`}
                    aria-label={`Xem ảnh sản phẩm ${index + 1}`}
                  >
                    <Image src={galleryImage} alt={`${displayName} ${index + 1}`} fill sizes="72px" className="object-contain p-1.5" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
              {Number(displayProduct.rating || 0).toFixed(1)}
            </span>
              <span>{t("product.reviewCount", "{count} reviews", { count: displayProduct.reviewCount || 0 })}</span>
              <span className={displayProduct.stock > 0 ? "font-bold text-emerald-700" : "font-bold text-[#d70018]"}>
                {displayProduct.stock > 0 ? t("product.stockCount", "In stock: {count} products", { count: displayProduct.stock }) : t("product.outOfStock")}
              </span>
            </div>

            <div className="mt-4 rounded-md border border-red-100 bg-red-50 p-4">
              <div className="flex flex-wrap items-end gap-2">
                <p className="text-3xl font-black text-[#d70018]">{formatCurrency(displayProduct.price)}</p>
                {hasDiscount ? <del className="text-sm font-bold text-slate-400">{formatCurrency(displayProduct.originalPrice!)}</del> : null}
              </div>
              <p className="mt-1 text-xs font-bold text-slate-600">{t("product.priceMayChange", "Price may vary by quantity, VAT and delivery option.")}</p>
            </div>

            <div className="mt-4 grid gap-2 text-sm font-semibold text-slate-700 sm:grid-cols-2">
              {quickSpecs.map((spec) => (
                <div key={spec} className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
                  {spec}
                </div>
              ))}
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => addItem(displayProduct.id, 1, undefined, displayProduct)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#ff9418] text-sm font-black text-white hover:bg-[#ea7b0b]"
              >
                <ShoppingCart className="h-4 w-4" />
                {t("product.addToCart")}
              </button>
              <Link href={productHref} onClick={onClose} className="inline-flex h-11 items-center justify-center rounded-md bg-[#4169e1] text-sm font-black text-white hover:bg-[#3158cf]">
                {t("product.viewDetail", "View details")}
              </Link>
              <button
                type="button"
                onClick={() => toggleWishlist(displayProduct.id, displayProduct.name)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-slate-200 text-sm font-black text-slate-700 hover:border-blue-200 hover:text-[#4169e1]"
              >
                <Heart className={`h-4 w-4 ${isWishlisted ? "fill-[#4169e1] text-[#4169e1]" : ""}`} />
                {isWishlisted ? t("product.liked", "Liked") : t("product.favorite", "Favorite")}
              </button>
              <button
                type="button"
                onClick={() => addToCompare(displayProduct)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-slate-200 text-sm font-black text-slate-700 hover:border-blue-200 hover:text-[#4169e1]"
              >
                <GitCompare className="h-4 w-4" />
                {t("product.compare")}
              </button>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-md border border-blue-100 bg-blue-50 p-3 text-sm font-semibold leading-6 text-slate-700">
              <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4169e1]" />
              {t("product.supportNote", "Huy Phat supports stock checking, project quotation, VAT invoice and equivalent product consulting.")}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function getProductImages(product: Product) {
  const images = [
    ...(product.images || []),
    ...(product.galleryImages || []),
    product.image,
    product.thumbnail,
  ].filter(Boolean) as string[];

  return Array.from(new Set(images)).length ? Array.from(new Set(images)) : ["/placeholder.png"];
}
