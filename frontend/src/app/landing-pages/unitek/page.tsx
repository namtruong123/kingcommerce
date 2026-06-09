"use client";

import { useMemo, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import {
  ArrowRight,
  Cable,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Database,
  Gamepad2,
  Headphones,
  Heart,
  MonitorUp,
  Network,
  PackageCheck,
  PlugZap,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Truck,
  Usb,
  Zap,
} from "lucide-react";
import { Navbar, Footer } from "@/components/layout";
import { useCart } from "@/hooks/useCart";
import {
  brandConfigs,
} from "@/app/landing-pages/shared/brand-data";
import { useBrandLandingProducts, type LandingProduct } from "@/app/landing-pages/shared/useBrandLandingProducts";
import { useLocalization } from "@/lib/i18n/useLocalization";

const unitekLogo = "/images/landing/unitek/logo-unitek.webp";

type Tone = "light" | "blue" | "red" | "slate" | "dark";
type Product = LandingProduct;

type Category = {
  id: string;
  name: string;
  desc: string;
  icon: ReactNode;
  href: string;
  tone: Tone;
  matcher: RegExp;
};

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
  },
};

const stagger: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.025 },
  },
};

const getOriginalPrice = (price: number) =>
  Math.ceil((price * 1.16) / 1000) * 1000;

const getDiscountPercent = (price: number) => {
  const originalPrice = getOriginalPrice(price);
  return Math.max(5, Math.round(((originalPrice - price) / originalPrice) * 100));
};

const normalizeProductText = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const getProductSearchText = (product: Product) =>
  normalizeProductText(
    [
      product.name,
      product.productCode,
      product.category,
      product.categorySlug,
      product.badge,
      product.specs,
    ].join(" "),
  );

const preferredSpecLabels = [
  "sku",
  "ma san pham",
  "do phan giai",
  "chuan hdmi",
  "chuan displayport",
  "chuan usb",
  "cong usb",
  "cong serial",
  "cong host",
  "cong usb c",
  "cong usb a",
  "cong hdmi",
  "dau ket noi",
  "dau vao",
  "dau ra",
  "input",
  "output",
  "cong ethernet",
  "toc do truyen",
  "chieu dai",
  "cong suat",
  "giao thuc",
  "he dieu hanh",
  "ket noi",
  "loai cap",
  "chat lieu",
  "nguon",
];

