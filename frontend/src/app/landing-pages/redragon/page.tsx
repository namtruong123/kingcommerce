"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import {
  ArrowRight,
  BadgePercent,
  Bluetooth,
  CheckCircle2,
  Cpu,
  Gamepad2,
  Gauge,
  Headphones,
  Keyboard,
  Layers,
  Monitor,
  MousePointer2,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Star,
  Truck,
  Usb,
  Volume2,
  Wifi,
} from "lucide-react";
import { Footer, Navbar } from "@/components/layout";
import { useBrandLandingProducts, type LandingProduct } from "@/app/landing-pages/shared/useBrandLandingProducts";
import { useLocalization } from "@/lib/i18n/useLocalization";

type Tone = "graffiti" | "mint" | "red";

type RedragonProduct = {
  id: string;
  name: string;
  type: string;
  price: number;
  oldPrice: number;
  rating: number;
  sold: string;
  badge: string;
  image: string;
  specs: string[];
};

type Series = {
  id: string;
  name: string;
  eyebrow: string;
  title: string;
  desc: string;
  image: string;
  tone: Tone;
  align: "left" | "right";
  specs: string[];
};

type GearCollection = {
  id: string;
  icon: typeof Keyboard;
  eyebrow: string;
  title: string;
  desc: string;
  image: string;
  tone: "red" | "slate" | "light";
  specs: string[];
  products: RedragonProduct[];
};

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
  },
};

const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.035 } },
};

const heroFeatures = [
  { icon: Monitor, label: "OLED Display" },
  { icon: Volume2, label: "Knob Control" },
  { icon: Wifi, label: "Tri-mode" },
  { icon: Sparkles, label: "RGB Backlit" },
  { icon: Layers, label: "Silent Layers" },
];

const quickStats = [
  ["K708GF", "TFT display, knob, 81 keys"],
  ["K686 PRO", "98 keys, gasket, tri-mode"],
  ["3 modes", "2.4G, Bluetooth, USB-C"],
  ["RGB", "Hiệu ứng nhiều màu"],
];

const redragonSeries: Series[] = [
  {
    id: "k708gf",
    name: "K708GF RGB PRO",
    eyebrow: "Graffiti mechanical keyboard",
    title: "Street-art rực màu cho phím cơ TFT và knob.",
    desc: "Giữ đúng tinh thần graffiti: phím nổi bật, RGB sáng, nền năng động và thông số trình bày gọn như banner Redragon.",
    image: "/images/landing/redragon/graffiti-keyboard.webp",
    tone: "graffiti",
    align: "left",
    specs: ["81-key layout", "TFT display", "Knob control", "Hot-swap", "N-key rollover"],
  },
  {
    id: "k686",
    name: "K686 PRO / EISA",
    eyebrow: "Compact 98 keys layout",
    title: "Layout 98 phím gọn, giữ cụm số và tiết kiệm diện tích.",
    desc: "Nền mint sạch và hiện đại, phù hợp khách cần bàn phím vừa làm việc ổn định vừa chơi game thoải mái.",
    image: "/images/landing/redragon/mint-layout.png",
    tone: "mint",
    align: "left",
    specs: ["98 keys", "Gasket mount", "5-layer dampening", "Hot-swap socket", "Dedicated knob"],
  },
  {
    id: "tri-mode",
    name: "Tri-mode Gaming Setup",
    eyebrow: "2.4G / Bluetooth / Wired",
    title: "Kết nối linh hoạt cho PC, laptop và thiết bị di động.",
    desc: "Nền đỏ đen kiểu gaming setup, nhấn rõ ba chế độ kết nối để khách nhìn nhanh lợi ích chính.",
    image: "/images/landing/redragon/tri-mode-desk.webp",
    tone: "red",
    align: "right",
    specs: ["2.4G wireless", "Bluetooth", "USB-C wired", "Low latency", "Multi-device"],
  },
];

