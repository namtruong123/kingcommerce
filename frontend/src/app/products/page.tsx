"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronDown, Filter, Home, RefreshCw, Search, SlidersHorizontal, Sparkles, Truck, X } from "lucide-react";
import { useProducts } from "@/hooks/useProducts";
import { ProductFilterSidebar, ProductFilters } from "@/components/products/ProductFilterSidebar";
import { ProductCard } from "@/components/ecommerce/ProductCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getProductsPageHref } from "@/lib/product-routes";
import { normalizeCategorySlug } from "@/lib/category-routes";
import { CatalogBrand, CatalogCategory, catalogService } from "@/services/catalog.service";
import { useLocalization } from "@/lib/i18n/useLocalization";
import { localizeCatalogText } from "@/lib/i18n/catalog-localization";

const priceRanges = [
  { label: "Dưới 300K", minPrice: 0, maxPrice: 300000 },
  { label: "300K - 1 triệu", minPrice: 300000, maxPrice: 1000000 },
  { label: "1 - 3 triệu", minPrice: 1000000, maxPrice: 3000000 },
  { label: "Trên 3 triệu", minPrice: 3000000, maxPrice: 50000000 },
];

const sortOptions = [
  { label: "Mới nhất", value: "newest" },
  { label: "Bán chạy", value: "popularity" },
  { label: "Giá thấp - cao", value: "price-asc" },
  { label: "Giá cao - thấp", value: "price-desc" },
  { label: "Đánh giá cao", value: "rating" },
] as const;

export default function ProductsPage() {
  return (
    <Suspense fallback={<ProductsPageShell />}>
      <ProductsPageContent />
    </Suspense>
  );
}

function FilterChip({ label, icon, className = "" }: { label: string; icon?: React.ReactNode; className?: string }) {
  if (label === "Sẵn hàng" || label === "Hàng mới về" || label.includes("Sáºµn") || label.includes("HÃ ng")) return null;

  return (
    <span className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-sm font-bold text-slate-800 ${className}`}>
      {icon}
      {label}
    </span>
  );
}

function FilterChipButton({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon?: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-md border px-3 text-sm font-bold transition ${
        active ? "border-[#4169e1] bg-blue-50 text-[#4169e1]" : "border-slate-200 bg-white text-slate-800 hover:border-blue-200"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function ProductsDropdown({
  label,
  isOpen,
  onToggle,
  children,
}: {
  label: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative shrink-0" data-products-dropdown onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className={`inline-flex h-10 items-center gap-2 rounded-md border bg-white px-3 text-sm font-bold transition ${
          isOpen ? "border-[#4169e1] text-[#4169e1] shadow-sm" : "border-slate-200 text-slate-800 hover:border-blue-200"
        }`}
      >
        {label}
        <ChevronDown className={`h-4 w-4 transition ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen ? (
        <div className="absolute left-0 top-full z-50 mt-2 max-h-80 w-64 overflow-y-auto rounded-md border border-slate-200 bg-white p-2 opacity-100 shadow-lg">
          {children}
        </div>
      ) : null}
    </div>
  );
}

function DropdownButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`block w-full rounded-md px-3 py-2 text-left text-sm font-bold ${
        active ? "bg-blue-50 text-[#4169e1]" : "text-slate-700 hover:bg-blue-50 hover:text-[#4169e1]"
      }`}
    >
      {label}
    </button>
  );
}

function ProductsPageShell() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f5f5f5] text-slate-900">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-8 md:px-4">
        <Skeleton className="h-20 w-full rounded-md" />
        <div className="mt-5 grid grid-cols-2 gap-2 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-72 rounded-md" />
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}

