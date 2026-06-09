"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  Home,
  PackageCheck,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { Footer, Navbar } from "@/components/layout";
import { ProductCard } from "@/components/ecommerce/ProductCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import { useProducts } from "@/hooks/useProducts";
import { getCategoryPageHref, getCategoryPageMeta, normalizeCategorySlug } from "@/lib/category-routes";
import type { CategoryBrand } from "@/lib/category-routes";
import type { ProductsQueryParams } from "@/services/product.service";

type SortBy = NonNullable<ProductsQueryParams["sortBy"]>;

const sortOptions: Array<{ label: string; value: SortBy }> = [
  { label: "Mới nhất", value: "newest" },
  { label: "Bán chạy", value: "popularity" },
  { label: "Giá thấp - cao", value: "price-asc" },
  { label: "Giá cao - thấp", value: "price-desc" },
  { label: "Đánh giá cao", value: "rating" },
];

const priceRanges = [
  { label: "Dưới 300K", minPrice: 0, maxPrice: 300000 },
  { label: "300K - 1 triệu", minPrice: 300000, maxPrice: 1000000 },
  { label: "1 - 3 triệu", minPrice: 1000000, maxPrice: 3000000 },
  { label: "Trên 3 triệu", minPrice: 3000000, maxPrice: undefined },
];

const bannerToneClass = {
  blue: "from-[#123a91]/95 via-[#4169e1]/70 to-[#5eb6ff]/30",
  orange: "from-[#7a2d00]/95 via-[#ff9418]/75 to-[#ffd29a]/25",
  slate: "from-slate-950/95 via-slate-800/75 to-slate-500/25",
};

export default function CategoryPage() {
  return (
    <Suspense fallback={<CategoryPageShell />}>
      <CategoryPageContent />
    </Suspense>
  );
}

function CategoryPageShell() {
  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-7xl px-3 py-5 md:px-4">
        <Skeleton className="h-8 w-72 rounded-md" />
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Skeleton className="h-28 rounded-md" />
          <Skeleton className="h-28 rounded-md" />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-80 rounded-md" />
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}

function CategoryPageContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const subcategoryScrollRef = useRef<HTMLDivElement>(null);
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const meta = useMemo(() => getCategoryPageMeta(slug), [slug]);

  const initialMinPrice = Number(searchParams.get("minPrice") ?? 0);
  const initialMaxPrice = Number(searchParams.get("maxPrice") ?? 0);
  const initialBrand = searchParams.get("brand") ?? "";
  const initialSortBy = (searchParams.get("sortBy") as SortBy | null) ?? "newest";

  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<SortBy>(initialSortBy);
  const [brand, setBrand] = useState(initialBrand);
  const [minPrice, setMinPrice] = useState(Number.isFinite(initialMinPrice) ? initialMinPrice : 0);
  const [maxPrice, setMaxPrice] = useState(Number.isFinite(initialMaxPrice) ? initialMaxPrice : 0);
  const [selectedCriteria, setSelectedCriteria] = useState<string[]>([]);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const { data, isLoading, error } = useProducts({
    pageNumber: page,
    pageSize: 20,
    category: meta.querySlug,
    brand: brand || undefined,
    minPrice: minPrice || undefined,
    maxPrice: maxPrice || undefined,
    sortBy,
  });

  const visibleProducts = useMemo(
    () =>
      data?.data.filter((product) => {
        if (isUgreenProduct(product.brand, product.name)) return false;
        if (selectedCriteria.includes("Sẵn hàng") && product.stock <= 0) return false;
        return true;
      }) ?? [],
    [data, selectedCriteria]
  );
  const visibleTotalCount = data ? (visibleProducts.length === data.data.length ? data.totalCount : visibleProducts.length) : 0;

  const activePriceLabel =
    priceRanges.find((range) => range.minPrice === minPrice && (range.maxPrice ?? 0) === maxPrice)?.label ?? "Xem theo giá";
  const activeBrandLabel = meta.brands.find((item) => item.slug === brand)?.name ?? "Thương hiệu";

  const toggleCriteria = (value: string) => {
    setSelectedCriteria((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]));
  };

  const applyPrice = (range: (typeof priceRanges)[number]) => {
    setMinPrice(range.minPrice);
    setMaxPrice(range.maxPrice ?? 0);
    setPage(1);
  };

  const resetFilters = () => {
    setBrand("");
    setMinPrice(0);
    setMaxPrice(0);
    setSelectedCriteria([]);
    setSortBy("newest");
    setPage(1);
  };

  const scrollRow = (ref: React.RefObject<HTMLDivElement | null>, direction: "left" | "right") => {
    ref.current?.scrollBy({
      left: direction === "left" ? -320 : 320,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    const closeDropdown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest("[data-category-dropdown]")) {
        setOpenDropdown(null);
      }
    };

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenDropdown(null);
      }
    };

    document.addEventListener("click", closeDropdown);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("click", closeDropdown);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <Navbar />

      <main>
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-3 py-3 md:px-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
              <Link href="/" className="inline-flex items-center gap-1 text-slate-700 hover:text-[#4169e1]">
                <Home className="h-4 w-4" />
                Trang chủ
              </Link>
              <span>/</span>
              <Link href="/san-pham" className="hover:text-[#4169e1]">
                Sản phẩm
              </Link>
              <span>/</span>
              <span className="text-slate-900">{meta.shortTitle}</span>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-2.5 pb-4 pt-3 md:px-4">
          <div className="grid gap-3 md:grid-cols-2">
            {meta.banners.map((banner) => (
              <Link
                key={banner.title}
                href={getCategoryPageHref(meta.querySlug)}
                className="group relative min-h-[112px] overflow-hidden rounded-md border border-slate-200 bg-slate-900 shadow-sm"
              >
                <Image
                  src={banner.image}
                  alt={banner.title}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover transition duration-300 group-hover:scale-105"
                />
                <div className={`absolute inset-0 bg-gradient-to-r ${bannerToneClass[banner.tone]}`} />
                <div className="relative z-10 flex h-full min-h-[112px] flex-col justify-center px-4 py-3 text-white md:px-5">
                  <p className="text-lg font-black leading-6 md:text-xl">{banner.title}</p>
                  <p className="mt-1 max-w-lg text-xs font-semibold leading-5 text-white/90 md:text-sm">{banner.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <h1 className="text-2xl font-black leading-tight md:text-3xl">{meta.title}</h1>
                <p className="mt-2 max-w-3xl text-sm font-medium leading-6 text-slate-600">{meta.intro}</p>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-extrabold text-slate-700 md:w-[390px]">
                <span className="rounded-md border border-blue-100 bg-blue-50 px-2 py-2 text-[#4169e1]">Báo giá nhanh</span>
                <span className="rounded-md border border-orange-100 bg-orange-50 px-2 py-2 text-[#c26008]">Có VAT</span>
                <span className="rounded-md border border-emerald-100 bg-emerald-50 px-2 py-2 text-emerald-700">Giao toàn quốc</span>
              </div>
            </div>

            {meta.subcategories.length > 0 ? (
              <div className="mt-4 grid grid-cols-[28px_minmax(0,1fr)_28px] items-center gap-2">
                <button
                  type="button"
                  aria-label="Cuộn danh mục sang trái"
                  onClick={() => scrollRow(subcategoryScrollRef, "left")}
                  className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 text-slate-500 transition hover:bg-blue-50 hover:text-[#4169e1]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div
                  ref={subcategoryScrollRef}
                  className="flex min-w-0 gap-2 overflow-x-auto scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {meta.subcategories.map((item) => (
                    <Link
                      key={item.slug}
                      href={getCategoryPageHref(item.slug)}
                      className={`shrink-0 rounded-md border px-3 py-2 text-sm font-bold transition ${
                        normalizeCategorySlug(item.slug) === normalizeCategorySlug(meta.querySlug)
                          ? "border-[#4169e1] bg-blue-50 text-[#4169e1]"
                          : "border-slate-200 bg-white text-slate-800 hover:border-blue-200 hover:text-[#4169e1]"
                      }`}
                    >
                      {item.name}
                    </Link>
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="Cuộn danh mục sang phải"
                  onClick={() => scrollRow(subcategoryScrollRef, "right")}
                  className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 text-slate-500 transition hover:bg-blue-50 hover:text-[#4169e1]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            ) : null}
          </div>
        </section>

        <section className="sticky top-[104px] z-30 border-y border-slate-200 bg-white/95 backdrop-blur md:top-[88px]">
          <div className="mx-auto max-w-7xl px-2.5 py-2 md:px-4 md:py-3">
            <div className="relative flex min-w-0 items-center gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] md:flex-wrap md:overflow-visible md:pb-0 [&::-webkit-scrollbar]:hidden">
              <button
                onClick={() => setShowMobileFilters(true)}
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md border border-[#4169e1] bg-white px-3 text-sm font-extrabold text-[#4169e1] md:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Bộ lọc
              </button>
              <FilterChip active={false} icon={<Filter className="h-4 w-4" />} label="Bộ lọc" className="hidden md:inline-flex" />
              <FilterChip active={false} icon={<Truck className="h-4 w-4" />} label="Sẵn hàng" />
              <FilterChip active={false} icon={<Sparkles className="h-4 w-4" />} label="Hàng mới về" />
              <FilterChipButton active={selectedCriteria.includes("Sẵn hàng")} icon={<Truck className="h-4 w-4" />} label="Sẵn hàng" onClick={() => toggleCriteria("Sẵn hàng")} />
              <FilterChipButton
                active={sortBy === "newest" && selectedCriteria.includes("Hàng mới về")}
                icon={<Sparkles className="h-4 w-4" />}
                label="Hàng mới về"
                onClick={() => {
                  setSortBy("newest");
                  setPage(1);
                  setSelectedCriteria((current) => (current.includes("Hàng mới về") ? current.filter((item) => item !== "Hàng mới về") : [...current, "Hàng mới về"]));
                }}
              />
              <PriceDropdown
                label={activePriceLabel}
                isOpen={openDropdown === "price"}
                onToggle={() => setOpenDropdown((current) => (current === "price" ? null : "price"))}
                onSelect={(range) => {
                  applyPrice(range);
                  setOpenDropdown(null);
                }}
              />
              {meta.brands.length > 0 ? (
                <BrandDropdown
                  label={activeBrandLabel}
                  brands={meta.brands}
                  selectedBrand={brand}
                  isOpen={openDropdown === "brand"}
                  onToggle={() => setOpenDropdown((current) => (current === "brand" ? null : "brand"))}
                  onSelect={(nextBrand) => {
                    setBrand(nextBrand);
                    setPage(1);
                    setOpenDropdown(null);
                  }}
                />
              ) : null}
              {meta.filterGroups.slice(0, 4).map((group) => (
                <DropdownFilter
                  key={group.title}
                  title={group.title}
                  options={group.options}
                  selected={selectedCriteria}
                  onToggle={toggleCriteria}
                  isOpen={openDropdown === group.title}
                  onOpenChange={() => setOpenDropdown((current) => (current === group.title ? null : group.title))}
                />
              ))}
              {(brand || minPrice || maxPrice || selectedCriteria.length > 0 || sortBy !== "newest") && (
                <button
                  onClick={resetFilters}
                  className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="h-4 w-4" />
                  Xóa lọc
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-2.5 py-4 pb-8 md:px-4 md:py-5">
          <div className="grid gap-4">
            <aside className="hidden">
              <div className="sticky top-[154px] rounded-md border border-slate-200 bg-white p-3 shadow-sm">
                <p className="mb-3 text-sm font-black text-slate-900">Thương hiệu</p>
                <div className="grid gap-2">
                  <BrandButton label="Tất cả" active={!brand} onClick={() => setBrand("")} />
                  {meta.brands.map((item) => (
                    <BrandButton
                      key={item.slug}
                      label={item.name}
                      active={brand === item.slug}
                      onClick={() => {
                        setBrand(item.slug);
                        setPage(1);
                      }}
                    />
                  ))}
                </div>
              </div>
            </aside>

            <div className="min-w-0">
              <div className="mb-3 rounded-xl border border-blue-100 bg-white p-3 shadow-sm md:mb-4 md:rounded-md md:border-slate-200">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                  <div>
                    <p className="text-sm font-black text-slate-900">
                      {data ? `${visibleTotalCount.toLocaleString("vi-VN")} sản phẩm ${meta.shortTitle}` : "Đang tải sản phẩm"}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-500">Lọc theo thương hiệu, mức giá và tiêu chí để tìm đúng mã nhanh hơn.</p>
                  </div>
                  <div className="flex min-w-0 gap-2 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0">
                      {sortOptions.map((item) => (
                        <button
                          key={item.value}
                          onClick={() => {
                            setSortBy(item.value);
                            setPage(1);
                          }}
                          className={`h-9 shrink-0 rounded-md border px-3 text-xs font-extrabold transition ${
                            sortBy === item.value
                              ? "border-[#4169e1] bg-blue-50 text-[#4169e1]"
                              : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                  </div>
                </div>
              </div>

              {meta.brands.length > 0 ? (
                <div className="hidden">
                  <BrandButton label="Tất cả" active={!brand} onClick={() => setBrand("")} compact />
                  {meta.brands.map((item) => (
                    <BrandButton
                      key={item.slug}
                      label={item.name}
                      active={brand === item.slug}
                      compact
                      onClick={() => {
                        setBrand(item.slug);
                        setPage(1);
                      }}
                    />
                  ))}
                </div>
              ) : null}

              {isLoading ? (
                <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3 xl:grid-cols-4">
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
                  <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3 xl:grid-cols-4">
                    {visibleProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        {...product}
                        specs={product.attributes?.slice(0, 3).map((item) => `${item.name}: ${item.value}`).join(" | ")}
                        badge={product.badges?.[0] ?? (product.stock > 0 ? "Sẵn hàng" : undefined)}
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
                    <Button variant="outline" disabled={page === data.pageCount} onClick={() => setPage((value) => Math.min(data.pageCount, value + 1))}>
                      Trang sau
                    </Button>
                  </div>
                </>
              ) : (
                <div className="rounded-md border border-slate-200 bg-white px-4 py-12 text-center shadow-sm">
                  <PackageCheck className="mx-auto h-10 w-10 text-slate-300" />
                  <p className="mt-3 text-sm font-black text-slate-900">Chưa có sản phẩm phù hợp</p>
                  <p className="mx-auto mt-1 max-w-md text-sm font-medium leading-6 text-slate-500">
                    Bạn có thể xóa bớt bộ lọc hoặc liên hệ Huy Phát để kiểm tra mã hàng tương đương.
                  </p>
                  <Button variant="primary" className="mt-4" onClick={resetFilters}>
                    Xóa bộ lọc
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-4 px-3 pb-8 md:px-4 lg:grid-cols-[minmax(0,1fr)_330px]">
          <div className="rounded-md border border-slate-200 bg-white p-4 shadow-sm md:p-5">
            <p className="text-lg font-black text-slate-900">Tư vấn chọn {meta.shortTitle} tại Huy Phát Electronics</p>
            <p className="mt-2 text-sm font-medium leading-6 text-slate-600">{meta.intro}</p>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {meta.buyingNotes.map((note, index) => (
                <div key={note} className="rounded-md border border-slate-200 bg-slate-50 p-3">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#4169e1] text-xs font-black text-white">{index + 1}</span>
                  <p className="mt-2 text-sm font-semibold leading-6 text-slate-700">{note}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-base font-black text-slate-900">Câu hỏi thường gặp</p>
            <div className="mt-3 divide-y divide-slate-100">
              {meta.faqs.map((item) => (
                <details key={item.question} className="group py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-extrabold text-slate-900">
                    {item.question}
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition group-open:rotate-180" />
                  </summary>
                  <p className="mt-2 text-sm font-medium leading-6 text-slate-600">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {showMobileFilters ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button className="absolute inset-0 bg-black/45" onClick={() => setShowMobileFilters(false)} aria-label="Đóng bộ lọc" />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            className="absolute inset-x-0 bottom-0 max-h-[82vh] overflow-y-auto rounded-t-xl bg-white p-4 shadow-xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-base font-black text-slate-900">Bộ lọc</p>
              <button onClick={() => setShowMobileFilters(false)} className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100" aria-label="Đóng">
                <X className="h-4 w-4" />
              </button>
            </div>

            <FilterPanel
              groups={meta.filterGroups}
              selectedCriteria={selectedCriteria}
              onToggleCriteria={toggleCriteria}
              onSelectPrice={applyPrice}
              onClose={() => setShowMobileFilters(false)}
            />
          </motion.div>
        </div>
      ) : null}

      <Footer />
    </div>
  );
}

function isUgreenProduct(brand?: string, name?: string) {
  const value = `${brand ?? ""} ${name ?? ""}`.toLowerCase();
  return value.includes("ugreen");
}

function FilterChip({ label, icon, active, className = "" }: { label: string; icon?: React.ReactNode; active?: boolean; className?: string }) {
  if (label === "Sẵn hàng" || label === "Hàng mới về" || label.includes("Sáºµn") || label.includes("HÃ ng")) return null;

  return (
    <span
      className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-md border px-3 text-sm font-bold ${
        active ? "border-[#4169e1] bg-blue-50 text-[#4169e1]" : "border-slate-200 bg-white text-slate-800"
      } ${className}`}
    >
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
  className = "",
}: {
  label: string;
  icon?: React.ReactNode;
  active?: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-md border px-3 text-sm font-bold transition ${
        active ? "border-[#4169e1] bg-blue-50 text-[#4169e1]" : "border-slate-200 bg-white text-slate-800 hover:border-blue-200"
      } ${className}`}
    >
      {icon}
      {label}
    </button>
  );
}

function PriceDropdown({
  label,
  isOpen,
  onToggle,
  onSelect,
}: {
  label: string;
  isOpen: boolean;
  onToggle: () => void;
  onSelect: (range: (typeof priceRanges)[number]) => void;
}) {
  return (
    <div className="relative shrink-0" data-category-dropdown onClick={(event) => event.stopPropagation()}>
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
        <div className="absolute left-0 top-full z-50 mt-2 w-56 rounded-md border border-slate-200 bg-white p-2 opacity-100 shadow-lg">
          {priceRanges.map((range) => (
            <button
              key={range.label}
              type="button"
              onClick={() => onSelect(range)}
              className="block w-full rounded-md px-3 py-2 text-left text-sm font-bold text-slate-700 hover:bg-blue-50 hover:text-[#4169e1]"
            >
              {range.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function BrandDropdown({
  label,
  brands,
  selectedBrand,
  isOpen,
  onToggle,
  onSelect,
}: {
  label: string;
  brands: CategoryBrand[];
  selectedBrand: string;
  isOpen: boolean;
  onToggle: () => void;
  onSelect: (brand: string) => void;
}) {
  return (
    <div className="relative shrink-0" data-category-dropdown onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className={`inline-flex h-10 items-center gap-2 rounded-md border bg-white px-3 text-sm font-bold transition ${
          isOpen || selectedBrand ? "border-[#4169e1] text-[#4169e1] shadow-sm" : "border-slate-200 text-slate-800 hover:border-blue-200"
        }`}
      >
        {label}
        <ChevronDown className={`h-4 w-4 transition ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen ? (
        <div className="absolute left-0 top-full z-50 mt-2 w-64 rounded-md border border-slate-200 bg-white p-2 opacity-100 shadow-lg">
          <button
            type="button"
            onClick={() => onSelect("")}
            className={`block w-full rounded-md px-3 py-2 text-left text-sm font-bold ${
              !selectedBrand ? "bg-blue-50 text-[#4169e1]" : "text-slate-700 hover:bg-blue-50 hover:text-[#4169e1]"
            }`}
          >
            Tất cả thương hiệu
          </button>
          {brands.map((brand) => (
            <button
              key={brand.slug}
              type="button"
              onClick={() => onSelect(brand.slug)}
              className={`mt-1 block w-full rounded-md px-3 py-2 text-left text-sm font-bold ${
                selectedBrand === brand.slug ? "bg-blue-50 text-[#4169e1]" : "text-slate-700 hover:bg-blue-50 hover:text-[#4169e1]"
              }`}
            >
              {brand.name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function DropdownFilter({
  title,
  options,
  selected,
  onToggle,
  isOpen,
  onOpenChange,
}: {
  title: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  isOpen: boolean;
  onOpenChange: () => void;
}) {
  return (
    <div className="relative shrink-0" data-category-dropdown onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        onClick={onOpenChange}
        aria-expanded={isOpen}
        className={`inline-flex h-10 items-center gap-2 rounded-md border bg-white px-3 text-sm font-bold transition ${
          isOpen ? "border-[#4169e1] text-[#4169e1] shadow-sm" : "border-slate-200 text-slate-800 hover:border-blue-200"
        }`}
      >
        {title}
        <ChevronDown className={`h-4 w-4 transition ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen ? (
        <div className="absolute left-0 top-full z-50 mt-2 w-64 rounded-md border border-slate-200 bg-white p-2 opacity-100 shadow-lg">
          <div className="flex flex-wrap gap-2">
            {options.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => onToggle(option)}
                className={`rounded-md border px-3 py-2 text-xs font-bold ${
                  selected.includes(option) ? "border-[#4169e1] bg-blue-50 text-[#4169e1]" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function BrandButton({ label, active, onClick, compact = false }: { label: string; active: boolean; onClick: () => void; compact?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-md border text-sm font-extrabold transition ${
        compact ? "h-10 shrink-0 px-3" : "min-h-10 px-3 py-2 text-left"
      } ${active ? "border-[#4169e1] bg-blue-50 text-[#4169e1]" : "border-slate-200 bg-white text-slate-800 hover:border-blue-200"}`}
    >
      {label}
    </button>
  );
}

function FilterPanel({
  groups,
  selectedCriteria,
  onToggleCriteria,
  onSelectPrice,
  onClose,
}: {
  groups: Array<{ title: string; options: string[] }>;
  selectedCriteria: string[];
  onToggleCriteria: (value: string) => void;
  onSelectPrice: (range: (typeof priceRanges)[number]) => void;
  onClose: () => void;
}) {
  return (
    <div>
      <div className="mb-4">
        <p className="mb-2 text-sm font-black text-slate-900">Mức giá</p>
        <div className="flex flex-wrap gap-2">
          {priceRanges.map((range) => (
            <button key={range.label} onClick={() => onSelectPrice(range)} className="rounded-md border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700">
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {groups.map((group) => (
        <div key={group.title} className="mb-4">
          <p className="mb-2 text-sm font-black text-slate-900">{group.title}</p>
          <div className="flex flex-wrap gap-2">
            {group.options.map((option) => (
              <button
                key={option}
                onClick={() => onToggleCriteria(option)}
                className={`rounded-md border px-3 py-2 text-sm font-bold ${
                  selectedCriteria.includes(option) ? "border-[#4169e1] bg-blue-50 text-[#4169e1]" : "border-slate-200 text-slate-700"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      ))}

      <button onClick={onClose} className="mt-2 flex h-11 w-full items-center justify-center rounded-md bg-[#4169e1] text-sm font-black text-white">
        Xem kết quả
      </button>
    </div>
  );
}
