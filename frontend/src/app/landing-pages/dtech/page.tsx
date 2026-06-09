"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Cable,
  ChevronRight,
  Cpu,
  Database,
  MonitorUp,
  Network,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Usb,
  Zap,
} from "lucide-react";
import { Footer, Navbar } from "@/components/layout";
import { ProductCard } from "@/components/ecommerce";
import { brandConfigs } from "@/app/landing-pages/shared/brand-data";
import { useBrandLandingProducts, type LandingProduct } from "@/app/landing-pages/shared/useBrandLandingProducts";

type Product = LandingProduct;
type Tone = "cyan" | "lime" | "amber" | "steel";

const toneClasses: Record<Tone, string> = {
  cyan: "border-cyan-300/25 bg-cyan-300/10 text-cyan-100",
  lime: "border-lime-300/25 bg-lime-300/10 text-lime-100",
  amber: "border-amber-300/25 bg-amber-300/10 text-amber-100",
  steel: "border-white/14 bg-white/8 text-slate-100",
};

const officialCategories: Array<{
  name: string;
  subtitle: string;
  note: string;
  tone: Tone;
}> = [
  {
    name: "HDMI Fiber Cable",
    subtitle: "High bandwidth video",
    note: "Đường truyền hình ảnh cho khoảng cách dài, màn hình lớn và hệ thống trình chiếu.",
    tone: "cyan",
  },
  {
    name: "Industrial Serial Product",
    subtitle: "RS232 / RS422 / RS485",
    note: "Nhóm serial công nghiệp, converter, hub và gateway phục vụ thiết bị vận hành.",
    tone: "lime",
  },
  {
    name: "Splitter Series",
    subtitle: "Signal distribution",
    note: "Chia tín hiệu HDMI, VGA, AV hoặc DVI cho nhiều đầu ra hiển thị.",
    tone: "amber",
  },
  {
    name: "Converter Series",
    subtitle: "Format conversion",
    note: "Chuyển đổi video, USB và audio khi hệ thống có nhiều chuẩn cổng.",
    tone: "steel",
  },
  {
    name: "Extender Series",
    subtitle: "Long reach",
    note: "Kéo dài HDMI, VGA, USB và KVM cho phòng họp hoặc không gian kỹ thuật.",
    tone: "cyan",
  },
  {
    name: "USB / Type-C / Network",
    subtitle: "Endpoint expansion",
    note: "Cáp, hub, Type-C, network cable và PCI card cho trạm làm việc hiện đại.",
    tone: "lime",
  },
];

const projectLaneMeta: Array<{
  id: string;
  title: string;
  description: string;
  metric: string;
  icon: ReactNode;
  matcher: RegExp;
}> = [
  {
    id: "video-lane",
    title: "Video link",
    description: "HDMI và DisplayPort cho màn hình, máy chiếu, gaming và xuất hình.",
    metric: "4K / 2K 144Hz",
    icon: <MonitorUp className="h-5 w-5" />,
    matcher: /hdmi|displayport|dp|video|cap/i,
  },
  {
    id: "converter-lane",
    title: "Signal bridge",
    description: "Chuyển HDMI sang VGA hoặc kéo thiết bị cũ vào hệ thống mới.",
    metric: "HDMI / VGA",
    icon: <Cpu className="h-5 w-5" />,
    matcher: /converter|chuyen|vga|adapter/i,
  },
  {
    id: "hub-lane",
    title: "Endpoint expansion",
    description: "Hub Type-C, LAN, reader và hub có nguồn phụ cho bàn kỹ thuật.",
    metric: "USB / LAN",
    icon: <Usb className="h-5 w-5" />,
    matcher: /hub|usb|type c|type-c|lan|reader/i,
  },
];

const normalizeProductName = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function getProjectLanes(products: Product[]) {
  return projectLaneMeta
    .map((lane) => ({
      ...lane,
      products: products.filter((product) => lane.matcher.test(normalizeProductName(`${product.name} ${product.category || ""}`))),
    }))
    .filter((lane) => lane.products.length > 0);
}

