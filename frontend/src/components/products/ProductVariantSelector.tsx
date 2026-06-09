"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Check } from "lucide-react";
import { Product, ProductOption, ProductVariant } from "@/services/product.service";
import { useLocalization } from "@/lib/i18n/useLocalization";
import { localizeCatalogText } from "@/lib/i18n/catalog-localization";

interface ProductVariantSelectorProps {
  product: Product;
  onVariantChange?: (variant: ProductVariant | null) => void;
  onVariantPreview?: (variant: ProductVariant | null) => void;
  embedded?: boolean;
}

export const ProductVariantSelector: React.FC<ProductVariantSelectorProps> = ({
  product,
  onVariantChange,
  onVariantPreview,
  embedded = false,
}) => {
  const { formatCurrency, language, t } = useLocalization();
  const visibleOptions = useMemo(
    () => {
      const options = (product.options || []).filter((option) => option.values?.length);
      if (options.length) return options;

      const variantValues = Array.from(
        new Set(
          (product.variants || [])
            .flatMap((variant) => variant.optionValues || [])
            .filter(Boolean)
        )
      );

      if (!variantValues.length) return [];

      const fallbackName = inferOptionDisplayName(variantValues, product);

      return [{
        id: "fallback-color",
        name: fallbackName,
        displayName: fallbackName,
        values: variantValues.map((value) => ({
          id: `fallback-${value}`,
          value,
          displayValue: value,
        })),
      }] satisfies ProductOption[];
    },
    [product]
  );
  const variants = useMemo(
    () => (product.variants || []).filter((variant) => (variant.optionValues?.length || 0) > 0),
    [product.variants]
  );
  const [selectedValues, setSelectedValues] = useState<Record<string, string>>({});

  const selectedVariant = useMemo(
    () => findMatchingVariant(variants, visibleOptions, selectedValues),
    [selectedValues, variants, visibleOptions]
  );
  const previewVariant = useMemo(
    () => findBestVariant(variants, visibleOptions, selectedValues),
    [selectedValues, variants, visibleOptions]
  );

  useEffect(() => {
    setSelectedValues({});
  }, [product.id]);

  useEffect(() => {
    onVariantChange?.(selectedVariant);
  }, [onVariantChange, selectedVariant]);

  useEffect(() => {
    onVariantPreview?.(previewVariant);
  }, [onVariantPreview, previewVariant]);

  if (!visibleOptions.length || !variants.length) {
    return null;
  }

  const content = (
      <div className="space-y-4">
        {visibleOptions.map((option) => (
          <div key={option.id || option.name}>
            <p className="mb-2 text-base font-extrabold text-slate-950">{localizeCatalogText(getOptionDisplayName(option, product), language)}</p>
            {!selectedValues[getOptionKey(option)] ? (
              <p className="mb-2 text-xs font-bold text-[#d70018]">{t("product.chooseSpecificVariant", "Please choose {name} before adding to cart.", { name: localizeCatalogText(getOptionDisplayName(option, product), language) })}</p>
            ) : null}
            <div className="grid gap-2 sm:grid-cols-2">
              {option.values.map((value) => {
                const optionKey = getOptionKey(option);
                const nextValues = { ...selectedValues, [optionKey]: value.value };
                const variant = findBestVariant(variants, visibleOptions, nextValues);
                const isSelected = selectedValues[optionKey] === value.value;
                const image = variant?.image || product.image || product.thumbnail || "/placeholder.png";
                const disabled = !variant;

                return (
                  <button
                    key={value.id || value.value}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedValues(nextValues)}
                    className={`relative flex min-h-[54px] items-center gap-3 rounded-md border px-3 py-2 text-left transition ${
                      isSelected
                        ? "border-[#d70018] bg-white ring-1 ring-[#d70018]"
                        : "border-slate-200 bg-white hover:border-red-200"
                    } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
                  >
                    <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded border border-slate-100 bg-slate-50">
                      <Image src={image} alt={localizeCatalogText(value.displayValue || value.value, language)} fill className="object-contain p-0.5" sizes="40px" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-extrabold text-slate-950">
                        {localizeCatalogText(value.displayValue || value.value, language)}
                      </span>
                      <span className="mt-0.5 block text-sm font-semibold text-slate-900">
                        {formatCurrency(variant?.price ?? product.price)}
                      </span>
                    </span>
                    {isSelected ? (
                      <span className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center rounded-bl-md rounded-tr-md bg-[#d70018] text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
  );

  if (embedded) return content;

  return (
    <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      {content}
    </section>
  );
};

function findMatchingVariant(
  variants: ProductVariant[],
  options: ProductOption[],
  selectedValues: Record<string, string>
) {
  const selected = options
    .map((option) => selectedValues[getOptionKey(option)])
    .filter(Boolean);

  if (selected.length !== options.length) return null;

  return findBestVariant(variants, options, selectedValues, true);
}

function findBestVariant(
  variants: ProductVariant[],
  options: ProductOption[],
  selectedValues: Record<string, string>,
  exact = false
) {
  const selected = options
    .map((option) => selectedValues[getOptionKey(option)])
    .filter(Boolean);

  if (!selected.length) return null;

  return variants.find((variant) => {
    const variantValues = variant.optionValues || [];
    const matchesSelected = selected.every((value) => variantValues.includes(value));
    return exact ? matchesSelected && selected.length === options.length : matchesSelected;
  }) || null;
}

function getOptionKey(option: ProductOption) {
  return option.name || option.displayName || option.id || "Phân loại";
}

function getOptionDisplayName(option: ProductOption, product?: Product) {
  const label = option.displayName || option.name || "Phân loại";
  const normalized = normalizeText(label);
  const values = (option.values || []).map((item) => item.displayValue || item.value);
  const productLooksSized = product ? isSizeBasedProduct(product, values) : false;

  if (/(size|kich-thuoc|dung-luong|chieu-dai|inch|cm|mm)/.test(normalized)) return "Kích thước";
  if (productLooksSized && !hasColorValues(values)) return "Kích thước";
  if (/(mau|color|colour)/.test(normalized)) return "Màu sắc";

  return label;
}

function inferOptionDisplayName(values: string[], product?: Product) {
  const joined = normalizeText(values.join(" "));
  const hasSizeValue = /(^|[-\s/])(\d+(\.\d+)?\s?(cm|mm|m|inch|in|gb|tb)|s|m|l|xl|xxl)([-\s/]|$)/i.test(joined);
  const hasColorValue = hasColorValues(values);

  if ((hasSizeValue || (product && isSizeBasedProduct(product, values))) && !hasColorValue) return "Kích thước";
  return "Màu sắc";
}

function isSizeBasedProduct(product: Product, values: string[] = []) {
  const text = normalizeText([
    product.name,
    product.category,
    product.categorySlug,
    product.specs,
    ...(product.specifications || []).flatMap((item) => [item.name, item.value, item.groupName]),
    ...(product.attributes || []).flatMap((item) => [item.name, item.value]),
    ...(product.variants || []).flatMap((variant) => [variant.name, variant.sku, ...(variant.optionValues || [])]),
    ...values,
  ].filter(Boolean).join(" "));

  return /(kich-thuoc|chieu-dai|do-dai|length|size|met|meter|cable|cap|hdmi|displayport|usb|sata|lan|dp)/.test(text);
}

function hasColorValues(values: string[]) {
  const joined = normalizeText(values.join(" "));
  return /(den|trang|do|xanh|vang|hong|tim|bac|xam|nau|cam|gray|grey|black|white|red|blue|green|yellow|pink|purple|silver|brown|orange)/.test(joined);
}

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
