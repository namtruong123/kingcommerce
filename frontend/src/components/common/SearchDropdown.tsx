"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Flame, Loader2, PackageSearch, Search, Tag, TrendingUp } from "lucide-react";
import type { CatalogBrand } from "@/services/catalog.service";
import { catalogService } from "@/services/catalog.service";
import type { Product } from "@/services/product.service";
import { productService } from "@/services/product.service";
import { getProductPageHref, getProductsPageHref } from "@/lib/product-routes";
import { useLocalization } from "@/lib/i18n/useLocalization";
import { localizeCatalogText } from "@/lib/i18n/catalog-localization";

interface SearchDropdownProps {
  isOpen: boolean;
  searchQuery: string;
  onSearch: (query: string) => void;
  onClose?: () => void;
}

const trendingKeywords = [
  "Cap HDMI",
  "Hub USB-C",
  "Bo chuyen HDMI VGA",
  "KVM switch",
  "Ban phim Redragon",
  "Chuot gaming",
  "Tai nghe gaming",
  "Camera",
  "Thiet bi mang",
  "Sac nhanh 65W",
];

const keywordLabels: Record<string, string> = {
  "Cap HDMI": "Cáp HDMI",
  "Hub USB-C": "Hub USB-C",
  "Bo chuyen HDMI VGA": "Bộ chuyển HDMI VGA",
  "KVM switch": "KVM switch",
  "Ban phim Redragon": "Bàn phím Redragon",
  "Chuot gaming": "Chuột gaming",
  "Tai nghe gaming": "Tai nghe gaming",
  Camera: "Camera",
  "Thiet bi mang": "Thiết bị mạng",
  "Sac nhanh 65W": "Sạc nhanh 65W",
};

const fallbackBrands: CatalogBrand[] = [
  { id: "unitek", name: "UNITEK", slug: "unitek", logo: "" },
  { id: "dtech", name: "DTECH", slug: "dtech", logo: "" },
  { id: "mt-viki", name: "MT-VIKI", slug: "mt-viki", logo: "" },
  { id: "redragon", name: "Redragon", slug: "redragon", logo: "" },
  { id: "m-pard", name: "M-PARD", slug: "m-pard", logo: "" },
  { id: "mofii", name: "MOFII", slug: "mofii", logo: "" },
  { id: "r8", name: "R8", slug: "r8", logo: "" },
  { id: "jedel", name: "Jedel", slug: "jedel", logo: "" },
];

const normalizeSearchText = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d");