const aiReadyLayers = [
  {
    title: "Input",
    description: "Camera, PC, laptop, thiết bị serial và các nguồn phát hình ảnh.",
    icon: <Cable className="h-5 w-5" />,
  },
  {
    title: "Transport",
    description: "Cáp, extender, converter, USB và Ethernet giữ tín hiệu đi đúng chuẩn.",
    icon: <Network className="h-5 w-5" />,
  },
  {
    title: "Compute",
    description: "Trạm xử lý, edge gateway hoặc hạ tầng phân tích cần dữ liệu ổn định.",
    icon: <Cpu className="h-5 w-5" />,
  },
  {
    title: "Display",
    description: "Màn hình, máy chiếu và dashboard cho giám sát, họp hoặc vận hành.",
    icon: <MonitorUp className="h-5 w-5" />,
  },
];

const deploymentNotes = [
  {
    title: "Phòng họp hiện đại",
    description: "Ưu tiên cáp xuất hình, bộ chuyển đổi và hub Type-C cho laptop đa chuẩn.",
    tone: "cyan" as Tone,
  },
  {
    title: "Bàn kỹ thuật",
    description: "Dùng hub có nguồn phụ khi cần nhiều thiết bị ngoại vi làm việc cùng lúc.",
    tone: "lime" as Tone,
  },
  {
    title: "Màn hình hiển thị",
    description: "Chọn chuẩn video trước, rồi kiểm tra độ dài cáp và đầu chuyển tương thích.",
    tone: "amber" as Tone,
  },
  {
    title: "Luồng dữ liệu IoT",
    description: "Giữ đường serial, Ethernet và đầu cuối rõ ràng trước khi đưa vào phân tích.",
    tone: "steel" as Tone,
  },
];

const faqItems = [
  {
    question: "Trang DTECH này đang tập trung vào nhóm sản phẩm nào?",
    answer:
      "Trang gom các mẫu DTECH đang có trong catalog Huy Phát: cáp HDMI, DisplayPort, cáp nguồn, bộ chuyển HDMI/VGA và hub USB hoặc Type-C.",
  },
  {
    question: "Vì sao giao diện nhấn vào AI-ready connectivity?",
    answer:
      "Các hệ thống có xử lý thông minh vẫn cần lớp kết nối rõ ràng trước: nguồn tín hiệu, truyền dẫn, mở rộng cổng và đầu ra hiển thị. Trang nhấn vào lớp hạ tầng đó thay vì gán tính năng AI cho từng sản phẩm.",
  },
  {
    question: "Nên chọn converter hay hub trước?",
    answer:
      "Chọn converter khi vấn đề là sai chuẩn cổng hoặc sai chuẩn tín hiệu. Chọn hub khi cần mở rộng số cổng và gom nhiều thiết bị vào một điểm làm việc.",
  },
];

export default function DtechLandingPage() {
  const brand = brandConfigs.dtech;
  const { products } = useBrandLandingProducts(["DTECH", "D-TECH", "dtech"], 48);
  const lanes = getProjectLanes(products);

  return (
    <>
      <Navbar />

      <main className="overflow-hidden bg-[#040b14] text-white">
        <Hero about={brand.about} products={products.slice(0, 3)} />
        {lanes.length > 0 ? <LaneRail lanes={lanes} /> : null}
        <SignalArchitecture />
        <OfficialCategories />
        {lanes.length > 0 ? <ProductLanes lanes={lanes} /> : null}
        <AiReadySection />
        {products.length > 0 ? <AllProducts products={products} /> : null}
        <DeploymentGuide />
        <FaqSection />
        <FinalCta />
      </main>

      <Footer />
    </>
  );
}