const ignoredSpecLabels = new Set([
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

const specLabelAliases: Record<string, string> = {
  "sku": "SKU",
  "ma san pham": "Mã",
  "do phan giai": "Độ phân giải",
  "chuan hdmi": "HDMI",
  "chuan displayport": "DisplayPort",
  "chuan usb": "USB",
  "cong usb": "USB",
  "cong serial": "Serial",
  "cong host": "Host",
  "cong usb c": "USB-C",
  "cong usb a": "USB-A",
  "cong hdmi": "HDMI",
  "dau ket noi": "Đầu nối",
  "dau vao": "Đầu vào",
  "dau ra": "Đầu ra",
  "input": "Input",
  "output": "Output",
  "cong ethernet": "Ethernet",
  "toc do truyen": "Tốc độ",
  "chieu dai": "Dài",
  "cong suat": "Công suất",
  "giao thuc": "Giao thức",
  "he dieu hanh": "HĐH",
  "ket noi": "Kết nối",
  "loai cap": "Loại cáp",
  "chat lieu": "Chất liệu",
  "nguon": "Nguồn",
};

const getCompactSpecLabel = (label: string) => {
  const normalizedLabel = normalizeProductText(label);
  const aliasKey = Object.keys(specLabelAliases).find((key) => normalizedLabel.includes(key));
  return aliasKey ? specLabelAliases[aliasKey] : label.replace(/\s+/g, " ").trim();
};

const isLikelyBadSpecValue = (value: string, product: Product) => {
  const normalizedValue = normalizeProductText(value);
  const normalizedName = normalizeProductText(product.name);

  if (!normalizedValue) return true;
  if (normalizedValue === "unitek") return true;
  if (normalizedValue.length > 86 && normalizedName && normalizedValue.includes(normalizedName.slice(0, 32))) return true;
  if (normalizedValue.length > 110) return true;
  if (normalizedValue.includes("thong so ky thuat")) return true;

  return false;
};

const compactSpecValue = (value: string) => {
  const cleanValue = value.replace(/\s+/g, " ").trim();
  return cleanValue.length > 54 ? `${cleanValue.slice(0, 54).trim()}...` : cleanValue;
};

const getFallbackProductCode = (product: Product) => {
  if (product.productCode) return product.productCode;

  const codeMatch = product.name.match(/\b[A-Z]{1,4}\d{3,5}[A-Z0-9-]*\b/);
  return codeMatch?.[0];
};

function getProductCardSpecItems(product: Product) {
  const rawParts = (product.specs || "")
    .split("|")
    .map((item) => item.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const pairs: Array<{ label: string; value: string; score: number }> = [];
  const cleanParts: string[] = [];

  for (let index = 0; index < rawParts.length; index += 1) {
    const part = rawParts[index];
    const normalizedPart = normalizeProductText(part);

    if (ignoredSpecLabels.has(normalizedPart)) {
      const nextPart = rawParts[index + 1];
      const normalizedNext = normalizeProductText(nextPart || "");

      if (normalizedPart === "thuong hieu" || normalizedPart === "ten san pham") {
        index += 1;
      } else if (ignoredSpecLabels.has(normalizedNext)) {
        continue;
      }

      continue;
    }

    cleanParts.push(part);
  }

  for (let index = 0; index < cleanParts.length - 1; index += 2) {
    const label = cleanParts[index];
    const value = cleanParts[index + 1];
    const normalizedLabel = normalizeProductText(label);

    if (!label || !value || ignoredSpecLabels.has(normalizedLabel)) continue;
    if (isLikelyBadSpecValue(value, product)) continue;

    const score = preferredSpecLabels.findIndex((item) => normalizedLabel.includes(item));
    if (score === -1 && pairs.length >= 3) continue;

    const normalizedValue = normalizeProductText(value);
    const isCodeLabel = normalizedLabel.includes("ma san pham") || normalizedLabel.includes("sku");
    const fallbackCode = getFallbackProductCode(product);
    const specValue = isCodeLabel && fallbackCode && normalizedValue.includes("unitek") && normalizedValue.split(" ").length > 4
      ? fallbackCode
      : value;

    pairs.push({
      label: getCompactSpecLabel(label),
      value: compactSpecValue(specValue),
      score: score === -1 ? 999 : score,
    });
  }

  const seenLabels = new Set<string>();
  const selectedPairs = pairs
    .sort((a, b) => a.score - b.score)
    .filter((item) => {
      const key = normalizeProductText(item.label);
      if (seenLabels.has(key)) return false;
      seenLabels.add(key);
      return true;
    })
    .slice(0, 3);

  if (selectedPairs.length > 0) return selectedPairs;

  const fallbackCode = getFallbackProductCode(product);
  if (fallbackCode) {
    return [
      { label: "Mã", value: fallbackCode, score: 0 },
      { label: "Nhóm", value: getProductHighlight(product.name), score: 1 },
    ];
  }

  return [{ label: "Thông số", value: getProductHighlight(product.name), score: 0 }];
}

function getProductHighlight(name: string) {
  const normalized = name.toLowerCase();

  if (normalized.includes("hdmi")) {
    return "HDMI | Trình chiếu | Hình ảnh sắc nét";
  }

  if (normalized.includes("hub") || normalized.includes("usb-c") || normalized.includes("type-c")) {
    return "USB-C | Mở rộng cổng | Plug & Play";
  }

  if (normalized.includes("ssd") || normalized.includes("box") || normalized.includes("dock")) {
    return "Lưu trữ | Tốc độ cao | Sao lưu dữ liệu";
  }

  if (normalized.includes("kvm") || normalized.includes("capture")) {
    return "KVM | Video capture | Setup đa thiết bị";
  }

  if (normalized.includes("mạng") || normalized.includes("lan") || normalized.includes("ethernet")) {
    return "Ethernet | Kết nối mạng | Ổn định";
  }

  if (normalized.includes("sạc") || normalized.includes("gan") || normalized.includes("charger")) {
    return "Sạc nhanh | An toàn | Gọn nhẹ";
  }

  return "Chính hãng | Bảo hành rõ ràng | Dễ sử dụng";
}

function getProductStats(product: Product) {
  const hash = Array.from(product.id).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const rating = product.rating > 0 ? product.rating.toFixed(1) : (4.7 + (hash % 3) * 0.05).toFixed(1);
  const reviews = product.reviewCount > 0 ? product.reviewCount : 12 + (hash % 8) * 4;
  const soldCount = product.soldCount || 20 + (hash % 9) * 12;
  const sold = soldCount >= 1000 ? `${(soldCount / 1000).toFixed(1)}k+` : `${soldCount}+`;

  return { rating, reviews, sold };
}

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function BrandLogo({
  className = "h-12 w-auto",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={unitekLogo}
      alt="UNITEK Việt Nam"
      width={420}
      height={126}
      priority={priority}
      fetchPriority={priority ? "high" : undefined}
      className={cx("object-contain", className)}
    />
  );
}

function PageBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_48%,#eef2f7_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_0%,rgba(186,230,253,0.44),transparent_32%),radial-gradient(circle_at_86%_10%,rgba(254,226,226,0.7),transparent_30%),linear-gradient(to_right,rgba(15,23,42,0.055)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.045)_1px,transparent_1px)] [background-size:auto,auto,84px_84px,84px_84px] opacity-80" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_10%,transparent_0%,rgba(255,255,255,0.18)_42%,#ffffff_100%)]" />
    </div>
  );
}

function SectionDecor({ tone = "light" }: { tone?: Tone }) {
  if (tone === "dark") {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#020617_0%,#111827_46%,#0f172a_100%)]" />
        <div className="absolute inset-0 opacity-[0.16] [background-image:radial-gradient(circle_at_18%_0%,rgba(14,165,233,0.22),transparent_28%),radial-gradient(circle_at_88%_86%,rgba(229,57,53,0.22),transparent_30%),linear-gradient(to_right,rgba(255,255,255,0.14)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.14)_1px,transparent_1px)] [background-size:auto,auto,86px_86px,86px_86px]" />
      </div>
    );
  }

  const toneClass = {
    light: "from-white via-slate-50/70 to-white",
    blue: "from-white via-sky-50/45 to-white",
    red: "from-white via-rose-50/45 to-white",
    slate: "from-white via-slate-50/70 to-white",
    dark: "",
  }[tone];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className={cx("absolute inset-0 bg-gradient-to-b", toneClass)} />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_88%_0%,rgba(226,232,240,0.34),transparent_34%),radial-gradient(circle_at_8%_100%,rgba(186,230,253,0.2),transparent_36%)]" />
      {tone === "red" ? <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_30%,rgba(229,57,53,0.035),transparent_34%)]" /> : null}
      {tone === "blue" ? <div className="absolute inset-0 bg-[radial-gradient(circle_at_76%_72%,rgba(56,189,248,0.07),transparent_34%)]" /> : null}
    </div>
  );
}

function SectionShell({
  id,
  children,
  className = "",
  tone = "light",
}: {
  id?: string;
  children: ReactNode;
  className?: string;
  tone?: Tone;
}) {
  return (
    <section
      id={id}
      className={cx(
        "relative scroll-mt-24 overflow-hidden px-4 md:px-6",
        className,
      )}
      style={{ contentVisibility: "auto", containIntrinsicSize: "900px" }}
    >
      <SectionDecor tone={tone} />
      <div className="relative z-10 mx-auto max-w-7xl">{children}</div>
    </section>
  );
}

function Heading({
  eyebrow,
  title,
  desc,
  center = false,
  light = false,
  compact = false,
}: {
  eyebrow: string;
  title: string;
  desc?: string;
  center?: boolean;
  light?: boolean;
  compact?: boolean;
}) {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.22 }}
      className={cx(
        "overflow-visible",
        center ? "mx-auto max-w-5xl text-center" : "max-w-4xl",
      )}
    >
      <div
        className={cx(
          "mb-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] shadow-[0_10px_30px_rgba(15,23,42,0.055)] backdrop-blur-xl",
          light
            ? "border border-white/10 bg-white/10 text-slate-200"
            : "border border-white/80 bg-white/75 text-slate-500",
        )}
      >
        <Sparkles
          className={cx("h-3.5 w-3.5", light ? "text-white" : "text-[#e53935]")}
        />
        {eyebrow}
      </div>

      <h2
        className={cx(
          "break-words overflow-visible py-1 font-semibold leading-[1.15] [text-wrap:balance]",
          compact ? "text-[clamp(2rem,3.3vw,3.6rem)]" : "text-[clamp(2rem,4.4vw,4.35rem)] tracking-[-0.045em]",
          light
            ? "text-white"
            : "bg-gradient-to-r from-slate-950 via-slate-700 to-[#e53935] bg-clip-text text-transparent",
        )}
      >
        {title}
      </h2>

      {desc && (
        <p
          className={cx(
            "mt-4 text-base leading-8 md:text-xl md:leading-9",
            center ? "mx-auto max-w-3xl" : "max-w-2xl",
            compact && "md:text-lg md:leading-8",
            light ? "text-slate-300" : "text-slate-600",
          )}
        >
          {desc}
        </p>
      )}
    </motion.div>
  );
}

