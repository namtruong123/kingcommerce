"use client";

import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  Filter,
  Grid,
  List,
  Search,
  X,
} from "lucide-react";
import { Navbar, Footer } from "@/components/layout";
import { ProductCard } from "@/components/ecommerce";
import { catalogService, CatalogBrand } from "@/services/catalog.service";
import { Pagination } from "@/components/ui/Pagination";

interface Product {
  id: string;
  name: string;
  brand: string;
  image: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  soldCount: number;
  badge?: string;
  isSale?: boolean;
  discountPercent?: number;
  specs?: string;
}

const brandDescriptions: Record<string, { description: string; about: string }> = {
  unitek: {
    description:
      "UNITEK - Giải pháp chuyển đổi tín hiệu hàng đầu thế giới. Cáp, hub, và bộ chuyển đổi chất lượng cao cho mọi thiết bị.",
    about:
      "UNITEK là thương hiệu chuyên dụng cụu chuyển đổi tín hiệu với hơn 15 năm kinh nghiệm. Sản phẩm được tin dùng bởi hàng triệu người dùng trên toàn thế giới.",
  },
  "mt-viki": {
    description:
      "MT-VIKI - Thiết bị mạng và HDMI Matrix cao cấp. Giải pháp trình chiếu, lắp đặt và kiểm soát tín hiệu video chuyên nghiệp.",
    about:
      "MT-VIKI chuyên cung cấp các thiết bị mạng, bộ chuyển mạch HDMI và giải pháp cho hệ thống trình chiếu, lập đặt công nghệ.",
  },
  "m-pard": {
    description:
      "M-PARD - Nhà phát triển công nghệ không dây hàng đầu. Cáp, hub USB-C và thiết bị truyền tín hiệu không dây.",
    about:
      "M-PARD tập trung vào công nghệ không dây hiện đại, cung cấp các giải pháp cáp, hub, và bộ thu phát tín hiệu chất lượng cao.",
  },
  kingmaster: {
    description:
      "KINGMASTER - Chuyên gia bàn phím, chuột và phụ kiện gaming. Sản phẩm chuyên dụng cho game thủ, streamer và văn phòng.",
    about:
      "KINGMASTER nổi tiếng với các sản phẩm gaming chất lượng cao, bàn phím cơ, chuột DPI cao và bộ combo gaming hoàn hảo.",
  },
};

const mockProducts: Product[] = [
  {
    id: "unitek-m101awh",
    name: "Cáp Mobile sang HDMI UNITEK M101AWH",
    brand: "UNITEK",
    specs: "Mobile -> HDMI | Full HD | Dùng cho trình chiếu",
    image:
      "https://images.unsplash.com/photo-1601524909162-ae8725290836?auto=format&fit=crop&w=700&q=80",
    price: 448500,
    originalPrice: 520000,
    rating: 4.8,
    reviewCount: 42,
    soldCount: 980,
    badge: "Có VAT",
    isSale: true,
    discountPercent: 14,
  },
  {
    id: "unitek-h1336",
    name: "Hub USB 4 cổng + Type-C UNITEK H1336ABK01",
    brand: "UNITEK",
    specs: "USB-A | Type-C | Nhỏ gọn | Plug & Play",
    image:
      "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=700&q=80",
    price: 211000,
    originalPrice: 260000,
    rating: 4.9,
    reviewCount: 86,
    soldCount: 3200,
    badge: "Bán chạy",
    isSale: true,
    discountPercent: 19,
  },
  {
    id: "unitek-h1019",
    name: "Hub USB 3.0 7 cổng UNITEK H1019",
    brand: "UNITEK",
    specs: "USB 3.0 | 7 cổng | Tốc độ cao",
    image:
      "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=700&q=80",
    price: 189500,
    originalPrice: 240000,
    rating: 4.7,
    reviewCount: 54,
    soldCount: 1200,
    badge: "Được yêu thích",
    isSale: true,
    discountPercent: 21,
  },
  {
    id: "unitek-u1015a",
    name: "Cáp HDMI 2.0 4K UNITEK U1015A",
    brand: "UNITEK",
    specs: "HDMI 2.0 | 4K@60Hz | Dài 2m",
    image:
      "https://images.unsplash.com/photo-1617638924702-92f37fcef246?auto=format&fit=crop&w=700&q=80",
    price: 89000,
    originalPrice: 120000,
    rating: 4.8,
    reviewCount: 126,
    soldCount: 5600,
    isSale: true,
    discountPercent: 26,
  },
  {
    id: "unitek-d1052a",
    name: "Bộ chuyển USB-C sang HDMI UNITEK D1052A",
    brand: "UNITEK",
    specs: "USB-C to HDMI | 4K | Type-C",
    image:
      "https://images.unsplash.com/photo-1611174743420-3d7df880ce32?auto=format&fit=crop&w=700&q=80",
    price: 156000,
    originalPrice: 195000,
    rating: 4.6,
    reviewCount: 38,
    soldCount: 820,
    badge: "Hot",
    isSale: true,
    discountPercent: 20,
  },
  {
    id: "unitek-w1036",
    name: "Cáp Type-C UNITEK W1036",
    brand: "UNITEK",
    specs: "Type-C | 100W | 1m",
    image:
      "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=700&q=80",
    price: 67000,
    originalPrice: 90000,
    rating: 4.9,
    reviewCount: 203,
    soldCount: 8900,
    badge: "Bán chạy",
    isSale: true,
    discountPercent: 26,
  },
  {
    id: "unitek-c1022",
    name: "Hub USB-C UNITEK C1022",
    brand: "UNITEK",
    specs: "USB-C hub | 9 in 1 | Dock",
    image:
      "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=700&q=80",
    price: 342000,
    originalPrice: 420000,
    rating: 4.7,
    reviewCount: 67,
    soldCount: 1450,
    isSale: true,
    discountPercent: 19,
  },
  {
    id: "unitek-m1023",
    name: "Bộ chuyển VGA sang HDMI UNITEK M1023",
    brand: "UNITEK",
    specs: "VGA to HDMI | 1080p | Audio",
    image:
      "https://images.unsplash.com/photo-1611174743420-3d7df880ce32?auto=format&fit=crop&w=700&q=80",
    price: 95000,
    originalPrice: 130000,
    rating: 4.6,
    reviewCount: 32,
    soldCount: 680,
    isSale: true,
    discountPercent: 27,
  },
];