function Hero({ about, products }: { about: string; products: Product[] }) {
  return (
    <section className="relative isolate border-b border-cyan-200/10">
      <Image
        src="https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=2000&q=85"
        alt="Hạ tầng kết nối dữ liệu và tín hiệu cho DTECH"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(2,6,15,0.98)_0%,rgba(2,10,24,0.91)_48%,rgba(2,12,28,0.68)_100%)]" />
      <div className="absolute inset-0 opacity-35 [background-image:linear-gradient(to_right,rgba(103,232,249,0.16)_1px,transparent_1px),linear-gradient(to_bottom,rgba(103,232,249,0.12)_1px,transparent_1px)] [background-size:72px_72px]" />
      <div className="absolute inset-x-0 bottom-0 h-44 bg-[linear-gradient(180deg,transparent,#040b14)]" />

      <div className="relative z-10 mx-auto grid min-h-[760px] max-w-7xl items-center gap-10 px-4 pb-28 pt-12 md:px-6 lg:grid-cols-[0.92fr_1.08fr]">
        <div className="max-w-2xl">
          <div className="mb-7 flex items-center gap-4">
            <div className="relative h-11 w-32 md:h-13 md:w-40">
              <Image src="/images/brand/dtech.svg" alt="DTECH" fill className="object-contain object-left" />
            </div>
            <TechTag tone="cyan">Industrial signal systems</TechTag>
          </div>

          <h1 className="max-w-4xl text-[clamp(2.35rem,5vw,5.4rem)] font-semibold leading-[1.08] text-white [text-wrap:balance]">
            Kết nối sâu hơn cho video, dữ liệu và hệ thống sẵn sàng mở rộng.
          </h1>

          <p className="mt-5 max-w-xl text-sm font-medium leading-7 text-slate-200 md:text-base md:leading-8">
            {about}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#dtech-products"
              className="inline-flex h-12 items-center gap-2 rounded-md bg-cyan-300 px-6 text-sm font-black text-slate-950 transition hover:bg-cyan-200"
            >
              Xem sản phẩm DTECH
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#dtech-system"
              className="inline-flex h-12 items-center gap-2 rounded-md border border-white/18 bg-white/8 px-6 text-sm font-bold text-white backdrop-blur transition hover:bg-white/14"
            >
              Xem luồng kết nối
              <ChevronRight className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-9 grid max-w-xl gap-px overflow-hidden rounded-lg border border-white/12 bg-white/12 sm:grid-cols-3">
            {[
              ["A/V", "HDMI, DP, converter"],
              ["I/O", "USB, Type-C, LAN"],
              ["IoT", "Serial-ready layer"],
            ].map(([value, label]) => (
              <div key={value} className="bg-slate-950/82 p-4">
                <p className="font-mono text-lg font-bold text-cyan-200">{value}</p>
                <p className="mt-1 text-xs font-medium leading-5 text-slate-300">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative hidden min-h-[560px] lg:block">
          <div className="absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-200/15" />
          <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-200/12" />
          <div className="absolute left-[8%] right-[8%] top-1/2 h-px bg-gradient-to-r from-transparent via-cyan-200/60 to-transparent" />
          <div className="absolute bottom-[9%] left-1/2 top-[9%] w-px bg-gradient-to-b from-transparent via-cyan-200/42 to-transparent" />

          <div className="absolute left-8 top-12 w-[340px] border border-white/14 bg-slate-950/72 p-5 shadow-[0_24px_90px_rgba(0,0,0,0.4)] backdrop-blur">
            <p className="font-mono text-xs uppercase text-cyan-200">Signal bus 01</p>
            <h2 className="mt-3 text-xl font-semibold leading-7">Video transport layer</h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              HDMI, DisplayPort, extender và converter cho đường xuất hình rõ chuẩn.
            </p>
          </div>

          <div className="absolute bottom-9 right-0 w-[360px] border border-white/14 bg-slate-950/78 p-4 shadow-[0_24px_90px_rgba(0,0,0,0.42)] backdrop-blur">
            <div className="grid gap-3">
              {products.map((product) => (
                <HeroProduct key={product.id} product={product} />
              ))}
            </div>
          </div>

          <div className="absolute right-10 top-24 grid w-44 gap-px overflow-hidden rounded-lg border border-white/12 bg-white/12">
            {["SOURCE", "CONVERT", "EXTEND", "DISPLAY"].map((step, index) => (
              <div key={step} className="flex items-center justify-between bg-slate-950/84 px-3 py-3">
                <span className="font-mono text-xs text-slate-300">{step}</span>
                <span className="font-mono text-xs text-cyan-200">{String(index + 1).padStart(2, "0")}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroProduct({ product }: { product: Product }) {
  return (
    <Link
      href={`/san-pham/${product.slug}`}
      className="group grid grid-cols-[72px_1fr] items-center gap-3 border border-white/10 bg-white/6 p-3 transition hover:border-cyan-200/35 hover:bg-white/10"
    >
      <div className="relative h-16 overflow-hidden bg-white">
        <Image src={product.image} alt={product.name} fill sizes="72px" className="object-cover" />
      </div>
      <div className="min-w-0">
        <p className="font-mono text-[11px] uppercase text-cyan-200">{product.badge ?? "DTECH"}</p>
        <p className="mt-1 line-clamp-2 text-sm font-semibold leading-5 text-white">{product.name}</p>
      </div>
    </Link>
  );
}

function LaneRail({ lanes }: { lanes: ReturnType<typeof getProjectLanes> }) {
  return (
    <section className="relative z-20 -mt-12 px-4 md:px-6">
      <div className="mx-auto grid max-w-7xl gap-px overflow-hidden rounded-lg border border-white/12 bg-white/12 md:grid-cols-3">
        {lanes.map((lane) => (
          <a key={lane.id} href={`#${lane.id}`} className="group bg-[#071321]/96 p-5 transition hover:bg-[#0b1d30]">
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-md border border-cyan-200/18 bg-cyan-200/10 text-cyan-100">
                {lane.icon}
              </span>
              <span className="font-mono text-xs text-cyan-200">{lane.metric}</span>
            </div>
            <h2 className="mt-5 text-base font-semibold text-white">{lane.title}</h2>
            <p className="mt-2 text-sm font-medium leading-6 text-slate-300">{lane.description}</p>
          </a>
        ))}
      </div>
    </section>
  );
}

function SignalArchitecture() {
  return (
    <section id="dtech-system" className="scroll-mt-24 px-4 py-18 md:px-6 md:py-22">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.84fr_1.16fr]">
        <SectionTitle
          eyebrow="DTECH system map"
          title="Một đường tín hiệu rõ ràng trước khi hệ thống trở nên thông minh hơn."
          description="Thiết kế landing này đi theo tinh thần công nghiệp: nguồn tín hiệu, lớp chuyển đổi, đường truyền và đầu ra đều được nhìn như một chuỗi liên kết."
        />

        <div className="grid gap-px overflow-hidden rounded-lg border border-white/12 bg-white/12 sm:grid-cols-2">
          {aiReadyLayers.map((layer, index) => (
            <article key={layer.title} className="bg-[#071321] p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-md border border-white/14 bg-white/8 text-cyan-100">
                  {layer.icon}
                </span>
                <span className="font-mono text-xs text-slate-400">{String(index + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-white">{layer.title}</h3>
              <p className="mt-2 text-sm font-medium leading-6 text-slate-300">{layer.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function OfficialCategories() {
  return (
    <section className="border-y border-white/10 bg-[#07111d] px-4 py-18 md:px-6 md:py-22">
      <div className="mx-auto max-w-7xl">
        <SectionTitle
          eyebrow="Danh mục hãng"
          title="DTECH trải từ truyền dẫn hình ảnh đến serial công nghiệp."
          description="Website DTECH phân nhóm rõ các lớp sản phẩm dùng cho video, extender, converter, USB/Type-C, network và hạ tầng serial."
        />

        <div className="mt-8 grid gap-px overflow-hidden rounded-lg border border-white/12 bg-white/12 md:grid-cols-2 xl:grid-cols-3">
          {officialCategories.map((category) => (
            <article key={category.name} className="bg-[#071321] p-5">
              <TechTag tone={category.tone}>{category.subtitle}</TechTag>
              <h3 className="mt-4 text-xl font-semibold leading-7 text-white">{category.name}</h3>
              <p className="mt-3 text-sm font-medium leading-6 text-slate-300">{category.note}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProductLanes({ lanes }: { lanes: ReturnType<typeof getProjectLanes> }) {
  return (
    <section className="px-4 py-18 md:px-6 md:py-22">
      <div className="mx-auto max-w-7xl">
        <SectionTitle
          eyebrow="Catalog flow"
          title="Đi từ đúng vấn đề kết nối tới đúng nhóm sản phẩm."
          description="Các luồng dưới đây bám sản phẩm DTECH đang có trong project để người mua đi thẳng vào nhóm video, chuyển đổi hoặc mở rộng cổng."
        />

        <div className="mt-9 space-y-12">
          {lanes.map((lane) => (
            <section key={lane.id} id={lane.id} className="scroll-mt-24">
              <div className="mb-5 grid gap-4 border-b border-white/12 pb-5 lg:grid-cols-[0.86fr_1.14fr] lg:items-end">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-md border border-cyan-200/18 bg-cyan-200/10 text-cyan-100">
                      {lane.icon}
                    </span>
                    <p className="font-mono text-xs uppercase tracking-[0.18em] text-cyan-200">{lane.metric}</p>
                  </div>
                  <h3 className="mt-4 text-2xl font-semibold leading-8 text-white md:text-3xl">{lane.title}</h3>
                </div>
                <p className="max-w-2xl text-sm font-medium leading-7 text-slate-300 md:text-base">{lane.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3">
                {lane.products.map((product) => (
                  <ProductCard key={product.id} {...product} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}

function AiReadySection() {
  return (
    <section className="relative border-y border-cyan-200/10 px-4 py-18 md:px-6 md:py-22">
      <div className="absolute inset-0 bg-[linear-gradient(135deg,#06121f_0%,#081b2c_48%,#051017_100%)]" />
      <div className="absolute inset-0 opacity-35 [background-image:radial-gradient(circle_at_16%_18%,rgba(34,211,238,0.38),transparent_24%),radial-gradient(circle_at_82%_70%,rgba(163,230,53,0.2),transparent_22%)]" />

      <div className="relative mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <SectionTitle
            eyebrow="AI-ready layer"
            title="Công nghiệp hơn ở cách tổ chức luồng dữ liệu, không ở khẩu hiệu."
            description="Khi hệ thống tiến tới phân tích, tự động hóa hoặc giám sát thông minh, lớp kết nối vẫn phải dễ kiểm tra và dễ mở rộng."
          />

          <div className="mt-7 flex flex-wrap gap-2">
            {["Video input", "Signal convert", "USB endpoint", "Serial path", "Display output"].map((item) => (
              <span key={item} className="rounded-md border border-white/12 bg-white/8 px-3 py-2 font-mono text-xs text-slate-200">
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="grid gap-px overflow-hidden rounded-lg border border-white/12 bg-white/12 sm:grid-cols-2">
          {[
            {
              icon: <Database className="h-5 w-5" />,
              title: "Tín hiệu có ngữ cảnh",
              desc: "Tách nhóm nguồn hình ảnh, thiết bị ngoại vi và luồng dữ liệu trước khi triển khai.",
            },
            {
              icon: <Zap className="h-5 w-5" />,
              title: "Đường truyền có chuẩn",
              desc: "Ưu tiên đúng cổng, đúng độ dài cáp và đúng khả năng chuyển đổi tín hiệu.",
            },
            {
              icon: <ShieldCheck className="h-5 w-5" />,
              title: "Dễ kiểm tra lỗi",
              desc: "Luồng kết nối rành mạch giúp khoanh vùng lỗi nhanh hơn khi vận hành.",
            },
            {
              icon: <PackageCheck className="h-5 w-5" />,
              title: "Dễ mở rộng",
              desc: "Từ bàn làm việc tới phòng họp, mỗi lớp có nhóm sản phẩm riêng để nâng cấp.",
            },
          ].map((item) => (
            <article key={item.title} className="bg-slate-950/58 p-5 backdrop-blur">
              <span className="flex h-10 w-10 items-center justify-center rounded-md border border-cyan-200/18 bg-cyan-200/10 text-cyan-100">
                {item.icon}
              </span>
              <h3 className="mt-5 text-lg font-semibold text-white">{item.title}</h3>
              <p className="mt-2 text-sm font-medium leading-6 text-slate-300">{item.desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function AllProducts({ products }: { products: Product[] }) {
  return (
    <section id="dtech-products" className="scroll-mt-24 bg-slate-50 px-4 py-18 text-slate-950 md:px-6 md:py-22">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-6 lg:grid-cols-[0.84fr_1.16fr] lg:items-end">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-sky-700">Sản phẩm nổi bật</p>
            <h2 className="mt-4 text-[clamp(1.9rem,3.2vw,3.2rem)] font-semibold leading-[1.18] [text-wrap:balance]">
              Catalog DTECH đang có trong Huy Phát.
            </h2>
          </div>
          <p className="max-w-2xl text-sm font-medium leading-7 text-slate-600 md:text-base">
            Từ cáp HDMI và DisplayPort tới bộ chuyển đổi, hub Type-C và hub USB có nguồn phụ.
            Mỗi card nối sang trang sản phẩm để xem thông số chi tiết hơn.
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

function DeploymentGuide() {
  return (
    <section className="px-4 py-18 md:px-6 md:py-22">
      <div className="mx-auto max-w-7xl">
        <SectionTitle
          eyebrow="Triển khai nhanh"
          title="Chọn DTECH theo nơi đường kết nối sẽ chạy."
          description="Một khung chọn nhanh cho người cần mua đúng nhóm trước khi đi vào độ dài cáp, chuẩn cổng và cấu hình thiết bị."
        />

        <div className="mt-8 grid gap-px overflow-hidden rounded-lg border border-white/12 bg-white/12 md:grid-cols-2 xl:grid-cols-4">
          {deploymentNotes.map((note, index) => (
            <article key={note.title} className="bg-[#071321] p-5">
              <div className="flex items-center justify-between gap-3">
                <TechTag tone={note.tone}>{String(index + 1).padStart(2, "0")}</TechTag>
                <ChevronRight className="h-4 w-4 text-slate-500" />
              </div>
              <h3 className="mt-5 text-base font-semibold text-white">{note.title}</h3>
              <p className="mt-2 text-sm font-medium leading-6 text-slate-300">{note.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function FaqSection() {
  return (
    <section className="border-y border-white/10 bg-[#07111d] px-4 py-18 md:px-6 md:py-22">
      <div className="mx-auto grid max-w-7xl gap-7 lg:grid-cols-[0.76fr_1.24fr]">
        <SectionTitle
          eyebrow="FAQ"
          title="Một vài điểm cần rõ trước khi chọn đường kết nối."
          description="Giữ phần hỏi đáp ngắn để trang vẫn mang nhịp landing, nhưng đủ thông tin để người mua không chọn nhầm nhóm."
        />

        <div className="divide-y divide-white/10 border-y border-white/10">
          {faqItems.map((item) => (
            <article key={item.question} className="py-5">
              <h3 className="text-base font-semibold text-white">{item.question}</h3>
              <p className="mt-2 text-sm font-medium leading-7 text-slate-300">{item.answer}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="px-4 py-18 md:px-6 md:py-22">
      <div className="mx-auto grid max-w-7xl items-center gap-6 border-y border-cyan-200/14 py-10 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-cyan-200">DTECH at Huy Phát</p>
          <h2 className="mt-3 max-w-4xl text-[clamp(1.95rem,3.2vw,3.2rem)] font-semibold leading-[1.18] text-white [text-wrap:balance]">
            Chọn đúng lớp kết nối trước, hệ thống phía sau sẽ dễ mở rộng hơn.
          </h2>
        </div>

        <Link
          href="/san-pham?brand=dtech"
          className="inline-flex h-13 items-center justify-center gap-2 rounded-md bg-cyan-300 px-7 text-sm font-black text-slate-950 transition hover:bg-cyan-200"
        >
          Xem catalog DTECH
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
      <p className="inline-flex items-center gap-2 rounded-md border border-cyan-200/18 bg-cyan-200/10 px-3 py-2 font-mono text-xs font-bold uppercase tracking-[0.18em] text-cyan-100">
        <Sparkles className="h-3.5 w-3.5" />
        {eyebrow}
      </p>
      <h2 className="mt-4 text-[clamp(1.9rem,3.2vw,3.25rem)] font-semibold leading-[1.18] text-white [text-wrap:balance]">
        {title}
      </h2>
      <p className="mt-4 max-w-2xl text-sm font-medium leading-7 text-slate-300 md:text-base">{description}</p>
    </div>
  );
}

function TechTag({ children, tone }: { children: ReactNode; tone: Tone }) {
  return (
    <span className={`inline-flex rounded-md border px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] ${toneClasses[tone]}`}>
      {children}
    </span>
  );
}
