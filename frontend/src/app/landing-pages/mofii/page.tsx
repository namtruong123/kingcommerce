"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bluetooth,
  ChevronRight,
  CircleDot,
  Heart,
  Keyboard,
  Layers3,
  Mouse,
  PackageCheck,
  Palette,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { Footer, Navbar } from "@/components/layout";
import { ProductCard } from "@/components/ecommerce";
import { brandConfigs } from "@/app/landing-pages/shared/brand-data";
import { useBrandLandingProducts, type LandingProduct } from "@/app/landing-pages/shared/useBrandLandingProducts";

type Product = LandingProduct;
type Accent = "rose" | "mint" | "sky" | "butter" | "lavender" | "coral";

const accentClasses: Record<Accent, string> = {
  rose: "border-[#f4c4d0] bg-[#fff0f4] text-[#a83d61]",
  mint: "border-[#b9e8db] bg-[#effcf7] text-[#126c65]",
  sky: "border-[#c7e6f7] bg-[#f1faff] text-[#276c98]",
  butter: "border-[#f1dc99] bg-[#fff7db] text-[#90610c]",
  lavender: "border-[#dfd0f4] bg-[#f7f1ff] text-[#7450a3]",
  coral: "border-[#facdb9] bg-[#fff1ea] text-[#b45c35]",
};

const officialCategories: Array<{
  title: string;
  subtitle: string;
  note: string;
  accent: Accent;
}> = [
  {
    title: "Bộ bàn phím & chuột",
    subtitle: "Keyboard and mouse set",
    note: "Nhóm combo nổi bật để phối bàn làm việc đồng màu.",
    accent: "rose",
  },
  {
    title: "Bàn phím cơ",
    subtitle: "Mechanical keyboard",
    note: "Dành cho người thích cảm giác gõ rõ và thiết kế cá tính.",
    accent: "lavender",
  },
  {
    title: "Bàn phím Bluetooth",
    subtitle: "Bluetooth keyboard",
    note: "Gọn cho laptop, tablet và nhiều ngữ cảnh di động.",
    accent: "sky",
  },
  {
    title: "Chuột không dây",
    subtitle: "Wireless mouse",
    note: "Form nhỏ, màu vui và hợp setup văn phòng.",
    accent: "mint",
  },
  {
    title: "Bàn phím số",
    subtitle: "Numeric keypad",
    note: "Bổ sung nhập số cho bàn làm việc tối giản.",
    accent: "butter",
  },
  {
    title: "AI products",
    subtitle: "Smart extensions",
    note: "Nhóm sản phẩm thông minh theo hướng mở rộng của MOFII.",
    accent: "coral",
  },
];

const projectCategories: Array<{
  id: string;
  title: string;
  description: string;
  count: string;
  accent: Accent;
  icon: ReactNode;
}> = [
  {
    id: "ban-phim",
    title: "Bàn phím MOFII",
    description: "Sweet fullsize, Candy compact và dòng keycap tròn retro.",
    count: "3 mẫu nổi bật",
    accent: "rose",
    icon: <Keyboard className="h-5 w-5" />,
  },
  {
    id: "chuot",
    title: "Chuột MOFII",
    description: "Chuột pastel silent và M3 mini dùng cùng laptop.",
    count: "2 lựa chọn",
    accent: "mint",
    icon: <Mouse className="h-5 w-5" />,
  },
  {
    id: "combo",
    title: "Combo đồng bộ",
    description: "Bộ bàn phím chuột wireless cho setup nhanh.",
    count: "Combo dễ chọn",
    accent: "sky",
    icon: <Layers3 className="h-5 w-5" />,
  },
  {
    id: "deskmat",
    title: "Deskmat pastel",
    description: "Lót chuột giúp bảng màu MOFII liền mạch hơn.",
    count: "Hoàn thiện bàn",
    accent: "butter",
    icon: <Palette className="h-5 w-5" />,
  },
];

