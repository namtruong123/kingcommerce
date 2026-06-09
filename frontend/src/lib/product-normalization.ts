import type { Product, ProductOption, ProductVariant } from "@/services/product.service";
import type { CartItem } from "@/stores/cart.store";

export function getDefaultVariant(product?: Pick<Product, "variants"> | null) {
  const variants = (product?.variants || []).filter(Boolean);
  if (!variants.length) return null;

  return (
    variants.find((variant) => variant.isDefault && variant.stock > 0) ||
    variants.find((variant) => variant.stock > 0) ||
    variants.find((variant) => variant.isDefault) ||
    variants[0] ||
    null
  );
}

export function getVariantById(product?: Pick<Product, "variants"> | null, variantId?: string | null) {
  if (!variantId) return null;
  return (product?.variants || []).find((variant) => variant.id === variantId) || null;
}

export function getCartVariant(product?: Pick<Product, "variants"> | null, variantId?: string | null) {
  return getVariantById(product, variantId) || getDefaultVariant(product);
}

export function requiresVariantSelection(product?: Pick<Product, "options" | "variants"> | null) {
  const variantsWithOptions = (product?.variants || []).filter((variant) => (variant.optionValues?.length || 0) > 0);
  if (!variantsWithOptions.length) return false;

  const options = product?.options || [];
  if (!options.length) return variantsWithOptions.length > 1;

  const selectableOptionCount = options.filter((option) => (option.values?.length || 0) > 0).length;
  return selectableOptionCount > 0 && variantsWithOptions.length > 1;
}

export function getMissingVariantLabel(product?: Pick<Product, "options" | "variants"> | null) {
  const firstOption = (product?.options || []).find((option) => (option.values?.length || 0) > 0);
  return firstOption ? getOptionDisplayName(firstOption) : "phân loại";
}

export function getOptionDisplayName(option: Pick<ProductOption, "name" | "displayName">) {
  return option.displayName?.trim() || option.name?.trim() || "Phân loại";
}

export function applyVariantToProduct(product: Product, variant?: ProductVariant | null): Product {
  if (!variant) return normalizeProductForCart(product);

  const originalPrice = variant.originalPrice ?? product.originalPrice;
  const discountPercent = originalPrice && originalPrice > variant.price
    ? Math.round(((originalPrice - variant.price) / originalPrice) * 100)
    : product.discountPercent;
  const image = variant.image || product.image || product.thumbnail || product.galleryImages?.[0] || "";

  return normalizeProductForCart({
    ...product,
    price: variant.price,
    originalPrice: originalPrice ?? undefined,
    discountPercent,
    stock: variant.stock,
    image,
    thumbnail: image || product.thumbnail,
    productCode: variant.sku || product.productCode,
  });
}

export function normalizeProductForCart(product: Product): Product {
  const image = product.image || product.thumbnail || product.galleryImages?.[0] || product.images?.[0] || "";
  return {
    ...product,
    image,
    thumbnail: product.thumbnail || image,
    stock: Math.max(0, product.stock ?? 0),
    price: Number(product.price || 0),
    originalPrice: product.originalPrice ? Number(product.originalPrice) : undefined,
  };
}

export function buildCartItem(product: Product, quantity = 1, variantId?: string | null): CartItem {
  const variant = getVariantById(product, variantId);
  return {
    productId: product.id,
    variantId: variant?.id || variantId || undefined,
    quantity: Math.max(1, quantity || 1),
    product: applyVariantToProduct(product, variant),
    selectedOptions: variant?.optionValues?.length ? buildSelectedOptions(product.options, variant) : undefined,
  };
}

export function getCartItemUnitPrice(item: CartItem) {
  const variant = getVariantById(item.product, item.variantId);
  return Number(variant?.price ?? item.product?.price ?? 0);
}

export function getCartItemOriginalPrice(item: CartItem) {
  const variant = getVariantById(item.product, item.variantId);
  return Number(variant?.originalPrice ?? item.product?.originalPrice ?? item.product?.price ?? 0);
}

export function getCartItemImage(item: CartItem) {
  const variant = getVariantById(item.product, item.variantId);
  return variant?.image || item.product?.image || item.product?.thumbnail || item.product?.galleryImages?.[0] || "/placeholder.png";
}

export function getCartItemCode(item: CartItem) {
  const variant = getVariantById(item.product, item.variantId);
  return variant?.sku || item.product?.productCode || "";
}

function buildSelectedOptions(options: ProductOption[] | undefined, variant: ProductVariant) {
  const optionValues = variant.optionValues || [];
  if (!options?.length || !optionValues.length) return undefined;

  return options.reduce<Record<string, string>>((result, option, index) => {
    const value = optionValues[index];
    if (value) result[getOptionDisplayName(option)] = value;
    return result;
  }, {});
}
