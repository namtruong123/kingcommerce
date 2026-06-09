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
  Keyboard,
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
import { LocalizationSwitcher } from "@/components/common/LocalizationSwitcher";
import { getCategoryPageHref } from "@/lib/category-routes";
import { getProductsPageHref } from "@/lib/product-routes";
import { useCart } from "@/hooks/useCart";
import { useLocalization } from "@/lib/i18n/useLocalization";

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
    { label: t("marquee.hotline", "Hotline bán hàng: 0989 188 768"), icon: Headphones },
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
            <Link href="/" className="relative h-11 w-[170px] shrink-0 overflow-hidden rounded-lg md:w-[188px]">
              <Image
                src="/images/hp-electronics-logo-transparent.png"
                alt="Huy Phát Electronics"
                fill
                sizes="188px"
                className="object-contain"
                priority
              />
            </Link>

            <Link
              href="/san-pham"
              className="hidden h-10 items-center gap-2 rounded-xl bg-[#4169e1] px-3 text-sm font-bold text-white shadow-sm shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-[#3157c9] lg:flex"
            >
              <Grid3X3 className="h-4 w-4" />
              {t("nav.categories", "Danh mục")}
            </Link>

            <button className="hidden h-10 items-center gap-2 rounded-xl bg-slate-50 px-3 text-left text-slate-800 ring-1 ring-slate-200 transition hover:bg-white md:flex">
              <MapPin className="h-4 w-4 shrink-0 text-[#ff9418]" />
              <span className="leading-tight">
                <span className="block text-[10px] text-slate-500">{t("nav.warehouse", "Kho hàng")}</span>
                <span className="flex items-center gap-1 text-xs font-bold">
                  {t("nav.hcm", "TP. Hồ Chí Minh")} <ChevronDown className="h-3 w-3" />
                </span>
              </span>
            </button>

            <form
              className="relative hidden flex-1 md:block"
              onSubmit={(event) => {
                event.preventDefault();
                handleSearchSubmit();
              }}
            >
              <div className="flex h-11 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 transition focus-within:ring-2 focus-within:ring-[#4169e1]/25">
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
                <button type="submit" className="flex w-12 items-center justify-center bg-[#ff9418] text-white transition hover:bg-[#ea7b0b]">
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
                className="hidden h-10 items-center gap-2 rounded-xl bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 ring-1 ring-slate-200 transition hover:bg-white sm:flex"
              >
                <PackageSearch className="h-4 w-4" />
                <span className="hidden lg:inline">{t("nav.orderLookup", "Tra cứu đơn")}</span>
              </Link>
              <Link
                href="/cart"
                className="relative flex h-10 items-center gap-2 rounded-xl bg-blue-50 px-2.5 text-[#173b91] ring-1 ring-blue-100 transition hover:bg-white"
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
                className="hidden h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-800 ring-1 ring-slate-200 transition hover:bg-white sm:flex"
              >
                <User className="h-4 w-4" />
              </Link>
              <button
                onClick={() => setMobileMenuOpen((value) => !value)}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-800 ring-1 ring-slate-200 transition hover:bg-white md:hidden"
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
            <div className="flex h-11 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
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

        <div className="hidden border-t border-blue-100 bg-[#4169e1] md:block">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-1.5">
            <nav className="scrollbar-none flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
            <Link
              href="/tin-tuc"
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/20 ${
                pathname.startsWith("/tin-tuc") ? "bg-white/20" : "bg-white/10"
              }`}
            >
              <Newspaper className="h-4 w-4" />
              {t("nav.news", "Tin tức")}
            </Link>
            {primaryNavCategories.slice(0, 7).map((category) => {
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
      </header>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="fixed inset-x-0 top-[112px] z-40 border-b border-slate-200 bg-white shadow-xl md:hidden"
          >
            <div className="grid grid-cols-2 gap-2 p-3">
              <div className="col-span-2">
                <LocalizationSwitcher compact />
              </div>
              <Link
                href="/tin-tuc"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-sm font-semibold text-[#173b91]"
              >
                <Newspaper className="h-4 w-4 text-[#4169e1]" />
                {t("nav.news", "Tin tức")}
              </Link>
              {primaryNavCategories.map((category) => {
                const Icon = category.icon;
                return (
                  <Link
                    key={category.slug}
                    href={getCategoryPageHref(category.slug)}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800"
                  >
                    <Icon className="h-4 w-4 text-[#4169e1]" />
                    {getNavLabel(category.slug, category.name, language)}
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