const brandFacts = [
  {
    value: "2010",
    label: "Nền tảng công ty",
    description: "MOFII đi lên từ mảng công nghệ và thiết bị thông minh.",
    accent: "rose" as Accent,
  },
  {
    value: "2011",
    label: "Ra mắt thương hiệu",
    description: "Bắt đầu chiến lược thị trường toàn cầu cho MOFII.",
    accent: "sky" as Accent,
  },
  {
    value: "CANDY",
    label: "Dòng phối màu",
    description: "Cùng với SWEET và ZERO tạo nhận diện nhiều sắc độ.",
    accent: "mint" as Accent,
  },
  {
    value: "Colorful",
    label: "Tinh thần sản phẩm",
    description: "Style, màu sắc và tính tiện dụng đi cùng nhau.",
    accent: "butter" as Accent,
  },
];

const productGroupMeta: Array<{
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  accent: Accent;
  matcher: RegExp;
}> = [
  {
    id: "ban-phim",
    eyebrow: "Keyboard",
    title: "Bàn phím có cá tính nhưng vẫn dễ dùng mỗi ngày.",
    description:
      "MOFII giữ điểm nhận diện ở keycap tròn, phối màu sáng và các form hợp cả bàn học lẫn bàn làm việc.",
    accent: "rose",
    matcher: /ban phim|keyboard|keycap|phim/i,
  },
  {
    id: "chuot",
    eyebrow: "Mouse",
    title: "Chuột gọn tay cho bàn làm việc muốn nhẹ tiếng hơn.",
    description:
      "Các mẫu chuột MOFII trong catalog hiện tại tập trung vào không dây, silent và tính di động.",
    accent: "mint",
    matcher: /chuot|mouse/i,
  },
  {
    id: "combo",
    eyebrow: "Set",
    title: "Combo và deskmat làm bảng màu setup liền nhau.",
    description:
      "Chọn bộ đồng màu nếu cần mua nhanh cho quà tặng, góc học tập hoặc bàn văn phòng cá nhân.",
    accent: "sky",
    matcher: /combo|deskmat|lot chuot|set/i,
  },
];

const normalizeProductName = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function getProductGroups(products: Product[]) {
  return productGroupMeta
    .map((group) => ({
      ...group,
      products: products.filter((product) => group.matcher.test(normalizeProductName(product.name))),
    }))
    .filter((group) => group.products.length > 0);
}

const setupNotes = [
  {
    title: "Góc học tập",
    description: "Ưu tiên Candy compact, chuột mini và màu sáng để bàn không nặng mắt.",
    accent: "rose" as Accent,
  },
  {
    title: "Văn phòng cá nhân",
    description: "Sweet fullsize hợp nhu cầu gõ nhiều và cần layout quen thuộc.",
    accent: "mint" as Accent,
  },
  {
    title: "Bàn laptop di động",
    description: "Chuột M3 và keyboard Bluetooth là hướng gọn hơn khi thay đổi vị trí làm việc.",
    accent: "sky" as Accent,
  },
  {
    title: "Quà tặng setup",
    description: "Combo pastel dễ gây thiện cảm vì vừa dùng được vừa có màu sắc riêng.",
    accent: "butter" as Accent,
  },
];

const colorRecipes = [
  {
    name: "Rose + Mint",
    note: "Nữ tính vừa phải, có một màu mát để cân bằng.",
    swatches: ["#f58ead", "#9bdcc9", "#fff4e7"],
  },
  {
    name: "Sky + Butter",
    note: "Sáng, vui và hợp góc học tập nhiều ánh sáng.",
    swatches: ["#9fd6f2", "#f4d57e", "#fffaf4"],
  },
  {
    name: "Lavender + Coral",
    note: "Có điểm nhấn hơn nhưng vẫn giữ cảm giác mềm.",
    swatches: ["#d5c2f0", "#f6a27f", "#f9f2fb"],
  },
];

const faqItems = [
  {
    question: "MOFII hợp với nhóm người dùng nào?",
    answer:
      "Phù hợp người cần phụ kiện nhập liệu cho học tập, văn phòng, góc sáng tạo và những setup muốn có màu sắc rõ hơn.",
  },
  {
    question: "Nên chọn bàn phím riêng hay combo?",
    answer:
      "Chọn bàn phím riêng khi bạn đã có chuột phù hợp. Chọn combo khi cần bộ đồng màu, triển khai nhanh hoặc làm quà tặng.",
  },
  {
    question: "Danh mục MOFII trong project hiện có gì?",
    answer:
      "Trang này đang gom các mẫu bàn phím, chuột, combo và deskmat MOFII đã có trong catalog Huy Phát.",
  },
];

