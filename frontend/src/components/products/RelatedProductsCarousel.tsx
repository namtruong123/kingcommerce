"use client";

import React from "react";
import { Product } from "@/services/product.service";
import { ProductCard } from "@/components/ecommerce/ProductCard";
import { useLocalization } from "@/lib/i18n/useLocalization";

interface RelatedProductsCarouselProps {
  products: Product[];
  isLoading?: boolean;
}

export const RelatedProductsCarousel: React.FC<RelatedProductsCarouselProps> = ({ products, isLoading }) => {
  const { t } = useLocalization();
  if (products.length === 0 && !isLoading) return null;

  return (
    <section className="mt-6 border-t border-slate-200 pt-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-slate-900">{t("product.related", "Related products")}</h2>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="aspect-[3/4] animate-pulse rounded-md bg-slate-200" />
            ))
          : products.slice(0, 8).map((product) => (
              <ProductCard
                key={product.id}
                {...product}
                specs={product.attributes?.slice(0, 3).map((item) => `${item.name}: ${item.value}`).join(" | ")}
                badge={product.badges?.[0]}
                discountPercent={product.discount}
              />
            ))}
      </div>
    </section>
  );
};