export const SearchDropdown: React.FC<SearchDropdownProps> = ({ isOpen, searchQuery, onSearch, onClose }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<CatalogBrand[]>(fallbackBrands);
  const [backendKeywords, setBackendKeywords] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const { formatCurrency, language, t } = useLocalization();
  const normalizedQuery = searchQuery.trim();

  const suggestedKeywords = useMemo(() => {
    const query = normalizeSearchText(normalizedQuery);
    if (!query) return trendingKeywords.slice(0, 8);

    const matched = trendingKeywords.filter((keyword) => {
      const label = keywordLabels[keyword] ?? keyword;
      return normalizeSearchText(keyword).includes(query) || normalizeSearchText(label).includes(query);
    });
    const merged = [...backendKeywords, ...(matched.length ? matched : trendingKeywords)];
    return merged
      .filter(Boolean)
      .filter((keyword, index, array) => array.findIndex((item) => normalizeSearchText(item) === normalizeSearchText(keyword)) === index)
      .slice(0, 6);
  }, [backendKeywords, normalizedQuery]);

  const matchedBrands = useMemo(() => {
    const query = normalizeSearchText(normalizedQuery);
    if (!query) return brands.slice(0, 10);
    const matched = brands.filter((brand) => normalizeSearchText(brand.name).includes(query) || normalizeSearchText(brand.slug).includes(query));
    return (matched.length ? matched : brands).slice(0, 10);
  }, [brands, normalizedQuery]);

  useEffect(() => {
    let isMounted = true;
    catalogService
      .getBrands()
      .then((items) => {
        if (isMounted && Array.isArray(items) && items.length) setBrands(items.slice(0, 16));
      })
      .catch(() => {
        if (isMounted) setBrands(fallbackBrands);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const timer = window.setTimeout(() => {
      setIsLoading(true);
      const request = normalizedQuery
        ? productService.getProducts({ search: normalizedQuery, pageSize: 6, sortBy: "popularity" })
        : productService.getProducts({ pageSize: 6, sortBy: "popularity" });

      request
        .then(async (response) => {
          if (!isMounted) return;
          const nextProducts = Array.isArray(response.data) ? response.data : [];
          if (normalizedQuery && nextProducts.length === 0) {
            const suggestionResponse = await productService.getSuggestions(normalizedQuery, 6).catch(() => null);
            if (!isMounted) return;
            setProducts(Array.isArray(suggestionResponse?.data) ? suggestionResponse.data : []);
            setBackendKeywords(suggestionResponse?.suggestedKeywords || []);
          } else {
            setProducts(nextProducts);
            setBackendKeywords([]);
          }
          setHasLoaded(true);
        })
        .catch(() => {
          if (!isMounted) return;
          setProducts([]);
          setBackendKeywords([]);
          setHasLoaded(true);
        })
        .finally(() => {
          if (isMounted) setIsLoading(false);
        });
    }, normalizedQuery ? 220 : 0);

    return () => {
      isMounted = false;
      window.clearTimeout(timer);
    };
  }, [isOpen, normalizedQuery]);

  if (!isOpen) return null;

  const handleSearch = (query: string) => {
    const nextQuery = query.trim();
    if (!nextQuery) return;
    onSearch(nextQuery);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl shadow-blue-950/10"
    >
      {normalizedQuery ? (
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => handleSearch(normalizedQuery)}
          className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-left text-sm font-semibold transition hover:bg-blue-50 hover:text-[#4169e1]"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Search className="h-4 w-4 shrink-0" />
            <span className="truncate">Tìm kiếm "{normalizedQuery}"</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      ) : null}

      <div className="grid max-h-[72vh] gap-4 overflow-y-auto p-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PackageSearch className="h-4 w-4 text-[#4169e1]" />
              <span className="text-xs font-bold uppercase text-slate-800">
                {normalizedQuery ? "Sản phẩm gợi ý" : "Sản phẩm nổi bật"}
              </span>
            </div>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin text-[#4169e1]" /> : null}
          </div>

          <div className="space-y-1.5">
            {products.map((product) => (
              <Link
                key={product.id}
                href={getProductPageHref(product)}
                onClick={onClose}
                className="grid grid-cols-[58px_1fr] gap-3 rounded-xl border border-transparent p-2 transition hover:border-blue-100 hover:bg-blue-50"
              >
                <div className="h-14 w-14 overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <img
                    src={product.thumbnail || product.image || "/placeholder.png"}
                    alt={localizeCatalogText(product.name, language)}
                    className="h-full w-full object-contain p-1"
                    loading="lazy"
                  />
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-bold leading-snug text-slate-900">{localizeCatalogText(product.name, language)}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold text-slate-500">
                    {product.productCode ? <span>{t("product.code", "Code")}: {product.productCode}</span> : null}
                    {product.brand ? <span>{product.brand}</span> : null}
                    <span className={product.stock > 0 ? "text-emerald-600" : "text-rose-600"}>
                      {product.stock > 0 ? t("product.inStock") : t("product.outOfStock")}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-[#4169e1]">{product.price ? formatCurrency(product.price) : "Liên hệ"}</p>
                </div>
              </Link>
            ))}

            {!isLoading && hasLoaded && !products.length ? (
              <div className="rounded-md border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-center text-sm font-semibold text-slate-500">
                Chưa có sản phẩm khớp. Bạn có thể tìm theo mã hàng, thương hiệu hoặc nhóm sản phẩm.
              </div>
            ) : null}
          </div>

          {normalizedQuery ? (
            <Link
              href={getProductsPageHref({ search: normalizedQuery })}
              onClick={onClose}
              className="mt-3 flex h-10 items-center justify-center gap-2 rounded-xl bg-[#4169e1] px-3 text-sm font-bold text-white transition hover:bg-[#3157c9]"
            >
              Xem tất cả kết quả
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Flame className="h-4 w-4 fill-[#ff9418] text-[#ff9418]" />
              <span className="text-xs font-bold uppercase text-slate-800">Từ khóa gợi ý</span>
            </div>
            <div className="grid grid-cols-1 gap-1">
              {suggestedKeywords.map((keyword) => {
                const label = keywordLabels[keyword] ?? keyword;
                return (
                  <button
                    key={keyword}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => handleSearch(label)}
                    className="rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-[#4169e1]"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#4169e1]" />
              <span className="text-xs font-bold uppercase text-slate-800">Thương hiệu phù hợp</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {matchedBrands.map((brand) => (
                <Link
                  key={brand.id}
                  href={getProductsPageHref({ brand: brand.slug || brand.name })}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#4169e1]"
                >
                  <Tag className="h-3 w-3" />
                  {brand.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