function ProductImage({
  product,
  className = "",
  priority = false,
}: {
  product: Product;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      alt={product.name}
      src={product.image}
      fill
      priority={priority}
      quality={78}
      sizes="(min-width:1280px) 520px, (min-width:768px) 42vw, 86vw"
      className={cx("object-contain", className)}
    />
  );
}

function HeroVisual({ products }: { products: Product[] }) {
  const { formatCurrency } = useLocalization();
  const main = products[0];
  const side = products.slice(1, 4);

  return (
    <motion.div
      initial={{ opacity: 0, y: 22, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
      className="relative min-h-[430px] sm:min-h-[520px] lg:min-h-[560px]"
    >
      <div className="relative z-10 grid min-h-[430px] grid-cols-1 items-center gap-4 sm:min-h-[520px] sm:grid-cols-[1fr_0.42fr] lg:min-h-[560px]">
        <div className="relative h-[410px] overflow-hidden rounded-[30px] border border-slate-200/80 bg-white shadow-[0_30px_86px_rgba(15,23,42,0.12)] sm:h-[500px] sm:rounded-[36px] lg:h-[520px]">
          <div className="absolute left-5 top-5 z-20 flex flex-wrap gap-2 sm:left-7 sm:top-7">
            <p className="rounded-full bg-[#e53935] px-4 py-2 text-xs font-black uppercase tracking-[0.16em] text-white shadow-[0_16px_36px_rgba(229,57,53,0.22)]">
              UNITEK Pick
            </p>
            <p className="rounded-full border border-slate-200 bg-white/95 px-4 py-2 text-xs font-black uppercase tracking-[0.16em] text-slate-600 shadow-sm">
              Hàng có sẵn
            </p>
          </div>

          <div className="absolute inset-x-4 bottom-4 z-20 rounded-[22px] border border-slate-200/80 bg-white/95 p-5 shadow-[0_18px_48px_rgba(15,23,42,0.08)] sm:inset-x-7 sm:bottom-7 sm:rounded-[26px]">
            <p className="text-[11px] font-black uppercase tracking-[0.22em] text-[#e53935]">
              {main.brand}
            </p>
            <h3 className="mt-2 line-clamp-2 text-lg font-black leading-6 text-slate-950">
              {main.name}
            </h3>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xl font-black text-[#d8322f]">{formatCurrency(main.price)}</p>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">
                Còn {main.stock} SP
              </span>
            </div>
          </div>

          <div className="absolute inset-0 bg-white" />
          <ProductImage
            product={main}
            priority
            className="p-8 pb-36 transition duration-700 hover:scale-[1.035] sm:p-11 sm:pb-40"
          />
        </div>

        <div className="hidden gap-4 sm:grid">
          {side.map((product) => (
            <Link
              key={product.id}
              href={`/san-pham/${product.slug}`}
              className="group relative h-[162px] overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-[0_16px_48px_rgba(15,23,42,0.08)] transition hover:-translate-y-1 hover:border-[#e53935]/25"
            >
              <div className="absolute inset-0 bg-white" />
              <ProductImage
                product={product}
                className="p-4 pb-12 transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-slate-200 bg-white/95 px-3 py-2 shadow-sm">
                <p className="line-clamp-1 text-xs font-black text-slate-900">{product.name}</p>
                <p className="mt-0.5 text-xs font-black text-[#d8322f]">{formatCurrency(product.price)}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function HeroVisualSkeleton() {
  return (
    <div className="relative min-h-[430px] sm:min-h-[520px] lg:min-h-[560px]">
      <div className="absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70 blur-3xl" />
      <div className="relative z-10 grid min-h-[430px] grid-cols-1 items-center gap-4 sm:min-h-[520px] sm:grid-cols-[1fr_0.42fr] lg:min-h-[560px]">
        <div className="relative h-[410px] overflow-hidden rounded-[34px] border border-white/75 bg-white/70 shadow-[0_32px_92px_rgba(15,23,42,0.1)] backdrop-blur-2xl sm:h-[500px] sm:rounded-[42px] lg:h-[520px]">
          <div className="absolute inset-0 bg-[linear-gradient(110deg,rgba(255,255,255,0.1),rgba(255,255,255,0.78),rgba(255,255,255,0.1))] bg-[length:220%_100%] animate-pulse" />
          <div className="absolute left-8 top-8 h-8 w-44 rounded-full bg-slate-200/80" />
          <div className="absolute inset-x-8 bottom-8 rounded-[28px] border border-white/80 bg-white/78 p-5">
            <div className="h-3 w-24 rounded-full bg-slate-200" />
            <div className="mt-3 h-5 w-4/5 rounded-full bg-slate-200" />
            <div className="mt-3 h-6 w-36 rounded-full bg-red-100" />
          </div>
          <div className="absolute left-1/2 top-1/2 h-52 w-72 -translate-x-1/2 -translate-y-1/2 rounded-[34px] bg-slate-100" />
        </div>

        <div className="hidden gap-4 sm:grid">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-[162px] rounded-[32px] border border-white/75 bg-white/70 shadow-[0_18px_54px_rgba(15,23,42,0.08)] backdrop-blur-xl">
              <div className="mx-auto mt-8 h-20 w-28 rounded-2xl bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function HeroSection({ products, isLoading }: { products: Product[]; isLoading: boolean }) {
  return (
    <section className="relative overflow-hidden">
      <PageBackground />

      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-12 md:px-6 md:pb-24 md:pt-16 lg:pb-28 lg:pt-18">
        <div className="mx-auto mb-9 flex w-full flex-col items-center justify-center text-center md:mb-11 lg:mb-12">
          <BrandLogo
            priority
            className="mx-auto block h-24 w-auto md:h-30 lg:h-32 xl:h-36"
          />
          <p className="mt-4 rounded-full border border-red-100 bg-white/85 px-4 py-2 text-center text-xs font-black uppercase tracking-[0.24em] text-[#e53935] shadow-sm md:text-sm">
            Huy Phát Electronics · UNITEK Việt Nam
          </p>
        </div>

        <div className="grid items-center gap-10 lg:min-h-[680px] lg:grid-cols-[0.94fr_1.06fr]">
          <div className="text-center lg:text-left">
            <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/85 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-slate-600 shadow-sm lg:mx-0">
              <CheckCircle2 className="h-4 w-4 text-[#e53935]" />
              Catalog chính hãng đang có sẵn
            </div>

            <h1 className="mx-auto max-w-5xl break-words overflow-visible py-1 text-[clamp(2.55rem,6.2vw,6.35rem)] font-black leading-[1.06] text-slate-950 [text-wrap:balance] lg:mx-0">
              Kết nối chuẩn hơn
              <span className="block overflow-visible bg-gradient-to-r from-slate-950 via-slate-700 to-[#e53935] bg-clip-text pb-3 text-transparent">
                với UNITEK chính hãng.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-slate-600 md:text-xl md:leading-9 lg:mx-0">
              Phụ kiện kết nối chính hãng cho laptop, PC, MacBook, màn hình,
              thiết bị lưu trữ và góc làm việc hiện đại: hub USB-C, bộ chuyển
              đổi, cáp HDMI, KVM, sạc nhanh, lưu trữ và thiết bị mạng.
            </p>

            <div className="mt-10 flex flex-wrap justify-center gap-4 lg:justify-start">
              <a
                href="#featured-products"
                className="inline-flex h-13 items-center gap-2 rounded-full bg-[#e53935] px-7 text-sm font-black text-white shadow-[0_18px_45px_rgba(229,57,53,0.22)] transition hover:-translate-y-0.5 hover:bg-[#d8322f]"
              >
                Xem sản phẩm nổi bật
                <ArrowRight className="h-4 w-4" />
              </a>

              <a
                href="#categories"
                className="inline-flex h-13 items-center gap-2 rounded-full border border-slate-200/90 bg-white px-7 text-sm font-black text-slate-800 shadow-[0_12px_32px_rgba(15,23,42,0.055)] transition hover:-translate-y-0.5 hover:border-[#e53935]/30"
              >
                Xem phân loại
                <ChevronRight className="h-4 w-4" />
              </a>
            </div>

            <div className="mx-auto mt-10 grid max-w-xl grid-cols-3 gap-3 lg:mx-0">
              {[
                ["5%", "Ưu đãi toàn website"],
                ["500K", "Miễn phí vận chuyển"],
                ["600K", "Tặng cáp sạc"],
              ].map(([value, label]) => (
                <div
                  key={label}
                  className="rounded-[20px] border border-slate-200/80 bg-white p-4 shadow-[0_12px_30px_rgba(15,23,42,0.055)]"
                >
                  <p className="text-2xl font-semibold tracking-[-0.04em] text-[#e53935]">
                    {value}
                  </p>
                  <p className="mt-1 text-xs font-semibold leading-5 text-slate-600">
                    {label}
                  </p>
                </div>
              ))}
            </div>

            {products.length > 0 ? (
              <div className="mx-auto mt-5 flex max-w-xl flex-wrap items-center justify-center gap-2 rounded-[22px] border border-slate-200/80 bg-white/90 p-2 shadow-[0_14px_34px_rgba(15,23,42,0.055)] lg:mx-0 lg:justify-start">
                <span className="rounded-full bg-slate-950 px-4 py-2 text-xs font-black uppercase tracking-[0.16em] text-white">
                  {products.length}+ sản phẩm
                </span>
                <span className="rounded-full bg-red-50 px-4 py-2 text-xs font-black text-[#d8322f]">
                  Có VAT
                </span>
                <span className="rounded-full bg-emerald-50 px-4 py-2 text-xs font-black text-emerald-700">
                  Còn hàng
                </span>
              </div>
            ) : null}
          </div>

          {products.length > 0 ? <HeroVisual products={products} /> : isLoading ? <HeroVisualSkeleton /> : null}
        </div>
      </div>
    </section>
  );
}

type QuickNavItem = {
  id: string;
  name: string;
  shortDesc: string;
  icon: ReactNode;
};

const quickNavCardClass =
  "group relative flex min-h-[132px] min-w-[190px] snap-start flex-col overflow-hidden rounded-[22px] border border-slate-200/80 bg-white p-4 shadow-[0_14px_38px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-[#e53935]/35 hover:shadow-[0_22px_58px_rgba(15,23,42,0.1)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:min-h-[146px] md:min-w-0 lg:min-h-[154px]";

function FloatingNav({ categories }: { categories: Category[] }) {
  const navItems: QuickNavItem[] = [
    {
      id: "about",
      name: "Chính hãng",
      shortDesc: "Nguồn hàng rõ ràng",
      icon: <ShieldCheck className="h-5 w-5" />,
    },
    ...categories.map((item) => ({
      id: item.id,
      name: item.name,
      shortDesc: item.desc.replace(/\.$/, "").split(",").slice(0, 2).join(","),
      icon: item.icon,
    })),
  ];

  return (
    <section className="relative z-20 -mt-9 px-4 sm:-mt-12 lg:-mt-14">
      <div className="mx-auto max-w-7xl overflow-hidden rounded-[30px] border border-white/85 bg-white/82 p-2 shadow-[0_24px_80px_rgba(15,23,42,0.12)] backdrop-blur-2xl md:p-3">
        <div className="flex items-center justify-between gap-3 px-3 py-3 md:hidden">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.24em] text-[#e53935]">
              UNITEK
            </p>
            <p className="mt-1 text-sm font-bold text-slate-800">
              Danh mục nhanh
            </p>
          </div>
          <span className="rounded-full border border-red-100 bg-red-50 px-3 py-1.5 text-[11px] font-bold text-[#d8322f]">
            Kéo ngang
          </span>
        </div>

        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-smooth pb-2 [-ms-overflow-style:none] [scrollbar-width:none] md:grid md:grid-cols-4 md:overflow-visible md:pb-0 lg:grid-cols-7 [&::-webkit-scrollbar]:hidden">
          {navItems.map((item, index) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-label={`Xem ${item.name}`}
              className={quickNavCardClass}
            >
              <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent opacity-90 transition group-hover:via-white/25" />
              <div className="absolute -right-12 -top-12 h-28 w-28 rounded-full bg-[#e53935]/0 blur-2xl transition duration-300 group-hover:bg-[#e53935]/10" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_0%,rgba(229,57,53,0.045),transparent_34%)] opacity-100 transition" />

              <div className="relative flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-[0_12px_30px_rgba(15,23,42,0.14)] transition duration-300 group-hover:bg-[#e53935] group-hover:shadow-[0_14px_34px_rgba(229,57,53,0.22)]">
                  {item.icon}
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black text-slate-400 transition group-hover:bg-white/10 group-hover:text-white/55">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              <div className="relative mt-4 flex flex-1 flex-col">
                <p className="line-clamp-1 text-[12px] font-black uppercase leading-5 tracking-[0.15em] text-slate-500 transition group-hover:text-[#e53935]">
                  {item.name}
                </p>
                <p className="mt-1.5 line-clamp-2 text-sm font-semibold leading-5 text-slate-800 transition group-hover:text-slate-950">
                  {item.shortDesc}
                </p>

                <div className="mt-auto flex items-center justify-between pt-4 text-xs font-black text-[#d8322f]">
                  <span>Xem ngay</span>
                  <ChevronRight className="h-4 w-4 transition duration-300 group-hover:translate-x-1" />
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function CategoryCard({ category, index = 0 }: { category: Category; index?: number }) {
  const orderLabel = String(index + 1).padStart(2, "0");

  return (
    <motion.a
      href={`#${category.id}`}
      variants={fadeUp}
      className="group relative flex min-h-[250px] flex-col overflow-hidden rounded-[26px] border border-slate-200/80 bg-white p-6 shadow-[0_16px_44px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-[#e53935]/30 hover:shadow-[0_24px_70px_rgba(15,23,42,0.1)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />
      <div className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-[#e53935]/6 blur-[64px] transition duration-300 group-hover:bg-[#e53935]/12" />

      <div className="relative flex items-start justify-between gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-[0_16px_38px_rgba(15,23,42,0.18)] transition duration-300 group-hover:bg-[#e53935] group-hover:shadow-[0_18px_46px_rgba(229,57,53,0.26)]">
          {category.icon}
        </div>
        <span className="rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">
          Nhóm {orderLabel}
        </span>
      </div>

      <h3 className="relative mt-6 text-2xl font-black leading-tight tracking-[-0.04em] text-slate-950">
        {category.name}
      </h3>
      <p className="relative mt-3 line-clamp-3 text-sm font-medium leading-7 text-slate-600">
        {category.desc}
      </p>

      <div className="relative mt-auto flex items-center justify-between pt-7 text-sm font-black text-[#d8322f]">
        <span>Xem nhóm sản phẩm</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 transition duration-300 group-hover:bg-[#e53935] group-hover:text-white">
          <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </span>
      </div>
    </motion.a>
  );
}

function CategoryQuickStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/90 px-4 py-3 text-center shadow-[0_10px_28px_rgba(15,23,42,0.045)]">
      <p className="text-lg font-black tracking-[-0.04em] text-[#e53935]">
        {value}
      </p>
      <p className="mt-1 text-xs font-bold leading-5 text-slate-500">{label}</p>
    </div>
  );
}

function CategoriesSection({ categories }: { categories: Category[] }) {
  return (
    <SectionShell id="categories" className="py-20 md:py-24" tone="red">
      <div className="relative overflow-hidden rounded-[38px] border border-white/80 bg-white/72 p-5 shadow-[0_18px_58px_rgba(15,23,42,0.08)] md:p-8 lg:p-10">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(229,57,53,0.08),rgba(255,255,255,0.66)_42%,rgba(248,250,252,0.94))]" />
        <div className="absolute right-[-120px] top-[-120px] h-72 w-72 rounded-full bg-[#e53935]/9 blur-3xl" />

        <div className="relative z-10">
          <Heading
            eyebrow="Danh mục UNITEK"
            title="Tìm nhanh đúng nhóm phụ kiện bạn cần."
            desc="Chọn nhanh theo nhu cầu sử dụng thực tế: kết nối màn hình, mở rộng cổng, lưu trữ dữ liệu, thiết bị mạng, sạc và phụ kiện cho góc làm việc."
            center
          />

          <div className="mx-auto mt-7 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
            <CategoryQuickStat value="6" label="nhóm sản phẩm" />
            <CategoryQuickStat value="USB-C" label="kết nối phổ biến" />
            <CategoryQuickStat value="HDMI" label="trình chiếu" />
          </div>

          <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {categories.map((category, index) => (
              <CategoryCard key={category.id} category={category} index={index} />
            ))}
          </div>
        </div>
      </div>
    </SectionShell>
  );
}

function PromoBanner({
  title,
  desc,
  cta,
  href,
  image,
  tone = "red",
}: {
  title: string;
  desc: string;
  cta: string;
  href: string;
  image: Product;
  tone?: "red" | "dark";
}) {
  return (
    <div
      className={cx(
        "relative overflow-hidden rounded-[34px] p-8 shadow-[0_24px_72px_rgba(15,23,42,0.1)] md:p-10",
        tone === "dark"
          ? "border border-white/10 bg-slate-950 text-white"
          : "border border-slate-200/80 bg-white text-slate-950",
      )}
    >
      <div
        className={cx(
          "absolute right-[-90px] top-[-90px] h-72 w-72 rounded-full blur-[82px]",
          tone === "dark" ? "bg-[#e53935]/20" : "bg-[#e53935]/7",
        )}
      />
      <div className="relative grid items-center gap-8 md:grid-cols-[0.9fr_1.1fr]">
        <div>
          <BrandLogo className="mb-7 h-12 w-auto" />
          <h3 className="max-w-2xl break-words text-[clamp(1.85rem,4vw,3.65rem)] font-semibold leading-[1.15] tracking-[-0.04em] [text-wrap:balance]">
            {title}
          </h3>
          <p
            className={cx(
              "mt-5 max-w-xl text-base leading-8 md:text-lg",
              tone === "dark" ? "text-slate-300" : "text-slate-600",
            )}
          >
            {desc}
          </p>
          <a
            href={href}
            className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-[#e53935] px-7 text-sm font-black text-white shadow-[0_18px_40px_rgba(229,57,53,0.22)] transition hover:-translate-y-0.5 hover:bg-[#d8322f]"
          >
            {cta}
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        <Link
          href={`/san-pham/${image.slug}`}
          className="group relative min-h-[320px] overflow-hidden rounded-[26px] border border-slate-200/80 bg-white sm:min-h-[380px] sm:rounded-[30px] lg:min-h-[410px]"
        >
          <ProductImage
            product={image}
            className="p-4 transition duration-500 group-hover:scale-[1.04] sm:p-6 lg:p-8"
          />
        </Link>
      </div>
    </div>
  );
}

function ProductCard({ product }: { product: Product }) {
  const originalPrice = product.originalPrice && product.originalPrice > product.price ? product.originalPrice : getOriginalPrice(product.price);
  const discountPercent = product.discountPercent || getDiscountPercent(product.price);
  const stats = getProductStats(product);
  const { addItem } = useCart();
  const { formatCurrency } = useLocalization();

  return (
    <motion.article
      variants={fadeUp}
      className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-slate-200/85 bg-white shadow-[0_10px_32px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-[#e53935]/35 hover:shadow-[0_24px_66px_rgba(15,23,42,0.12)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <Link href={`/san-pham/${product.slug}`} className="flex flex-1 flex-col">
        <div className="relative aspect-square overflow-hidden border-b border-slate-100 bg-white">
          {discountPercent > 0 ? (
            <div className="absolute left-3 top-3 z-20 rounded-full bg-[#e53935] px-3 py-1.5 text-[11px] font-black text-white shadow-[0_12px_28px_rgba(229,57,53,0.24)]">
              -{discountPercent}%
            </div>
          ) : null}

          <button
            type="button"
            aria-label="Thêm vào yêu thích"
            className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-[0_10px_24px_rgba(15,23,42,0.08)] transition hover:border-[#e53935]/30 hover:text-[#e53935]"
          >
            <Heart className="h-4 w-4" />
          </button>

          <Image
            alt={product.name}
            src={product.image}
            fill
            quality={74}
            loading="lazy"
            sizes="(min-width:1280px) 280px, (min-width:768px) 33vw, 50vw"
            className="object-contain p-4 transition-transform duration-500 group-hover:scale-[1.055] motion-reduce:transition-none motion-reduce:group-hover:scale-100 sm:p-5"
          />
        </div>

        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="line-clamp-1 text-[11px] font-black uppercase tracking-[0.14em] text-[#e53935]">
              {product.brand || "UNITEK"}
            </p>
            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-black text-slate-500">
              Có VAT
            </span>
          </div>

          <h3 className="line-clamp-2 min-h-[42px] text-sm font-black leading-5 text-slate-950">
            {product.name}
          </h3>

          <div className="mt-3 line-clamp-1 min-h-10 rounded-full border border-slate-200/80 bg-white px-3 py-2 text-[12px] font-bold leading-5 text-slate-600">
            {getProductHighlight(product.name)}
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-x-2 gap-y-1">
            <p className="text-lg font-black tracking-[-0.04em] text-[#e53935]">
              {formatCurrency(product.price)}
            </p>
            {originalPrice > product.price ? (
              <p className="pb-0.5 text-xs font-semibold text-slate-400 line-through">
                {formatCurrency(originalPrice)}
              </p>
            ) : null}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 text-[12px] font-bold text-slate-600">
            <span className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-[#e53935] text-[#e53935]" />
              {stats.rating}
              <span className="text-slate-400">({stats.reviews})</span>
            </span>
            <span>Đã bán {stats.sold}</span>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-black">
            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[#d8322f]">
              <Zap className="h-3 w-3" />
              Giá tốt
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
              <PackageCheck className="h-3 w-3" />
              Chính hãng
            </span>
          </div>
        </div>
      </Link>

      <button
        type="button"
        onClick={() =>
          addItem(product.id, 1, undefined, {
            id: product.id,
            name: product.name,
            brand: product.brand,
            description: product.specs || "",
            price: product.price,
            originalPrice,
            rating: product.rating,
            reviewCount: product.reviewCount,
            soldCount: product.soldCount,
            badge: product.badge,
            image: product.image,
            categoryId: "",
            stock: product.stock,
            slug: (product as Product & { slug?: string }).slug,
            isSale: product.isSale,
            discountPercent,
          })
        }
        className="mx-3.5 mb-3.5 flex h-11 items-center justify-center gap-2 rounded-full bg-slate-950 text-sm font-black text-white shadow-[0_14px_30px_rgba(15,23,42,0.14)] transition hover:-translate-y-0.5 hover:bg-[#e53935] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      >
        <ShoppingCart className="h-4 w-4" />
        Thêm vào giỏ
      </button>
    </motion.article>
  );
}

function ProductsSection({
  category,
  products,
  reverse = false,
}: {
  category: Category;
  products: Product[];
  reverse?: boolean;
}) {
  const featureProduct = products[0];

  return (
    <SectionShell
      id={category.id}
      className="py-24 md:py-32"
      tone={category.tone}
    >
      <div
        className={cx(
          "grid items-center gap-10 lg:grid-cols-[1fr_1fr]",
          reverse && "lg:grid-cols-[1fr_1fr]",
        )}
      >
        <div className={cx(reverse && "lg:order-2")}>
          <Heading
            eyebrow={category.name}
            title={category.desc}
            desc="Các sản phẩm được bố trí xen kẽ theo nhóm để khách hàng dễ nhận biết nhu cầu: kết nối màn hình, mở rộng cổng, lưu trữ dữ liệu, gaming, sạc và mạng."
            light={category.tone === "dark"}
            compact
          />

          <div className="mt-8 flex flex-wrap gap-3">
            {[
              "Chính hãng",
              "Plug & Play",
              "Tương thích rộng",
              "Bảo hành rõ ràng",
            ].map((item) => (
              <span
                key={item}
                className={cx(
                  "rounded-full px-4 py-2 text-sm font-semibold shadow-[0_10px_28px_rgba(15,23,42,0.055)] backdrop-blur-xl",
                  category.tone === "dark"
                    ? "border border-white/10 bg-white/10 text-slate-100"
                    : "border border-white/80 bg-white/75 text-slate-700",
                )}
              >
                {item}
              </span>
            ))}
          </div>

          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-4 py-2 text-xs font-black uppercase tracking-[0.14em] text-slate-600 shadow-sm">
            <PackageCheck className="h-4 w-4 text-[#e53935]" />
            {products.length} sản phẩm phù hợp
          </div>
        </div>

        <div className={cx("relative", reverse && "lg:order-1")}>
          <PromoBanner
            title={category.name}
            desc={category.desc}
            cta="Xem chi tiết sản phẩm"
            href={`/san-pham/${featureProduct.slug}`}
            image={featureProduct}
            tone={category.tone === "dark" ? "dark" : "red"}
          />
        </div>
      </div>

      <motion.div
        variants={stagger}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 lg:grid-cols-4"
      >
        {products.slice(0, 8).map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </motion.div>
    </SectionShell>
  );
}

function TrustSection() {
  const items = [
    {
      icon: <ShieldCheck className="h-6 w-6" />,
      title: "Nguồn hàng rõ ràng",
      desc: "UNITEK chính hãng, nhận diện thương hiệu rõ, phù hợp bán lẻ và dự án doanh nghiệp.",
    },
    {
      icon: <Truck className="h-6 w-6" />,
      title: "Chính sách dễ hiểu",
      desc: "Ưu đãi, vận chuyển và quà tặng được trình bày ngay ở đầu trang để khách dễ ra quyết định.",
    },
    {
      icon: <Headphones className="h-6 w-6" />,
      title: "Tư vấn đúng nhu cầu",
      desc: "Phân loại theo tình huống sử dụng: văn phòng, trình chiếu, lưu trữ, gaming, mạng và sạc.",
    },
    {
      icon: <Zap className="h-6 w-6" />,
      title: "Hiệu năng ổn định",
      desc: "Tập trung vào các chuẩn kết nối phổ biến như USB-C, HDMI, DisplayPort, KVM, Ethernet và SSD.",
    },
  ];

  return (
    <SectionShell id="about" className="py-24 md:py-32" tone="slate">
      <div className="grid items-center gap-12 lg:grid-cols-[0.95fr_1.05fr]">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.22 }}
          className="relative overflow-hidden rounded-[42px] border border-white/80 bg-white/84 p-8 shadow-[0_28px_90px_rgba(15,23,42,0.1)] backdrop-blur-2xl md:p-10"
        >
          <div className="absolute right-[-90px] top-[-90px] h-64 w-64 rounded-full bg-[#e53935]/10 blur-[76px]" />
          <div className="relative">
            <BrandLogo className="h-16 w-auto md:h-20" />
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-[#e53935]">
              Official Vietnam Brand Site
            </p>

            <h2 className="mt-8 max-w-3xl text-[clamp(2.25rem,4.6vw,4.8rem)] font-semibold leading-[1.08] tracking-[-0.055em] text-slate-950">
              Hệ sinh thái phụ kiện kết nối cho mọi setup.
            </h2>

            <p className="mt-6 max-w-2xl text-base leading-8 text-slate-600 md:text-lg md:leading-9">
              Landing page mới ưu tiên nhận diện UNITEK nguyên mẫu, không đặt
              logo vào khung nền hoặc border. Sản phẩm, banner và danh mục được
              xen kẽ để hành trình cuộn trang sinh động hơn.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                ["Cáp", "HDMI · Sạc · Mạng"],
                ["Hub", "USB-C · KVM · Dock"],
                ["Lưu trữ", "SSD · Reader · Box"],
              ].map(([value, label]) => (
                <div
                  key={value}
                  className="rounded-[24px] border border-slate-200/80 bg-white/75 p-5 shadow-[0_12px_34px_rgba(15,23,42,0.055)]"
                >
                  <p className="text-2xl font-semibold tracking-[-0.04em] text-[#e53935]">
                    {value}
                  </p>
                  <p className="mt-2 text-sm font-medium text-slate-600">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.18 }}
          className="grid gap-5 sm:grid-cols-2"
        >
          {items.map((item) => (
            <motion.div
              key={item.title}
              variants={fadeUp}
              className="rounded-[28px] border border-white/80 bg-white/80 p-7 shadow-[0_16px_50px_rgba(15,23,42,0.06)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_26px_75px_rgba(15,23,42,0.1)]"
            >
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e53935] text-white shadow-[0_14px_35px_rgba(229,57,53,0.22)]">
                {item.icon}
              </div>
              <h3 className="text-xl font-semibold tracking-[-0.035em] text-slate-950">
                {item.title}
              </h3>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                {item.desc}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </SectionShell>
  );
}

function FeaturedProducts({ products }: { products: Product[] }) {
  return (
    <SectionShell id="featured-products" className="py-24 md:py-32" tone="blue">
      <Heading
        center
        eyebrow="Sản phẩm nổi bật"
        title="Những lựa chọn dễ bán, dễ tư vấn."
        desc="Ưu tiên các dòng sản phẩm khách hàng thường tìm khi nâng cấp góc làm việc: hub USB-C, cáp xuất hình, box SSD, sạc nhanh, KVM và thiết bị mạng."
      />

      <motion.div
        variants={stagger}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        className="mt-14 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 lg:grid-cols-4"
      >
        {products.slice(0, 8).map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </motion.div>
    </SectionShell>
  );
}

function FinalCTA() {
  return (
    <SectionShell id="contact" className="py-24 md:py-32" tone="dark">
      <div className="relative overflow-hidden rounded-[44px] border border-white/10 bg-white/5 p-8 text-center shadow-[0_32px_100px_rgba(0,0,0,0.28)] backdrop-blur-xl md:p-14">
        <div className="absolute left-1/2 top-[-120px] h-72 w-72 -translate-x-1/2 rounded-full bg-[#e53935]/20 blur-[90px]" />

        <div className="relative mx-auto max-w-4xl">
          <div className="mb-8 flex justify-center">
            <BrandLogo className="h-16 w-auto md:h-20" />
          </div>

          <h2 className="text-[clamp(2.2rem,5vw,5rem)] font-semibold leading-[1.08] tracking-[-0.055em] text-white">
            Cần chọn đúng phụ kiện UNITEK cho setup của bạn?
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate-300 md:text-lg md:leading-9">
            Liên hệ Huy Phát Electronics để được tư vấn nhóm sản phẩm phù hợp:
            hub, cáp, adapter, lưu trữ, gaming, thiết bị mạng và phụ kiện sạc.
          </p>

          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <a
              href="#featured-products"
              className="inline-flex items-center gap-2 rounded-full bg-[#e53935] px-8 py-4 text-sm font-semibold text-white shadow-[0_18px_45px_rgba(229,57,53,0.28)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#d8322f]"
            >
              Xem sản phẩm
              <ArrowRight className="h-4 w-4" />
            </a>

            <a
              href="/lien-he"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-8 py-4 text-sm font-semibold text-white backdrop-blur-xl transition hover:bg-white/15"
            >
              Liên hệ tư vấn
              <ChevronRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </SectionShell>
  );
}

export default function UniteLandingPage() {
  const brandConfig = brandConfigs.unitek;
  const { products, isLoading } = useBrandLandingProducts("UNITEK", 72, "brand-only");

  const categories = useMemo<Category[]>(() => [
    {
      id: "cables",
      name: "Cáp & Kết nối",
      desc: "Cáp HDMI, cáp mạng, cáp sạc, cáp âm thanh và HDMI không dây cho trình chiếu, làm việc, giải trí.",
      icon: <Cable className="h-6 w-6" />,
      href: "#cables",
      tone: "red",
      matcher: /\b(cap|cable|hdmi|displayport|dp|vga|audio|charging cable|lightning)\b/,
    },
    {
      id: "hub-converter",
      name: "Hub & Chuyển đổi",
      desc: "Hub USB-C, bộ chuyển đổi, bộ mở rộng và KVM giúp laptop/PC kết nối nhiều thiết bị cùng lúc.",
      icon: <Usb className="h-6 w-6" />,
      href: "#hub-converter",
      tone: "blue",
      matcher: /\b(hub|kvm|converter|chuyen|adapter|usb c|usb-c|type c|type-c|dock|mo rong)\b/,
    },
    {
      id: "storage",
      name: "Lưu trữ",
      desc: "Box SSD, docking SSD, đầu đọc thẻ và phụ kiện lưu trữ cho sao lưu, truyền dữ liệu tốc độ cao.",
      icon: <Database className="h-6 w-6" />,
      href: "#storage",
      tone: "slate",
      matcher: /\b(box|ssd|hdd|o cung|luu tru|dock ssd|reader|doc the|the nho|sata|nvme)\b/,
    },
    {
      id: "charging-accessories",
      name: "Phụ kiện máy tính",
      desc: "Sạc nhanh GaN, giá đỡ laptop, phụ kiện sạc, bàn phím chuột và phụ kiện cho góc làm việc.",
      icon: <PlugZap className="h-6 w-6" />,
      href: "#charging-accessories",
      tone: "red",
      matcher: /\b(sac|charger|gan|adapter nguon|wall charger|phu kien|gia do|phone|mobile)\b/,
    },
    {
      id: "network",
      name: "Thiết bị mạng",
      desc: "USB Bluetooth, switch, adapter mạng và thiết bị mạng giúp kết nối ổn định hơn cho văn phòng.",
      icon: <Network className="h-6 w-6" />,
      href: "#network",
      tone: "blue",
      matcher: /\b(mang|network|lan|ethernet|rj45|switch|bluetooth|wifi|cat6|cat6a)\b/,
    },
    {
      id: "gaming-display",
      name: "Gaming & Hiển thị",
      desc: "KVM gaming, video capture, HDMI/DisplayPort 4K-8K và dock trình chiếu cho màn hình lớn.",
      icon: <Gamepad2 className="h-6 w-6" />,
      href: "#gaming-display",
      tone: "dark",
      matcher: /\b(gaming|display|hien thi|monitor|capture|8k|4k|kvm|hdmi|displayport|dp)\b/,
    },
  ], []);

  const categoryProductMap = useMemo(() => {
    return new Map(
      categories.map((category) => [
        category.id,
        products
          .filter((product) => category.matcher.test(getProductSearchText(product)))
          .slice(0, 8),
      ]),
    );
  }, [categories, products]);

  const categoriesWithProducts = useMemo(
    () => categories.filter((category) => (categoryProductMap.get(category.id)?.length || 0) > 0),
    [categories, categoryProductMap],
  );

  return (
    <>
      <Navbar />

      <main className="min-h-screen overflow-hidden scroll-smooth bg-[#f8fafc] font-sans text-slate-950">
        <HeroSection products={products} isLoading={isLoading} />

        <FloatingNav categories={categoriesWithProducts} />

        <TrustSection />

        {categoriesWithProducts.length > 0 ? <CategoriesSection categories={categoriesWithProducts} /> : null}

        {products.length > 0 ? <FeaturedProducts products={products} /> : null}

        {products.length > 0 ? (
        <SectionShell className="py-8 md:py-12" tone="light">
          <PromoBanner
            title="Ưu đãi UNITEK cho góc làm việc hiện đại."
            desc="Tăng điểm chạm thị giác bằng banner xen kẽ giữa các nhóm sản phẩm, giúp landing page không bị lặp lại dạng lưới sản phẩm liên tục."
            cta="Xem sản phẩm sale"
            href="#featured-products"
            image={products[2] ?? products[0]}
          />
        </SectionShell>
        ) : null}

        <SectionShell className="py-24 md:py-32" tone="red">
          <div className="grid gap-12 md:grid-cols-[0.95fr_1.05fr]">
            <Heading
              eyebrow="UNITEK Ecosystem"
              title="Một thương hiệu, nhiều giải pháp kết nối."
              desc={
                brandConfig.about ||
                "UNITEK tập trung vào các giải pháp kết nối thiết thực cho người dùng hiện đại: USB-C Hub, adapter chuyển đổi, cáp dữ liệu, thiết bị mở rộng và phụ kiện hỗ trợ làm việc ổn định mỗi ngày."
              }
            />

            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.18 }}
              className="grid gap-5 sm:grid-cols-2"
            >
              {[
                {
                  icon: <MonitorUp className="h-6 w-6" />,
                  title: "Xuất hình sắc nét",
                  desc: "Phù hợp màn hình ngoài, máy chiếu, TV, phòng họp và setup đa màn hình.",
                },
                {
                  icon: <Cpu className="h-6 w-6" />,
                  title: "Tương thích đa thiết bị",
                  desc: "Hoạt động tốt với laptop, MacBook, PC, màn hình, thiết bị lưu trữ và phụ kiện văn phòng.",
                },
                {
                  icon: <Zap className="h-6 w-6" />,
                  title: "Truyền dữ liệu ổn định",
                  desc: "Tối ưu cho sao chép dữ liệu, kết nối ngoại vi và làm việc liên tục.",
                },
                {
                  icon: <ShieldCheck className="h-6 w-6" />,
                  title: "Nhận diện chính hãng",
                  desc: "Logo hiển thị nguyên mẫu, không đặt vào khung nền/border để giữ đúng tinh thần thương hiệu.",
                },
              ].map((item) => (
                <motion.div
                  key={item.title}
                  variants={fadeUp}
                  className="rounded-[28px] border border-white/80 bg-white/80 p-7 shadow-[0_16px_50px_rgba(15,23,42,0.06)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_26px_75px_rgba(15,23,42,0.1)]"
                >
                  <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e53935] text-white shadow-[0_14px_35px_rgba(229,57,53,0.22)]">
                    {item.icon}
                  </div>
                  <h3 className="text-xl font-semibold tracking-[-0.035em] text-slate-950">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {item.desc}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </SectionShell>

        {categoriesWithProducts.map((category, index) => {
          const categoryProducts = categoryProductMap.get(category.id) || [];
          return categoryProducts.length > 0 ? (
            <ProductsSection
              key={category.id}
              category={category}
              products={categoryProducts}
              reverse={index % 2 === 1}
            />
          ) : null;
        })}

        {products.length > 0 ? (
        <SectionShell className="py-8 md:py-12" tone="dark">
          <PromoBanner
            title="Từ văn phòng đến phòng họp, kết nối gọn hơn mỗi ngày."
            desc="Banner tối xen giữa landing page tạo nhịp nghỉ thị giác, nhấn mạnh nhóm sản phẩm trình chiếu, KVM, HDMI không dây và thiết bị mạng."
            cta="Khám phá nhóm hiển thị"
            href="#gaming-display"
            image={products[5] ?? products[0]}
            tone="dark"
          />
        </SectionShell>
        ) : null}

        <FinalCTA />
      </main>

      <Footer />
    </>
  );
}