export default function BrandLandingPage({
  params,
}: {
  params: { slug: string };
}) {
  const searchParams = useSearchParams();
  const [brand, setBrand] = useState<CatalogBrand | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState("newest");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000000]);
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  const brandName = params.slug.toUpperCase().replace(/-/g, " ");
  const brandInfo = brandDescriptions[params.slug.toLowerCase()] || {
    description: `${brandName} - Chất lượng hàng đầu, giá cạnh tranh. Hàng chính hãng, bảo hành toàn quốc.`,
    about: `${brandName} là thương hiệu uy tín, được tin dùng bởi hàng triệu khách hàng trên toàn thế giới. Chúng tôi cam kết cung cấp sản phẩm chất lượng cao với giá cạnh tranh nhất.`,
  };

  useEffect(() => {
    const loadBrand = async () => {
      try {
        const brands = await catalogService.getBrands();
        const foundBrand = brands.find(
          (b) => b.slug.toLowerCase() === params.slug.toLowerCase()
        );
        if (foundBrand) {
          setBrand(foundBrand);
        }
      } catch (error) {
        console.error("Error loading brand:", error);
      }
    };

    loadBrand();
  }, [params.slug]);

  useEffect(() => {
    // Filter and sort products
    let filtered = mockProducts.filter(
      (p) => p.price >= priceRange[0] && p.price <= priceRange[1]
    );

    // Sort products
    switch (sortBy) {
      case "price-low":
        filtered.sort((a, b) => a.price - b.price);
        break;
      case "price-high":
        filtered.sort((a, b) => b.price - a.price);
        break;
      case "popular":
        filtered.sort((a, b) => b.soldCount - a.soldCount);
        break;
      case "rating":
        filtered.sort((a, b) => b.rating - a.rating);
        break;
      case "newest":
      default:
        // Keep original order
        break;
    }

    setProducts(filtered);
    setCurrentPage(1);
    setIsLoading(false);
  }, [sortBy, priceRange]);

  const paginatedProducts = useMemo(() => {
    const startIdx = (currentPage - 1) * itemsPerPage;
    return products.slice(startIdx, startIdx + itemsPerPage);
  }, [products, currentPage]);

  const totalPages = Math.ceil(products.length / itemsPerPage);

  const brandLogo =
    brand?.logo ||
    `https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=200&q=80`;

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-white">
        {/* Brand Hero Section */}
        <section className="relative h-80 w-full overflow-hidden bg-gradient-to-r from-slate-900 to-slate-800 md:h-96">
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "url('data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')",
            }}
          />

          <div className="relative mx-auto flex h-full max-w-7xl items-center justify-between px-4 md:px-6">
            {/* Brand Logo and Info */}
            <div className="flex flex-col items-start gap-4 md:gap-6">
              <div className="rounded-xl bg-white/10 p-6 backdrop-blur-sm md:p-8">
                <div className="relative h-20 w-40 md:h-24 md:w-48">
                  <Image
                    src={brandLogo}
                    alt={brand?.name || brandName}
                    fill
                    className="object-contain"
                  />
                </div>
              </div>
              <div className="max-w-xl">
                <h1 className="text-3xl font-bold text-white md:text-4xl">
                  {brand?.name || brandName}
                </h1>
                <p className="mt-2 text-base text-white/80 md:text-lg">
                  {brandInfo.description}
                </p>
              </div>
            </div>

            {/* Trust Badges */}
            <div className="hidden flex-col gap-4 md:flex">
              <div className="rounded-lg bg-white/10 p-4 backdrop-blur-sm">
                <div className="text-2xl font-bold text-white">
                  {mockProducts.length}+
                </div>
                <div className="text-xs text-white/70">Sản phẩm</div>
              </div>
              <div className="rounded-lg bg-white/10 p-4 backdrop-blur-sm">
                <div className="text-2xl font-bold text-white">4.8★</div>
                <div className="text-xs text-white/70">Đánh giá trung bình</div>
              </div>
            </div>
          </div>
        </section>

        {/* Brand Info Section */}
        <section className="border-b border-slate-200 bg-slate-50 py-8 md:py-12">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <div className="grid gap-8 md:grid-cols-2">
              <div>
                <h2 className="mb-4 text-2xl font-bold text-slate-900 md:text-3xl">
                  Về {brand?.name || brandName}
                </h2>
                <p className="text-base leading-relaxed text-slate-600 md:text-lg">
                  {brandInfo.about}
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-white p-6">
                  <h3 className="mb-2 text-lg font-semibold text-slate-900">
                    ✓ Hàng chính hãng
                  </h3>
                  <p className="text-sm text-slate-600">
                    Cam kết 100% sản phẩm chính hãng, có đầy đủ hóa đơn.
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-6">
                  <h3 className="mb-2 text-lg font-semibold text-slate-900">
                    ✓ Bảo hành toàn quốc
                  </h3>
                  <p className="text-sm text-slate-600">
                    Bảo hành chính hãng, hỗ trợ sau bán hàng 24/7.
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-6">
                  <h3 className="mb-2 text-lg font-semibold text-slate-900">
                    ✓ Giá cạnh tranh
                  </h3>
                  <p className="text-sm text-slate-600">
                    Giá tốt nhất thị trường, khuyến mãi thường xuyên.
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-6">
                  <h3 className="mb-2 text-lg font-semibold text-slate-900">
                    ✓ Giao hàng nhanh
                  </h3>
                  <p className="text-sm text-slate-600">
                    Giao hàng toàn quốc, hỗ trợ vận chuyển B2B.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Products Section */}
        <section className="py-8 md:py-12">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            {/* Header with Controls */}
            <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 md:text-3xl">
                  Sản phẩm {brand?.name || brandName}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Hiển thị {paginatedProducts.length} trên {products.length} sản
                  phẩm
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {/* Mobile Filter Button */}
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 transition hover:bg-slate-50 md:hidden"
                >
                  <Filter className="h-4 w-4" />
                  Bộ lọc
                </button>

                {/* Sort Dropdown */}
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 transition hover:bg-slate-50"
                  >
                    <option value="newest">Mới nhất</option>
                    <option value="popular">Bán chạy</option>
                    <option value="rating">Đánh giá cao</option>
                    <option value="price-low">Giá thấp</option>
                    <option value="price-high">Giá cao</option>
                  </select>
                </div>

                {/* View Mode Toggle */}
                <div className="hidden gap-2 rounded-lg border border-slate-300 bg-white p-1 md:flex">
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`rounded px-3 py-2 ${
                      viewMode === "grid"
                        ? "bg-blue-500 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Grid className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setViewMode("list")}
                    className={`rounded px-3 py-2 ${
                      viewMode === "list"
                        ? "bg-blue-500 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-4">
              {/* Sidebar Filters - Desktop */}
              <div className="hidden rounded-lg border border-slate-200 bg-white p-6 md:block">
                <h3 className="mb-4 font-semibold text-slate-900">Bộ lọc</h3>

                {/* Price Range Filter */}
                <div className="mb-6">
                  <label className="mb-3 block text-sm font-medium text-slate-900">
                    Khoảng giá
                  </label>
                  <div className="space-y-2">
                    <input
                      type="range"
                      min="0"
                      max="10000000"
                      value={priceRange[0]}
                      onChange={(e) =>
                        setPriceRange([Number(e.target.value), priceRange[1]])
                      }
                      className="w-full"
                    />
                    <input
                      type="range"
                      min="0"
                      max="10000000"
                      value={priceRange[1]}
                      onChange={(e) =>
                        setPriceRange([priceRange[0], Number(e.target.value)])
                      }
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>{priceRange[0].toLocaleString("vi-VN")}₫</span>
                      <span>{priceRange[1].toLocaleString("vi-VN")}₫</span>
                    </div>
                  </div>
                </div>

                {/* Rating Filter */}
                <div className="mb-6">
                  <h4 className="mb-3 text-sm font-medium text-slate-900">
                    Đánh giá
                  </h4>
                  <div className="space-y-2">
                    {[5, 4, 3].map((star) => (
                      <label
                        key={star}
                        className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
                      >
                        <input type="checkbox" className="rounded" />
                        <span>{"★".repeat(star)} trở lên</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Promotional Filter */}
                <div>
                  <h4 className="mb-3 text-sm font-medium text-slate-900">
                    Khuyến mãi
                  </h4>
                  <div className="space-y-2">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 hover:text-slate-900">
                      <input type="checkbox" defaultChecked className="rounded" />
                      <span>Đang giảm giá</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Products Grid */}
              <div className="md:col-span-3">
                {isLoading ? (
                  <div className="flex h-96 items-center justify-center">
                    <div className="text-center">
                      <div className="mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-slate-300 border-t-blue-500" />
                      <p className="text-slate-600">Đang tải sản phẩm...</p>
                    </div>
                  </div>
                ) : paginatedProducts.length === 0 ? (
                  <div className="flex h-96 items-center justify-center">
                    <div className="text-center">
                      <Search className="mx-auto mb-4 h-12 w-12 text-slate-300" />
                      <p className="text-slate-600">
                        Không tìm thấy sản phẩm phù hợp
                      </p>
                    </div>
                  </div>
                ) : viewMode === "grid" ? (
                  <div className="grid gap-4 md:grid-cols-3">
                    {paginatedProducts.map((product) => (
                      <ProductCard key={product.id} {...product} />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {paginatedProducts.map((product) => (
                      <div
                        key={product.id}
                        className="flex gap-4 rounded-lg border border-slate-200 p-4 transition hover:shadow-md"
                      >
                        <div className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-slate-100 md:h-32 md:w-32">
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="flex flex-1 flex-col justify-between">
                          <div>
                            <h3 className="line-clamp-2 font-semibold text-slate-900">
                              {product.name}
                            </h3>
                            {product.specs && (
                              <p className="mt-1 text-xs text-slate-600">
                                {product.specs}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-baseline gap-2">
                              <span className="text-lg font-bold text-red-600">
                                {product.price.toLocaleString("vi-VN")}₫
                              </span>
                              {product.originalPrice && (
                                <span className="text-sm text-slate-500 line-through">
                                  {product.originalPrice.toLocaleString(
                                    "vi-VN"
                                  )}
                                  ₫
                                </span>
                              )}
                            </div>
                            <Link
                              href={`/san-pham/${product.id}`}
                              className="rounded bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-600"
                            >
                              Chi tiết
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <>
                  <Pagination page={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} className="mt-8" />
                  <div className="hidden">
                    <button
                      onClick={() =>
                        setCurrentPage(Math.max(1, currentPage - 1))
                      }
                      disabled={currentPage === 1}
                      className="rounded border border-slate-300 px-3 py-2 text-sm font-medium text-slate-900 transition disabled:opacity-50 hover:bg-slate-50"
                    >
                      Trước
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (page) => (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`rounded px-3 py-2 text-sm font-medium transition ${
                            currentPage === page
                              ? "bg-blue-500 text-white"
                              : "border border-slate-300 text-slate-900 hover:bg-slate-50"
                          }`}
                        >
                          {page}
                        </button>
                      )
                    )}

                    <button
                      onClick={() =>
                        setCurrentPage(Math.min(totalPages, currentPage + 1))
                      }
                      disabled={currentPage === totalPages}
                      className="rounded border border-slate-300 px-3 py-2 text-sm font-medium text-slate-900 transition disabled:opacity-50 hover:bg-slate-50"
                    >
                      Sau
                    </button>
                  </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="border-t border-slate-200 bg-gradient-to-r from-blue-50 to-indigo-50 py-12 md:py-16">
          <div className="mx-auto max-w-4xl px-4 text-center md:px-6">
            <h2 className="text-2xl font-bold text-slate-900 md:text-3xl">
              Không tìm thấy sản phẩm bạn cần?
            </h2>
            <p className="mt-3 text-base text-slate-600 md:text-lg">
              Liên hệ với đội hỗ trợ khách hàng để được tư vấn chi tiết và báo
              giá tốt nhất.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <a
                href="tel:0945123456"
                className="rounded-lg bg-blue-600 px-8 py-3 font-semibold text-white transition hover:bg-blue-700"
              >
                Gọi tư vấn ngay
              </a>
              <a
                href="mailto:support@kingcommerce.com"
                className="rounded-lg border-2 border-blue-600 px-8 py-3 font-semibold text-blue-600 transition hover:bg-blue-50"
              >
                Email liên hệ
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
