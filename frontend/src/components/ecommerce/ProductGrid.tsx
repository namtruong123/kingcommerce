import React from "react";
import { ProductCard, type ProductCardProps } from "./ProductCard";

export interface ProductGridProps {
  products: ProductCardProps[];
  loading?: boolean;
  columns?: {
    default: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  gap?: "sm" | "md" | "lg";
}

export const ProductGrid: React.FC<ProductGridProps> = ({
  products,
  loading = false,
  columns = { default: 2, sm: 2, md: 3, lg: 4, xl: 4 },
  gap = "md",
}) => {
  const gapClasses = {
    sm: "gap-3",
    md: "gap-4",
    lg: "gap-6",
  };

  return (
    <div
      className={`grid grid-cols-${columns.default} sm:grid-cols-${columns.sm} md:grid-cols-${columns.md} lg:grid-cols-${columns.lg} xl:grid-cols-${columns.xl} ${gapClasses[gap]}`}
    >
      {products.map((product) => (
        <ProductCard key={product.id} {...product} />
      ))}
    </div>
  );
};