function ProductsPageContent() {
  const { language, t } = useLocalization();
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchTerm = searchParams.get("search")?.trim() ?? "";
  const initialCategory = searchParams.get("category");
  const initialBrand = searchParams.get("brand");
  const initialMinPrice = Number(searchParams.get("minPrice") ?? 0);
  const initialMaxPrice = Number(searchParams.get("maxPrice") ?? 50000000);
  const initialSortBy = searchParams.get("sortBy") as "newest" | "price-asc" | "price-desc" | "rating" | "popularity" | null;
  const [filters, setFilters] = useState<ProductFilters>({
    categories: initialCategory ? [normalizeCategorySlug(initialCategory)] : [],
    brands: initialBrand ? [initialBrand] : [],
    priceRange: [Number.isFinite(initialMinPrice) ? initialMinPrice : 0, Number.isFinite(initialMaxPrice) ? initialMaxPrice : 50000000],
    rating: 0,
    availability: false,
  });
  const [sortBy, setSortBy] = useState<"newest" | "price-asc" | "price-desc" | "rating" | "popularity">(initialSortBy ?? "newest");
  const [page, setPage] = useState(1);
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [brands, setBrands] = useState<CatalogBrand[]>([]);

  const { data, isLoading, error } = useProducts({
    pageNumber: page,
    pageSize: 12,
    category: filters.categories[0],
    brand: filters.brands[0],
    minPrice: filters.priceRange[0],
    maxPrice: filters.priceRange[1],
    minRating: filters.rating > 0 ? filters.rating : undefined,
    sortBy,
    search: searchTerm || undefined,
  });
  const visibleProducts = useMemo(
    () => data?.data.filter((product) => (!filters.availability || product.stock > 0)) ?? [],
    [data, filters.availability]
  );

  const handleFiltersChange = (newFilters: ProductFilters) => {
    setFilters(newFilters);
    setPage(1);
  };

  useEffect(() => {
    setPage(1);
  }, [searchTerm]);

  useEffect(() => {
    setFilters((current) => ({
      ...current,
      categories: initialCategory ? [normalizeCategorySlug(initialCategory)] : [],
      brands: initialBrand ? [initialBrand] : [],
    }));
    setPage(1);
  }, [initialCategory, initialBrand]);

  useEffect(() => {
    let isMounted = true;
    Promise.all([catalogService.getFlatCategories(), catalogService.getBrands()])
      .then(([nextCategories, nextBrands]) => {
        if (!isMounted) return;
        setCategories(nextCategories);
        setBrands(nextBrands);
      })
      .catch(() => {
        if (!isMounted) return;
        setCategories([]);
        setBrands([]);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const closeDropdown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest("[data-products-dropdown]")) {
        setOpenDropdown(null);
      }
    };

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenDropdown(null);
    };

    document.addEventListener("click", closeDropdown);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("click", closeDropdown);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const selectedCategoryLabel = localizeCatalogText(categories.find((item) => item.slug === filters.categories[0])?.name, language) || t("nav.categories");
  const selectedBrandLabel = brands.find((item) => item.slug === filters.brands[0])?.name ?? t("product.brand", "Brand");
  const selectedPriceLabel = useMemo(
    () =>
      priceRanges.find((range) => range.minPrice === filters.priceRange[0] && range.maxPrice === filters.priceRange[1])?.label ??
      "Xem theo giá",
    [filters.priceRange]
  );

  const applyCategory = (categorySlug: string) => {
    handleFiltersChange({ ...filters, categories: categorySlug ? [normalizeCategorySlug(categorySlug)] : [] });
    setOpenDropdown(null);
  };

  const applyBrand = (brandSlug: string) => {
    handleFiltersChange({ ...filters, brands: brandSlug ? [brandSlug] : [] });
    setOpenDropdown(null);
  };

  const applyPrice = (range: (typeof priceRanges)[number]) => {
    handleFiltersChange({ ...filters, priceRange: [range.minPrice, range.maxPrice] });
    setOpenDropdown(null);
  };

  const resetFilters = () => {
    handleFiltersChange({ categories: [], brands: [], priceRange: [0, 50000000], rating: 0, availability: false });
    setSortBy("newest");
    if (searchTerm) router.push(getProductsPageHref());
  };

  const pageTitle = searchTerm ? `Kết quả tìm kiếm "${searchTerm}"` : "Tất cả sản phẩm";
  const pageDescription = searchTerm
    ? "Các sản phẩm phù hợp với từ khóa, mã hàng, thương hiệu hoặc nhóm thiết bị bạn đang tìm."
    : "Cáp, hub, KVM, bộ chuyển đổi, thiết bị mạng và phụ kiện Huy Phát Electronics.";

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f5f5] text-slate-900">
      <Navbar />

      <main className="flex-1">
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-3 py-4 md:px-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
              <Link href="/" className="inline-flex items-center gap-1 text-slate-700 hover:text-[#4169e1]">
                <Home className="h-4 w-4" />
                Trang chủ
              </Link>
              <span>/</span>
              <span className="text-slate-900">Sản phẩm</span>
            </div>
            <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <h1 className="text-2xl font-extrabold md:text-3xl">{pageTitle}</h1>
                <p className="mt-1 text-sm font-medium text-slate-500">{pageDescription}</p>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold text-slate-700 md:w-[420px]">
                <div className="rounded-md border border-slate-200 bg-slate-50 px-2 py-2">Báo giá nhanh</div>
                <div className="rounded-md border border-slate-200 bg-slate-50 px-2 py-2">Hỗ trợ VAT</div>
                <div className="rounded-md border border-slate-200 bg-slate-50 px-2 py-2">Chính hãng</div>
              </div>
            </div>
          </div>
        </section>

        <section className="sticky top-[88px] z-30 border-y border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto max-w-7xl px-3 py-3 md:px-4">
            <div className="relative flex min-w-0 flex-wrap items-center gap-2">
              <button
                onClick={() => setShowMobileFilter(true)}
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md border border-[#4169e1] bg-white px-3 text-sm font-extrabold text-[#4169e1] md:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Bộ lọc
              </button>
              <FilterChip icon={<Filter className="h-4 w-4" />} label="Bộ lọc" className="hidden md:inline-flex" />
              {searchTerm ? <FilterChip icon={<Search className="h-4 w-4" />} label={searchTerm} /> : null}
              <FilterChip icon={<Truck className="h-4 w-4" />} label="Sẵn hàng" />
              <FilterChip icon={<Sparkles className="h-4 w-4" />} label="Hàng mới về" />
              <FilterChipButton
                active={filters.availability}
                icon={<Truck className="h-4 w-4" />}
                label="Sẵn hàng"
                onClick={() => {
                  handleFiltersChange({ ...filters, availability: !filters.availability });
                  setOpenDropdown(null);
                }}
              />
              <FilterChipButton
                active={sortBy === "newest"}
                icon={<Sparkles className="h-4 w-4" />}
                label="Hàng mới về"
                onClick={() => {
                  setSortBy("newest");
                  setPage(1);
                  setOpenDropdown(null);
                }}
              />
              <ProductsDropdown label={selectedCategoryLabel} isOpen={openDropdown === "category"} onToggle={() => setOpenDropdown((current) => (current === "category" ? null : "category"))}>
                <DropdownButton active={filters.categories.length === 0} label={t("category.all", "All categories")} onClick={() => applyCategory("")} />
                {categories.map((category) => (
                  <DropdownButton
                    key={category.id}
                    active={normalizeCategorySlug(filters.categories[0]) === normalizeCategorySlug(category.slug)}
                    label={localizeCatalogText(category.name, language)}
                    onClick={() => applyCategory(category.slug)}
                  />
                ))}
              </ProductsDropdown>
              <ProductsDropdown label={selectedBrandLabel} isOpen={openDropdown === "brand"} onToggle={() => setOpenDropdown((current) => (current === "brand" ? null : "brand"))}>
                <DropdownButton active={filters.brands.length === 0} label="Tất cả thương hiệu" onClick={() => applyBrand("")} />
                {brands.map((brand) => (
                  <DropdownButton key={brand.id} active={filters.brands[0] === brand.slug} label={brand.name} onClick={() => applyBrand(brand.slug)} />
                ))}
              </ProductsDropdown>
              <ProductsDropdown label={selectedPriceLabel} isOpen={openDropdown === "price"} onToggle={() => setOpenDropdown((current) => (current === "price" ? null : "price"))}>
                {priceRanges.map((range) => (
                  <DropdownButton key={range.label} active={filters.priceRange[0] === range.minPrice && filters.priceRange[1] === range.maxPrice} label={range.label} onClick={() => applyPrice(range)} />
                ))}
              </ProductsDropdown>
              {(searchTerm || filters.categories.length > 0 || filters.brands.length > 0 || filters.availability || filters.priceRange[0] > 0 || filters.priceRange[1] < 50000000 || sortBy !== "newest") ? (
                <button onClick={resetFilters} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-50">
                  <RefreshCw className="h-4 w-4" />
                  Xóa lọc
                </button>
              ) : null}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-3 py-5 md:px-4">
          <div>
            <aside className="hidden">
              <ProductFilterSidebar onFiltersChange={handleFiltersChange} initialCategories={initialCategory ? [initialCategory] : []} initialBrands={initialBrand ? [initialBrand] : []} />
            </aside>

            <div className="min-w-0 flex-1">
              <div className="mb-4 rounded-md border border-slate-200 bg-white p-3 shadow-sm">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">
                      {data
                        ? searchTerm
                          ? `${data.totalCount.toLocaleString("vi-VN")} kết quả cho "${searchTerm}"`
                          : `${data.totalCount.toLocaleString("vi-VN")} sản phẩm`
                        : "Đang tải sản phẩm"}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">Chọn bộ lọc hoặc sắp xếp để tìm nhanh hơn.</p>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      onClick={() => setShowMobileFilter(true)}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-sm font-bold text-slate-800 md:hidden"
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                      Bộ lọc
                    </button>
                    <select
                      value={sortBy}
                      onChange={(event) => {
                        setSortBy(event.target.value as typeof sortBy);
                        setPage(1);
                      }}
                      className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm font-bold text-slate-800 outline-none focus:border-[#4169e1]"
                    >
                      <option value="newest">Mới nhất</option>
                      <option value="popularity">Bán chạy</option>
                      <option value="price-asc">Giá thấp đến cao</option>
                      <option value="price-desc">Giá cao đến thấp</option>
                      <option value="rating">Đánh giá cao</option>
                    </select>
                  </div>
                </div>
              </div>

              {showMobileFilter ? (
                <div className="fixed inset-0 z-50 md:hidden">
                  <button className="absolute inset-0 bg-black/45" onClick={() => setShowMobileFilter(false)} aria-label="Đóng bộ lọc" />
                  <motion.div
                    initial={{ x: "-100%" }}
                    animate={{ x: 0 }}
                    exit={{ x: "-100%" }}
                    className="absolute bottom-0 left-0 top-0 w-[86vw] max-w-sm overflow-y-auto bg-white p-4 shadow-xl"
                  >
                    <button
                      onClick={() => setShowMobileFilter(false)}
                      className="mb-3 ml-auto flex h-9 w-9 items-center justify-center rounded-md bg-slate-100"
                      aria-label="Đóng"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <ProductFilterSidebar
                      onFiltersChange={handleFiltersChange}
                      onMobileClose={() => setShowMobileFilter(false)}
                      initialCategories={initialCategory ? [initialCategory] : []}
                      initialBrands={initialBrand ? [initialBrand] : []}
                    />
                  </motion.div>
                </div>
              ) : null}

              {isLoading ? (
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
                  {Array.from({ length: 12 }).map((_, index) => (
                    <Skeleton key={index} className="h-[360px] rounded-md" />
                  ))}
                </div>
              ) : error ? (
                <div className="rounded-md border border-blue-100 bg-white px-4 py-12 text-center shadow-sm">
                  <p className="mb-4 text-sm font-semibold text-slate-600">Không tải được danh sách sản phẩm.</p>
                  <Button variant="primary" onClick={() => window.location.reload()}>
                    Tải lại
                  </Button>
                </div>
              ) : data && visibleProducts.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
                    {visibleProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        {...product}
                        specs={product.attributes?.slice(0, 3).map((item) => `${item.name}: ${item.value}`).join(" | ")}
                        badge={product.badges?.[0]}
                        discountPercent={product.discount}
                      />
                    ))}
                  </div>

                  <Pagination page={page} totalPages={data.pageCount} onPageChange={setPage} />
                  <div className="hidden">
                    <Button variant="outline" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
                      Trang trước
                    </Button>
                    {Array.from({ length: Math.min(5, data.pageCount) }).map((_, index) => {
                      const pageNumber = index + 1;
                      return (
                        <Button
                          key={pageNumber}
                          variant={page === pageNumber ? "primary" : "outline"}
                          className="h-10 w-10 p-0"
                          onClick={() => setPage(pageNumber)}
                        >
                          {pageNumber}
                        </Button>
                      );
                    })}
                    <Button
                      variant="outline"
                      disabled={page === data.pageCount}
                      onClick={() => setPage((value) => Math.min(data.pageCount, value + 1))}
                    >
                      Trang sau
                    </Button>
                  </div>
                </>
              ) : (
                <div className="rounded-md border border-slate-200 bg-white px-4 py-12 text-center shadow-sm">
                  <p className="text-sm font-semibold text-slate-600">Không tìm thấy sản phẩm phù hợp.</p>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
