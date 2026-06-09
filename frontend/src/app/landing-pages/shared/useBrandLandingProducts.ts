"use client";

import { useEffect, useMemo, useState } from "react";
import { productService, type Product } from "@/services/product.service";

export type LandingProduct = Product & {
  slug: string;
  specs?: string;
  soldCount: number;
  rating: number;
  reviewCount: number;
};

const normalizeText = (value?: string | null) =>
  (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const stripHtml = (value?: string | null) => {
  if (!value) return "";

  const withoutTags = value
    .replace(/<br\s*\/?>/gi, " | ")
    .replace(/<\/(p|li|td|th|tr|h[1-6])>/gi, " | ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

  return withoutTags
    .split("|")
    .map((item) => item.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(0, 5)
    .join(" | ");
};

const getProductSpecs = (product: Product) => {
  const cleanSpecs = stripHtml(product.specs);
  if (cleanSpecs) return cleanSpecs;

  const source = product.specifications?.length
    ? product.specifications
    : product.attributes?.map((item) => ({ name: item.name, value: item.value }));

  return source
    ?.filter((item) => item.name && item.value)
    .slice(0, 4)
    .map((item) => `${item.name}: ${item.value}`)
    .join(" | ");
};

const getPrimaryImage = (product: Product) =>
  product.image || product.thumbnail || product.images?.[0] || product.galleryImages?.[0] || "/placeholder-product.png";

const toLandingProduct = (product: Product): LandingProduct => {
  const discountPercent =
    product.discountPercent ||
    (product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : undefined);

  return {
    ...product,
    slug: product.slug || product.id,
    image: getPrimaryImage(product),
    specs: getProductSpecs(product),
    rating: product.rating || 0,
    reviewCount: product.reviewCount || 0,
    soldCount: product.soldCount || 0,
    isSale: product.isSale || Boolean(discountPercent),
    discountPercent,
    stock: product.stock ?? 0,
  };
};

const matchesBrand = (product: Product, brandTerms: string[]) => {
  const haystack = normalizeText(
    [
      product.brand,
      product.brandSlug,
      product.name,
      product.productCode,
      product.category,
      product.categorySlug,
    ].join(" "),
  );

  return brandTerms.some((term) => haystack.includes(term));
};

type BrandLandingMode = "brand-only" | "brand-search";

export function useBrandLandingProducts(brand: string | string[], limit = 36, mode: BrandLandingMode = "brand-search") {
  const brandKey = Array.isArray(brand) ? brand.join("|") : brand;
  const brands = useMemo(() => brandKey.split("|").filter(Boolean), [brandKey]);
  const brandTerms = useMemo(() => brands.map(normalizeText).filter(Boolean), [brands]);
  const [products, setProducts] = useState<LandingProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadProducts() {
      setIsLoading(true);

      try {
        const requests = brands.map((item) =>
          productService.getProducts({
            brand: item,
            pageSize: limit,
            sortBy: "popularity",
          }),
        );

        if (mode === "brand-search") {
          requests.push(
            ...brands.map((item) =>
              productService.getProducts({
                search: item,
                pageSize: limit,
                sortBy: "popularity",
              }),
            ),
            productService.getProducts({
              pageSize: Math.min(Math.max(limit, 24), 48),
              sortBy: "popularity",
            }),
          );
        }

        const fetched = await Promise.allSettled(requests);

        const unique = new Map<string, Product>();

        fetched.forEach((result) => {
          if (result.status !== "fulfilled") return;

          result.value.data
            .filter((product) => matchesBrand(product, brandTerms))
            .forEach((product) => unique.set(product.id, product));
        });

        const realProducts = Array.from(unique.values())
          .map(toLandingProduct)
          .sort((a, b) => {
            const hotScoreA = (a.isHot ? 2 : 0) + (a.stock > 0 ? 1 : 0);
            const hotScoreB = (b.isHot ? 2 : 0) + (b.stock > 0 ? 1 : 0);
            return hotScoreB - hotScoreA || b.soldCount - a.soldCount || b.rating - a.rating;
          })
          .slice(0, limit);

        if (mounted) setProducts(realProducts);
      } catch (error) {
        console.error("Failed to load brand landing products:", error);
        if (mounted) setProducts([]);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    void loadProducts();

    return () => {
      mounted = false;
    };
  }, [brandTerms, brands, limit, mode]);

  return {
    products,
    isLoading,
    hasProducts: products.length > 0,
  };
}
