"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bluetooth,
  Cable,
  Camera,
  ChevronRight,
  Cpu,
  Grid3X3,
  Headphones,
  Keyboard,
  Mouse,
  Network,
  PackageCheck,
  PanelsTopLeft,
  Play,
  Radio,
  ShieldCheck,
  Speaker,
  Smartphone,
  Sparkles,
  SquareMousePointer,
  Truck,
  Usb,
  Volume2,
  Zap,
} from "lucide-react";
import { Navbar, Footer } from "@/components/layout";
import { HomePromoPopup } from "@/components/common/HomePromoPopup";
import { ProductCard } from "@/components/ecommerce";
import type { ProductCardProps } from "@/components/ecommerce/ProductCard";
import { CatalogBrand, CatalogCategory, catalogService } from "@/services/catalog.service";
import { HomepageSection } from "@/services/admin.service";
import { WebsiteBanner, bannerService } from "@/services/banner.service";
import { productService, type Product } from "@/services/product.service";
import { getCategoryDisplayName, getCategoryPageHref, normalizeCategorySlug, rootCategoryNavItems } from "@/lib/category-routes";
import { useLocalization } from "@/lib/i18n/useLocalization";
import { localizeCatalogText } from "@/lib/i18n/catalog-localization";

const categories = [
  { name: "Phụ kiện Mobile", icon: Smartphone, desc: "Tai nghe, sạc, đế giữ" },
  { name: "Đầu đổi", icon: Usb, desc: "Lightning, Type-C, 3.5mm" },
  { name: "Cáp", icon: Cable, desc: "HDMI, VGA, DP, LAN" },
  { name: "Thiết bị mạng", icon: Network, desc: "RJ45, patch panel, wifi" },
  { name: "Camera", icon: Camera, desc: "Camera IP, webcam, đầu ghi" },
  { name: "Hub - KVM", icon: Grid3X3, desc: "Hub USB, switch HDMI, KVM" },
  { name: "Bộ chuyển đổi", icon: Cpu, desc: "Video, audio, capture" },
  { name: "Âm thanh", icon: Headphones, desc: "Loa, tai nghe, bluetooth" },
  { name: "Bàn phím chuột", icon: Keyboard, desc: "Combo, gaming, wireless" },
];

const categoryFallbackSlugs = [
  "phu-kien-dien-thoai",
  "bo-chuyen",
  "cap",
  "thiet-bi-mang",
  "camera",
  "hub-kvm",
  "bo-chuyen",
  "am-thanh",
  "ban-phim-chuot-gaming",
];

const accessoryCategories = [
  { name: "Cáp, sạc", icon: Cable },
  { name: "Hub chuyển đổi", icon: Grid3X3 },
  { name: "Đầu chuyển HDMI/VGA", icon: Usb },
  { name: "Thiết bị mạng", icon: Network },
  { name: "Camera, webcam", icon: Camera },
  { name: "KVM, switch HDMI", icon: Cpu },
  { name: "Phụ kiện điện thoại", icon: Smartphone },
  { name: "Chuột, bàn phím", icon: Keyboard },
  { name: "Tai nghe, loa", icon: Headphones },
  { name: "Bộ chuyển đổi audio", icon: PackageCheck },
  { name: "Cáp công nghiệp", icon: Cable },
  { name: "Thiết bị trình chiếu", icon: Zap },
];

const accessoryFallbackSlugs = [
  "cap",
  "bo-chuyen",
  "dau-chuyen-hdmi",
  "thiet-bi-mang",
  "camera",
  "hub-kvm",
  "phu-kien-dien-thoai",
  "ban-phim-chuot-gaming",
  "am-thanh",
  "phu-kien-am-thanh",
  "cap",
  "trinh-chieu-tv",
];

const heroBanners = [
  {
    title: "Thiết bị kết nối cho cửa hàng, văn phòng và kỹ thuật",
    subtitle: "Cáp, hub, đầu đổi, KVM, camera và phụ kiện chính hãng. Tư vấn đúng mã, báo giá nhanh, giao hàng toàn quốc.",
    image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1600&q=80",
    cta: "Xem sản phẩm",
  },
  {
    title: "UNITEK, MT-VIKI, M-PARD luôn sẵn hàng",
    subtitle: "Chuyên giải pháp chuyển đổi tín hiệu, chia HDMI, capture, mạng LAN và phụ kiện mobile cho đại lý.",
    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1600&q=80",
    cta: "Nhận báo giá",
  },
  {
    title: "Tư vấn kỹ thuật trước khi mua",
    subtitle: "Đội ngũ Huy Phát hỗ trợ chọn đúng chuẩn cáp, đúng cổng kết nối và đúng thiết bị sử dụng thực tế.",
    image: "https://images.unsplash.com/photo-1581092921461-39b9d08a9b21?auto=format&fit=crop&w=1600&q=80",
    cta: "Liên hệ tư vấn",
  },
];

const promoTiles = [
  {
    title: "Bộ chuyển đổi tín hiệu",
    desc: "HDMI, VGA, DisplayPort, Type-C",
    image: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Hub, KVM và switch",
    desc: "Giải pháp cho văn phòng và kỹ thuật",
    image: "https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&w=900&q=80",
  },
];

type HomeHeroBanner = {
  title: string;
  subtitle: string;
  image: string;
  cta: string;
  href: string;
  openInNewTab?: boolean;
};

type HomePromoTile = {
  title: string;
  desc: string;
  image: string;
  href: string;
  openInNewTab?: boolean;
};

function cleanBannerText(value?: string | null) {
  return (value ?? "").replace(/\u200B/g, "").trim();
}

const fallbackHeroBanners: HomeHeroBanner[] = [
  {
    title: "Thiết bị kết nối cho cửa hàng, văn phòng và kỹ thuật",
    subtitle: "Cáp, hub, đầu đổi, KVM, camera và phụ kiện chính hãng. Tư vấn đúng mã, báo giá nhanh, giao hàng toàn quốc.",
    image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1600&q=80",
    cta: "Xem sản phẩm",
    href: "/san-pham",
  },
  {
    title: "UNITEK, MT-VIKI, M-PARD luôn sẵn hàng",
    subtitle: "Chuyên giải pháp chuyển đổi tín hiệu, chia HDMI, capture, mạng LAN và phụ kiện mobile cho đại lý.",
    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1600&q=80",
    cta: "Nhận báo giá",
    href: "/san-pham",
  },
  {
    title: "Tư vấn kỹ thuật trước khi mua",
    subtitle: "Đội ngũ Huy Phát hỗ trợ chọn đúng chuẩn cáp, đúng cổng kết nối và đúng thiết bị sử dụng thực tế.",
    image: "https://images.unsplash.com/photo-1581092921461-39b9d08a9b21?auto=format&fit=crop&w=1600&q=80",
    cta: "Liên hệ tư vấn",
    href: "/san-pham",
  },
];

const fallbackPromoTiles: HomePromoTile[] = [
  {
    title: "Bộ chuyển đổi tín hiệu",
    desc: "HDMI, VGA, DisplayPort, Type-C",
    image: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=900&q=80",
    href: "/san-pham",
  },
  {
    title: "Hub, KVM và switch",
    desc: "Giải pháp cho văn phòng và kỹ thuật",
    image: "https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&w=900&q=80",
    href: "/san-pham",
  },
];

function toHeroBanner(banner: WebsiteBanner): HomeHeroBanner {
  return {
    title: cleanBannerText(banner.title),
    subtitle: cleanBannerText(banner.subtitle),
    image: banner.imageUrl,
    cta: cleanBannerText(banner.buttonText),
    href: banner.linkUrl || "/san-pham",
    openInNewTab: banner.openInNewTab,
  };
}

function toPromoTile(banner: WebsiteBanner): HomePromoTile {
  return {
    title: cleanBannerText(banner.title),
    desc: cleanBannerText(banner.subtitle),
    image: banner.imageUrl,
    href: banner.linkUrl || "/san-pham",
    openInNewTab: banner.openInNewTab,
  };
}

function mapBannersByPosition(banners: WebsiteBanner[]) {
  return banners.reduce<Record<string, WebsiteBanner>>((result, banner) => {
    if (!result[banner.position]) {
      result[banner.position] = banner;
    }
    return result;
  }, {});
}

function getHomepagePromoBanners(banners: WebsiteBanner[]) {
  const byPosition = mapBannersByPosition(banners);
  const fixedPromos = [byPosition["homepage-promo-1"], byPosition["homepage-promo-2"]].filter(
    Boolean
  ) as WebsiteBanner[];

  if (fixedPromos.length > 0) {
    return fixedPromos;
  }

  return banners.filter((banner) => banner.position === "homepage-promo").slice(0, 2);
}

function applySectionBanner<
  T extends {
    key: string;
    href: string;
    bannerTitle: string;
    bannerDesc: string;
    bannerImage: string;
    openInNewTab?: boolean;
  },
>(item: T, banners: Record<string, WebsiteBanner>, prefix: string): T & { openInNewTab?: boolean } {
  const banner = banners[`${prefix}-${item.key}`];
  if (!banner) return item;

  return {
    ...item,
    href: banner.linkUrl || item.href,
    bannerTitle: cleanBannerText(banner.title),
    bannerDesc: cleanBannerText(banner.subtitle),
    bannerImage: banner.imageUrl || item.bannerImage,
    openInNewTab: banner.openInNewTab,
  };
}

const brandLogos = [
  { name: "UNITEK", logo: "/images/brand/unitek.svg" },
  { name: "MOFII", logo: "/images/brand/mofii.svg" },
  { name: "M-PARD", logo: "/images/brand/mpard.svg" },
  { name: "DTECH", logo: "/images/brand/dtech.svg" },
  { name: "KINGMASTER", logo: "/images/brand/kingmaster.svg" },
  { name: "Kisonli", logo: "/images/brand/kisonli.svg" },
  { name: "JEDEL", logo: "/images/brand/jedel.svg" },
  { name: "MT-VIKI", logo: "/images/brand/mt-viki.svg" },
];

type HomepageBrand = {
  id?: string;
  name: string;
  slug: string;
  logo: string;
};

type HomeCategoryItem = {
  name: string;
  slug: string;
  desc: string;
  icon: React.ElementType;
  children?: CatalogCategory[];
};

type HomeProductCard = ProductCardProps & {
  categorySlug?: string;
  contentText: string;
  searchText: string;
};

const PRODUCT_PLACEHOLDER_IMAGE = "/placeholder-product.png";

const homeProductGroupKeywords: Record<string, string[]> = {
  keyboard: ["ban-phim", "keyboard", "phim-co", "phim-khong-day", "dual-mode"],
  mouse: ["chuot", "mouse", "gaming-mouse"],
  combo: ["combo", "bo-ban-phim-chuot", "ban-phim-chuot"],
  mousepad: ["lot-chuot", "mousepad", "pad-chuot"],
  cable: ["cap", "cable", "hdmi", "displayport", "dp", "type-c", "usb-c", "lan", "rs232", "vga"],
  converter: ["hub", "kvm", "switch", "bo-chuyen", "dau-chuyen", "converter", "adapter", "dock", "capture", "extender"],
  speaker: ["loa", "speaker", "soundbar", "karaoke", "audio", "am-thanh", "tai-nghe"],
};

const homeProductGroupCategorySlugs: Record<string, string[]> = {
  keyboard: ["ban-phim", "ban-phim-co-day", "ban-phim-khong-day", "ban-phim-bluetooth"],
  mouse: ["chuot", "chuot-co-day", "chuot-khong-day", "chuot-bluetooth"],
  combo: ["combo"],
  mousepad: ["lot-chuot"],
  cable: [
    "cap",
    "cap-hdmi",
    "cap-vga",
    "cap-displayport",
    "cap-dvi",
    "cap-type-c",
    "cap-usb",
    "cap-usb-2-0",
    "cap-usb-3-0",
    "cap-mang-lan",
    "cap-mang-cat5",
    "cap-mang-cat6",
    "cap-mang-cat7",
    "cap-mang-cat8",
    "cap-am-thanh-loa",
    "cap-nguon",
    "cap-may-in",
    "cap-camera-bnc",
    "cap-sata-hdd",
  ],
  converter: [
    "bo-chuyen",
    "hub-usb",
    "hub-type-c",
    "hub-kvm",
    "docking-station",
    "dau-chuyen-hdmi",
    "dau-chuyen-vga",
    "dau-chuyen-usb",
    "dau-chuyen-type-c",
    "bo-chuyen-av-sdi-bnc",
    "switch-hdmi-vga-usb",
    "kvm-switch",
    "bo-noi-dai-hdmi-usb-vga-av",
  ],
  speaker: ["am-thanh", "loa-vi-tinh", "loa-bluetooth", "loa-keo", "loa-da-nang", "micro", "micro-bluetooth", "gia-do-micro", "phu-kien-am-thanh"],
};