export default function MofiiLandingPage() {
  const brand = brandConfigs.mofii;
  const { products } = useBrandLandingProducts(["MOFII", "mofii"], 48);

  return (
    <>
      <Navbar />

      <main className="overflow-hidden bg-[#fffaf7] text-slate-950">
        <Hero brandAbout={brand.about} products={products.slice(0, 3)} />
        <CategoryRail />
        <BrandStory />
        <OfficialCategorySection />
        <ProjectCategorySection />
        {products.length > 0 ? <ProductCollections products={products} /> : null}
        {products.length > 0 ? <AllProducts products={products} /> : null}
        <ColorGuide />
        <SetupGuide />
        <FaqSection />
        <FinalCta brandName={brand.name} />
      </main>

      <Footer />
    </>
  );
}

function Hero({ brandAbout, products }: { brandAbout: string; products: Product[] }) {
  return (
    <section className="relative overflow-hidden border-b border-[#f0d9dc]">
      <Image
        src="https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1800&q=85"
        alt="Bàn phím và phụ kiện cho góc làm việc MOFII"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,250,247,0.99)_0%,rgba(255,250,247,0.94)_42%,rgba(255,250,247,0.5)_74%,rgba(255,250,247,0.22)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-[linear-gradient(180deg,rgba(255,250,247,0),#fffaf7)]" />

      <div className="relative z-10 mx-auto grid min-h-[680px] max-w-7xl items-center gap-9 px-4 pb-24 pt-12 md:px-6 lg:grid-cols-[0.92fr_1.08fr] lg:pb-28">
        <div className="max-w-2xl">
          <Tag>Chuyên trang thương hiệu MOFII</Tag>

          <h1 className="mofii-display mt-6 max-w-3xl text-[clamp(2.25rem,4.5vw,4.6rem)] font-semibold leading-[1.12] text-slate-950 [text-wrap:balance]">
            Bàn phím, chuột và combo MOFII cho góc bàn nhiều màu sắc hơn.
          </h1>

          <p className="mt-5 max-w-xl text-sm font-medium leading-7 text-slate-700 md:text-base md:leading-8">
            {brandAbout}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#san-pham"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#d84e7d] px-6 text-sm font-bold text-white shadow-[0_16px_36px_rgba(216,78,125,0.24)] transition hover:bg-[#c4406f]"
            >
              Xem sản phẩm MOFII
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#danh-muc"
              className="inline-flex h-12 items-center gap-2 rounded-full border border-white/90 bg-white/85 px-6 text-sm font-bold text-slate-800 shadow-sm backdrop-blur transition hover:bg-white"
            >
              Xem danh mục
              <ChevronRight className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-xs font-semibold text-slate-700 md:text-sm">
            <HeroStamp icon={<BadgeCheck className="h-4 w-4 text-[#14756a]" />} label="Stylish" />
            <HeroStamp icon={<Palette className="h-4 w-4 text-[#d84e7d]" />} label="Colorful" />
            <HeroStamp icon={<Bluetooth className="h-4 w-4 text-[#3778a6]" />} label="Wireless setup" />
          </div>
        </div>

        {products.length > 0 ? (
        <div className="hidden self-end pb-4 lg:grid lg:grid-cols-[1.08fr_0.92fr] lg:items-end lg:gap-4">
          <HeroProduct product={products[0]} featured />
          <div className="grid gap-4">
            {products.slice(1).map((product) => (
              <HeroProduct key={product.id} product={product} />
            ))}
          </div>
        </div>
        ) : null}
      </div>
    </section>
  );
}

function HeroProduct({ product, featured = false }: { product: Product; featured?: boolean }) {
  return (
    <Link
      href={`/san-pham/${product.slug}`}
      className={`group relative flex flex-col overflow-hidden border border-white/90 bg-white/88 shadow-[0_18px_56px_rgba(72,44,64,0.13)] backdrop-blur ${
        featured ? "min-h-[390px] rounded-[30px]" : "min-h-[184px] rounded-[24px]"
      }`}
    >
      <div className="relative z-10 flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#fff1cf] px-3 py-1 text-[11px] font-bold text-[#8b5b08]">
            {product.badge ?? "MOFII"}
          </span>
          <ArrowRight className="h-4 w-4 text-[#d84e7d] transition group-hover:translate-x-1" />
        </div>

        <div className={`${featured ? "mt-7 h-52" : "mt-3 h-20"} relative`}>
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes={featured ? "420px" : "240px"}
            className="object-contain transition duration-500 group-hover:scale-105"
          />
        </div>

        <div className="mt-auto pt-4">
          <p className="text-[11px] font-bold uppercase text-[#d84e7d]">{product.brand}</p>
          <h2 className={`${featured ? "text-lg" : "text-sm"} mt-1 line-clamp-2 font-semibold leading-6`}>
            {product.name}
          </h2>
        </div>
      </div>
    </Link>
  );
}

function CategoryRail() {
  return (
    <section className="relative z-20 -mt-12 px-4 md:px-6">
      <div className="mx-auto grid max-w-7xl gap-3 md:grid-cols-4">
        {projectCategories.map((category) => (
          <a
            key={category.id}
            href={`#${category.id}`}
            className="group flex min-h-32 items-start gap-3 rounded-[24px] border border-white bg-white/96 p-4 shadow-[0_15px_42px_rgba(72,44,64,0.09)] transition hover:-translate-y-1 hover:border-[#efb4c6]"
          >
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${accentClasses[category.accent]}`}>
              {category.icon}
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-950">{category.title}</span>
              <span className="mt-1 block text-xs font-medium leading-5 text-slate-600">{category.description}</span>
              <span className="mt-2 inline-block text-[11px] font-bold text-[#d84e7d]">{category.count}</span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

function BrandStory() {
  return (
    <section className="px-4 py-18 md:px-6 md:py-22">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.88fr_1.12fr]">
        <div>
          <SectionTitle
            eyebrow="Thông tin MOFII"
            title="Một thương hiệu phụ kiện theo đuổi công nghệ và bảng màu riêng."
            description="MOFII giới thiệu các dòng sản phẩm nhập liệu có tính nhận diện cao. Cách tiếp cận đó hợp với người dùng muốn thiết bị làm việc không chỉ tiện mà còn có chất riêng trên bàn."
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {brandFacts.map((fact) => (
            <article key={fact.label} className={`rounded-[26px] border p-5 ${accentClasses[fact.accent]}`}>
              <p className="mofii-display text-2xl font-semibold">{fact.value}</p>
              <h3 className="mt-2 text-sm font-bold text-slate-950">{fact.label}</h3>
              <p className="mt-2 text-sm font-medium leading-6 text-slate-600">{fact.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function OfficialCategorySection() {
  return (
    <section id="danh-muc" className="scroll-mt-24 bg-white px-4 py-18 md:px-6 md:py-22">
      <div className="mx-auto max-w-7xl">
        <SectionTitle
          eyebrow="Danh mục chính thức"
          title="Các nhóm sản phẩm MOFII được giới thiệu trên website hãng."
          description="Trang Huy Phát hiện tập trung vào các mẫu MOFII đang có trong catalog, còn khung danh mục dưới đây giúp nhìn đủ bức tranh sản phẩm của thương hiệu."
        />

        <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {officialCategories.map((category) => (
            <article key={category.title} className={`rounded-[26px] border p-5 ${accentClasses[category.accent]}`}>
              <p className="text-[11px] font-bold uppercase text-current/80">{category.subtitle}</p>
              <h3 className="mofii-display mt-3 text-xl font-semibold leading-7 text-slate-950">
                {category.title}
              </h3>
              <p className="mt-3 text-sm font-medium leading-6 text-slate-600">{category.note}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProjectCategorySection() {
  return (
    <section className="px-4 py-18 md:px-6 md:py-22">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-7 lg:grid-cols-[0.82fr_1.18fr]">
          <SectionTitle
            eyebrow="Danh mục đang bán"
            title="MOFII trong project được gom theo luồng mua thực tế."
            description="Từ sản phẩm riêng tới combo, người dùng có thể đi thẳng vào đúng nhóm đang quan tâm trước khi xem grid đầy đủ."
          />

          <div className="grid gap-3 sm:grid-cols-2">
            {projectCategories.map((category) => (
              <a
                key={category.id}
                href={`#${category.id}`}
                className={`group rounded-[26px] border p-5 transition hover:-translate-y-1 ${accentClasses[category.accent]}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/85 text-slate-950 shadow-sm">
                    {category.icon}
                  </span>
                  <ChevronRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </div>
                <h3 className="mt-5 text-base font-semibold text-slate-950">{category.title}</h3>
                <p className="mt-2 text-sm font-medium leading-6 text-slate-600">{category.description}</p>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ProductCollections({ products }: { products: Product[] }) {
  const productGroups = getProductGroups(products);

  return (
    <section className="bg-white px-4 py-18 md:px-6 md:py-22">
      <div className="mx-auto max-w-7xl">
        <SectionTitle
          eyebrow="Bộ sưu tập MOFII"
          title="Chi tiết theo bàn phím, chuột, combo và deskmat."
          description="Mỗi nhóm giữ đủ thông tin để chọn theo cách dùng, sau đó mở sang trang sản phẩm nếu cần xem thông số sâu hơn."
        />

        <div className="mt-9 space-y-12">
          {productGroups.map((group) => (
            <section key={group.id} id={group.id} className="scroll-mt-24">
              <div className="mb-5 grid gap-4 lg:grid-cols-[0.78fr_1.22fr] lg:items-end">
                <div>
                  <span className={`inline-flex rounded-full border px-4 py-2 text-xs font-bold ${accentClasses[group.accent]}`}>
                    {group.eyebrow}
                  </span>
                  <h3 className="mofii-display mt-4 max-w-xl text-2xl font-semibold leading-9 text-slate-950 md:text-3xl">
                    {group.title}
                  </h3>
                </div>
                <p className="max-w-3xl text-sm font-medium leading-7 text-slate-600 md:text-base">
                  {group.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3">
                {group.products.map((product) => (
                  <ProductCard key={product.id} {...product} />
                ))}
              </div>
            </section>
          ))}
          <div id="deskmat" className="scroll-mt-24" />
        </div>
      </div>
    </section>
  );
}

function AllProducts({ products }: { products: Product[] }) {
  return (
    <section id="san-pham" className="scroll-mt-24 px-4 py-18 md:px-6 md:py-22">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-6 lg:grid-cols-[0.84fr_1.16fr] lg:items-end">
          <SectionTitle
            eyebrow="Sản phẩm nổi bật"
            title="Catalog MOFII trong một lượt xem."
            description=""
          />
          <p className="max-w-2xl text-sm font-medium leading-7 text-slate-600 md:text-base">
            Grid này gom mẫu fullsize, compact, retro, mouse silent, combo wireless và deskmat.
            Các slug sản phẩm nối thẳng vào catalog hiện tại của Huy Phát.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} {...product} />
          ))}
        </div>
      </div>
    </section>
  );
}

function ColorGuide() {
  return (
    <section className="bg-[#17212d] px-4 py-18 text-white md:px-6 md:py-22">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.86fr_1.14fr]">
        <div>
          <p className="text-xs font-bold uppercase text-[#f4d57e]">Bảng màu MOFII</p>
          <h2 className="mofii-display mt-4 text-[clamp(1.9rem,3.2vw,3rem)] font-semibold leading-[1.2] [text-wrap:balance]">
            Nhiều màu hơn, nhưng vẫn có nhịp để bàn làm việc nhìn gọn.
          </h2>
          <p className="mt-4 max-w-xl text-sm font-medium leading-7 text-slate-300 md:text-base">
            Kết hợp tông ngọt, tông mát và nền sáng giúp phụ kiện MOFII giữ chất vui mắt
            mà không lấn át laptop, màn hình hay tài liệu trên bàn.
          </p>
        </div>

        <div className="grid gap-3">
          {colorRecipes.map((recipe) => (
            <article key={recipe.name} className="grid gap-4 border-b border-white/12 py-4 sm:grid-cols-[auto_1fr] sm:items-center">
              <div className="flex gap-2">
                {recipe.swatches.map((swatch) => (
                  <span
                    key={swatch}
                    className="h-12 w-12 rounded-full border border-white/20"
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>
              <div>
                <h3 className="text-base font-semibold">{recipe.name}</h3>
                <p className="mt-1 text-sm font-medium leading-6 text-slate-300">{recipe.note}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function SetupGuide() {
  return (
    <section className="px-4 py-18 md:px-6 md:py-22">
      <div className="mx-auto max-w-7xl">
        <SectionTitle
          eyebrow="Gợi ý chọn nhanh"
          title="Chọn MOFII theo bàn đang dùng."
          description="Bốn kịch bản nhỏ để người mua đi từ nhu cầu tới sản phẩm nhanh hơn."
        />

        <div className="mt-8 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {setupNotes.map((note, index) => (
            <article key={note.title} className={`rounded-[26px] border p-5 ${accentClasses[note.accent]}`}>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-xs font-bold text-slate-950">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <CircleDot className="h-4 w-4" />
              </div>
              <h3 className="mt-5 text-base font-semibold text-slate-950">{note.title}</h3>
              <p className="mt-2 text-sm font-medium leading-6 text-slate-600">{note.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function FaqSection() {
  return (
    <section className="bg-white px-4 py-18 md:px-6 md:py-22">
      <div className="mx-auto grid max-w-7xl gap-7 lg:grid-cols-[0.76fr_1.24fr]">
        <SectionTitle
          eyebrow="FAQ"
          title="Thông tin cần biết trước khi chọn."
          description="Giữ phần hỏi đáp ngắn để trang có thêm ngữ cảnh mà không biến thành tài liệu kỹ thuật."
        />

        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {faqItems.map((item) => (
            <article key={item.question} className="py-5">
              <h3 className="text-base font-semibold text-slate-950">{item.question}</h3>
              <p className="mt-2 text-sm font-medium leading-7 text-slate-600">{item.answer}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta({ brandName }: { brandName: string }) {
  return (
    <section className="px-4 py-18 md:px-6 md:py-22">
      <div className="mx-auto grid max-w-7xl items-center gap-6 border-y border-[#f0d9dc] py-10 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="text-xs font-bold uppercase text-[#d84e7d]">{brandName} tại Huy Phát</p>
          <h2 className="mofii-display mt-3 max-w-4xl text-[clamp(1.9rem,3.2vw,3rem)] font-semibold leading-[1.2] [text-wrap:balance]">
            Chọn phụ kiện MOFII vừa hợp nhu cầu, vừa hợp màu bàn làm việc.
          </h2>
        </div>

        <Link
          href="/san-pham?brand=mofii"
          className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-slate-950 px-7 text-sm font-bold text-white transition hover:bg-[#d84e7d]"
        >
          Xem catalog MOFII
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

function SectionTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="max-w-3xl">
      <Tag>{eyebrow}</Tag>
      <h2 className="mofii-display mt-4 text-[clamp(1.85rem,3.1vw,3rem)] font-semibold leading-[1.22] text-slate-950 [text-wrap:balance]">
        {title}
      </h2>
      {description ? (
        <p className="mt-4 max-w-2xl text-sm font-medium leading-7 text-slate-600 md:text-base">
          {description}
        </p>
      ) : null}
    </div>
  );
}

function HeroStamp({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/78 px-3 py-2 backdrop-blur">
      {icon}
      {label}
    </span>
  );
}

function Tag({ children }: { children: ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2 rounded-full border border-[#f6c6d3] bg-[#fff0f4] px-4 py-2 text-[11px] font-bold uppercase text-[#b33d63]">
      <Sparkles className="h-3.5 w-3.5" />
      {children}
    </p>
  );
}
