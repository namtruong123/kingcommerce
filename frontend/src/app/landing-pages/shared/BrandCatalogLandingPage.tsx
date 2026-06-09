"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Filter, Grid, List, PackageCheck, Search, Sparkles, Star, Truck } from "lucide-react";
import { Footer, Navbar } from "@/components/layout";
import { ProductCard } from "@/components/ecommerce";
import { brandConfigs, type BrandConfig } from "@/app/landing-pages/shared/brand-data";
import { useBrandLandingProducts, type LandingProduct } from "@/app/landing-pages/shared/useBrandLandingProducts";
import { useLocalization } from "@/lib/i18n/useLocalization";

type Props = {
  brandKey: keyof typeof brandConfigs;
  brandTerms: string[];
  accentClass?: string;
};

export function BrandCatalogLandingPage({
  brandKey,
  brandTerms,
  accentClass = "from-blue-600 to-cyan-500",
}: Props) {
  const brand = brandConfigs[brandKey] as BrandConfig;
  const { products, hasProducts } = useBrandLandingProducts(brandTerms, 72);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState("newest");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000000]);
  const [currentPage, setCurrentPage] = useState(1);
  const { formatCurrency } = useLocalization();
  const itemsPerPage = 12;

  const filteredProducts = useMemo(() => {
    const result = products.filter((product) => product.price >= priceRange[0] && product.price <= priceRange[1]);

    return [...result].sort((a, b) => {
      switch (sortBy) {
        case "price-low":
          return a.price - b.price;
        case "price-high":
          return b.price - a.price;
        case "popular":
          return b.soldCount - a.soldCount;
        case "rating":
          return b.rating - a.rating;
        case "newest":
        default:
          return 0;
      }
    });
  }, [products, sortBy, priceRange]);

  const paginatedProducts = useMemo(() => {
    const startIdx = (currentPage - 1) * itemsPerPage;
    return filteredProducts.slice(startIdx, startIdx + itemsPerPage);
  }, [filteredProducts, currentPage]);

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);

  return (
    <>
      <Navbar />
      <main className="min-h-screen overflow-hidden bg-slate-50 text-slate-950">
        <section className="relative overflow-hidden bg-slate-950">
          <Image src={brand.banner} alt={brand.name} fill priority sizes="100vw" className="object-cover opacity-45" />
          <div className={`absolute inset-0 bg-gradient-to-br ${accentClass} opacity-80`} />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(2,6,23,0.9),rgba(2,6,23,0.52),rgba(2,6,23,0.24))]" />

          <div className="relative mx-auto grid min-h-[520px] max-w-7xl items-center gap-8 px-4 py-16 md:px-6 lg:grid-cols-[0.92fr_1.08fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-4 py-2 text-xs font-black uppercase text-white backdrop-blur">
                <Sparkles className="h-4 w-4" />
                Chuyên trang thương hiệu
              </p>
              <h1 className="mt-6 text-[clamp(2.8rem,6vw,6rem)] font-black leading-none text-white">{brand.name}</h1>
              <p className="mt-5 max-w-2xl text-base font-medium leading-8 text-white/82 md:text-lg">{brand.description}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                {hasProducts ? (
                  <a href="#san-pham" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-black text-slate-950 shadow-xl transition hover:-translate-y-0.5">
                    Xem sản phẩm thật
                    <ArrowRight className="h-4 w-4" />
                  </a>
                ) : null}
                <Link href={`/san-pham?brand=${brand.slug}`} className="inline-flex h-12 items-center rounded-full border border-white/24 bg-white/10 px-6 text-sm font-black text-white backdrop-blur transition hover:bg-white/18">
                  Vào catalog
                </Link>
              </div>
            </div>

            {hasProducts ? (
              <div className="hidden grid-cols-2 gap-3 lg:grid">
                {products.slice(0, 4).map((product, index) => (
                  <HeroProduct key={product.id} product={product} large={index === 0} />
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <section className="relative z-10 -mt-10 px-4 md:px-6">
          <div className="mx-auto grid max-w-7xl gap-3 md:grid-cols-4">
            {brand.features.map((feature) => (
              <article key={feature.title} className="rounded-md border border-white bg-white p-5 shadow-[0_18px_48px_rgba(15,23,42,0.08)]">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-md bg-blue-50 text-[#4169e1]">
                  <PackageCheck className="h-5 w-5" />
                </div>
                <h2 className="text-base font-black text-slate-950">{feature.title}</h2>
                <p className="mt-2 text-sm font-medium leading-6 text-slate-600">{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="px-4 py-14 md:px-6 md:py-18">
          <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.82fr_1.18fr]">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[#4169e1]">Giới thiệu</p>
              <h2 className="mt-3 text-[clamp(2rem,3.8vw,3.8rem)] font-black leading-[1.08] text-slate-950">
                Hàng có sẵn được đẩy trực tiếp từ catalog.
              </h2>
            </div>
            <p className="text-base font-medium leading-8 text-slate-600 md:text-lg">{brand.about}</p>
          </div>
        </section>

        {hasProducts ? (
          <section id="san-pham" className="scroll-mt-24 bg-white px-4 py-14 md:px-6 md:py-18">
            <div className="mx-auto max-w-7xl">
              <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-[#4169e1]">Sản phẩm thật</p>
                  <h2 className="mt-2 text-3xl font-black text-slate-950 md:text-4xl">Catalog {brand.name}</h2>
                  <p className="mt-2 text-sm font-semibold text-slate-500">
                    Hiển thị {paginatedProducts.length} trên {filteredProducts.length} sản phẩm có dữ liệu.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} className="h-11 rounded-full border border-slate-200 bg-white px-4 text-sm font-bold text-slate-800 shadow-sm">
                    <option value="newest">Mới nhất</option>
                    <option value="popular">Bán chạy</option>
                    <option value="rating">Đánh giá cao</option>
                    <option value="price-low">Giá thấp</option>
                    <option value="price-high">Giá cao</option>
                  </select>
                  <div className="hidden rounded-full border border-slate-200 bg-white p-1 shadow-sm md:flex">
                    <button onClick={() => setViewMode("grid")} className={`flex h-9 w-10 items-center justify-center rounded-full ${viewMode === "grid" ? "bg-[#4169e1] text-white" : "text-slate-500"}`}>
                      <Grid className="h-4 w-4" />
                    </button>
                    <button onClick={() => setViewMode("list")} className={`flex h-9 w-10 items-center justify-center rounded-full ${viewMode === "list" ? "bg-[#4169e1] text-white" : "text-slate-500"}`}>
                      <List className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
                <aside className="hidden rounded-md border border-slate-200 bg-slate-50 p-5 lg:block">
                  <div className="flex items-center gap-2 text-sm font-black text-slate-950">
                    <Filter className="h-4 w-4 text-[#4169e1]" />
                    Bộ lọc
                  </div>
                  <label className="mt-5 block text-sm font-bold text-slate-800">Khoảng giá</label>
                  <div className="mt-3 space-y-3">
                    <input type="range" min="0" max="10000000" value={priceRange[0]} onChange={(event) => setPriceRange([Number(event.target.value), priceRange[1]])} className="w-full accent-[#4169e1]" />
                    <input type="range" min="0" max="10000000" value={priceRange[1]} onChange={(event) => setPriceRange([priceRange[0], Number(event.target.value)])} className="w-full accent-[#4169e1]" />
                    <div className="flex justify-between text-xs font-bold text-slate-500">
                      <span>{formatCurrency(priceRange[0])}</span>
                      <span>{formatCurrency(priceRange[1])}</span>
                    </div>
                  </div>
                </aside>

                <div>
                  {paginatedProducts.length ? (
                    viewMode === "grid" ? (
                      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                        {paginatedProducts.map((product) => (
                          <ProductCard key={product.id} {...product} />
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {paginatedProducts.map((product) => (
                          <ListProduct key={product.id} product={product} />
                        ))}
                      </div>
                    )
                  ) : (
                    <div className="flex min-h-80 items-center justify-center rounded-md border border-slate-200 bg-slate-50">
                      <div className="text-center">
                        <Search className="mx-auto mb-3 h-10 w-10 text-slate-300" />
                        <p className="text-sm font-bold text-slate-500">Chưa có sản phẩm phù hợp với bộ lọc.</p>
                      </div>
                    </div>
                  )}

                  {totalPages > 1 ? (
                    <div className="mt-8 flex items-center justify-center gap-2">
                      {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                        <button key={page} onClick={() => setCurrentPage(page)} className={`h-10 min-w-10 rounded-full px-3 text-sm font-black ${currentPage === page ? "bg-[#4169e1] text-white" : "border border-slate-200 bg-white text-slate-700"}`}>
                          {page}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </section>
        ) : null}
      </main>
      <Footer />
    </>
  );
}

function HeroProduct({ product, large = false }: { product: LandingProduct; large?: boolean }) {
  const { formatCurrency } = useLocalization();

  return (
    <Link href={`/san-pham/${product.slug}`} className={`group relative overflow-hidden rounded-md border border-white/20 bg-white/92 p-4 shadow-2xl transition hover:-translate-y-1 ${large ? "row-span-2 min-h-[340px]" : "min-h-[166px]"}`}>
      <div className={`relative ${large ? "h-56" : "h-24"}`}>
        <Image src={product.image} alt={product.name} fill sizes={large ? "420px" : "240px"} className="object-contain transition duration-500 group-hover:scale-105" />
      </div>
      <p className="mt-3 text-[11px] font-black uppercase text-[#4169e1]">{product.brand}</p>
      <h3 className="mt-1 line-clamp-2 text-sm font-black leading-5 text-slate-950">{product.name}</h3>
      <p className="mt-2 text-base font-black text-red-600">{formatCurrency(product.price)}</p>
    </Link>
  );
}

function ListProduct({ product }: { product: LandingProduct }) {
  const { formatCurrency } = useLocalization();

  return (
    <Link href={`/san-pham/${product.slug}`} className="grid gap-4 rounded-md border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-200 hover:shadow-md sm:grid-cols-[128px_1fr_auto] sm:items-center">
      <div className="relative aspect-square overflow-hidden rounded-md bg-slate-50">
        <Image src={product.image} alt={product.name} fill sizes="128px" className="object-contain p-3" />
      </div>
      <div>
        <p className="text-[11px] font-black uppercase text-[#4169e1]">{product.brand}</p>
        <h3 className="mt-1 line-clamp-2 text-base font-black text-slate-950">{product.name}</h3>
        {product.specs ? <p className="mt-2 line-clamp-2 text-sm font-semibold leading-6 text-slate-500">{product.specs}</p> : null}
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold text-slate-500">
          <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />{product.rating || "Mới"}</span>
          <span className="inline-flex items-center gap-1"><Truck className="h-3.5 w-3.5" />Còn {product.stock} sản phẩm</span>
        </div>
      </div>
      <div className="text-left sm:text-right">
        <p className="text-xl font-black text-red-600">{formatCurrency(product.price)}</p>
        {product.originalPrice ? <p className="text-sm font-semibold text-slate-400 line-through">{formatCurrency(product.originalPrice)}</p> : null}
      </div>
    </Link>
  );
}