const homeProductRootCategorySlugs: Record<string, string> = {
  keyboard: "ban-phim-chuot-gaming",
  mouse: "ban-phim-chuot-gaming",
  combo: "ban-phim-chuot-gaming",
  mousepad: "ban-phim-chuot-gaming",
};

const categoryIconMap = [
  { match: ["mobile", "điện thoại", "dien-thoai"], icon: Smartphone },
  { match: ["đầu đổi", "dau-doi", "type-c", "usb"], icon: Usb },
  { match: ["cáp", "cap", "hdmi", "lan"], icon: Cable },
  { match: ["mạng", "mang", "network"], icon: Network },
  { match: ["camera", "webcam"], icon: Camera },
  { match: ["hub", "kvm", "switch"], icon: Grid3X3 },
  { match: ["chuyển", "chuyen", "converter"], icon: Cpu },
  { match: ["âm thanh", "am-thanh", "loa", "tai nghe"], icon: Headphones },
  { match: ["bàn phím", "ban-phim", "chuột", "chuot"], icon: Keyboard },
];

function getCategoryIcon(category: Pick<CatalogCategory, "name" | "slug">) {
  const value = `${category.name} ${category.slug}`.toLowerCase();
  return categoryIconMap.find((item) => item.match.some((keyword) => value.includes(keyword)))?.icon ?? PackageCheck;
}

function getStaticCategoryIcon(slug: string) {
  const iconMap: Record<string, React.ElementType> = {
    cap: Cable,
    "bo-chuyen": Grid3X3,
    "thiet-bi-mang": Network,
    camera: Camera,
    "ban-phim-chuot-gaming": Keyboard,
    "phu-kien-may-tinh": Cpu,
    "phu-kien-dien-thoai": Smartphone,
    "am-thanh": Headphones,
    "luu-tru-doc-the": PackageCheck,
    "trinh-chieu-tv": Zap,
    "san-pham-khac": PackageCheck,
  };

  return iconMap[normalizeCategorySlug(slug)] ?? PackageCheck;
}

function getCategoryDesc(category: Pick<CatalogCategory, "name" | "slug">) {
  const value = `${category.name} ${category.slug}`.toLowerCase();
  if (value.includes("cap") || value.includes("cáp")) return "HDMI, Type-C, LAN";
  if (value.includes("hub") || value.includes("kvm")) return "Hub, switch, KVM";
  if (value.includes("loa") || value.includes("am-thanh")) return "Loa, tai nghe, audio";
  if (value.includes("camera")) return "Camera, webcam";
  if (value.includes("mang") || value.includes("mạng")) return "LAN, wifi, RJ45";
  return "Phụ kiện công nghệ";
}

function normalizeTextKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function stripHtmlToText(value?: string | null) {
  if (!value) return "";
  return value
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function stripSpecHtmlToParts(value?: string | null) {
  if (!value) return [];
  return value
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<\/t[dh]>\s*<t[dh][^>]*>/gi, "|")
    .replace(/<\/tr>\s*<tr[^>]*>/gi, "|")
    .replace(/<\/?(table|tbody|thead|tr|td|th|figure|p|div|li|ul|ol|strong|span)[^>]*>/gi, "|")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .split("|")
    .map((item) => item.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

const preferredHomeSpecLabels = [
  "ket noi",
  "chieu dai",
  "do phan giai",
  "loai cap",
  "chuan displayport",
  "chuan hdmi",
  "chuan usb",
  "cong suat",
  "toc do truyen",
  "cong ethernet",
  "cong hdmi",
  "cong usb",
  "dau ket noi",
  "dau vao",
  "dau ra",
  "input",
  "output",
  "chat lieu",
  "nguon",
  "giao thuc",
  "he dieu hanh",
  "sku",
  "ma san pham",
];

const ignoredHomeSpecLabels = new Set([
  "thong so ky thuat",
  "thuong hieu",
  "ten san pham",
  "mo hinh",
  "model",
  "loai san pham",
  "mo ta san pham",
  "tinh nang san pham",
  "ghi chu",
]);

const homeSpecLabelAliases: Record<string, string> = {
  sku: "SKU",
  "ma san pham": "Mã",
  "do phan giai": "Độ phân giải",
  "chuan hdmi": "HDMI",
  "chuan displayport": "DisplayPort",
  "chuan usb": "USB",
  "cong usb": "USB",
  "cong hdmi": "HDMI",
  "dau ket noi": "Đầu nối",
  "dau vao": "Đầu vào",
  "dau ra": "Đầu ra",
  input: "Input",
  output: "Output",
  "cong ethernet": "Ethernet",
  "toc do truyen": "Tốc độ",
  "chieu dai": "Dài",
  "cong suat": "Công suất",
  "giao thuc": "Giao thức",
  "he dieu hanh": "HĐH",
  "ket noi": "Kết nối",
  "loai cap": "Loại cáp",
  "chat lieu": "Chất liệu",
  nguon: "Nguồn",
};

function normalizeHomeSpecKey(value: string) {
  return normalizeTextKey(value).replace(/-/g, " ");
}

function getCompactHomeSpecLabel(label: string) {
  const normalizedLabel = normalizeHomeSpecKey(label);
  const aliasKey = Object.keys(homeSpecLabelAliases).find((key) => normalizedLabel.includes(key));
  return aliasKey ? homeSpecLabelAliases[aliasKey] : label.replace(/\s+/g, " ").trim();
}

function compactHomeSpecValue(value: string) {
  const cleanValue = value.replace(/\s+/g, " ").trim();
  return cleanValue.length > 28 ? `${cleanValue.slice(0, 28).trim()}...` : cleanValue;
}

function compactHomeSpecPhrase(value: string) {
  const cleanValue = value.replace(/\s+/g, " ").trim();
  return cleanValue.length > 22 ? `${cleanValue.slice(0, 22).trim()}...` : cleanValue;
}

function getHomeSpecPhrases(value: string) {
  const withoutLeadWords = value
    .replace(/\b(bàn phím|ban phim|chuột|chuot|keyboard|mouse)\b/gi, " ")
    .replace(/\b(không dây|khong day)\b(?=.*\bbluetooth\b|\busb\b)/gi, " ")
    .replace(/\b(chế độ kép|che do kep|dual mode)\b/gi, "Dual mode")
    .replace(/\b(kết nối|ket noi|mã|ma|sku|cáp|cap)\s*:/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const expanded = withoutLeadWords
    .replace(/\b(USB(?:\s*Type-C|\s*C)?|Bluetooth)\s+có dây\b/gi, "$1 | Có dây")
    .replace(/\b(USB(?:\s*Type-C|\s*C)?|Bluetooth)\s+không dây\b/gi, "$1 | Không dây")
    .replace(/\s*\+\s*/g, " | ")
    .replace(/\s*\/\s*/g, " | ")
    .replace(/\s*,\s*/g, " | ");

  return expanded
    .split("|")
    .map((item) => item.replace(/\s+/g, " ").trim())
    .filter((item) => item.length > 1)
    .filter((item, index, list) => list.findIndex((value) => normalizeHomeSpecKey(value) === normalizeHomeSpecKey(item)) === index)
    .map(compactHomeSpecPhrase);
}

function getHomeFallbackProductCode(product: Product) {
  if (product.productCode) return product.productCode;
  return product.name.match(/\b[A-Z]{1,4}\d{3,5}[A-Z0-9-]*\b/)?.[0];
}

function isBadHomeSpecValue(value: string, product: Product) {
  const normalizedValue = normalizeHomeSpecKey(value);
  const normalizedName = normalizeHomeSpecKey(product.name);

  if (!normalizedValue) return true;
  if (normalizedValue === "unitek") return true;
  if (normalizedValue.includes("thong so ky thuat")) return true;
  if (normalizedValue.length > 120) return true;
  if (normalizedName && normalizedValue.length > 72 && normalizedValue.includes(normalizedName.slice(0, 28))) return true;

  return false;
}

function getHomeProductHighlight(name: string) {
  const normalized = normalizeHomeSpecKey(name);
  if (normalized.includes("hdmi")) return "HDMI | Trình chiếu | Hình ảnh sắc nét";
  if (normalized.includes("hub") || normalized.includes("usb c") || normalized.includes("type c")) return "USB-C | Mở rộng cổng | Plug & Play";
  if (normalized.includes("ssd") || normalized.includes("box") || normalized.includes("dock")) return "Lưu trữ | Tốc độ cao | Sao lưu dữ liệu";
  if (normalized.includes("kvm") || normalized.includes("capture")) return "KVM | Video capture | Setup đa thiết bị";
  if (normalized.includes("mang") || normalized.includes("lan") || normalized.includes("ethernet")) return "Ethernet | Kết nối mạng | Ổn định";
  if (normalized.includes("sac") || normalized.includes("gan") || normalized.includes("charger")) return "Sạc nhanh | An toàn | Gọn nhẹ";
  return "Chính hãng | Bảo hành rõ ràng | Dễ sử dụng";
}

function getHomeProductSpecs(product: Product) {
  const blockedNames = /^(ma|mã|sku|code|nhom|nhóm|ten san pham|tên sản phẩm)$/i;
  const fromSpecifications =
    product.specifications
      ?.filter((item) => item.name && item.value && !blockedNames.test(stripHtmlToText(item.name)))
      .map((item) => stripHtmlToText(item.value))
      .filter(Boolean) ?? [];
  const fromAttributes =
    product.attributes
      ?.filter((item) => item.name && item.value && !blockedNames.test(stripHtmlToText(item.name)))
      .map((item) => stripHtmlToText(item.value))
      .filter(Boolean) ?? [];
  const fromSpecs = stripHtmlToText(product.specs)
    .split(/\s*\|\s*|\s*•\s*|\n+/)
    .map((item) => item.trim())
    .filter(Boolean);
  const uniqueParts = Array.from(new Set([...fromSpecifications, ...fromAttributes, ...fromSpecs]))
    .filter((item) => item.length > 1)
    .slice(0, 3);

  return uniqueParts.join(" | ");
}

function getHomeProductSpecsCompact(product: Product) {
  const pairs: Array<{ label: string; value: string; score: number }> = [];

  const addPair = (label: string, value: string) => {
    const cleanLabel = stripHtmlToText(label);
    const cleanValue = stripHtmlToText(value);
    const normalizedLabel = normalizeHomeSpecKey(cleanLabel);

    if (!cleanLabel || !cleanValue || ignoredHomeSpecLabels.has(normalizedLabel)) return;
    if (isBadHomeSpecValue(cleanValue, product)) return;

    const score = preferredHomeSpecLabels.findIndex((item) => normalizedLabel.includes(item));
    if (score === -1 && pairs.length >= 3) return;

    pairs.push({
      label: getCompactHomeSpecLabel(cleanLabel),
      value: compactHomeSpecValue(cleanValue),
      score: score === -1 ? 999 : score,
    });
  };

  product.specifications?.forEach((item) => addPair(item.name, item.value));
  product.attributes?.forEach((item) => addPair(item.name, item.value));

  const rawParts = stripSpecHtmlToParts(product.specs);
  const cleanParts: string[] = [];

  for (let index = 0; index < rawParts.length; index += 1) {
    const part = rawParts[index];
    const normalizedPart = normalizeHomeSpecKey(part);

    if (ignoredHomeSpecLabels.has(normalizedPart)) {
      const nextPart = rawParts[index + 1];
      const normalizedNext = normalizeHomeSpecKey(nextPart || "");
      if (normalizedPart === "thuong hieu" || normalizedPart === "ten san pham") index += 1;
      if (ignoredHomeSpecLabels.has(normalizedNext)) continue;
      continue;
    }

    cleanParts.push(part);
  }

  for (let index = 0; index < cleanParts.length - 1; index += 2) {
    addPair(cleanParts[index], cleanParts[index + 1]);
  }

  const seenLabels = new Set<string>();
  const selectedPairs = pairs
    .sort((a, b) => a.score - b.score)
    .filter((item) => {
      const key = normalizeHomeSpecKey(item.label);
      if (seenLabels.has(key)) return false;
      seenLabels.add(key);
      return true;
    })
    .filter((item) => normalizeHomeSpecKey(item.label) !== "hdh" || pairs.length <= 2)
    .slice(0, 2);

  if (selectedPairs.length > 0) {
    return selectedPairs.flatMap((item) => getHomeSpecPhrases(item.value)).slice(0, 3).join(" | ");
  }

  const fallbackCode = getHomeFallbackProductCode(product);
  return fallbackCode ? `${fallbackCode} | ${getHomeProductHighlight(product.name)}` : getHomeProductHighlight(product.name);
}

function getHomeProductSearchText(product: Product) {
  const specificationText = product.specifications?.flatMap((item) => [item.groupName, item.name, item.value]).join(" ") ?? "";
  const attributeText = product.attributes?.flatMap((item) => [item.name, item.value]).join(" ") ?? "";
  const optionText =
    product.options
      ?.flatMap((option) => [option.name, option.displayName, ...(option.values ?? []).flatMap((value) => [value.value, value.displayValue])])
      .join(" ") ?? "";

  return normalizeTextKey(
    [
      product.name,
      product.productCode,
      product.brand,
      product.category,
      product.categorySlug,
      stripHtmlToText(product.specs),
      specificationText,
      attributeText,
      optionText,
    ]
      .filter(Boolean)
      .join(" ")
  );
}

function getHomeProductContentText(product: Product) {
  const specificationText = product.specifications?.flatMap((item) => [item.groupName, item.name, item.value]).join(" ") ?? "";
  const attributeText = product.attributes?.flatMap((item) => [item.name, item.value]).join(" ") ?? "";

  return normalizeTextKey(
    [
      product.name,
      product.productCode,
      product.brand,
      stripHtmlToText(product.specs),
      specificationText,
      attributeText,
    ]
      .filter(Boolean)
      .join(" ")
  );
}

function getHomeProductCategorySlugs(product: HomeProductCard) {
  return Array.from(
    new Set(
      [product.categorySlug, product.category]
        .filter((value): value is string => Boolean(value))
        .map((value) => normalizeCategorySlug(value))
        .filter((value) => value && value !== "products")
    )
  );
}

function toHomeProductCard(product: Product): HomeProductCard | null {
  if (!product.id || !product.name || !Number.isFinite(product.price)) return null;
  const image = product.image || product.thumbnail || product.galleryImages?.[0] || product.images?.[0] || PRODUCT_PLACEHOLDER_IMAGE;
  const originalPrice = product.originalPrice && product.originalPrice > product.price ? product.originalPrice : undefined;
  const discountPercent =
    product.discountPercent ?? (originalPrice ? Math.round(((originalPrice - product.price) / originalPrice) * 100) : undefined);

  return {
    ...product,
    image,
    thumbnail: product.thumbnail || image,
    specs: getHomeProductSpecsCompact(product),
    originalPrice,
    discountPercent,
    isSale: product.isSale ?? Boolean(discountPercent && discountPercent > 0),
    rating: product.rating || 0,
    reviewCount: product.reviewCount || 0,
    soldCount: product.soldCount || 0,
    badge: product.badge || (product.stock > 0 ? "Có VAT" : undefined),
    categorySlug: product.categorySlug,
    contentText: getHomeProductContentText(product),
    searchText: getHomeProductSearchText(product),
  };
}

function filterHomeProductsByGroup(products: HomeProductCard[], groupKey: string, limit = 8) {
  const keywords = homeProductGroupKeywords[groupKey] ?? [];
  const categorySlugs = homeProductGroupCategorySlugs[groupKey] ?? [];
  if (keywords.length === 0 && categorySlugs.length === 0) return products.slice(0, limit);

  return products
    .filter((product) => {
      const productCategorySlugs = getHomeProductCategorySlugs(product);
      const hasCategory = productCategorySlugs.length > 0;
      const hasExactCategory = productCategorySlugs.some((slug) => categorySlugs.includes(slug));
      const rootCategory = homeProductRootCategorySlugs[groupKey];

      if (hasExactCategory) return true;

      if (hasCategory) {
        const isGroupRootOnly = rootCategory ? productCategorySlugs.includes(rootCategory) : false;
        if (!isGroupRootOnly) return false;
      }

      if (groupKey === "mouse" && (product.contentText.includes("lot-chuot") || product.contentText.includes("mousepad"))) return false;
      if (groupKey === "cable" && /ban-phim|keyboard|chuot|mouse|combo|lot-chuot|mousepad/.test(product.contentText)) return false;
      if (groupKey === "converter" && /ban-phim|keyboard|chuot|mouse|combo|lot-chuot|mousepad/.test(product.contentText)) return false;

      return keywords.some((keyword) => product.contentText.includes(keyword));
    })
    .slice(0, limit);
}

function getHomeCategoryKey(category: Pick<CatalogCategory, "name" | "slug">) {
  const slug = normalizeCategorySlug(category.slug);
  const displayName = getCategoryDisplayName(category.slug, category.name);
  const textKey = normalizeTextKey(`${displayName} ${category.name} ${slug}`);

  if (
    slug === "bo-chuyen" ||
    slug === "hub-kvm" ||
    textKey.includes("hub-kvm") ||
    textKey.includes("bo-chuyen") ||
    textKey.includes("bo-chuyen-doi")
  ) {
    return "bo-chuyen";
  }

  if (
    slug === "ban-phim-chuot-gaming" ||
    slug === "ban-phim-dual-mode" ||
    textKey.includes("ban-phim-chuot") ||
    textKey.includes("ban-phim-dual-mode")
  ) {
    return "ban-phim-chuot-gaming";
  }

  return normalizeTextKey(displayName || category.name || slug);
}

function getHomeCategoryScore(category: Pick<CatalogCategory, "name" | "slug" | "children">) {
  const slug = normalizeCategorySlug(category.slug);
  return (category.children?.length ?? 0)
    + (slug === "bo-chuyen" ? 100 : 0)
    + (slug === "ban-phim-chuot-gaming" ? 100 : 0)
    - (slug === "ban-phim-dual-mode" ? 100 : 0);
}

function uniqueRootCategories(categories: CatalogCategory[]) {
  const result: CatalogCategory[] = [];
  const indexByKey = new Map<string, number>();

  categories.forEach((category) => {
    const key = getHomeCategoryKey(category);
    const existingIndex = indexByKey.get(key);

    if (existingIndex !== undefined) {
      const existing = result[existingIndex];
      const preferred = getHomeCategoryScore(category) > getHomeCategoryScore(existing) ? category : existing;
      const secondary = preferred === category ? existing : category;
      result[existingIndex] = mergeCatalogCategories(preferred, secondary);
      return;
    }

    indexByKey.set(key, result.length);
    result.push(category);
  });

  return result;
}

function uniqueHomeCategoryItems(categories: HomeCategoryItem[]) {
  const result: HomeCategoryItem[] = [];
  const indexByKey = new Map<string, number>();

  categories.forEach((category) => {
    const key = getHomeCategoryKey(category);
    const existingIndex = indexByKey.get(key);

    if (existingIndex !== undefined) {
      const existing = result[existingIndex];
      const preferred = getHomeCategoryScore(category) > getHomeCategoryScore(existing) ? category : existing;
      const secondary = preferred === category ? existing : category;
      result[existingIndex] = mergeHomeCategoryItems(preferred, secondary);
      return;
    }

    indexByKey.set(key, result.length);
    result.push(category);
  });

  return result;
}

function mergeCatalogCategories(primary: CatalogCategory, secondary: CatalogCategory): CatalogCategory {
  const childrenBySlug = new Map<string, CatalogCategory>();

  [...(primary.children ?? []), ...(secondary.children ?? []), secondary]
    .filter((child) => child.slug !== primary.slug)
    .forEach((child) => {
      const slug = normalizeCategorySlug(child.slug);
      if (!childrenBySlug.has(slug)) {
        childrenBySlug.set(slug, { ...child, slug });
      }
    });

  return {
    ...primary,
    children: Array.from(childrenBySlug.values()),
  };
}

function mergeHomeCategoryItems(primary: HomeCategoryItem, secondary: HomeCategoryItem): HomeCategoryItem {
  const childrenBySlug = new Map<string, CatalogCategory>();

  [...(primary.children ?? []), ...(secondary.children ?? [])]
    .forEach((child) => {
      const slug = normalizeCategorySlug(child.slug);
      if (!childrenBySlug.has(slug)) {
        childrenBySlug.set(slug, { ...child, slug });
      }
    });

  return {
    ...primary,
    children: Array.from(childrenBySlug.values()),
  };
}

const brandShowcases = [
  {
    name: "UNITEK",
    href: "/landing-pages/unitek",
    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "MOFII",
    href: "/landing-pages/mofii",
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "DTECH",
    href: "/landing-pages/dtech",
    image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "REDRAGON",
    href: "/landing-pages/redragon",
    image: "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=900&q=80",
  },
];

const products = [
  {
    id: "unitek-m101awh",
    name: "Cáp Mobile sang HDMI UNITEK M101AWH",
    brand: "UNITEK",
    specs: "Mobile -> HDMI | Full HD | Dùng cho trình chiếu",
    image: "https://images.unsplash.com/photo-1601524909162-ae8725290836?auto=format&fit=crop&w=700&q=80",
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
    id: "mt-viki-mt-hd44l",
    name: "Bộ chuyển mạch HDMI 4x4 MT-VIKI MT-HD44L",
    brand: "MT-VIKI",
    specs: "4 vào 4 ra | HDMI Matrix | Điều khiển từ xa",
    image: "https://images.unsplash.com/photo-1611174743420-3d7df880ce32?auto=format&fit=crop&w=700&q=80",
    price: 4398800,
    originalPrice: 4890000,
    rating: 4.7,
    reviewCount: 18,
    soldCount: 210,
    badge: "Dự án",
    isSale: true,
    discountPercent: 10,
  },
  {
    id: "unitek-h1336",
    name: "Hub USB 4 cổng + Type-C UNITEK H1336ABK01",
    brand: "UNITEK",
    specs: "USB-A | Type-C | Nhỏ gọn | Plug & Play",
    image: "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=700&q=80",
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
    id: "mpard-md119",
    name: "Bộ thu phát HDMI không dây M-PARD MD119",
    brand: "M-PARD",
    specs: "Wireless HDMI | Trình chiếu | Khoảng cách xa",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=700&q=80",
    price: 2781000,
    originalPrice: 3150000,
    rating: 4.6,
    reviewCount: 31,
    soldCount: 430,
    badge: "Hot",
    isSale: true,
    discountPercent: 12,
  },
  {
    id: "dtech-dt9006a",
    name: "Cáp nối tiếp chéo DB9 RS232 DTECH DT-9006A",
    brand: "DTECH",
    specs: "DB9 RS232 | 1.5m | Dùng cho thiết bị công nghiệp",
    image: "https://images.unsplash.com/photo-1555617981-dac3880eac6e?auto=format&fit=crop&w=700&q=80",
    price: 73000,
    originalPrice: 90000,
    rating: 4.5,
    reviewCount: 24,
    soldCount: 1500,
    isSale: true,
    discountPercent: 19,
  },
  {
    id: "watashi-wiot1021",
    name: "Camera IP Wifi WATASHI WIOT1021",
    brand: "WATASHI",
    specs: "IP Wifi | Quan sát cửa hàng | Dễ lắp đặt",
    image: "https://images.unsplash.com/photo-1589935447067-5531094415d1?auto=format&fit=crop&w=700&q=80",
    price: 542000,
    originalPrice: 650000,
    rating: 4.7,
    reviewCount: 39,
    soldCount: 720,
    badge: "Bảo hành",
    isSale: true,
    discountPercent: 17,
  },
  {
    id: "r8-2025",
    name: "Bộ bàn phím + chuột + mousepad + tai nghe R8 2025",
    brand: "R8",
    specs: "Combo gaming | 4 món | Phù hợp phòng net",
    image: "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=700&q=80",
    price: 480000,
    originalPrice: 590000,
    rating: 4.6,
    reviewCount: 57,
    soldCount: 1200,
    badge: "Combo",
    isSale: true,
    discountPercent: 19,
  },
  {
    id: "monster-gt23",
    name: "Tai nghe Bluetooth MONSTER GT23",
    brand: "MONSTER",
    specs: "Bluetooth 5.3 | Pin lâu | Màu đen/trắng",
    image: "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=700&q=80",
    price: 283000,
    originalPrice: 340000,
    rating: 4.8,
    reviewCount: 64,
    soldCount: 2600,
    isSale: true,
    discountPercent: 17,
  },
];

const keyboardMouseTabs = [
  {
    key: "keyboard",
    name: "Bàn phím",
    icon: Keyboard,
    href: getCategoryPageHref("ban-phim"),
    bannerTitle: "Bàn phím văn phòng, gaming và cơ",
    bannerDesc: "Gợi ý nhanh các mẫu có dây, không dây, fullsize và mini layout cho cửa hàng, đại lý.",
    bannerImage: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=700&q=80",
  },
  {
    key: "mouse",
    name: "Chuột",
    icon: Mouse,
    href: getCategoryPageHref("chuot"),
    bannerTitle: "Chuột máy tính bán chạy",
    bannerDesc: "Từ chuột văn phòng tiết kiệm đến gaming DPI cao, dễ gom đơn theo thương hiệu.",
    bannerImage: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=700&q=80",
  },
  {
    key: "combo",
    name: "Bộ bàn phím chuột",
    icon: PanelsTopLeft,
    href: getCategoryPageHref("combo"),
    bannerTitle: "Combo phím chuột cho phòng máy",
    bannerDesc: "Bộ sản phẩm đồng bộ, dễ trưng bày và phù hợp bán lẻ số lượng lớn.",
    bannerImage: "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=700&q=80",
  },
  {
    key: "mousepad",
    name: "Lót chuột",
    icon: SquareMousePointer,
    href: getCategoryPageHref("lot-chuot"),
    bannerTitle: "Lót chuột nhiều kích thước",
    bannerDesc: "Mousepad văn phòng, gaming RGB, pad dài cho bộ setup và quầy trải nghiệm.",
    bannerImage: "https://images.unsplash.com/photo-1615750185825-fc85c6aba18d?auto=format&fit=crop&w=700&q=80",
  },
];

const keyboardMouseBrands = {
  keyboard: ["MOFII", "JEDEL", "KINGMASTER", "R8", "UNITEK"],
  mouse: ["MOFII", "JEDEL", "KINGMASTER", "R8", "DTECH"],
  combo: ["R8", "KINGMASTER", "JEDEL", "MOFII", "Kisonli"],
  mousepad: ["R8", "KINGMASTER", "JEDEL", "M-PARD", "Kisonli"],
};

const keyboardMouseProducts = [
  {
    category: "keyboard",
    id: "mofii-sweet-keyboard",
    name: "Bàn phím không dây MOFII Sweet 2.4G",
    brand: "MOFII",
    specs: "Không dây | Layout tròn | Nhiều màu",
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=700&q=80",
    price: 315000,
    originalPrice: 390000,
    rating: 4.8,
    reviewCount: 36,
    soldCount: 1800,
    badge: "Bàn phím",
    isSale: true,
    discountPercent: 19,
  },
  {
    category: "keyboard",
    id: "jedel-k500",
    name: "Bàn phím cơ gaming JEDEL K500 LED Rainbow",
    brand: "JEDEL",
    specs: "Có dây | LED Rainbow | Switch giả cơ",
    image: "https://images.unsplash.com/photo-1541140532154-b024d705b90a?auto=format&fit=crop&w=700&q=80",
    price: 249000,
    originalPrice: 320000,
    rating: 4.7,
    reviewCount: 28,
    soldCount: 950,
    badge: "Gaming",
    isSale: true,
    discountPercent: 22,
  },
  {
    category: "mouse",
    id: "mofii-m3-wireless",
    name: "Chuột không dây MOFII M3 Silent",
    brand: "MOFII",
    specs: "Silent click | 2.4G | Pin lâu",
    image: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=700&q=80",
    price: 145000,
    originalPrice: 190000,
    rating: 4.9,
    reviewCount: 74,
    soldCount: 4200,
    badge: "Chuột",
    isSale: true,
    discountPercent: 24,
  },
  {
    category: "mouse",
    id: "jedel-m66",
    name: "Chuột gaming JEDEL M66 RGB 6 nút",
    brand: "JEDEL",
    specs: "RGB | DPI tùy chỉnh | Form ôm tay",
    image: "https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=700&q=80",
    price: 169000,
    originalPrice: 230000,
    rating: 4.6,
    reviewCount: 41,
    soldCount: 1600,
    badge: "RGB",
    isSale: true,
    discountPercent: 27,
  },
  {
    category: "combo",
    id: "r8-km2025-combo",
    name: "Bộ bàn phím chuột gaming R8 2025",
    brand: "R8",
    specs: "Combo 2 món | LED | Phù hợp phòng net",
    image: "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=700&q=80",
    price: 329000,
    originalPrice: 420000,
    rating: 4.7,
    reviewCount: 52,
    soldCount: 2100,
    badge: "Combo",
    isSale: true,
    discountPercent: 22,
  },
  {
    category: "combo",
    id: "kingmaster-km210",
    name: "Bộ bàn phím chuột KINGMASTER KM210 văn phòng",
    brand: "KINGMASTER",
    specs: "USB | Fullsize | Bền phím",
    image: "https://images.unsplash.com/photo-1595044426077-d36d9236d54a?auto=format&fit=crop&w=700&q=80",
    price: 185000,
    originalPrice: 240000,
    rating: 4.5,
    reviewCount: 33,
    soldCount: 1500,
    badge: "Văn phòng",
    isSale: true,
    discountPercent: 23,
  },
  {
    category: "mousepad",
    id: "r8-mousepad-xl",
    name: "Lót chuột R8 XL chống trượt",
    brand: "R8",
    specs: "80x30cm | Viền may | Bề mặt speed",
    image: "https://images.unsplash.com/photo-1615750185825-fc85c6aba18d?auto=format&fit=crop&w=700&q=80",
    price: 89000,
    originalPrice: 130000,
    rating: 4.8,
    reviewCount: 67,
    soldCount: 3800,
    badge: "Lót chuột",
    isSale: true,
    discountPercent: 32,
  },
  {
    category: "mousepad",
    id: "kingmaster-pad-rgb",
    name: "Lót chuột KINGMASTER RGB viền LED",
    brand: "KINGMASTER",
    specs: "RGB | Size dài | Cổng USB",
    image: "https://images.unsplash.com/photo-1629429407756-2b3115827046?auto=format&fit=crop&w=700&q=80",
    price: 179000,
    originalPrice: 250000,
    rating: 4.6,
    reviewCount: 22,
    soldCount: 780,
    badge: "RGB",
    isSale: true,
    discountPercent: 28,
  },
];

const cableConverterTabs = [
  {
    key: "cable",
    name: "Cáp",
    icon: Cable,
    href: getCategoryPageHref("cap"),
    bannerTitle: "Cáp kết nối cho văn phòng và dự án",
    bannerDesc: "HDMI, DisplayPort, Type-C, LAN, audio và cáp công nghiệp luôn có sẵn cho đại lý.",
    bannerImage: "https://images.unsplash.com/photo-1555617981-dac3880eac6e?auto=format&fit=crop&w=700&q=80",
  },
  {
    key: "converter",
    name: "Bộ chuyển",
    icon: Usb,
    href: getCategoryPageHref("bo-chuyen"),
    bannerTitle: "Bộ chuyển tín hiệu đúng chuẩn",
    bannerDesc: "Chuyển HDMI, VGA, Type-C, capture, extender và KVM cho phòng họp, kỹ thuật, trình chiếu.",
    bannerImage: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=700&q=80",
  },
];

const cableConverterNeeds = {
  cable: [
    { name: "Cáp HDMI", icon: Cable, href: getCategoryPageHref("cap-hdmi") },
    { name: "Cáp Type-C", icon: Usb, href: getCategoryPageHref("cap-type-c") },
    { name: "Cáp mạng LAN", icon: Network, href: getCategoryPageHref("cap-mang-lan") },
    { name: "Cáp âm thanh", icon: Headphones, href: getCategoryPageHref("cap-am-thanh-loa") },
    { name: "Cáp công nghiệp", icon: Cpu, href: getCategoryPageHref("cap") },
  ],
  converter: [
    { name: "Type-C Hub", icon: Grid3X3, href: getCategoryPageHref("hub-type-c") },
    { name: "HDMI/VGA", icon: Usb, href: getCategoryPageHref("dau-chuyen-hdmi") },
    { name: "KVM Switch", icon: Cpu, href: getCategoryPageHref("kvm-switch") },
    { name: "Capture", icon: Camera, href: getCategoryPageHref("bo-chuyen-av-sdi-bnc") },
    { name: "Extender", icon: PackageCheck, href: getCategoryPageHref("bo-noi-dai-hdmi-usb-vga-av") },
  ],
};

const cableConverterBrands = {
  cable: ["UNITEK", "DTECH", "KINGMASTER", "MT-VIKI", "M-PARD"],
  converter: ["UNITEK", "MT-VIKI", "M-PARD", "DTECH", "KINGMASTER", "Ezcap"],
};

const cableConverterProducts = [
  {
    category: "cable",
    id: "unitek-y-c137m",
    name: "Cáp HDMI 2.1 UNITEK Y-C137M 2m",
    brand: "UNITEK",
    specs: "HDMI 2.1 | 8K@60Hz | Vỏ bện",
    image: "https://images.unsplash.com/photo-1555617981-dac3880eac6e?auto=format&fit=crop&w=700&q=80",
    price: 215000,
    originalPrice: 280000,
    rating: 4.9,
    reviewCount: 64,
    soldCount: 3500,
    badge: "HDMI",
    isSale: true,
    discountPercent: 23,
  },
  {
    category: "cable",
    id: "dtech-dp-4k",
    name: "Cáp DisplayPort DTECH 4K 1.8m",
    brand: "DTECH",
    specs: "DisplayPort | 4K | Chống nhiễu",
    image: "https://images.unsplash.com/photo-1601524909162-ae8725290836?auto=format&fit=crop&w=700&q=80",
    price: 165000,
    originalPrice: 220000,
    rating: 4.7,
    reviewCount: 38,
    soldCount: 1800,
    badge: "4K",
    isSale: true,
    discountPercent: 25,
  },
  {
    category: "cable",
    id: "kingmaster-typec-100w",
    name: "Cáp Type-C KINGMASTER 100W 1.5m",
    brand: "KINGMASTER",
    specs: "PD 100W | Data | Dây dù",
    image: "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=700&q=80",
    price: 125000,
    originalPrice: 170000,
    rating: 4.8,
    reviewCount: 71,
    soldCount: 4200,
    badge: "100W",
    isSale: true,
    discountPercent: 26,
  },
  {
    category: "cable",
    id: "dtech-lan-cat6",
    name: "Cáp mạng LAN CAT6 DTECH 5m",
    brand: "DTECH",
    specs: "CAT6 | 1Gbps | Đầu đúc",
    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=80",
    price: 59000,
    originalPrice: 85000,
    rating: 4.6,
    reviewCount: 44,
    soldCount: 5200,
    badge: "LAN",
    isSale: true,
    discountPercent: 31,
  },
  {
    category: "converter",
    id: "unitek-v1414a",
    name: "Hub Type-C UNITEK V1414A 6 in 1",
    brand: "UNITEK",
    specs: "HDMI | USB 3.0 | PD | LAN",
    image: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=700&q=80",
    price: 685000,
    originalPrice: 790000,
    rating: 4.8,
    reviewCount: 59,
    soldCount: 2100,
    badge: "Hub",
    isSale: true,
    discountPercent: 13,
  },
  {
    category: "converter",
    id: "mt-viki-hdmi-vga",
    name: "Bộ chuyển HDMI sang VGA MT-VIKI",
    brand: "MT-VIKI",
    specs: "HDMI -> VGA | Audio | Full HD",
    image: "https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&w=700&q=80",
    price: 185000,
    originalPrice: 240000,
    rating: 4.7,
    reviewCount: 42,
    soldCount: 2600,
    badge: "VGA",
    isSale: true,
    discountPercent: 23,
  },
  {
    category: "converter",
    id: "mpard-md119",
    name: "Bộ thu phát HDMI không dây M-PARD MD119",
    brand: "M-PARD",
    specs: "Wireless HDMI | Trình chiếu | 50m",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=700&q=80",
    price: 2781000,
    originalPrice: 3150000,
    rating: 4.6,
    reviewCount: 31,
    soldCount: 430,
    badge: "Dự án",
    isSale: true,
    discountPercent: 12,
  },
  {
    category: "converter",
    id: "mt-viki-kvm-2port",
    name: "KVM Switch 2 cổng HDMI MT-VIKI",
    brand: "MT-VIKI",
    specs: "2 máy 1 màn | USB | HDMI",
    image: "https://images.unsplash.com/photo-1611174743420-3d7df880ce32?auto=format&fit=crop&w=700&q=80",
    price: 549000,
    originalPrice: 690000,
    rating: 4.7,
    reviewCount: 27,
    soldCount: 760,
    badge: "KVM",
    isSale: true,
    discountPercent: 20,
  },
];

const speakerCategories = [
  { name: "Loa Bluetooth", icon: Bluetooth, href: getCategoryPageHref("loa-bluetooth") },
  { name: "Loa vi tính", icon: Speaker, href: getCategoryPageHref("loa-vi-tinh") },
  { name: "Loa soundbar", icon: Volume2, href: getCategoryPageHref("am-thanh") },
  { name: "Loa karaoke", icon: Radio, href: getCategoryPageHref("loa-keo") },
  { name: "Phụ kiện âm thanh", icon: Headphones, href: getCategoryPageHref("phu-kien-am-thanh") },
];

const speakerBrands = ["Kisonli", "JEDEL", "M-PARD", "MOFII", "KINGMASTER", "DTECH", "UNITEK", "R8"];

const speakerProducts = [
  {
    id: "kisonli-u2800",
    name: "Loa vi tính Kisonli U-2800 2.0 USB",
    brand: "Kisonli",
    specs: "2.0 | USB | Jack 3.5mm",
    image: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=700&q=80",
    price: 145000,
    originalPrice: 190000,
    rating: 4.7,
    reviewCount: 58,
    soldCount: 2400,
    badge: "Bán chạy",
    isSale: true,
    discountPercent: 24,
  },
  {
    id: "jedel-s508",
    name: "Loa Bluetooth JEDEL S508 mini",
    brand: "JEDEL",
    specs: "Bluetooth 5.0 | Pin sạc | Gọn nhẹ",
    image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=700&q=80",
    price: 219000,
    originalPrice: 290000,
    rating: 4.8,
    reviewCount: 44,
    soldCount: 1700,
    badge: "Bluetooth",
    isSale: true,
    discountPercent: 24,
  },
  {
    id: "mpard-soundbar-a6",
    name: "Loa soundbar M-PARD A6 cho màn hình",
    brand: "M-PARD",
    specs: "Soundbar | USB | RGB",
    image: "https://images.unsplash.com/photo-1547394765-185e1e68f34e?auto=format&fit=crop&w=700&q=80",
    price: 365000,
    originalPrice: 450000,
    rating: 4.6,
    reviewCount: 31,
    soldCount: 860,
    badge: "RGB",
    isSale: true,
    discountPercent: 19,
  },
  {
    id: "mofii-music-box",
    name: "Loa di động MOFII Music Box",
    brand: "MOFII",
    specs: "Bluetooth | Thiết kế màu sắc | Pin sạc",
    image: "https://images.unsplash.com/photo-1589003077984-894e133dabab?auto=format&fit=crop&w=700&q=80",
    price: 329000,
    originalPrice: 420000,
    rating: 4.7,
    reviewCount: 36,
    soldCount: 920,
    badge: "Mới",
    isSale: true,
    discountPercent: 22,
  },
  {
    id: "kingmaster-s18",
    name: "Loa máy tính KINGMASTER S18",
    brand: "KINGMASTER",
    specs: "2.0 | Âm bass rõ | USB power",
    image: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=700&q=80",
    price: 189000,
    originalPrice: 250000,
    rating: 4.5,
    reviewCount: 27,
    soldCount: 1100,
    badge: "Văn phòng",
    isSale: true,
    discountPercent: 24,
  },
  {
    id: "dtech-audio-kit",
    name: "Bộ loa mini DTECH kèm cáp audio",
    brand: "DTECH",
    specs: "Loa mini | Cáp 3.5mm | USB",
    image: "https://images.unsplash.com/photo-1529359744902-86b2ab9edaea?auto=format&fit=crop&w=700&q=80",
    price: 159000,
    originalPrice: 210000,
    rating: 4.6,
    reviewCount: 23,
    soldCount: 780,
    badge: "Combo",
    isSale: true,
    discountPercent: 24,
  },
  {
    id: "unitek-audio-dock",
    name: "Dock âm thanh UNITEK cho bàn làm việc",
    brand: "UNITEK",
    specs: "USB-C | Audio | Hub để bàn",
    image: "https://images.unsplash.com/photo-1612198188060-c7c2a3b66eae?auto=format&fit=crop&w=700&q=80",
    price: 485000,
    originalPrice: 590000,
    rating: 4.8,
    reviewCount: 19,
    soldCount: 520,
    badge: "USB-C",
    isSale: true,
    discountPercent: 18,
  },
  {
    id: "r8-karaoke-mic-speaker",
    name: "Loa karaoke mini R8 kèm micro",
    brand: "R8",
    specs: "Karaoke | Micro | Bluetooth",
    image: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=700&q=80",
    price: 599000,
    originalPrice: 760000,
    rating: 4.7,
    reviewCount: 42,
    soldCount: 640,
    badge: "Karaoke",
    isSale: true,
    discountPercent: 21,
  },
];

const serviceItems = [
  { label: "Báo giá nhanh cho đại lý và dự án", icon: ShieldCheck },
  { label: "Giao hàng toàn quốc, hỗ trợ VAT", icon: Truck },
  { label: "Tư vấn đúng mã, đúng chuẩn kết nối", icon: Zap },
  { label: "Bảo hành và hỗ trợ kỹ thuật tại HCMC", icon: BadgeCheck },
];

const newsItems = [
  {
    title: "Cách chọn cáp HDMI, DisplayPort và Type-C cho màn hình 2K/4K",
    desc: "Những thông số cần xem trước khi mua để tránh sai chuẩn, thiếu băng thông hoặc không xuất hình.",
    tag: "Hướng dẫn",
    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80",
    href: "/tin-tuc?topic=huong-dan-cap-man-hinh",
  },
  {
    title: "KVM switch dùng khi nào? Gợi ý cho văn phòng kỹ thuật",
    desc: "KVM giúp một bộ phím chuột màn hình điều khiển nhiều máy, tiết kiệm không gian và thao tác.",
    tag: "Giải pháp",
    image: "https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&w=900&q=80",
    href: getCategoryPageHref("kvm-switch"),
  },
  {
    title: "Checklist phụ kiện cần có cho quầy livestream và phòng họp nhỏ",
    desc: "Webcam, hub, micro, bộ chuyển HDMI và thiết bị mạng nên được chuẩn bị theo từng nhu cầu.",
    tag: "Tin tức",
    image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80",
    href: "/tin-tuc?topic=checklist-livestream-hop",
  },
];

const reviewVideos = [
  {
    title: "Short review hub chuyển đổi",
    desc: "Dạng video ngắn cho sản phẩm hub, cáp và phụ kiện kết nối.",
    youtubeId: "qde_UIxSRVY",
  },
  {
    title: "Giải pháp KVM cho văn phòng",
    desc: "Video dọc phù hợp để nhúng review nhanh từ YouTube Shorts.",
    youtubeId: "ScMzIvxBSi4",
  },
  {
    title: "Tư vấn chọn cáp đúng chuẩn",
    desc: "Gợi ý trình bày video ngắn về chuẩn kết nối và phụ kiện.",
    youtubeId: "aqz-KE-bpKQ",
  },
];

export default function Home() {
  const { language, t } = useLocalization();
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  const [homepageSections, setHomepageSections] = useState<HomepageSection[]>([]);
  const [websiteHeroBanners, setWebsiteHeroBanners] = useState<HomeHeroBanner[]>([]);
  const [websitePromoTiles, setWebsitePromoTiles] = useState<HomePromoTile[]>([]);
  const [websiteSectionBanners, setWebsiteSectionBanners] = useState<Record<string, WebsiteBanner>>({});
  const [hoveredCategorySlug, setHoveredCategorySlug] = useState<string | null>(null);
  const categoryMenuCloseTimer = useRef<number | null>(null);
  const [homeProducts, setHomeProducts] = useState<HomeProductCard[]>([]);
  const [isLoadingHomeProducts, setIsLoadingHomeProducts] = useState(true);
  const [homeBrands, setHomeBrands] = useState<CatalogBrand[]>([]);
  const [homeCategories, setHomeCategories] = useState<HomeCategoryItem[]>(() =>
    uniqueHomeCategoryItems(
      rootCategoryNavItems.map((category) => ({
        slug: normalizeCategorySlug(category.slug),
        name: getCategoryDisplayName(category.slug, category.name),
        desc: category.desc,
        icon: getStaticCategoryIcon(category.slug),
      }))
    )
  );
  const visibleHomeCategories = useMemo(() => uniqueHomeCategoryItems(homeCategories), [homeCategories]);
  const hoveredCategory = hoveredCategorySlug ? visibleHomeCategories.find((category) => category.slug === hoveredCategorySlug) ?? null : null;
  const activeBanner = websiteHeroBanners[currentBannerIndex] ?? websiteHeroBanners[0] ?? null;
  const hasHeroText = Boolean(activeBanner?.title || activeBanner?.subtitle);

  useEffect(() => {
    if (websiteHeroBanners.length <= 1) return;
    const interval = window.setInterval(() => {
      setCurrentBannerIndex((index) => (index + 1) % websiteHeroBanners.length);
    }, 4500);
    return () => window.clearInterval(interval);
  }, [websiteHeroBanners.length]);

  useEffect(() => {
    let isMounted = true;

    async function loadHomepageCatalog() {
      const [nextCategories, nextBrands, nextSections, nextBanners] = await Promise.all([
        catalogService.getCategories(),
        catalogService.getBrands().catch(() => []),
        catalogService.getHomepageSections().catch(() => []),
        bannerService.getBanners().catch(() => []),
      ]);
      if (!isMounted) return;

      setHomepageSections(nextSections);
      setHomeBrands(nextBrands);
      setWebsiteSectionBanners(mapBannersByPosition(nextBanners));
      const nextHeroBanners = nextBanners.filter((banner) => banner.position === "homepage-hero");
      const nextPromoBanners = getHomepagePromoBanners(nextBanners);
      setWebsiteHeroBanners(nextHeroBanners.map(toHeroBanner));
      setCurrentBannerIndex(0);
      setWebsitePromoTiles(nextPromoBanners.map(toPromoTile));
      if (nextCategories.length === 0) return;
      setHomeCategories(
        uniqueHomeCategoryItems(
          uniqueRootCategories(nextCategories).map((category) => ({
            name: getCategoryDisplayName(category.slug, category.name),
            slug: normalizeCategorySlug(category.slug),
            desc: getCategoryDesc(category),
            icon: getCategoryIcon(category),
            children: category.children?.map((child) => ({
              ...child,
              slug: normalizeCategorySlug(child.slug),
              name: getCategoryDisplayName(child.slug, child.name),
            })) ?? [],
          }))
        ).slice(0, 10)
      );
    }

    loadHomepageCatalog().catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadHomeProducts() {
      try {
        setIsLoadingHomeProducts(true);
        const response = await productService.getProducts({ pageSize: 24, sortBy: "newest" });
        if (!isMounted) return;
        setHomeProducts(response.data.map(toHomeProductCard).filter((product): product is HomeProductCard => Boolean(product)));
      } catch (error) {
        console.error("Khong the tai san pham moi tren trang chu", error);
        if (isMounted) setHomeProducts([]);
      } finally {
        if (isMounted) setIsLoadingHomeProducts(false);
      }
    }

    loadHomeProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  const isSectionVisible = (key: string) => {
    if (homepageSections.length === 0) return true;
    return homepageSections.some((section) => section.key === key && section.isActive);
  };

  const cancelCategoryMenuClose = () => {
    if (categoryMenuCloseTimer.current) {
      window.clearTimeout(categoryMenuCloseTimer.current);
      categoryMenuCloseTimer.current = null;
    }
  };

  const openCategoryMenu = (slug: string) => {
    cancelCategoryMenuClose();
    setHoveredCategorySlug(slug);
  };

  const scheduleCategoryMenuClose = () => {
    cancelCategoryMenuClose();
    categoryMenuCloseTimer.current = window.setTimeout(() => {
      setHoveredCategorySlug(null);
      categoryMenuCloseTimer.current = null;
    }, 240);
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <Navbar />
      <HomePromoPopup />

      <main>
        <section className="bg-[#f4f7fb] md:border-b md:border-slate-200 md:bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-2.5 px-2.5 py-2 sm:px-3 md:gap-3 md:px-4 md:py-3 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_300px]">
            <aside
              className="relative hidden h-full rounded-md border border-slate-200 bg-white p-2 shadow-sm lg:block"
              onMouseEnter={cancelCategoryMenuClose}
              onMouseLeave={scheduleCategoryMenuClose}
            >
              <div className="mb-2 px-3 py-2 text-sm font-extrabold text-slate-900">Danh mục sản phẩm</div>
              {visibleHomeCategories.map((category) => {
                const Icon = category.icon;
                const isActive = category.slug === hoveredCategory?.slug;
                return (
                  <Link
                    key={category.name}
                    href={getCategoryPageHref(category.slug)}
                    onMouseEnter={() => openCategoryMenu(category.slug)}
                    onFocus={() => openCategoryMenu(category.slug)}
                    className={`flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-semibold transition ${
                      isActive ? "bg-blue-50 text-[#4169e1]" : "text-slate-800 hover:bg-blue-50 hover:text-[#4169e1]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{localizeCatalogText(category.name, language)}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </Link>
                );
              })}
              {hoveredCategory ? (
                <>
                  <div className="absolute left-full top-0 z-30 h-full w-3" onMouseEnter={cancelCategoryMenuClose} />
                  <CategoryMegaMenu
                    category={hoveredCategory}
                    brands={homeBrands}
                    onMouseEnter={cancelCategoryMenuClose}
                    onMouseLeave={scheduleCategoryMenuClose}
                  />
                </>
              ) : null}
            </aside>

            {activeBanner ? (
            <div className="relative aspect-[16/9] min-h-[168px] overflow-hidden rounded-xl border border-blue-100 bg-white shadow-sm ring-1 ring-white/70 sm:aspect-[2/1] sm:min-h-[190px] md:min-h-[260px] md:rounded-md md:border-slate-200 md:ring-0 lg:aspect-auto lg:min-h-[360px] xl:h-full xl:min-h-0">
              <Image
                src={activeBanner.image}
                alt={activeBanner.title || "Banner trang chủ"}
                fill
                sizes="(min-width: 1280px) 58vw, (min-width: 1024px) calc(100vw - 300px), 100vw"
                className="object-cover object-center md:object-cover"
                priority
              />
              {hasHeroText ? <div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-blue-950/40 to-transparent" /> : null}
              {hasHeroText ? (
              <div className="relative z-10 flex h-full max-w-2xl flex-col justify-center p-3 text-white md:p-10">
                <div className="mb-2 hidden w-fit items-center gap-2 rounded-md bg-white/15 px-3 py-1.5 text-xs font-bold backdrop-blur md:flex">
                  <BadgeCheck className="h-4 w-4 text-[#ffb25b]" />
                  Huy Phát Electronics - linh kiện và phụ kiện kết nối
                </div>
                {activeBanner.title ? <h1 className="line-clamp-2 max-w-[82%] text-[17px] font-extrabold leading-tight sm:text-xl md:max-w-xl md:text-5xl">{activeBanner.title}</h1> : null}
                {activeBanner.subtitle ? <p className="mt-2 hidden max-w-lg text-sm font-medium leading-6 text-white/90 md:mt-3 md:block md:text-base">{activeBanner.subtitle}</p> : null}
                {activeBanner.cta ? (
                  <Link
                    href={activeBanner.href}
                    target={activeBanner.openInNewTab ? "_blank" : undefined}
                    rel={activeBanner.openInNewTab ? "noopener noreferrer" : undefined}
                    className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-[#ff9418] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-lg transition hover:bg-[#ea7b0b] md:mt-6 md:gap-2 md:px-5 md:py-3 md:text-sm"
                  >
                    {activeBanner.cta}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : null}
              </div>
              ) : null}
              {websiteHeroBanners.length > 1 ? (
              <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/80 bg-white/90 px-2 py-1 shadow-lg backdrop-blur md:bottom-4 md:gap-2 md:border-0 md:bg-slate-950/35 md:px-2.5">
                {websiteHeroBanners.map((banner, index) => (
                  <button
                    key={`${banner.image}-${index}`}
                    onClick={() => setCurrentBannerIndex(index)}
                    className={`h-2.5 rounded-full ring-1 ring-white/70 transition-all md:h-2 ${
                      index === currentBannerIndex ? "w-8 bg-[#ff9418] md:bg-white" : "w-2.5 bg-slate-300 hover:bg-slate-400 md:w-2 md:bg-white/50"
                    }`}
                    aria-label={`Xem banner ${index + 1}`}
                  />
                ))}
              </div>
              ) : null}
            </div>
            ) : (
              <div className="hidden md:block" aria-hidden="true" />
            )}

            <div className="hidden gap-2 sm:grid-cols-2 md:grid md:gap-3 lg:col-span-2 xl:col-span-1 xl:grid-cols-1 xl:grid-rows-[minmax(0,1fr)_minmax(0,1fr)_auto]">
              {websitePromoTiles.map((promo) => {
                const hasPromoText = Boolean(promo.title || promo.desc);
                return (
                  <Link
                    key={promo.title || promo.image}
                    href={promo.href}
                    target={promo.openInNewTab ? "_blank" : undefined}
                    rel={promo.openInNewTab ? "noopener noreferrer" : undefined}
                    className="relative aspect-[16/7] min-h-[118px] overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm sm:min-h-[150px] xl:aspect-auto xl:min-h-0"
                  >
                    <Image
                      src={promo.image}
                      alt={promo.title || "Banner phụ trang chủ"}
                      fill
                      sizes="(min-width: 1280px) 24vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition duration-500 hover:scale-105"
                    />
                    {hasPromoText ? <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-black/10" /> : null}
                    {hasPromoText ? (
                      <div className="relative z-10 flex h-full flex-col justify-end p-2 text-white md:p-4">
                        {promo.title ? <p className="text-sm font-extrabold md:text-lg">{promo.title}</p> : null}
                        {promo.desc ? <p className="text-xs font-semibold text-white/85 md:text-sm">{promo.desc}</p> : null}
                      </div>
                    ) : null}
                  </Link>
                );
              })}
              <div className="rounded-md border border-blue-100 bg-blue-50 p-3 sm:col-span-2 md:p-4 xl:col-span-1">
                <p className="text-xs font-extrabold text-[#4169e1] md:text-sm">Hỗ trợ báo giá</p>
                <p className="mt-1 text-xs font-medium text-slate-700 md:text-sm">Gửi danh sách mã hàng, Huy Phát hỗ trợ kiểm tra tồn và báo giá nhanh.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#f4f7fb] md:bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-2 px-2.5 py-2.5 sm:grid-cols-4 md:grid-cols-4 md:px-4 md:py-3">
            {serviceItems.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex min-w-0 items-center gap-2 rounded-xl border border-blue-100 bg-white px-2.5 py-2.5 text-left text-[11px] font-bold leading-4 text-slate-700 shadow-sm md:rounded-md md:border-slate-200 md:px-3 md:text-xs md:leading-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#4169e1]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="line-clamp-2 min-w-0 md:line-clamp-none">{item.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        {isSectionVisible("accessoryCategories") ? <AccessoryCategorySection /> : null}
        <RecommendedSection products={homeProducts.slice(0, 4)} isLoading={isLoadingHomeProducts} />
        {isSectionVisible("brandShowcase") ? <BrandSection /> : null}
        <ProductSection banners={websiteSectionBanners} products={homeProducts} isLoadingProducts={isLoadingHomeProducts} />
        {isSectionVisible("cableConverter") ? (
          <CableConverterSection banners={websiteSectionBanners} products={homeProducts} isLoadingProducts={isLoadingHomeProducts} />
        ) : null}
        {isSectionVisible("speaker") ? <SpeakerSection banners={websiteSectionBanners} products={homeProducts} isLoadingProducts={isLoadingHomeProducts} /> : null}
        <BrandShowcaseSection />
        <NewsSection />
        <VideoReviewSection />
      </main>

      <Footer />
    </div>
  );
}

function CategoryMegaMenu({
  category,
  brands,
  onMouseEnter,
  onMouseLeave,
}: {
  category: HomeCategoryItem;
  brands: CatalogBrand[];
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}) {
  const { language, t } = useLocalization();
  const categoryHref = getCategoryPageHref(category.slug, { category: category.slug });
  const childItems = category.children?.length
    ? category.children.map((item) => ({
        label: localizeCatalogText(item.name, language),
        href: getCategoryPageHref(item.slug),
      }))
    : [
        { label: localizeCatalogText(category.name, language), href: categoryHref },
        { label: `${localizeCatalogText(category.name, language)} ${t("home.bestSelling", "best selling")}`, href: `${categoryHref}&sortBy=popularity` },
        { label: `${localizeCatalogText(category.name, language)} ${t("home.newArrivals", "new arrivals")}`, href: `${categoryHref}&sortBy=newest` },
      ];

  const priceItems = [
    { label: "Dưới 500 nghìn", href: `${categoryHref}&maxPrice=500000` },
    { label: "500 nghìn - 1 triệu", href: `${categoryHref}&minPrice=500000&maxPrice=1000000` },
    { label: "1 - 3 triệu", href: `${categoryHref}&minPrice=1000000&maxPrice=3000000` },
    { label: "3 - 10 triệu", href: `${categoryHref}&minPrice=3000000&maxPrice=10000000` },
    { label: "Trên 10 triệu", href: `${categoryHref}&minPrice=10000000` },
  ];

  const quickItems = [
    { label: "Hàng có VAT", href: categoryHref, badge: "B2B" },
    { label: "Báo giá nhanh", href: categoryHref },
    { label: "Sẵn kho HCMC", href: categoryHref, badge: "Hot" },
    { label: "Phụ kiện dự án", href: categoryHref },
    { label: "Hỗ trợ kỹ thuật", href: categoryHref },
  ];

  return (
    <div
      className="absolute left-[calc(100%+8px)] top-0 z-40 h-[496px] w-[760px] rounded-xl bg-white px-3 py-4 shadow-lg ring-1 ring-slate-200"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="h-full overflow-y-auto pr-1">
        <div className="columns-3 gap-x-2 gap-y-4">
          <MegaMenuGroup title={`${t("home.group", "Group")} ${localizeCatalogText(category.name, language)}`} items={childItems} />

          <div className="mb-4 break-inside-avoid px-1 text-sm">
            <div className="mb-2 font-semibold text-slate-900">Thương hiệu</div>
            <div className="flex h-fit flex-row flex-wrap gap-2">
              {brands.slice(0, 14).map((brand) => (
                <Link
                  key={brand.id}
                  href={getCategoryPageHref(category.slug, { brand: brand.slug })}
                  className="relative flex min-h-10 min-w-[78px] items-center justify-center gap-1 rounded-md border border-neutral-200 bg-white px-2 text-xs font-bold text-slate-700 hover:border-neutral-300 hover:bg-neutral-50"
                >
                  {brand.logo ? (
                    <img src={brand.logo} alt={brand.name} className="max-h-5 max-w-[86px] object-contain" />
                  ) : (
                    <span className="text-center">{brand.name}</span>
                  )}
                </Link>
              ))}
              {brands.length === 0 ? <span className="text-xs font-semibold text-slate-400">Chưa có thương hiệu</span> : null}
            </div>
          </div>

          <MegaMenuGroup title="Mức giá" items={priceItems} />
          <MegaMenuGroup title={`${localizeCatalogText(category.name, language)} ${t("home.featured", "featured")}`} items={quickItems} />

          <div className="mb-4 break-inside-avoid px-1 text-sm">
            <div className="mb-2 font-semibold text-slate-900">Tư vấn nhanh</div>
            <div className="rounded-lg border border-blue-100 bg-blue-50 p-3">
              <p className="text-sm font-extrabold text-[#4169e1]">Cần chọn đúng mã?</p>
              <p className="mt-1 text-xs font-medium leading-5 text-slate-600">
                Gửi nhu cầu sử dụng, Huy Phát hỗ trợ kiểm tra chuẩn kết nối và báo giá theo số lượng.
              </p>
              <Link href={categoryHref} className="mt-3 inline-flex rounded-md bg-[#4169e1] px-3 py-2 text-xs font-extrabold text-white">
                Xem tất cả
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MegaMenuGroup({ title, items }: { title: string; items: Array<{ label: string; href: string; badge?: string }> }) {
  return (
    <div className="mb-4 break-inside-avoid px-1 text-sm">
      <div className="mb-2 font-semibold text-slate-900">{title}</div>
      <div className="flex h-fit flex-row flex-wrap gap-2">
        {items.map((item) => (
          <Link
            key={`${title}-${item.label}`}
            href={item.href}
            className="relative flex min-h-10 items-center justify-center gap-1 rounded-md border border-neutral-200 px-2 text-xs font-semibold text-slate-700 hover:border-neutral-300 hover:bg-neutral-50"
          >
            <span className="text-center">{item.label}</span>
            {item.badge ? (
              <span className="absolute right-0 top-0 rounded-bl-lg rounded-tr-md bg-[#4169e1] px-1.5 text-[8px] font-semibold text-white">
                {item.badge}
              </span>
            ) : null}
          </Link>
        ))}
      </div>
    </div>
  );
}

function AccessoryCategorySection() {
  const { language, t } = useLocalization();
  const [items, setItems] = useState(() =>
    accessoryCategories.map((item, index) => ({ ...item, href: getCategoryPageHref(accessoryFallbackSlugs[index]) }))
  );

  useEffect(() => {
    let isMounted = true;

    async function loadCategories() {
      const nextCategories = await catalogService.getFlatCategories();
      if (!isMounted || nextCategories.length === 0) return;

      setItems(
        nextCategories.slice(0, 12).map((category) => ({
          name: category.name,
          icon: getCategoryIcon(category),
          href: getCategoryPageHref(category.slug),
        }))
      );
    }

    loadCategories().catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-2.5 pt-4 pb-4 text-neutral-800 md:px-4 md:pt-7 md:pb-5">
      <div className="flex items-center justify-between gap-3 md:justify-start">
        <h2 className="min-w-0 flex-1 text-base font-extrabold leading-6 md:text-xl md:uppercase">{t("home.accessoryTitle", "Shop more quality accessories")}</h2>
        <div className="hidden h-6 border-l border-neutral-300 md:block" />
        <Link href="/san-pham" className="inline-flex shrink-0 items-center rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#4169e1] shadow-sm transition hover:bg-blue-50 md:text-sm">
          {t("common.viewAll", "View all")} <ChevronRight className="ml-1 h-4 w-4" />
        </Link>
      </div>

      <div className="mt-2 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 md:mt-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                href={item.href}
                className="group flex min-h-[64px] items-center gap-2 border-r border-b border-neutral-100 bg-white px-2.5 py-2 transition hover:bg-blue-50 md:min-h-[82px] md:gap-3 md:px-3 md:py-3"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-[#4169e1] transition group-hover:bg-white group-hover:text-[#ff9418] md:h-14 md:w-14">
                  <Icon className="h-5 w-5 md:h-7 md:w-7" />
                </span>
                <p className="line-clamp-2 min-w-0 flex-1 break-words text-[12px] font-semibold leading-4 text-slate-800 group-hover:underline md:text-sm md:leading-5">{localizeCatalogText(item.name, language)}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ProductCardSkeleton() {
  return (
    <div className="h-full overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
      <div className="aspect-square animate-pulse bg-slate-100" />
      <div className="space-y-2 p-3">
        <div className="h-3 w-16 animate-pulse rounded bg-slate-100" />
        <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
        <div className="h-9 w-full animate-pulse rounded bg-slate-100" />
        <div className="h-5 w-28 animate-pulse rounded bg-slate-100" />
      </div>
    </div>
  );
}

function ProductGridState({ isLoading }: { isLoading: boolean }) {
  if (isLoading) {
    return (
      <>
        {Array.from({ length: 4 }).map((_, index) => (
          <ProductCardSkeleton key={`product-skeleton-${index}`} />
        ))}
      </>
    );
  }

  return (
    <div className="col-span-full rounded-xl border border-dashed border-slate-200 bg-white px-4 py-6 text-center text-sm font-semibold text-slate-500">
      Chưa có sản phẩm phù hợp để hiển thị.
    </div>
  );
}

function RecommendedSection({ products, isLoading }: { products: HomeProductCard[]; isLoading: boolean }) {
  if (!isLoading && products.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-3 pb-5 md:px-4 md:pb-6">
      <div
        className="relative overflow-hidden rounded-2xl p-2 pb-3 shadow-sm ring-1 ring-blue-200 md:rounded-3xl md:pb-4"
        style={{
          background:
            "radial-gradient(circle at top left, rgba(137,216,255,.95), transparent 32%), linear-gradient(135deg, #244aa8 0%, #4169e1 45%, #ff9418 100%)",
        }}
      >
        <div className="absolute -top-0.5 left-1/2 flex w-9/12 -translate-x-1/2 items-center justify-center gap-1.5 rounded-b-full bg-gradient-to-t from-blue-400 to-blue-300/80 py-1 text-center text-xs font-black uppercase text-white shadow md:w-3/5 md:gap-2 md:py-1.5 md:text-xl lg:w-2/5">
          <Sparkles className="h-4 w-4 fill-white md:h-5 md:w-5" />
          Gợi ý cho bạn
        </div>

        <div className="mt-9 grid grid-cols-2 gap-2 md:mt-12 md:grid-cols-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, index) => <ProductCardSkeleton key={`recommended-skeleton-${index}`} />)
          ) : products.map((product) => (
            <ProductCard key={`recommended-${product.id}`} {...product} />
          ))}
        </div>
      </div>
    </section>
  );
}

function BrandSection() {
  const [brands, setBrands] = useState<HomepageBrand[]>(() =>
    brandLogos.map((brand) => ({
      ...brand,
      slug: brand.name.toLowerCase().replace(/\s+/g, "-"),
    }))
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadBrands() {
      try {
        setError(null);
        const data = (await catalogService.getBrands()) as HomepageBrand[];
        if (isMounted && data.length) {
          setBrands(data.filter((brand) => brand.name));
        }
      } catch (error: any) {
        console.error("Không thể tải thương hiệu từ backend", error);
        // Keep using fallback data from brandLogos
        if (isMounted) {
          setError("Không thể tải dữ liệu từ backend. Hiển thị dữ liệu mặc định.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadBrands();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-3 pb-5 md:px-4 md:pb-6">
      <div className="my-3 md:my-6">
        <div className="flex items-center justify-between gap-4 md:justify-start">
          <h2 className="text-base font-bold leading-[1.5] text-neutral-800 md:text-xl md:leading-8 md:uppercase">
            Thương hiệu nổi bật
          </h2>
          <div className="hidden h-6 border-l border-neutral-300 md:block" />
          <p className="hidden text-sm font-medium text-neutral-500 md:block">
            Các hãng phụ kiện và thiết bị kết nối đang được phân phối.
          </p>
          <Link
            href="/san-pham"
            className="inline-flex min-h-6 items-center justify-center whitespace-nowrap rounded-full border border-white bg-white px-2 py-1.5 text-xs font-bold text-[#4169e1] transition hover:border-neutral-100 hover:bg-neutral-50 md:ml-auto"
          >
            Xem tất cả
            <ChevronRight className="ml-1 h-4 w-4" />
          </Link>
        </div>

        <div className="mt-2 p-0 md:rounded-xl md:bg-white md:px-4 md:py-2 md:shadow-sm">
          <div className="relative grid grid-cols-2 overflow-hidden bg-white sm:grid-cols-3 md:grid-cols-6">
            {brands.map((brand) => (
              <BrandLogoCard key={brand.id ?? brand.slug ?? brand.name} {...brand} />
            ))}
            <div className="absolute right-0 top-0 h-full w-px bg-white" />
            <div className="absolute bottom-0 left-0 h-px w-full bg-white" />
          </div>
        </div>

        {isLoading ? (
          <p className="mt-3 text-xs font-semibold text-slate-400">Đang tải thương hiệu...</p>
        ) : error ? (
          <p className="mt-3 text-xs font-semibold text-amber-600">⚠️ {error}</p>
        ) : null}
      </div>
    </section>
  );
}

function ProductSection({
  banners,
  products,
  isLoadingProducts,
}: {
  banners: Record<string, WebsiteBanner>;
  products: HomeProductCard[];
  isLoadingProducts: boolean;
}) {
  const tabs = useMemo(
    () => keyboardMouseTabs.map((item) => applySectionBanner(item, banners, "homepage-keyboard-mouse")),
    [banners]
  );
  const [activeKeyboardMouseTab, setActiveKeyboardMouseTab] = useState(keyboardMouseTabs[0].key);
  const activeTabIndex = tabs.findIndex((item) => item.key === activeKeyboardMouseTab);
  const activeTab = tabs[activeTabIndex] ?? tabs[0];
  const activeBrands = keyboardMouseBrands[activeTab.key as keyof typeof keyboardMouseBrands];
  const activeProducts = filterHomeProductsByGroup(products, activeTab.key, 4);
  const hasActiveBannerText = Boolean(activeTab.bannerTitle || activeTab.bannerDesc);

  return (
    <section className="mx-auto max-w-7xl px-3 pb-6 pt-3 md:px-4 md:pb-8 md:pt-4">
      <div className="flex flex-col gap-3 md:flex-row md:gap-4">
        <div className="hidden w-full max-w-[230px] md:block">
          <Link
            href={activeTab.href}
            target={activeTab.openInNewTab ? "_blank" : undefined}
            rel={activeTab.openInNewTab ? "noopener noreferrer" : undefined}
            className="group relative block aspect-[115/372] w-full overflow-hidden rounded-2xl bg-slate-900 shadow-sm"
          >
            <Image
              src={activeTab.bannerImage}
              alt={activeTab.name}
              fill
              sizes="230px"
              className="object-cover transition duration-300 group-hover:scale-105"
            />
            {hasActiveBannerText ? <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" /> : null}
            {hasActiveBannerText ? (
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                {activeTab.bannerTitle ? <p className="text-lg font-black">{activeTab.bannerTitle}</p> : null}
                {activeTab.bannerDesc ? <p className="mt-1 line-clamp-2 text-xs font-semibold text-white/85">{activeTab.bannerDesc}</p> : null}
              </div>
            ) : null}
          </Link>
        </div>

        <div className="min-w-0 flex-1">
          <div className="overflow-hidden rounded-t-xl bg-white shadow-sm ring-1 ring-slate-200">
            <div className="flex w-full min-w-0 items-stretch overflow-x-auto md:min-w-max">
              {tabs.map((item, index) => {
                const Icon = item.icon;
                const isActive = item.key === activeKeyboardMouseTab;
                return (
                  <React.Fragment key={item.name}>
                    <button
                      type="button"
                      onClick={() => setActiveKeyboardMouseTab(item.key)}
                      className={`flex min-h-12 flex-1 shrink-0 items-center justify-center gap-2 border-b px-3 text-sm font-extrabold transition md:min-h-15 md:px-4 md:text-base md:uppercase ${
                        isActive
                          ? "border-[#4169e1] bg-gradient-to-t from-blue-50 to-white text-[#4169e1]"
                          : "border-slate-100 bg-white text-slate-800 hover:border-slate-300 hover:bg-gradient-to-t hover:from-slate-50 hover:to-white"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.name}</span>
                    </button>
                    {index < tabs.length - 1 ? <div className="my-auto h-5 border-l border-slate-200" /> : null}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          <div className="hidden md:hidden">
            <div className="mt-3 flex snap-x gap-3 overflow-x-auto pb-1">
              {[activeTab].map((item) => (
                <Link
                  key={`mobile-${item.name}`}
                  href={item.href}
                  target={item.openInNewTab ? "_blank" : undefined}
                  rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                  className="relative h-[118px] min-w-[88%] snap-start overflow-hidden rounded-lg bg-slate-900"
                >
                  <Image src={item.bannerImage} alt={item.name} fill sizes="88vw" className="object-cover" />
                  {hasActiveBannerText ? <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 to-slate-950/10" /> : null}
                  {hasActiveBannerText ? (
                    <div className="absolute inset-y-0 left-0 flex max-w-[72%] flex-col justify-center p-4 text-white">
                      {item.bannerTitle ? <p className="text-lg font-black">{item.bannerTitle}</p> : null}
                      {item.bannerDesc ? <p className="mt-1 line-clamp-2 text-xs font-semibold text-white/85">{item.bannerDesc}</p> : null}
                    </div>
                  ) : null}
                </Link>
              ))}
            </div>
          </div>

          <div className="my-2 flex items-center justify-between gap-3 md:my-4">
            <div className="min-w-0 flex-1">
              <div className="flex gap-2 overflow-x-auto pb-1">
                <Link
                  href={activeTab.href}
                  target={activeTab.openInNewTab ? "_blank" : undefined}
                  rel={activeTab.openInNewTab ? "noopener noreferrer" : undefined}
                  className="inline-flex shrink-0 items-center rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 md:hidden"
                >
                  Xem tất cả
                </Link>
                {activeBrands.map((brand) => (
                  <Link
                    key={brand}
                    href={`/san-pham?brand=${encodeURIComponent(brand)}`}
                    className="inline-flex shrink-0 items-center rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 md:text-sm"
                  >
                    {brand}
                  </Link>
                ))}
              </div>
            </div>
            <Link
              href={activeTab.href}
              target={activeTab.openInNewTab ? "_blank" : undefined}
              rel={activeTab.openInNewTab ? "noopener noreferrer" : undefined}
              className="hidden shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-[#4169e1] transition hover:bg-blue-50 md:inline-flex"
            >
              Xem tất cả <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="md:mx-0">
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:px-0 lg:grid-cols-4">
              {activeProducts.length > 0 ? activeProducts.map((product) => (
                <ProductCard key={product.id} {...product} />
              )) : (
                <ProductGridState isLoading={isLoadingProducts} />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function CableConverterSection({
  banners,
  products,
  isLoadingProducts,
}: {
  banners: Record<string, WebsiteBanner>;
  products: HomeProductCard[];
  isLoadingProducts: boolean;
}) {
  const tabs = useMemo(
    () => cableConverterTabs.map((item) => applySectionBanner(item, banners, "homepage-cable-converter")),
    [banners]
  );
  const [activeCableConverterTab, setActiveCableConverterTab] = useState(cableConverterTabs[0].key);
  const activeTab = tabs.find((item) => item.key === activeCableConverterTab) ?? tabs[0];
  const activeNeeds = cableConverterNeeds[activeTab.key as keyof typeof cableConverterNeeds];
  const activeBrands = cableConverterBrands[activeTab.key as keyof typeof cableConverterBrands];
  const activeProducts = filterHomeProductsByGroup(products, activeTab.key, 4);

  return (
    <section className="mx-auto max-w-7xl px-3 pb-6 md:px-4 md:pb-8">
      <div className="flex flex-col gap-3 md:flex-row md:gap-4">
        <div className="hidden w-full max-w-[230px] md:block">
          <Link
            href={activeTab.href}
            target={activeTab.openInNewTab ? "_blank" : undefined}
            rel={activeTab.openInNewTab ? "noopener noreferrer" : undefined}
            className="group relative block h-full min-h-[520px] overflow-hidden rounded-2xl bg-slate-900 shadow-sm"
          >
            <Image
              src={activeTab.bannerImage}
              alt={activeTab.name}
              fill
              sizes="230px"
              className="object-cover transition duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white">
              {activeTab.bannerTitle ? <p className="text-xl font-black">{activeTab.bannerTitle}</p> : null}
              {activeTab.bannerDesc ? <p className="mt-2 text-sm font-semibold leading-5 text-white/85">{activeTab.bannerDesc}</p> : null}
              {activeTab.bannerTitle || activeTab.bannerDesc ? (
                <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-[#4169e1]">
                  Xem nhóm hàng <ChevronRight className="h-4 w-4" />
                </span>
              ) : null}
            </div>
          </Link>
        </div>

        <div className="min-w-0 flex-1">
          <div className="hidden md:hidden">
            <Link
              href={activeTab.href}
              target={activeTab.openInNewTab ? "_blank" : undefined}
              rel={activeTab.openInNewTab ? "noopener noreferrer" : undefined}
              className="relative block h-[118px] overflow-hidden rounded-lg bg-slate-900"
            >
              <Image src={activeTab.bannerImage} alt={activeTab.name} fill sizes="100vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 to-slate-950/10" />
              <div className="absolute inset-y-0 left-0 flex max-w-[76%] flex-col justify-center p-4 text-white">
                {activeTab.bannerTitle ? <p className="text-lg font-black">{activeTab.bannerTitle}</p> : null}
                {activeTab.bannerDesc ? <p className="mt-1 line-clamp-2 text-xs font-semibold text-white/85">{activeTab.bannerDesc}</p> : null}
              </div>
            </Link>
          </div>

          <div className="mt-2 overflow-hidden rounded-t-xl bg-white shadow-sm ring-1 ring-slate-200 md:mt-0">
            <div className="flex w-full items-stretch">
              {tabs.map((item, index) => {
                const Icon = item.icon;
                const isActive = item.key === activeCableConverterTab;
                return (
                  <React.Fragment key={item.key}>
                    <button
                      type="button"
                      onClick={() => setActiveCableConverterTab(item.key)}
                      className={`flex min-h-10 flex-1 items-center justify-center gap-1.5 border-b px-2 text-xs font-extrabold transition md:min-h-15 md:gap-2 md:px-4 md:text-base md:uppercase ${
                        isActive
                          ? "border-[#4169e1] bg-gradient-to-t from-blue-50 to-white text-[#4169e1]"
                          : "border-slate-100 bg-white text-slate-800 hover:border-slate-300 hover:bg-gradient-to-t hover:from-slate-50 hover:to-white"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.name}</span>
                    </button>
                    {index < tabs.length - 1 ? <div className="my-auto h-5 border-l border-slate-200" /> : null}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          <div className="mt-2 overflow-hidden md:mt-4">
            <div className="-mr-3 flex gap-2 overflow-x-auto pb-1 md:mr-0">
              {activeNeeds.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="flex min-h-[52px] w-[82px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-md border border-slate-100 bg-slate-100 px-2 py-1.5 text-center text-[10px] font-extrabold text-slate-800 transition hover:border-slate-300 hover:bg-slate-200 md:min-h-[54px] md:w-auto md:flex-row md:gap-1 md:px-4 md:py-2 md:text-sm"
                  >
                    <Icon className="h-5 w-5 text-[#4169e1] md:h-6 md:w-6" />
                    <span className="line-clamp-2">{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="my-2 flex items-center justify-between gap-3 md:my-4">
            <div className="min-w-0 flex-1">
              <div className="flex gap-2 overflow-x-auto pb-1">
                <Link
                  href={activeTab.href}
                  target={activeTab.openInNewTab ? "_blank" : undefined}
                  rel={activeTab.openInNewTab ? "noopener noreferrer" : undefined}
                  className="inline-flex shrink-0 items-center rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 md:hidden"
                >
                  Xem tất cả
                </Link>
                {activeBrands.map((brand) => (
                  <Link
                    key={brand}
                    href={`/san-pham?brand=${encodeURIComponent(brand)}`}
                    className="inline-flex shrink-0 items-center rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 md:text-sm"
                  >
                    {brand}
                  </Link>
                ))}
              </div>
            </div>
            <Link
              href={activeTab.href}
              target={activeTab.openInNewTab ? "_blank" : undefined}
              rel={activeTab.openInNewTab ? "noopener noreferrer" : undefined}
              className="hidden shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-[#4169e1] transition hover:bg-blue-50 md:inline-flex"
            >
              Xem tất cả <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="md:mx-0">
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:px-0 lg:grid-cols-4">
              {activeProducts.length > 0 ? activeProducts.map((product) => (
                <ProductCard key={product.id} {...product} />
              )) : (
                <ProductGridState isLoading={isLoadingProducts} />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SpeakerSection({
  banners,
  products,
  isLoadingProducts,
}: {
  banners: Record<string, WebsiteBanner>;
  products: HomeProductCard[];
  isLoadingProducts: boolean;
}) {
  const speakerBanner = banners["homepage-speaker"];
  const speakerHref = speakerBanner?.linkUrl || getCategoryPageHref("am-thanh");
  const speakerTitle = speakerBanner ? cleanBannerText(speakerBanner.title) : "Loa cho bàn làm việc, cửa hàng và giải trí";
  const speakerDesc = speakerBanner ? cleanBannerText(speakerBanner.subtitle) : "Loa Bluetooth, loa vi tính, soundbar và phụ kiện âm thanh dễ bán, dễ tư vấn.";
  const speakerImage = speakerBanner?.imageUrl || "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=700&q=80";
  const speakerCta = speakerBanner ? cleanBannerText(speakerBanner.buttonText) : "Xem nhóm loa";
  const activeProducts = filterHomeProductsByGroup(products, "speaker", 4);

  return (
    <section className="mx-auto max-w-7xl px-3 pb-6 md:px-4 md:pb-8">
      <div className="flex flex-col gap-3 md:flex-row md:gap-4">
        <div className="hidden w-full max-w-[230px] md:block">
          <Link
            href={speakerHref}
            target={speakerBanner?.openInNewTab ? "_blank" : undefined}
            rel={speakerBanner?.openInNewTab ? "noopener noreferrer" : undefined}
            className="group relative block h-full min-h-[520px] overflow-hidden rounded-2xl bg-slate-900 shadow-sm"
          >
            <Image
              src={speakerImage}
              alt="Loa"
              fill
              sizes="230px"
              className="object-cover transition duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white">
              {speakerTitle ? <p className="text-xl font-black">{speakerTitle}</p> : null}
              {speakerDesc ? <p className="mt-2 text-sm font-semibold leading-5 text-white/85">{speakerDesc}</p> : null}
              {speakerCta ? (
                <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-[#4169e1]">
                  {speakerCta} <ChevronRight className="h-4 w-4" />
                </span>
              ) : null}
            </div>
          </Link>
        </div>

        <div className="min-w-0 flex-1">
          <div className="hidden md:hidden">
            <Link
              href={speakerHref}
              target={speakerBanner?.openInNewTab ? "_blank" : undefined}
              rel={speakerBanner?.openInNewTab ? "noopener noreferrer" : undefined}
              className="relative block h-[118px] overflow-hidden rounded-lg bg-slate-900"
            >
              <Image
                src={speakerImage}
                alt="Loa"
                fill
                sizes="100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 to-slate-950/10" />
              <div className="absolute inset-y-0 left-0 flex max-w-[76%] flex-col justify-center p-4 text-white">
                {speakerTitle ? <p className="text-lg font-black">{speakerTitle}</p> : null}
                {speakerDesc ? <p className="mt-1 line-clamp-2 text-xs font-semibold text-white/85">{speakerDesc}</p> : null}
              </div>
            </Link>
          </div>

          <div className="mt-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm md:mt-0 md:p-4">
            <div className="flex w-full items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#4169e1]">Âm thanh</p>
                <h2 className="mt-1 text-xl font-bold leading-tight text-slate-950 md:text-2xl">Loa</h2>
              </div>
            <Link
              href={speakerHref}
              target={speakerBanner?.openInNewTab ? "_blank" : undefined}
              rel={speakerBanner?.openInNewTab ? "noopener noreferrer" : undefined}
              className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full border border-blue-100 bg-blue-50 px-4 text-sm font-bold text-[#4169e1] transition hover:border-[#4169e1]/30 hover:bg-white"
            >
              Xem tất cả <ChevronRight className="ml-1 h-4 w-4" />
            </Link>
          </div>

          <div className="mt-4">
            <div className="-mr-3 flex gap-2 overflow-x-auto pb-1 md:mr-0 md:flex-wrap md:overflow-visible">
              {speakerCategories.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="group inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-800 shadow-[0_8px_20px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:border-[#4169e1]/30 hover:bg-blue-50 hover:text-[#4169e1] md:min-h-[50px] md:px-4"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#4169e1] transition group-hover:bg-white">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="whitespace-nowrap">{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex gap-2 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible">
                {speakerBrands.map((brand) => (
                  <Link
                    key={brand}
                    href={`/san-pham?brand=${encodeURIComponent(brand)}`}
                    className="inline-flex h-8 shrink-0 items-center rounded-full border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 transition hover:border-[#ff9418]/40 hover:bg-orange-50 hover:text-[#d70018] md:text-sm"
                  >
                    {brand}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          </div>

          <div className="md:mx-0">
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:px-0 lg:grid-cols-4">
              {activeProducts.length > 0 ? activeProducts.map((product) => (
                <ProductCard key={product.id} {...product} />
              )) : (
                <ProductGridState isLoading={isLoadingProducts} />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BrandShowcaseSection() {
  return (
    <section className="mx-auto max-w-7xl px-3 pb-8 md:px-4">
      <div className="my-3 md:my-6">
        <h2 className="text-base font-extrabold leading-[1.5] text-slate-900 md:text-xl md:leading-[2] md:uppercase">
          Chuyên trang thương hiệu
        </h2>
        <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-2.5">
          {brandShowcases.map((brand) => (
            <Link
              key={brand.name}
              href={brand.href}
              className="group relative aspect-[23/10] overflow-hidden rounded-lg border border-slate-100/80 bg-slate-900 shadow-sm"
            >
              <Image
                src={brand.image}
                alt={brand.name}
                fill
                sizes="(min-width: 768px) 25vw, 50vw"
                className="object-cover transition duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/25 to-transparent" />
              <div className="absolute inset-y-0 left-0 flex items-center px-4">
                <span className="text-lg font-black tracking-wide text-white md:text-xl">{brand.name}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function NewsSection() {
  return (
    <>
      <SectionHeader title="Tin tức & hướng dẫn" subtitle="Nội dung giúp khách hàng chọn đúng thiết bị trước khi đặt hàng." href="/tin-tuc" />
      <section className="mx-auto grid max-w-7xl gap-3 px-3 pb-8 md:grid-cols-3 md:px-4">
        {newsItems.map((item) => (
          <article key={item.title} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
            <div className="relative aspect-[16/9] bg-slate-100">
              <Image src={item.image} alt={item.title} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
            </div>
            <div className="p-5">
              <span className="rounded-sm bg-orange-50 px-2 py-1 text-xs font-extrabold text-[#c26008]">{item.tag}</span>
              <h3 className="mt-4 text-lg font-extrabold leading-6 text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm font-medium leading-6 text-slate-600">{item.desc}</p>
              <Link href={item.href} className="mt-4 inline-flex items-center gap-1 text-sm font-extrabold text-[#4169e1]">
                Đọc thêm <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}

function VideoReviewSection() {
  return (
    <>
      <SectionHeader title="Review sản phẩm" subtitle="Video short YouTube giúp khách hàng xem nhanh cách dùng và chọn đúng thiết bị." />
      <section className="mx-auto grid max-w-7xl gap-4 px-3 pb-10 md:grid-cols-3 md:px-4">
        {reviewVideos.map((video) => (
          <article key={video.youtubeId} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="relative aspect-[9/16] bg-slate-950">
              <iframe
                src={`https://www.youtube.com/embed/${video.youtubeId}`}
                title={video.title}
                className="absolute inset-0 h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                loading="lazy"
              />
            </div>
            <div className="p-4">
              <div className="mb-2 inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-1 text-xs font-extrabold text-[#4169e1]">
                <Play className="h-3 w-3 fill-[#4169e1]" />
                YouTube Short
              </div>
              <h3 className="text-base font-extrabold text-slate-900">{video.title}</h3>
              <p className="mt-1 text-sm font-medium leading-6 text-slate-600">{video.desc}</p>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}

function BrandLogoCard({ name, logo, slug }: { name: string; logo: string; slug?: string }) {
  return (
    <Link
      href={`/san-pham?brand=${encodeURIComponent(slug || name)}`}
      aria-label={`Xem sản phẩm thương hiệu ${name}`}
      title={name}
      className="group flex min-h-[92px] items-center justify-center border-r border-b border-neutral-100 bg-white px-3 py-3 transition hover:bg-neutral-50 md:min-h-[96px]"
    >
      <div className="relative h-16 w-full max-w-[132px] shrink-0 md:h-18">
        {logo ? (
          <Image
            src={logo}
            alt={name}
            fill
            sizes="(min-width: 768px) 132px, 45vw"
            className="object-contain"
          />
        ) : (
          <div className="flex h-full items-center justify-center rounded-md bg-slate-50 px-2 text-center text-sm font-black text-slate-700">
            {name}
          </div>
        )}
      </div>
    </Link>
  );
}

function SectionHeader({ title, subtitle, href = "/san-pham" }: { title: string; subtitle: string; href?: string }) {
  return (
    <div className="mx-auto max-w-7xl px-3 pt-7 pb-3 md:px-4">
      <div className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-xl font-extrabold md:text-2xl">{title}</h2>
          <p className="text-sm font-medium text-slate-500">{subtitle}</p>
        </div>
        <Link href={href} className="inline-flex w-fit items-center gap-1 text-sm font-bold text-[#4169e1]">
          Xem tất cả <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
