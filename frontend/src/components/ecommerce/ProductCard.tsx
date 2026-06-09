"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, GitCompare, Heart, PackageCheck, ShoppingCart, Star, Truck, Zap } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { getProductPageHref } from "@/lib/product-routes";
import { productService, type Product, type ProductOption, type ProductVariant } from "@/services/product.service";
import { requiresVariantSelection as shouldRequireVariantSelection } from "@/lib/product-normalization";
import { ProductQuickViewModal } from "@/components/products/ProductQuickViewModal";
import { useCompareStore } from "@/stores/compare.store";
import { useWishlistStore } from "@/stores/wishlist.store";
import { useLocalization } from "@/lib/i18n/useLocalization";
import { localizeCatalogText } from "@/lib/i18n/catalog-localization";

export interface ProductCardProps {
  id: string;
  name: string;
  slug?: string;
  brand?: string;
  brandSlug?: string;
  specs?: string;
  image: string;
  thumbnail?: string;
  images?: string[];
  galleryImages?: string[];
  price: number;
  originalPrice?: number;
  rating?: number;
  reviewCount?: number;
  soldCount?: number;
  badge?: string;
  isSale?: boolean;
  discount?: number;
  discountPercent?: number;
  categoryId?: string;
  category?: string;
  stock?: number;
  options?: ProductOption[];
  variants?: ProductVariant[];
  badges?: string[];
  installmentOption?: string;
  onAddToCart?: () => void;
  onAddToWishlist?: () => void;
  isWishlisted?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  id,
  name,
  slug,
  brand,
  brandSlug,
  specs,
  image,
  thumbnail,
  images,
  galleryImages,
  price,
  originalPrice,
  rating = 0,
  reviewCount = 0,
  soldCount = 0,
  badge,
  isSale = false,
  discount,
  discountPercent,
  categoryId,
  category,
  stock,
  options,
  variants,
  badges,
  onAddToCart,
  onAddToWishlist,
  isWishlisted = false,
}) => {
  const [imageError, setImageError] = React.useState(false);
  const [brandFrameError, setBrandFrameError] = React.useState(false);
  const [isAdding, setIsAdding] = React.useState(false);
  const [showQuickView, setShowQuickView] = React.useState(false);
  const { addItem } = useCart();
  const { formatCurrency, language, t } = useLocalization();
  const router = useRouter();
  const hydrateWishlist = useWishlistStore((state) => state.hydrate);
  const wishlistReady = useWishlistStore((state) => state.isReady);
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const addToCompare = useCompareStore((state) => state.addToCompare);
  const isCompared = useCompareStore((state) => state.isCompared(id));
  const productHref = getProductPageHref({ id, name, slug });
  const hasDiscount = Boolean(originalPrice && originalPrice > price);
  const requiresVariant = shouldRequireVariantSelection({ options, variants });
  const wishlistActive = isWishlisted || wishlistIds.includes(id);
  const displayName = localizeCatalogText(name, language);
  const displaySpecs = specs ? localizeCatalogText(specs, language) : "";
  const primaryImage = image || images?.[0] || galleryImages?.[0] || thumbnail || "/images/placeholder.png";
  const brandKey = (brandSlug || brand || "").toString();
  const brandFrameSrc = brandKey ? `/images/anhdautien/${brandKey.toLowerCase().replace(/[^a-z0-9-_]/gi, "-")}.webp` : null;
  const cardProduct = React.useMemo<Product>(() => ({
    id,
    name,
    brand: brand ?? "",
    description: "",
    price,
    originalPrice,
    rating,
    reviewCount,
    soldCount,
    badge,
    image,
    thumbnail,
    images,
    galleryImages,
    categoryId: categoryId ?? "",
    category,
    stock: stock ?? 1,
    slug,
    isSale,
    discount,
    discountPercent,
    options,
    variants,
    badges,
  }), [
    badge,
    badges,
    brand,
    category,
    categoryId,
    discount,
    discountPercent,
    id,
    image,
    images,
    isSale,
    galleryImages,
    name,
    options,
    originalPrice,
    price,
    rating,
    reviewCount,
    slug,
    soldCount,
    stock,
    thumbnail,
    variants,
  ]);

  React.useEffect(() => {
    if (!wishlistReady) hydrateWishlist();
  }, [hydrateWishlist, wishlistReady]);

  const handleAddToCart = async () => {
    if (onAddToCart) {
      onAddToCart();
      return;
    }

    if (isAdding) return;
    setIsAdding(true);

    try {
      const fullProduct = await productService.getProductById(id);
      const mustChooseVariant = shouldRequireVariantSelection(fullProduct);
      const added = addItem(id, 1, undefined, fullProduct, { source: "web", intent: "checkout" });

      if (!added && mustChooseVariant) {
        router.push(getProductPageHref(fullProduct));
      }
    } catch (error) {
      console.error("Failed to verify product variants before adding to cart:", error);
      const added = addItem(id, 1, undefined, cardProduct, { source: "web", intent: "checkout" });

      if (!added && requiresVariant) {
        router.push(productHref);
      }
    } finally {
      setIsAdding(false);
    }
  };

  const handleWishlist = () => {
    if (onAddToWishlist) {
      onAddToWishlist();
      return;
    }

    void toggleWishlist(id, name);
  };

  return (
    <>
    <article className="product-card-unified group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/10">
      <Link href={productHref} className="flex flex-1 flex-col">
        <div className="product-card-media relative aspect-[1.04/1] overflow-hidden bg-slate-50 md:aspect-square">
          <div className="absolute inset-0 flex items-center justify-center">
            {!imageError ? (
              <Image
                key={primaryImage}
                src={primaryImage}
                alt={displayName}
                fill
                sizes="(min-width: 1280px) 260px, (min-width: 1024px) 23vw, (min-width: 768px) 30vw, 48vw"
                className="absolute inset-0 z-20 object-contain p-1.5 transition duration-300 group-hover:scale-105 md:p-3"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-slate-100 text-xs font-semibold text-slate-500">
                Chưa có ảnh
              </div>
            )}

            {brandFrameSrc && !brandFrameError ? (
              <Image
                src={brandFrameSrc}
                alt={`${brand || "brand"} frame`}
                fill
                sizes="(min-width: 1280px) 260px, (min-width: 1024px) 23vw, (min-width: 768px) 30vw, 48vw"
                className="absolute inset-0 z-0 pointer-events-none object-contain p-1.5 transition-opacity duration-300 group-hover:opacity-95 md:p-3"
                onError={() => setBrandFrameError(true)}
              />
            ) : null}
          </div>

          {isSale && discountPercent ? (
            <div className="absolute left-2 top-2 rounded-full bg-[#ff9418] px-2 py-1 text-[10px] font-bold text-white shadow-sm md:text-xs">
              Giảm {discountPercent}%
            </div>
          ) : null}

          {badge ? (
            <div className="absolute bottom-2 left-2 rounded-md bg-slate-900/90 px-2 py-1 text-[10px] font-bold text-white md:text-[11px]">
              {badge}
            </div>
          ) : null}

          <div className="absolute right-1.5 bottom-1.5 z-30 flex flex-col gap-1 md:right-2 md:bottom-2 md:gap-1.5">
            <ActionIconButton
              label={wishlistActive ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
              onClick={handleWishlist}
              active={wishlistActive}
              icon={<Heart className={`h-4 w-4 ${wishlistActive ? "fill-[#4169e1] text-[#4169e1]" : "text-slate-500"}`} />}
            />
            <ActionIconButton label="Xem nhanh" onClick={() => setShowQuickView(true)} icon={<Eye className="h-4 w-4 text-slate-500" />} />
            <ActionIconButton
              label={isCompared ? "Đã thêm so sánh" : "So sánh sản phẩm"}
              onClick={() => addToCompare(cardProduct)}
              active={isCompared}
              icon={<GitCompare className={`h-4 w-4 ${isCompared ? "text-[#4169e1]" : "text-slate-500"}`} />}
            />
          </div>
        </div>

        <div className="product-card-body flex flex-1 flex-col gap-1.5 border-t border-slate-100 p-2.5 md:gap-2 md:p-3">
          {brand ? <p className="text-[10px] font-extrabold uppercase text-[#4169e1] md:text-[11px]">{brand}</p> : null}
          <h3 className="product-card-title line-clamp-2 min-h-[34px] text-[12.5px] font-bold leading-[17px] text-slate-950 md:min-h-[40px] md:text-sm md:leading-5">{displayName}</h3>

          {displaySpecs ? (
            <div className="product-card-spec line-clamp-1 min-h-[24px] rounded-lg bg-slate-50 px-2 py-1 text-[10.5px] font-semibold leading-4 text-slate-600 ring-1 ring-slate-100 md:text-[12px]">
              {displaySpecs}
            </div>
          ) : null}

          <div className="mt-auto">
            <div className="flex flex-wrap items-end gap-x-2 gap-y-1">
              <p className="product-card-price text-[15px] font-black text-[#4169e1] md:text-lg">{formatCurrency(price)}</p>
              {hasDiscount ? <p className="text-xs font-semibold text-slate-400 line-through">{formatCurrency(originalPrice!)}</p> : null}
            </div>
          </div>

          <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-slate-600 md:gap-2 md:text-[12px]">
            <span className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
              {rating > 0 ? rating.toFixed(1) : "Mới"}
              {reviewCount > 0 ? <span className="text-slate-400">({reviewCount})</span> : null}
            </span>
            {soldCount > 0 ? <span className="hidden sm:inline">Đã bán {(soldCount / 1000).toFixed(1)}k</span> : null}
          </div>

          <div className="flex flex-wrap gap-1 text-[10px] font-bold md:gap-1.5 md:text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-sm bg-orange-50 px-1.5 py-1 text-[#c26008] md:px-2">
              <Zap className="h-3 w-3 fill-[#ff9418] text-[#ff9418]" />
              {t("product.goodPrice")}
            </span>
            <span className="inline-flex items-center gap-1 rounded-sm bg-blue-50 px-1.5 py-1 text-[#4169e1] md:px-2">
              <PackageCheck className="h-3 w-3" />
              {t("product.vat")}
            </span>
            <span className="hidden items-center gap-1 rounded-sm bg-emerald-50 px-2 py-1 text-emerald-700 sm:inline-flex">
              <Truck className="h-3 w-3" />
              {t("product.delivery")}
            </span>
          </div>
        </div>
      </Link>

      <button
        onClick={handleAddToCart}
        disabled={isAdding}
        className="product-card-cta mx-2.5 mb-2.5 flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#ff9418] text-xs font-bold text-white shadow-sm shadow-orange-500/20 transition hover:-translate-y-0.5 hover:bg-[#ea7b0b] disabled:cursor-not-allowed disabled:opacity-70 md:mx-3 md:mb-3 md:gap-2 md:text-sm"
      >
        <ShoppingCart className="h-4 w-4" />
        {t("product.addToCart")}
      </button>
    </article>
    <ProductQuickViewModal product={cardProduct} open={showQuickView} onClose={() => setShowQuickView(false)} />
    </>
  );
};

function ActionIconButton({
  label,
  icon,
  onClick,
  active,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClick();
      }}
      className={`flex h-8 w-8 items-center justify-center rounded-full border bg-white/95 shadow-sm backdrop-blur transition hover:border-blue-200 hover:text-[#4169e1] md:h-8 md:w-8 ${
        active ? "border-blue-200 text-[#4169e1]" : "border-slate-200"
      }`}
      aria-label={label}
      title={label}
    >
      {icon}
    </button>
  );
}

function requiresVariantSelection(product: { options?: ProductOption[]; variants?: ProductVariant[] }) {
  const variantsWithOptions = (product.variants || []).filter((variant) => (variant.optionValues?.length || 0) > 0);
  if (!variantsWithOptions.length) return false;

  const hasColorOption = (product.options || []).some((option) => {
    const label = `${option.name} ${option.displayName}`.toLowerCase();
    return option.values?.length && (label.includes("màu") || label.includes("mau") || label.includes("color"));
  });

  return hasColorOption || !(product.options || []).length || variantsWithOptions.length > 1;
}