const categories = [
  {
    icon: Keyboard,
    title: "Bàn phím cơ",
    desc: "K708GF, K686 PRO, K617 Fizz và các layout 60%, 75%, 95%, 98 keys.",
    href: "#k708gf",
  },
  {
    icon: MousePointer2,
    title: "Chuột gaming",
    desc: "Form nhẹ, DPI cao, RGB, hợp FPS, MOBA và combo gear đồng bộ.",
    href: "#mouse",
  },
  {
    icon: Headphones,
    title: "Tai nghe",
    desc: "Âm thanh rõ, đệm êm, micro ổn định cho game và livestream.",
    href: "#headset",
  },
  {
    icon: Gamepad2,
    title: "Phụ kiện RGB",
    desc: "Deskmat, loa và phụ kiện trang trí cho góc máy nhiều màu.",
    href: "#accessories",
  },
];

const products: RedragonProduct[] = [
  {
    id: "k708gf-rgb-pro",
    name: "Redragon K708GF RGB PRO TKL Mechanical Keyboard",
    type: "Bàn phím cơ",
    price: 1290000,
    oldPrice: 1590000,
    rating: 4.9,
    sold: "1.2k+",
    badge: "Màn hình TFT",
    image: "/images/landing/redragon/graffiti-keyboard.webp",
    specs: ["81 keys", "Knob", "Hot-swap", "RGB"],
  },
  {
    id: "k686-pro",
    name: "Redragon K686 PRO 98 Keys Wireless Gasket RGB",
    type: "Bàn phím cơ",
    price: 1450000,
    oldPrice: 1790000,
    rating: 4.9,
    sold: "980+",
    badge: "98 keys",
    image: "/images/landing/redragon/mint-layout.png",
    specs: ["Tri-mode", "Gasket", "5 layers", "Knob"],
  },
  {
    id: "k686-pro-se",
    name: "Redragon K686 PRO SE Anime Tri-mode Keyboard",
    type: "Bàn phím cơ",
    price: 1590000,
    oldPrice: 1890000,
    rating: 4.8,
    sold: "760+",
    badge: "Anime edition",
    image: "/images/landing/redragon/hero.png",
    specs: ["98 keys", "PBT", "RGB", "Wireless"],
  },
  {
    id: "tri-mode-combo",
    name: "Redragon Tri-mode Gaming Keyboard Setup",
    type: "Combo setup",
    price: 990000,
    oldPrice: 1250000,
    rating: 4.8,
    sold: "1.5k+",
    badge: "2.4G / BT / Wired",
    image: "/images/landing/redragon/tri-mode-desk.webp",
    specs: ["2.4G", "BT", "USB-C", "Low latency"],
  },
  {
    id: "m916-pro",
    name: "Redragon M916 PRO Wireless Gaming Mouse",
    type: "Chuột gaming",
    price: 690000,
    oldPrice: 890000,
    rating: 4.8,
    sold: "860+",
    badge: "Wireless",
    image: "/images/landing/redragon/tri-mode-desk.webp",
    specs: ["26K DPI", "2.4G", "RGB", "Lightweight"],
  },
  {
    id: "h510-rgb",
    name: "Redragon H510 RGB Gaming Headset",
    type: "Tai nghe",
    price: 790000,
    oldPrice: 990000,
    rating: 4.7,
    sold: "640+",
    badge: "7.1 audio",
    image: "/images/landing/redragon/hero.png",
    specs: ["7.1", "Mic", "RGB", "Comfort"],
  },
  {
    id: "p036-rgb",
    name: "Redragon P036 RGB Gaming Deskmat",
    type: "Phụ kiện RGB",
    price: 390000,
    oldPrice: 520000,
    rating: 4.8,
    sold: "1.1k+",
    badge: "Deskmat RGB",
    image: "/images/landing/redragon/graffiti-keyboard.webp",
    specs: ["Large size", "RGB edge", "Anti-slip", "Smooth"],
  },
];

function toRedragonProduct(product: LandingProduct): RedragonProduct {
  const oldPrice = product.originalPrice && product.originalPrice > product.price
    ? product.originalPrice
    : Math.ceil((product.price * 1.12) / 1000) * 1000;
  const specs = (product.specs || product.category || "REDRAGON")
    .split(/\||,|\n/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 4);

  return {
    id: product.slug || product.id,
    name: product.name,
    type: product.category || "Gaming gear",
    price: product.price,
    oldPrice,
    rating: product.rating || 0,
    sold: product.soldCount > 0 ? `${product.soldCount}+` : "Mới",
    badge: product.badge || product.badges?.[0] || product.productCode || "REDRAGON",
    image: product.image,
    specs: specs.length > 0 ? specs : ["Chính hãng"],
  };
}

