"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Cable,
  Camera,
  ChevronDown,
  Cpu,
  Grid3X3,
  Headphones,
  Info,
  Keyboard,
  Mail,
  MapPin,
  Menu,
  Network,
  Newspaper,
  PackageSearch,
  Search,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Truck,
  User,
  Usb,
  X,
  Zap,
} from "lucide-react";
import { SearchDropdown } from "@/components/common/SearchDropdown";
import { NavbarCategoryDropdown } from "@/components/layout/NavbarCategoryDropdown";
import { LocalizationSwitcher } from "@/components/common/LocalizationSwitcher";
import { getCategoryPageHref } from "@/lib/category-routes";
import { getProductsPageHref } from "@/lib/product-routes";
import { useCart } from "@/hooks/useCart";
import { useLocalization } from "@/lib/i18n/useLocalization";
import { productService } from "@/services/product.service";
import { useNotificationStore } from "@/stores/notification.store";

export const huyPhatCategories = [
  { name: "Phụ kiện Mobile", icon: Smartphone, slug: "phu-kien-dien-thoai" },
  { name: "Đầu đổi", icon: Usb, slug: "bo-chuyen" },
  { name: "Cáp", icon: Cable, slug: "cap" },
  { name: "Thiết bị mạng", icon: Network, slug: "thiet-bi-mang" },
  { name: "Camera", icon: Camera, slug: "camera" },
  { name: "Hub - KVM", icon: Grid3X3, slug: "hub-kvm" },
  { name: "Bộ chuyển đổi", icon: Cpu, slug: "bo-chuyen" },
  { name: "Âm thanh", icon: Headphones, slug: "am-thanh" },
  { name: "Bàn phím chuột", icon: Keyboard, slug: "ban-phim-chuot-gaming" },
];

const primaryNavCategories = [
  { name: "Cáp & Dây kết nối", slug: "cap", icon: Cable },
  { name: "Hub, Dock & Bộ chuyển đổi", slug: "bo-chuyen", icon: Grid3X3 },
  { name: "Thiết bị mạng", slug: "thiet-bi-mang", icon: Network },
  { name: "Camera & An ninh", slug: "camera", icon: Camera },
  { name: "Bàn phím, Chuột & Gaming", slug: "ban-phim-chuot-gaming", icon: Keyboard },
  { name: "Phụ kiện máy tính", slug: "phu-kien-may-tinh", icon: Cpu },
  { name: "Phụ kiện điện thoại", slug: "phu-kien-dien-thoai", icon: Smartphone },
  { name: "Âm thanh & Micro", slug: "am-thanh", icon: Headphones },
  { name: "Lưu trữ & Đọc thẻ", slug: "luu-tru-doc-the", icon: PackageSearch },
];

const categoryTranslations: Record<string, Record<string, string>> = {
  en: {
    cap: "Cables & connectors",
    "bo-chuyen": "Hub, dock & converters",
    "thiet-bi-mang": "Network devices",
    camera: "Camera & security",
    "ban-phim-chuot-gaming": "Keyboard, mouse & gaming",
    "phu-kien-may-tinh": "Computer accessories",
    "phu-kien-dien-thoai": "Mobile accessories",
    "am-thanh": "Audio & microphone",
    "luu-tru-doc-the": "Storage & card readers",
  },
  zh: {
    cap: "线缆与连接器",
    "bo-chuyen": "集线器与转换器",
    "thiet-bi-mang": "网络设备",
    camera: "摄像头与安防",
    "ban-phim-chuot-gaming": "键盘、鼠标与游戏",
    "phu-kien-may-tinh": "电脑配件",
    "phu-kien-dien-thoai": "手机配件",
    "am-thanh": "音频与麦克风",
    "luu-tru-doc-the": "存储与读卡器",
  },
  th: {
    cap: "สายและตัวเชื่อมต่อ",
    "bo-chuyen": "ฮับ ด็อก และตัวแปลง",
    "thiet-bi-mang": "อุปกรณ์เครือข่าย",
    camera: "กล้องและความปลอดภัย",
    "ban-phim-chuot-gaming": "คีย์บอร์ด เมาส์ และเกมมิ่ง",
    "phu-kien-may-tinh": "อุปกรณ์คอมพิวเตอร์",
    "phu-kien-dien-thoai": "อุปกรณ์มือถือ",
    "am-thanh": "เสียงและไมโครโฟน",
    "luu-tru-doc-the": "สตอเรจและตัวอ่านการ์ด",
  },
  id: {
    cap: "Kabel & konektor",
    "bo-chuyen": "Hub, dock & converter",
    "thiet-bi-mang": "Perangkat jaringan",
    camera: "Kamera & keamanan",
    "ban-phim-chuot-gaming": "Keyboard, mouse & gaming",
    "phu-kien-may-tinh": "Aksesori komputer",
    "phu-kien-dien-thoai": "Aksesori mobile",
    "am-thanh": "Audio & mikrofon",
    "luu-tru-doc-the": "Penyimpanan & card reader",
  },
  fil: {
    cap: "Cables & connectors",
    "bo-chuyen": "Hub, dock & converters",
    "thiet-bi-mang": "Network devices",
    camera: "Camera & security",
    "ban-phim-chuot-gaming": "Keyboard, mouse & gaming",
    "phu-kien-may-tinh": "Computer accessories",
    "phu-kien-dien-thoai": "Mobile accessories",
    "am-thanh": "Audio & microphone",
    "luu-tru-doc-the": "Storage & card readers",
  },
};

