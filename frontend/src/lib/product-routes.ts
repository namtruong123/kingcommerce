import type { Product } from "@/services/product.service";

export function slugifyProductName(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getProductPageHref(product: Pick<Product, "id" | "name" | "slug">) {
  const slug = product.slug?.trim() || slugifyProductName(product.name);
  return `/san-pham/${encodeURIComponent(slug || product.id)}`;
}

export function getProductsPageHref(params?: Record<string, string | number | boolean | undefined | null>) {
  const searchParams = new URLSearchParams();

  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  return `/san-pham${query ? `?${query}` : ""}`;
}