function getDynamicGearCollections(realProducts: RedragonProduct[]) {
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  return gearCollections
    .map((collection) => {
      const matcher =
        collection.id === "mouse"
          ? /chuot|mouse/
          : collection.id === "headset"
            ? /tai nghe|headset|audio/
            : /deskmat|lot chuot|loa|speaker|accessor|phu kien|rgb/;

      return {
        ...collection,
        products: realProducts.filter((product) => matcher.test(normalize(`${product.name} ${product.type}`))),
      };
    })
    .filter((collection) => collection.products.length > 0);
}

const gearCollections: GearCollection[] = [
  {
    id: "mouse",
    icon: MousePointer2,
    eyebrow: "Redragon mouse",
    title: "Chuột gaming nhẹ, nhạy và dễ phối cùng bàn phím RGB.",
    desc: "Tập trung vào DPI cao, form cầm thoải mái, kết nối ổn định và hiệu ứng RGB đồng bộ với setup.",
    image: "/images/landing/redragon/tri-mode-desk.webp",
    tone: "red",
    specs: ["DPI cao", "Form nhẹ", "RGB", "2.4G / Wired"],
    products: [
      {
        id: "m916-pro",
        name: "Redragon M916 PRO Wireless Gaming Mouse",
        type: "Chuột gaming",
        price: 690000,
        oldPrice: 890000,
        rating: 4.8,
        sold: "860+",
        badge: "Wireless",
        image: "/images/landing/redragon/tri-mode-desk.webp",
        specs: ["26K DPI", "2.4G", "RGB", "Lightweight"],
      },
      {
        id: "m612-predator",
        name: "Redragon M612 Predator RGB Gaming Mouse",
        type: "Chuột gaming",
        price: 490000,
        oldPrice: 650000,
        rating: 4.7,
        sold: "1.4k+",
        badge: "FPS ready",
        image: "/images/landing/redragon/hero.png",
        specs: ["8K DPI", "Macro", "RGB", "Ergonomic"],
      },
    ],
  },
  {
    id: "headset",
    icon: Headphones,
    eyebrow: "Redragon audio",
    title: "Tai nghe gaming cho giao tiếp rõ và âm trường rộng.",
    desc: "Phù hợp chơi game, học online, livestream và làm việc dài giờ với đệm tai êm.",
    image: "/images/landing/redragon/hero.png",
    tone: "slate",
    specs: ["Âm thanh 7.1", "Micro rõ", "Đệm êm", "RGB"],
    products: [
      {
        id: "h510-rgb",
        name: "Redragon H510 RGB Gaming Headset",
        type: "Tai nghe",
        price: 790000,
        oldPrice: 990000,
        rating: 4.7,
        sold: "640+",
        badge: "7.1 audio",
        image: "/images/landing/redragon/hero.png",
        specs: ["7.1", "Mic", "RGB", "Comfort"],
      },
      {
        id: "h848-wireless",
        name: "Redragon H848 Wireless Gaming Headset",
        type: "Tai nghe",
        price: 990000,
        oldPrice: 1290000,
        rating: 4.8,
        sold: "520+",
        badge: "Wireless",
        image: "/images/landing/redragon/tri-mode-desk.webp",
        specs: ["2.4G", "Bluetooth", "Mic", "Lightweight"],
      },
    ],
  },
  {
    id: "accessories",
    icon: Gamepad2,
    eyebrow: "Redragon accessories",
    title: "Phụ kiện RGB hoàn thiện góc máy nhiều màu.",
    desc: "Deskmat, loa, giá đỡ và phụ kiện setup giúp bàn máy đồng bộ hơn khi đi cùng keyboard và mouse.",
    image: "/images/landing/redragon/graffiti-keyboard.webp",
    tone: "light",
    specs: ["Deskmat", "Loa", "RGB", "Setup combo"],
    products: [
      {
        id: "p036-rgb",
        name: "Redragon P036 RGB Gaming Deskmat",
        type: "Phụ kiện RGB",
        price: 390000,
        oldPrice: 520000,
        rating: 4.8,
        sold: "1.1k+",
        badge: "Deskmat RGB",
        image: "/images/landing/redragon/graffiti-keyboard.webp",
        specs: ["Large size", "RGB edge", "Anti-slip", "Smooth"],
      },
      {
        id: "gs560-speaker",
        name: "Redragon GS560 RGB Desktop Speaker",
        type: "Phụ kiện RGB",
        price: 590000,
        oldPrice: 790000,
        rating: 4.7,
        sold: "730+",
        badge: "RGB soundbar",
        image: "/images/landing/redragon/mint-layout.png",
        specs: ["Soundbar", "RGB", "USB", "Compact"],
      },
    ],
  },
];

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function Heading({
  eyebrow,
  title,
  desc,
  center = false,
  light = false,
}: {
  eyebrow: string;
  title: string;
  desc?: string;
  center?: boolean;
  light?: boolean;
}) {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.22 }}
      className={cx(center ? "mx-auto max-w-3xl text-center" : "max-w-3xl")}
    >
      <p
        className={cx(
          "text-[11px] font-black uppercase tracking-[0.2em]",
          light ? "text-cyan-200" : "text-red-600",
        )}
      >
        {eyebrow}
      </p>
      <h2
        className={cx(
          "mt-3 max-w-[820px] text-[clamp(2rem,3.6vw,3.5rem)] font-black leading-[1.08] tracking-normal",
          center && "mx-auto",
          light ? "text-white" : "text-slate-950",
        )}
      >
        {title}
      </h2>
      {desc && (
        <p
          className={cx(
            "mt-4 max-w-[680px] text-sm font-medium leading-7 md:text-base",
            center && "mx-auto",
            light ? "text-white/72" : "text-slate-600",
          )}
        >
          {desc}
        </p>
      )}
    </motion.div>
  );
}