function getNavLabel(slug: string, fallback: string, language: string) {
  return categoryTranslations[language]?.[slug] ?? fallback;
}

export const Navbar: React.FC = () => {
  const { getTotalItems } = useCart();
  const { language, t } = useLocalization();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobilePoliciesOpen, setMobilePoliciesOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const totalCartItems = getTotalItems();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 4);
    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => setMounted(true), []);

  const marqueeItems = [
    { label: t("marquee.hotline", "Hotline bán hàng: 0866 638 328"), icon: Headphones },
    { label: t("marquee.support", "Hỗ trợ đơn hàng & báo giá: hotro@huyphatelectronics.com"), icon: ShieldCheck },
    { label: t("marquee.shipping", "Giao hàng toàn quốc, hỗ trợ VAT"), icon: Truck },
    { label: t("marquee.brands", "UNITEK, MT-VIKI, M-PARD, R8 chính hãng"), icon: Zap },
    { label: t("marquee.warranty", "Tư vấn kỹ thuật và bảo hành tại TP. Hồ Chí Minh"), icon: Bell },
  ];
  const loopedMarqueeItems = [...marqueeItems, ...marqueeItems];

  const handleSearchSubmit = (query = searchQuery) => {
    const nextQuery = query.trim();
    if (!nextQuery) return;

    setSearchQuery(nextQuery);
    setSearchDropdownOpen(false);
    setMobileMenuOpen(false);
    router.push(getProductsPageHref({ search: nextQuery }));
  };

  return (
    <>
      <div className="hidden bg-[#102055] text-white md:block">
        <div className="mx-auto flex h-8 max-w-7xl items-center gap-3 px-4 text-[12px] font-medium">
          <div className="min-w-0 flex-1 overflow-hidden">
            <div className="marquee-track flex min-w-max items-center gap-8 whitespace-nowrap">
            {loopedMarqueeItems.map((item, index) => {
              const Icon = item.icon;
              return (
                <div key={`${item.label}-${index}`} className="flex items-center gap-1.5 text-white/95">
                  <Icon className="h-3.5 w-3.5 shrink-0 text-[#ff9418]" />
                  <span>{item.label}</span>
                </div>
              );
            })}
            </div>
          </div>
          <div className="shrink-0">
            <LocalizationSwitcher compact variant="blue" />
          </div>
        </div>
      </div>

      <header
        className={`sticky top-0 z-50 border-b border-blue-100 bg-white/95 text-slate-950 backdrop-blur transition-shadow ${
          isScrolled ? "shadow-lg shadow-blue-950/10" : ""
        }`}
      >
        <div className="mx-auto max-w-7xl px-3 py-2 md:px-4">
          <div className="flex items-center gap-2 md:gap-3">
            <Link href="/" className="relative h-14 w-[200px] shrink-0 overflow-hidden rounded-lg md:w-[220px]">
              <Image
                src="/images/hp-electronics-logo-transparent.png"
                alt="Huy Phát Electronics"
                fill
                sizes="220px"
                className="object-contain"
                priority
              />
            </Link>

            <NavbarCategoryDropdown />

            <button className="hidden h-10 items-center gap-2 rounded-lg bg-slate-50 px-3 text-left text-slate-800 ring-1 ring-slate-200 transition-all duration-base ease-standard hover:bg-white hover:ring-blue-200 md:flex">
              <MapPin className="h-4 w-4 shrink-0 text-[#ff9418]" />
              <span className="leading-tight">
                <span className="block text-[10px] text-slate-500">{t("nav.warehouse", "Giao hàng tại")}</span>
                <span className="flex items-center gap-1 text-xs font-bold">
                  {t("nav.hcm", "TP. Hồ Chí Minh")} <ChevronDown className="h-3 w-3" />
                </span>
              </span>
            </button>

            <form
              className="relative z-20 hidden flex-1 md:block"
              onSubmit={(event) => {
                event.preventDefault();
                handleSearchSubmit();
              }}
            >
              <div className="flex h-11 overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200 transition-all duration-base ease-standard focus-within:ring-2 focus-within:ring-[#4169e1]/25">
                <input
                  type="text"
                  autoComplete="off"
                  placeholder={t("nav.search", "Tìm mã sản phẩm, cáp, hub, bộ chuyển đổi...")}
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    setSearchDropdownOpen(true);
                  }}
                  onFocus={() => setSearchDropdownOpen(true)}
                  onBlur={() => window.setTimeout(() => setSearchDropdownOpen(false), 160)}
                  className="min-w-0 flex-1 px-4 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400"
                />
                <button type="submit" className="flex w-12 items-center justify-center bg-[#ff9418] text-white transition-colors duration-fast hover:bg-[#ea7b0b]">
                  <Search className="h-4 w-4" />
                </button>
              </div>
              <SearchDropdown
                isOpen={searchDropdownOpen}
                searchQuery={searchQuery}
                onSearch={handleSearchSubmit}
                onClose={() => setSearchDropdownOpen(false)}
              />
            </form>

            <div className="ml-auto flex items-center gap-1.5">
              <Link
                href="/orders"
                className="hidden h-10 items-center gap-2 rounded-lg bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 ring-1 ring-slate-200 transition-all duration-base ease-standard hover:bg-white hover:ring-blue-200 sm:flex"
              >
                <PackageSearch className="h-4 w-4" />
                <span className="hidden lg:inline">{t("nav.orderLookup", "Tra cứu đơn")}</span>
              </Link>
              <Link
                href="/cart"
                className="relative flex h-10 items-center gap-2 rounded-lg bg-blue-50 px-2.5 text-[#173b91] ring-1 ring-blue-100 transition-all duration-base ease-standard hover:bg-white hover:ring-blue-200"
              >
                <ShoppingCart className="h-4 w-4" />
                <span className="hidden text-xs font-bold lg:inline">{t("nav.cart", "Giỏ hàng")}</span>
                {mounted && totalCartItems > 0 ? (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border border-white bg-[#ff9418] px-1 text-[11px] font-black text-white">
                    {totalCartItems > 99 ? "99+" : totalCartItems}
                  </span>
                ) : null}
              </Link>
              <Link
                href="/account"
                className="hidden h-10 w-10 items-center justify-center rounded-lg bg-slate-50 text-slate-800 ring-1 ring-slate-200 transition-all duration-base ease-standard hover:bg-white hover:ring-blue-200 sm:flex"
              >
                <User className="h-4 w-4" />
              </Link>
              <button
                onClick={() => setMobileMenuOpen((value) => !value)}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50 text-slate-800 ring-1 ring-slate-200 transition-all duration-base ease-standard hover:bg-white hover:ring-blue-200 md:hidden"
                aria-label={t("nav.categories", "Danh mục")}
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <form
            className="relative mt-2 md:hidden"
            onSubmit={(event) => {
              event.preventDefault();
              handleSearchSubmit();
            }}
          >
            <div className="flex h-11 overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
              <input
                type="text"
                autoComplete="off"
                placeholder={t("nav.mobileSearch", "Tìm sản phẩm...")}
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setSearchDropdownOpen(true);
                }}
                onFocus={() => setSearchDropdownOpen(true)}
                onBlur={() => window.setTimeout(() => setSearchDropdownOpen(false), 160)}
                className="min-w-0 flex-1 px-3 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400"
              />
              <button type="submit" className="flex w-11 items-center justify-center bg-[#ff9418] text-white">
                <Search className="h-4 w-4" />
              </button>
            </div>
            <SearchDropdown
              isOpen={searchDropdownOpen}
              searchQuery={searchQuery}
              onSearch={handleSearchSubmit}
              onClose={() => setSearchDropdownOpen(false)}
            />
          </form>
        </div>

        <div className="relative z-10 hidden border-t border-blue-100 bg-[#4169e1] md:block">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-1.5">
            <nav className="scrollbar-none flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
            {primaryNavCategories.slice(0, 8).map((category) => {
              const href = getCategoryPageHref(category.slug);
              const isActive = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={category.slug}
                  href={href}
                className={`site-nav-link shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 ${
                    isActive ? "site-nav-link-active bg-white/25 shadow-sm ring-1 ring-white/25" : "text-white/95"
                  }`}
                >
                  {getNavLabel(category.slug, category.name, language)}
                </Link>
              );
            })}
            </nav>
          </div>
        </div>

        {/* Secondary Navigation Row */}
        <div className="relative z-10 hidden border-t border-slate-200/60 bg-slate-50 md:block">
          <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-2.5 text-[13px] font-semibold text-slate-650">
            <div className="flex items-center gap-8 md:gap-10 lg:gap-12">
              <Link
                href="/gioi-thieu"
                className={`flex items-center gap-1.5 hover:text-[#4169e1] transition-colors py-0.5 ${
                  pathname === "/gioi-thieu" ? "text-[#4169e1] font-bold" : ""
                }`}
              >
                <Info className="h-4 w-4 text-[#ff9418]" />
                Giới thiệu
              </Link>

              <div className="h-4 w-px bg-slate-300/80" />

              <Link
                href="/tin-tuc"
                className={`flex items-center gap-1.5 hover:text-[#4169e1] transition-colors py-0.5 ${
                  pathname.startsWith("/tin-tuc") ? "text-[#4169e1] font-bold" : ""
                }`}
              >
                <Newspaper className="h-4 w-4 text-[#4169e1]" />
                Tin tức
              </Link>

              <div className="h-4 w-px bg-slate-300/80" />

              <div className="relative group z-50">
                <button
                  className={`flex items-center gap-1.5 hover:text-[#4169e1] transition-colors py-0.5 ${
                    pathname.startsWith("/chinh-sach") ? "text-[#4169e1] font-bold" : ""
                  }`}
                >
                  <ShieldCheck className="h-4 w-4 text-[#ff9418]" />
                  <span>Chính sách cửa hàng</span>
                  <ChevronDown className="h-3.5 w-3.5 transition-transform group-hover:rotate-180" />
                </button>
                <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-64 rounded-xl border border-slate-100 bg-white p-1.5 shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                  <Link
                    href="/chinh-sach/bao-mat"
                    className="block rounded-lg px-3 py-2 hover:bg-slate-50 text-slate-700 hover:text-[#4169e1] transition-colors font-semibold text-[11px]"
                  >
                    Chính sách bảo mật thông tin
                  </Link>
                  <Link
                    href="/chinh-sach/van-chuyen"
                    className="block rounded-lg px-3 py-2 hover:bg-slate-50 text-slate-700 hover:text-[#4169e1] transition-colors font-semibold text-[11px]"
                  >
                    Chính sách vận chuyển & giao nhận
                  </Link>
                  <Link
                    href="/chinh-sach/doi-tra"
                    className="block rounded-lg px-3 py-2 hover:bg-slate-50 text-slate-700 hover:text-[#4169e1] transition-colors font-semibold text-[11px]"
                  >
                    Chính sách đổi trả & hoàn tiền
                  </Link>
                  <Link
                    href="/chinh-sach/bao-hanh"
                    className="block rounded-lg px-3 py-2 hover:bg-slate-50 text-slate-700 hover:text-[#4169e1] transition-colors font-semibold text-[11px]"
                  >
                    Chính sách bảo hành sản phẩm
                  </Link>
                  <Link
                    href="/chinh-sach/dieu-kien-giao-dich"
                    className="block rounded-lg px-3 py-2 hover:bg-slate-50 text-slate-700 hover:text-[#4169e1] transition-colors font-semibold text-[11px]"
                  >
                    Điều kiện giao dịch chung
                  </Link>
                </div>
              </div>

              <div className="h-4 w-px bg-slate-300/80" />

              <Link
                href="/lien-he"
                className={`flex items-center gap-1.5 hover:text-[#4169e1] transition-colors py-0.5 ${
                  pathname === "/lien-he" ? "text-[#4169e1] font-bold" : ""
                }`}
              >
                <Mail className="h-4 w-4 text-[#4169e1]" />
                Liên hệ
              </Link>
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="fixed inset-x-0 top-[112px] z-[49] border-b border-slate-200 bg-white shadow-xl md:hidden overflow-y-auto max-h-[calc(100vh-120px)]"
          >
            <div className="flex flex-col gap-3 p-4">
              {/* Language Switcher Bar */}
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-2 border border-slate-100/60 shadow-sm">
                <span className="text-[11px] font-bold text-slate-500 pl-1.5">Ngôn ngữ & Tiền tệ:</span>
                <LocalizationSwitcher compact />
              </div>

              {/* Grid Links Row */}
              <div className="grid grid-cols-3 gap-2">
                <Link
                  href="/gioi-thieu"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl bg-slate-50 p-2.5 text-center transition active:bg-blue-50 hover:bg-slate-100"
                >
                  <Info className="h-4.5 w-4.5 text-[#ff9418]" />
                  <span className="text-[11px] font-bold text-slate-800">Giới thiệu</span>
                </Link>
                <Link
                  href="/tin-tuc"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl bg-slate-50 p-2.5 text-center transition active:bg-blue-50 hover:bg-slate-100"
                >
                  <Newspaper className="h-4.5 w-4.5 text-[#4169e1]" />
                  <span className="text-[11px] font-bold text-slate-800">Tin tức</span>
                </Link>
                <Link
                  href="/lien-he"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl bg-slate-50 p-2.5 text-center transition active:bg-blue-50 hover:bg-slate-100"
                >
                  <Mail className="h-4.5 w-4.5 text-[#4169e1]" />
                  <span className="text-[11px] font-bold text-slate-800">Liên hệ</span>
                </Link>
              </div>

              {/* Policies Accordion Card */}
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 overflow-hidden shadow-sm">
                <button
                  type="button"
                  onClick={() => setMobilePoliciesOpen(!mobilePoliciesOpen)}
                  className="flex w-full items-center justify-between px-3 py-2.5 text-xs font-bold text-slate-800 active:bg-slate-100"
                >
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="h-4.5 w-4.5 text-[#ff9418]" />
                    Chính sách cửa hàng
                  </span>
                  <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${mobilePoliciesOpen ? "rotate-180" : ""}`} />
                </button>
                {mobilePoliciesOpen && (
                  <div className="flex flex-col gap-1 border-t border-slate-200/50 bg-white px-3.5 py-2">
                    <Link href="/chinh-sach/bao-mat" onClick={() => setMobileMenuOpen(false)} className="text-[11px] font-semibold text-slate-600 py-1 hover:text-[#4169e1] block transition-colors">
                      • Chính sách bảo mật thông tin
                    </Link>
                    <Link href="/chinh-sach/van-chuyen" onClick={() => setMobileMenuOpen(false)} className="text-[11px] font-semibold text-slate-600 py-1 hover:text-[#4169e1] block transition-colors">
                      • Chính sách vận chuyển & giao nhận
                    </Link>
                    <Link href="/chinh-sach/doi-tra" onClick={() => setMobileMenuOpen(false)} className="text-[11px] font-semibold text-slate-600 py-1 hover:text-[#4169e1] block transition-colors">
                      • Chính sách đổi trả & hoàn tiền
                    </Link>
                    <Link href="/chinh-sach/bao-hanh" onClick={() => setMobileMenuOpen(false)} className="text-[11px] font-semibold text-slate-600 py-1 hover:text-[#4169e1] block transition-colors">
                      • Chính sách bảo hành sản phẩm
                    </Link>
                    <Link href="/chinh-sach/dieu-kien-giao-dich" onClick={() => setMobileMenuOpen(false)} className="text-[11px] font-semibold text-slate-600 py-1 hover:text-[#4169e1] block transition-colors">
                      • Điều kiện giao dịch chung
                    </Link>
                  </div>
                )}
              </div>

              {/* Product Categories Section */}
              <div className="border-t border-slate-100 pt-2.5">
                <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-2 px-1">Danh mục sản phẩm</p>
                <div className="grid grid-cols-2 gap-2">
                  {primaryNavCategories.map((category) => {
                    const Icon = category.icon;
                    return (
                      <Link
                        key={category.slug}
                        href={getCategoryPageHref(category.slug)}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition active:bg-blue-50 hover:bg-slate-100"
                      >
                        <Icon className="h-4 w-4 text-[#4169e1] shrink-0" />
                        <span className="truncate">{getNavLabel(category.slug, category.name, language)}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