function ProductImage({ product, className = "" }: { product: RedragonProduct; className?: string }) {
  return (
    <Image
      src={product.image}
      alt={product.name}
      fill
      sizes="(min-width:1280px) 300px, (min-width:768px) 33vw, 50vw"
      className={cx("object-cover", className)}
    />
  );
}

function CategoryCard({
  icon: Icon,
  title,
  desc,
  href,
  index,
}: (typeof categories)[number] & { index: number }) {
  return (
    <motion.a
      href={href}
      variants={fadeUp}
      className="group relative flex min-h-[220px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_58px_rgba(15,23,42,0.07)] transition hover:-translate-y-1 hover:border-red-300"
    >
      <div className="absolute inset-x-0 top-0 h-1 bg-[linear-gradient(90deg,#ef4444,#facc15,#22d3ee,#a855f7)]" />
      <div className="flex items-start justify-between gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-950 text-white transition group-hover:bg-red-600">
          <Icon className="h-6 w-6" />
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-black uppercase text-slate-500">
          Nhóm {String(index + 1).padStart(2, "0")}
        </span>
      </div>
      <h3 className="mt-6 text-xl font-black leading-tight text-slate-950">{title}</h3>
      <p className="mt-3 line-clamp-3 text-sm font-medium leading-6 text-slate-600">{desc}</p>
      <span className="mt-auto flex items-center justify-between pt-6 text-sm font-black uppercase text-red-600">
        Xem sản phẩm
        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
      </span>
    </motion.a>
  );
}

function KeyboardSeries({ series }: { series: Series }) {
  const light = series.tone !== "mint";

  return (
    <section id={series.id} className="relative min-h-[620px] overflow-hidden bg-slate-950">
      <Image
        src={series.image}
        alt={`${series.name} Redragon keyboard background`}
        fill
        sizes="100vw"
        className="object-cover"
      />
      <div
        className={cx(
          "absolute inset-0",
          series.tone === "mint" &&
            "bg-[linear-gradient(90deg,rgba(224,240,232,0.96)_0%,rgba(224,240,232,0.78)_42%,rgba(224,240,232,0.18)_78%,rgba(224,240,232,0.04)_100%)]",
          series.tone === "graffiti" &&
            "bg-[linear-gradient(90deg,rgba(3,7,18,0.94)_0%,rgba(15,23,42,0.68)_38%,rgba(15,23,42,0.14)_78%,rgba(3,7,18,0.04)_100%)]",
          series.tone === "red" &&
            "bg-[linear-gradient(90deg,rgba(3,7,18,0.18)_0%,rgba(127,29,29,0.34)_40%,rgba(3,7,18,0.92)_100%)]",
        )}
      />
      <div className="absolute inset-0 opacity-[0.16] [background-image:linear-gradient(to_right,rgba(255,255,255,0.22)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.16)_1px,transparent_1px)] [background-size:76px_76px]" />

      <div
        className={cx(
          "relative mx-auto flex min-h-[620px] max-w-7xl px-4 py-16 md:px-6",
          series.align === "right" ? "justify-end" : "justify-start",
        )}
      >
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.22 }}
          className={cx("flex max-w-[560px] flex-col justify-center", light ? "text-white" : "text-emerald-950")}
        >
          <p className={cx("text-[11px] font-black uppercase tracking-[0.2em]", light ? "text-yellow-300" : "text-emerald-800")}>
            {series.eyebrow}
          </p>
          <h2 className="mt-4 text-[clamp(2.6rem,5.2vw,5rem)] font-black leading-none tracking-normal">
            {series.name}
          </h2>
          <p className="mt-5 max-w-[540px] text-[clamp(1.25rem,2.2vw,2rem)] font-black leading-[1.16]">
            {series.title}
          </p>
          <p className={cx("mt-4 max-w-[520px] text-sm font-medium leading-7 md:text-base", light ? "text-white/75" : "text-emerald-950/75")}>
            {series.desc}
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {series.specs.map((spec) => (
              <span
                key={spec}
                className={cx(
                  "inline-flex min-h-11 items-center rounded-md border px-4 text-sm font-black",
                  light
                    ? "border-white/20 bg-white/12 text-white backdrop-blur"
                    : "border-emerald-900/15 bg-white/58 text-emerald-950",
                )}
              >
                {spec}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function GearCollectionSection({ collection, reverse = false }: { collection: GearCollection; reverse?: boolean }) {
  const Icon = collection.icon;
  const light = collection.tone !== "light";

  return (
    <section id={collection.id} className={cx("relative overflow-hidden px-4 py-16 md:px-6 md:py-20", collection.tone === "light" ? "bg-white" : "bg-slate-950")}>
      <div className="absolute inset-0">
        <Image
          src={collection.image}
          alt={`${collection.title} Redragon background`}
          fill
          sizes="100vw"
          className="object-cover opacity-25"
        />
        <div
          className={cx(
            "absolute inset-0",
            collection.tone === "red" && "bg-[linear-gradient(120deg,rgba(2,6,23,0.94)_0%,rgba(127,29,29,0.82)_46%,rgba(2,6,23,0.88)_100%)]",
            collection.tone === "slate" && "bg-[linear-gradient(120deg,rgba(2,6,23,0.96)_0%,rgba(30,41,59,0.9)_48%,rgba(15,23,42,0.9)_100%)]",
            collection.tone === "light" && "bg-[linear-gradient(120deg,rgba(255,255,255,0.96)_0%,rgba(248,250,252,0.9)_48%,rgba(241,245,249,0.92)_100%)]",
          )}
        />
      </div>

      <div className={cx("relative mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-center", reverse && "lg:grid-cols-[1.18fr_0.82fr]")}>
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.18 }}
          className={cx(reverse && "lg:order-2")}
        >
          <div className={cx("mb-5 flex h-14 w-14 items-center justify-center rounded-2xl", light ? "bg-white/12 text-cyan-200" : "bg-slate-950 text-white")}>
            <Icon className="h-7 w-7" />
          </div>
          <Heading
            eyebrow={collection.eyebrow}
            title={collection.title}
            desc={collection.desc}
            light={light}
          />
          <div className="mt-7 flex flex-wrap gap-2">
            {collection.specs.map((spec) => (
              <span
                key={spec}
                className={cx(
                  "rounded-full border px-4 py-2 text-sm font-black",
                  light ? "border-white/16 bg-white/10 text-white" : "border-slate-200 bg-white text-slate-700",
                )}
              >
                {spec}
              </span>
            ))}
          </div>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
          className={cx("grid gap-4 sm:grid-cols-2", reverse && "lg:order-1")}
        >
          {collection.products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function PromoProduct({ product }: { product: RedragonProduct }) {
  return (
    <div className="relative min-h-[320px] overflow-hidden rounded-3xl border border-white/10 bg-slate-950 text-white shadow-[0_28px_90px_rgba(15,23,42,0.18)]">
      <ProductImage product={product} />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,7,18,0.92)_0%,rgba(15,23,42,0.66)_48%,rgba(15,23,42,0.14)_100%)]" />
      <div className="relative flex min-h-[320px] max-w-[520px] flex-col justify-end p-7 md:p-8">
        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-cyan-200">{product.type}</p>
        <h3 className="mt-3 text-[clamp(1.5rem,3vw,2rem)] font-black leading-tight">{product.name}</h3>
        <div className="mt-5 flex flex-wrap gap-2">
          {product.specs.map((spec) => (
            <span key={spec} className="rounded-full border border-white/15 bg-white/12 px-3 py-1.5 text-xs font-black">
              {spec}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProductCard({ product }: { product: RedragonProduct }) {
  const discount = Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100);
  const { formatCurrency } = useLocalization();

  return (
    <motion.article
      variants={fadeUp}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_10px_34px_rgba(15,23,42,0.07)] transition hover:-translate-y-1 hover:border-red-300 hover:shadow-[0_24px_70px_rgba(15,23,42,0.13)]"
    >
      <Link href={`/san-pham?search=${product.id}`} className="flex flex-1 flex-col">
        <div className="relative aspect-[1.08] overflow-hidden bg-slate-100">
          <ProductImage product={product} className="transition duration-500 group-hover:scale-105" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,23,42,0)_44%,rgba(15,23,42,0.58)_100%)]" />
          <span className="absolute left-3 top-3 rounded-full bg-red-600 px-3 py-1.5 text-[11px] font-black text-white">
            -{discount}%
          </span>
          <span className="absolute bottom-3 left-3 rounded-full bg-white/92 px-3 py-1.5 text-[11px] font-black text-slate-950">
            {product.badge}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[11px] font-black uppercase tracking-[0.14em] text-red-600">REDRAGON</p>
            <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-black text-slate-500">
              Chính hãng
            </span>
          </div>
          <h3 className="line-clamp-2 min-h-[44px] text-sm font-black leading-5 text-slate-950">{product.name}</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {product.specs.slice(0, 3).map((spec) => (
              <span key={spec} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                {spec}
              </span>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-x-2 gap-y-1">
            <p className="text-lg font-black text-red-600">{formatCurrency(product.price)}</p>
            <p className="pb-0.5 text-xs font-semibold text-slate-400 line-through">{formatCurrency(product.oldPrice)}</p>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 text-[12px] font-bold text-slate-600">
            <span className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-red-600 text-red-600" />
              {product.rating}
            </span>
            <span>Đã bán {product.sold}</span>
          </div>
        </div>
      </Link>
      <button
        type="button"
        className="mx-4 mb-4 flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-950 text-sm font-black text-white transition hover:bg-red-600"
      >
        <ShoppingCart className="h-4 w-4" />
        Thêm vào giỏ
      </button>
    </motion.article>
  );
}

export default function RedragonLandingPage() {
  const { products: realProducts } = useBrandLandingProducts(["REDRAGON", "Redragon"], 72);
  const products = realProducts.map(toRedragonProduct);
  const dynamicGearCollections = getDynamicGearCollections(products);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#f5f7fb] text-slate-950">
        <section className="relative min-h-[720px] overflow-hidden bg-slate-950">
          <Image
            src="/images/landing/redragon/graffiti-keyboard.webp"
            alt="Redragon mechanical keyboard graffiti landing background"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(2,6,23,0.94)_0%,rgba(15,23,42,0.76)_38%,rgba(15,23,42,0.18)_76%,rgba(2,6,23,0.06)_100%)]" />
          <div className="absolute inset-0 opacity-[0.14] [background-image:linear-gradient(to_right,rgba(255,255,255,0.2)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.16)_1px,transparent_1px)] [background-size:84px_84px]" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#f5f7fb] to-transparent" />

          <div className="relative mx-auto flex min-h-[720px] max-w-7xl flex-col justify-center px-4 py-24 md:px-6">
            <motion.div variants={fadeUp} initial="hidden" animate="visible" className="max-w-[620px]">
              <p className="text-[11px] font-black uppercase tracking-[0.24em] text-yellow-300">
                Chuyên trang thương hiệu REDRAGON
              </p>
              <h1 className="mt-5 text-[clamp(3.4rem,7vw,7rem)] font-black leading-none tracking-normal text-white">
                REDRAGON
              </h1>
              <p className="mt-5 max-w-[560px] text-sm font-semibold leading-7 text-white/82 md:text-base">
                Trang landing tập trung vào gaming gear Redragon: bàn phím cơ RGB, layout compact, kết nối tri-mode và setup nhiều màu.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {heroFeatures.map((item) => {
                  const Icon = item.icon;
                  return (
                    <span
                      key={item.label}
                      className="inline-flex min-h-11 items-center gap-2 rounded-md border border-white/18 bg-white/12 px-4 text-sm font-black text-white shadow-lg shadow-black/20 backdrop-blur"
                    >
                      <Icon className="h-4 w-4 text-yellow-300" />
                      {item.label}
                    </span>
                  );
                })}
              </div>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <a
                  href="#series"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-red-600 px-6 text-sm font-black uppercase text-white shadow-xl shadow-red-950/30 transition hover:bg-red-500"
                >
                  Xem dòng phím
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#catalog"
                  className="inline-flex h-12 items-center justify-center rounded-md border border-white/30 bg-white/10 px-6 text-sm font-black uppercase text-white backdrop-blur transition hover:bg-white/18"
                >
                  Xem sản phẩm
                </a>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="relative -mt-12">
          <div className="mx-auto grid max-w-7xl gap-3 px-4 md:grid-cols-4 md:px-6">
            {quickStats.map(([value, label]) => (
              <div key={value} className="rounded-2xl border border-white/80 bg-white/95 p-5 shadow-[0_16px_45px_rgba(15,23,42,0.08)] backdrop-blur">
                <p className="text-2xl font-black text-slate-950">{value}</p>
                <p className="mt-1 text-xs font-bold uppercase leading-5 text-slate-500">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="px-4 py-18 md:px-6 md:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-10 lg:grid-cols-[0.78fr_1.22fr] lg:items-end">
              <Heading
                eyebrow="Redragon ecosystem"
                title="Chọn nhanh gear theo nhu cầu setup."
                desc="Bố cục giữ nhịp landing Unitek: hero lớn, danh mục nhanh, banner sản phẩm, catalog và CTA. Nội dung được rút gọn để khách đọc nhanh hơn."
              />

              <motion.div
                variants={stagger}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.18 }}
                className="grid gap-4 sm:grid-cols-2"
              >
                {categories.map((item, index) => (
                  <CategoryCard key={item.title} {...item} index={index} />
                ))}
              </motion.div>
            </div>
          </div>
        </section>

        <section id="series" className="space-y-4 pb-6 md:space-y-6">
          {redragonSeries.map((series) => (
            <KeyboardSeries key={series.id} series={series} />
          ))}
        </section>

        {dynamicGearCollections.length > 0 ? (
        <section className="space-y-4 pb-6 md:space-y-6">
          {dynamicGearCollections.map((collection, index) => (
            <GearCollectionSection
              key={collection.id}
              collection={collection}
              reverse={index % 2 === 1}
            />
          ))}
        </section>
        ) : null}

        {products.length > 0 ? (
        <section id="catalog" className="px-4 py-20 md:px-6 md:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="mb-9 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <Heading
                eyebrow="Danh mục REDRAGON"
                title="Bộ sưu tập cho góc máy gaming nhiều màu."
                desc="Nhóm sản phẩm theo bàn phím cơ, combo setup và phụ kiện RGB để khách chọn nhanh theo nhu cầu."
              />
              <Link
                href="/san-pham?brand=redragon"
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-slate-950 px-6 text-sm font-black uppercase text-white transition hover:bg-red-600"
              >
                Xem tất cả
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
              <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_12px_38px_rgba(15,23,42,0.06)] lg:sticky lg:top-24 lg:self-start">
                <div className="flex items-center gap-2 text-sm font-black uppercase text-slate-950">
                  <SlidersHorizontal className="h-4 w-4 text-red-600" />
                  Bộ lọc nhanh
                </div>
                <div className="mt-5 space-y-3">
                  {[
                    [Keyboard, "Bàn phím cơ"],
                    [Wifi, "Tri-mode"],
                    [Bluetooth, "Bluetooth"],
                    [Usb, "USB-C wired"],
                    [Cpu, "Hot-swap"],
                    [BadgePercent, "Đang ưu đãi"],
                  ].map(([Icon, label]) => {
                    const FilterIcon = Icon as typeof Keyboard;
                    return (
                      <label key={label as string} className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-700">
                        <input type="checkbox" className="h-4 w-4 accent-red-600" defaultChecked={label === "Bàn phím cơ"} />
                        <FilterIcon className="h-4 w-4 text-red-600" />
                        {label as string}
                      </label>
                    );
                  })}
                </div>
                <div className="mt-5 rounded-xl bg-slate-950 p-4 text-white">
                  <p className="text-[11px] font-black uppercase tracking-[0.16em] text-cyan-200">Gợi ý</p>
                  <p className="mt-2 text-sm font-semibold leading-6 text-white/78">
                    K686 PRO hợp nhu cầu gọn đủ cụm số. K708GF hợp khách thích RGB, knob và màn hình.
                  </p>
                </div>
              </aside>

              <div className="space-y-6">
                <PromoProduct product={products[0]} />
                <motion.div
                  variants={stagger}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.12 }}
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
                >
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </motion.div>
              </div>
            </div>
          </div>
        </section>
        ) : null}

        <section className="bg-slate-950 px-4 py-16 text-white md:px-6 md:py-20">
          <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.24em] text-cyan-200">
                Build your Redragon setup
              </p>
              <h2 className="mt-4 max-w-[780px] text-[clamp(2rem,4vw,4rem)] font-black leading-[1.08] tracking-normal">
                Tư vấn combo Redragon theo ngân sách.
              </h2>
              <p className="mt-5 max-w-[620px] text-sm font-medium leading-7 text-white/70 md:text-base">
                Phù hợp phòng máy, góc học tập, streamer và người dùng muốn setup nhiều màu nhưng vẫn cần bảo hành rõ ràng.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="tel:0945123456" className="inline-flex h-12 items-center justify-center rounded-md bg-red-600 px-7 text-sm font-black uppercase text-white transition hover:bg-red-500">
                  Gọi tư vấn
                </a>
                <a href="mailto:support@kingcommerce.com" className="inline-flex h-12 items-center justify-center rounded-md border border-white/25 px-7 text-sm font-black uppercase text-white transition hover:bg-white/10">
                  Email liên hệ
                </a>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {[
                [ShieldCheck, "Chính hãng", "Nguồn hàng rõ, thông số dễ kiểm tra."],
                [Truck, "Giao nhanh", "Hỗ trợ đơn lẻ và đơn setup số lượng."],
                [Gauge, "Đúng nhu cầu", "Tư vấn layout, switch và kết nối."],
                [CheckCircle2, "Bảo hành rõ", "Quy trình đổi trả minh bạch."],
              ].map(([Icon, title, desc]) => {
                const TrustIcon = Icon as typeof ShieldCheck;
                return (
                  <article key={title as string} className="rounded-2xl border border-white/10 bg-white/8 p-5 backdrop-blur">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-600 text-white">
                      <TrustIcon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-lg font-black">{title as string}</h3>
                    <p className="mt-2 text-sm font-medium leading-6 text-white/68">{desc as string}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
