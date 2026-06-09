import Image from "next/image";
import Link from "next/link";
import type { ComponentType } from "react";
import {
  ArrowRight,
  Building2,
  Cable,
  CalendarDays,
  Camera,
  ChevronRight,
  Clock3,
  Cpu,
  Headphones,
  Home,
  Keyboard,
  Lightbulb,
  MapPin,
  MonitorSmartphone,
  Network,
  Newspaper,
  Percent,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  UserCircle2,
  UserSearch,
  Wrench,
} from "lucide-react";
import { Navbar, Footer } from "@/components/layout";

export const metadata = {
  title: "Tin tức công nghệ Huy Phát",
  description:
    "Tin tức, tư vấn chọn mua, đánh giá và hướng dẫn sử dụng thiết bị công nghệ, phụ kiện, hub, cáp, KVM, camera và thiết bị mạng tại Huy Phát.",
};

type IconType = ComponentType<{ className?: string }>;

type Article = {
  title: string;
  excerpt: string;
  category: string;
  author: string;
  time: string;
  image: string;
  href: string;
  isFeatured?: boolean;
  isHotTopic?: boolean;
  tags?: string[];
};

type Topic = {
  label: string;
  image: string;
  href: string;
};

const newsMenu: Array<{
  label: string;
  href: string;
  icon: IconType;
  children?: string[];
}> = [
  { label: "Trang chủ", href: "/tin-tuc", icon: Home },
  {
    label: "Tin công nghệ",
    href: "/tin-tuc#tin-cong-nghe",
    icon: Newspaper,
    children: ["USB-C & Thunderbolt", "HDMI - DisplayPort", "WiFi 6/7", "Camera IP"],
  },
  {
    label: "Tư vấn chọn mua",
    href: "/tin-tuc#tu-van",
    icon: Lightbulb,
    children: ["Hub - KVM", "Cáp tín hiệu", "Thiết bị mạng", "Âm thanh"],
  },
  {
    label: "Hướng dẫn sử dụng",
    href: "/tin-tuc#huong-dan",
    icon: Wrench,
    children: ["Cài đặt camera", "Kết nối màn hình", "Setup phòng họp", "Bảo quản cáp"],
  },
  { label: "Trên tay thiết bị", href: "/tin-tuc#tren-tay", icon: MonitorSmartphone },
  { label: "Đánh giá sản phẩm", href: "/tin-tuc#danh-gia", icon: ThumbsUp },
  { label: "Giải pháp doanh nghiệp", href: "/tin-tuc#doanh-nghiep", icon: Building2 },
  { label: "Khuyến mãi", href: "/tin-tuc#khuyen-mai", icon: Percent },
  { label: "Tuyển dụng", href: "/tin-tuc#tuyen-dung", icon: UserSearch },
];

const hotTopics: Topic[] = [
  {
    label: "USB-C Gen 2",
    image: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=500&q=80",
    href: "/tin-tuc#usb-c",
  },
  {
    label: "HDMI 2.1",
    image: "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=500&q=80",
    href: "/tin-tuc#hdmi",
  },
  {
    label: "KVM Switch",
    image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=500&q=80",
    href: "/tin-tuc#kvm",
  },
  {
    label: "WiFi 6",
    image: "https://images.unsplash.com/photo-1600267165477-6d4cc741b379?auto=format&fit=crop&w=500&q=80",
    href: "/tin-tuc#wifi-6",
  },
  {
    label: "Camera IP",
    image: "https://images.unsplash.com/photo-1589935447067-5531094415d1?auto=format&fit=crop&w=500&q=80",
    href: "/tin-tuc#camera-ip",
  },
  {
    label: "Setup văn phòng",
    image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=500&q=80",
    href: "/tin-tuc#van-phong",
  },
  {
    label: "Âm thanh họp",
    image: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=500&q=80",
    href: "/tin-tuc#am-thanh",
  },
  {
    label: "Bàn phím chuột",
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=500&q=80",
    href: "/tin-tuc#ban-phim-chuot",
  },
];

type NewsApiArticle = {
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  author: string;
  thumbnailUrl: string;
  tags: string[];
  isFeatured: boolean;
  isHotTopic: boolean;
  publishedAt?: string | null;
  createdAt: string;
};

type NewsApiResponse = {
  data: NewsApiArticle[];
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5171/api";

function formatNewsDate(value?: string | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

async function getPublishedArticles(): Promise<Article[]> {
  try {
    const response = await fetch(`${API_URL}/news?pageSize=60`, {
      next: { revalidate: 60 },
    });

    if (!response.ok) return fallbackArticles;

    const payload = (await response.json()) as NewsApiResponse;
    if (!Array.isArray(payload.data) || payload.data.length === 0) return fallbackArticles;

    return payload.data.map((item) => ({
      title: item.title,
      excerpt: item.excerpt,
      category: item.category,
      author: item.author,
      time: formatNewsDate(item.publishedAt || item.createdAt),
      image: item.thumbnailUrl,
      href: `/tin-tuc/${item.slug}`,
      isFeatured: item.isFeatured,
      isHotTopic: item.isHotTopic,
      tags: item.tags,
    }));
  } catch {
    return fallbackArticles;
  }
}

const fallbackArticles: Article[] = [
  {
    title: "Chọn hub USB-C cho laptop văn phòng: cần những cổng nào để làm việc mượt hơn?",
    excerpt:
      "Một hub tốt không chỉ thêm cổng kết nối. Với laptop mỏng nhẹ, bạn nên ưu tiên HDMI 4K, USB-A tốc độ cao, LAN gigabit và khả năng sạc PD ổn định.",
    category: "Tư vấn",
    author: "Huy Phát Tech",
    time: "19/05/2026 10:30",
    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80",
    href: "/tin-tuc#chon-hub-usb-c",
  },
  {
    title: "HDMI 2.1 khác gì HDMI 2.0 khi xuất màn hình 4K?",
    excerpt:
      "Khác biệt nằm ở băng thông, tần số quét và độ ổn định tín hiệu. Nếu dùng màn hình 4K 120Hz hoặc TV đời mới, chuẩn cáp là phần rất đáng kiểm tra.",
    category: "Tin công nghệ",
    author: "Minh Khang",
    time: "19/05/2026 09:45",
    image: "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=900&q=80",
    href: "/tin-tuc#hdmi-21",
  },
  {
    title: "KVM switch giúp kỹ thuật viên quản lý nhiều máy tính ra sao?",
    excerpt:
      "KVM phù hợp cho phòng lab, quầy kỹ thuật và văn phòng cần chuyển nhanh giữa nhiều máy tính nhưng vẫn dùng chung màn hình, bàn phím và chuột.",
    category: "Giải pháp",
    author: "Thanh Duy",
    time: "18/05/2026 16:20",
    image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80",
    href: "/tin-tuc#kvm-switch",
  },
  {
    title: "Camera IP WiFi nên chọn góc rộng hay xoay 360 độ?",
    excerpt:
      "Không gian cố định nên ưu tiên góc rộng và độ nét; khu vực cần quan sát linh hoạt sẽ hợp camera xoay, đàm thoại hai chiều và lưu trữ cloud.",
    category: "Camera",
    author: "Ngọc Anh",
    time: "18/05/2026 14:05",
    image: "https://images.unsplash.com/photo-1589935447067-5531094415d1?auto=format&fit=crop&w=900&q=80",
    href: "/tin-tuc#camera-ip",
  },
  {
    title: "Dây mạng Cat6 có cần thiết cho văn phòng nhỏ?",
    excerpt:
      "Cat6 là lựa chọn cân bằng khi cần mạng nội bộ ổn định, chia sẻ file thường xuyên và chuẩn bị cho thiết bị WiFi, NAS hoặc camera trong tương lai.",
    category: "Thiết bị mạng",
    author: "Huy Phát Tech",
    time: "18/05/2026 11:12",
    image: "https://images.unsplash.com/photo-1600267165477-6d4cc741b379?auto=format&fit=crop&w=900&q=80",
    href: "/tin-tuc#cat6",
  },
  {
    title: "Setup phòng họp hybrid cần micro, webcam và bộ chia nào?",
    excerpt:
      "Một bộ phòng họp gọn nên có webcam góc đủ rộng, micro thu âm rõ, hub cấp nguồn ổn định và cáp dài đúng chuẩn để tránh rớt tín hiệu.",
    category: "Doanh nghiệp",
    author: "Minh Khang",
    time: "17/05/2026 15:40",
    image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=80",
    href: "/tin-tuc#phong-hop-hybrid",
  },
  {
    title: "Cách kiểm tra cáp sạc nhanh có đạt công suất như quảng cáo",
    excerpt:
      "Bạn có thể kiểm tra bằng củ sạc, thiết bị đo USB và thông số in trên dây. Cáp tốt cần lõi đủ chuẩn, chip nhận diện và vỏ chống gãy hợp lý.",
    category: "Hướng dẫn",
    author: "Thanh Duy",
    time: "17/05/2026 10:18",
    image: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80",
    href: "/tin-tuc#kiem-tra-cap-sac",
  },
  {
    title: "Bàn phím cơ văn phòng: chọn switch nào để gõ êm mà vẫn đã tay?",
    excerpt:
      "Nếu dùng trong không gian làm việc chung, switch tactile nhẹ hoặc silent linear thường dễ chịu hơn blue switch nhưng vẫn giữ cảm giác gõ rõ ràng.",
    category: "Phụ kiện",
    author: "Ngọc Anh",
    time: "16/05/2026 18:25",
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80",
    href: "/tin-tuc#ban-phim-co",
  },
];

const eventItems = [
  {
    title: "Tuần lễ tư vấn setup văn phòng gọn dây",
    place: "Showroom Huy Phát",
    date: "20/05 - 26/05/2026",
    image: "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Ưu đãi hub, KVM và cáp HDMI cho doanh nghiệp",
    place: "Online và tại cửa hàng",
    date: "Đến 31/05/2026",
    image: "https://images.unsplash.com/photo-1516321497487-e288fb19713f?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Workshop kiểm tra tín hiệu mạng và camera",
    place: "TP. Hồ Chí Minh",
    date: "08/06/2026",
    image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Demo thiết bị trình chiếu cho lớp học hybrid",
    place: "Huy Phát Training Room",
    date: "15/06/2026",
    image: "https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=800&q=80",
  },
];

const quickGuides = [
  { label: "Cáp & bộ chuyển đổi", icon: Cable },
  { label: "Thiết bị mạng", icon: Network },
  { label: "Camera an ninh", icon: Camera },
  { label: "Âm thanh", icon: Headphones },
  { label: "Bàn phím chuột", icon: Keyboard },
  { label: "Bảo hành chính hãng", icon: ShieldCheck },
];

function SectionTitle({ title, href }: { title: string; href?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <h2 className="m-0 w-fit select-none text-xl font-extrabold uppercase tracking-normal text-slate-800 md:text-2xl">
        {title}
        <span className="mt-1.5 block w-3/4 border-b-[3px] border-[#ff9418]" />
      </h2>
      {href ? (
        <Link href={href} className="flex shrink-0 items-center gap-1 text-sm font-bold text-slate-600 hover:text-[#4169e1]">
          <span className="underline">Xem thêm</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      ) : null}
    </div>
  );
}

function ArticleMeta({ author, time, light = false }: { author: string; time: string; light?: boolean }) {
  const color = light ? "text-white/85" : "text-slate-500";
  const authorColor = light ? "text-white" : "text-[#4169e1]";

  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold ${color}`}>
      <span className={`flex items-center gap-1 ${authorColor}`}>
        <UserCircle2 className="h-4 w-4" />
        {author}
      </span>
      <span className="flex items-center gap-1">
        <Clock3 className="h-4 w-4" />
        {time}
      </span>
    </div>
  );
}

function SidebarNav() {
  return (
    <aside className="w-full shrink-0 lg:w-56">
      <div className="sticky top-[86px] max-h-[calc(100vh-96px)] overflow-y-auto pr-1">
        <div className="flex gap-2 overflow-x-auto pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
          {newsMenu.map((item, index) => {
            const Icon = item.icon;
            const active = index === 0;

            return (
              <details key={item.label} className="group min-w-[86px] shrink-0 lg:min-w-0" open={active}>
                <summary
                  className={`flex cursor-pointer list-none flex-col items-center gap-1 rounded-md px-2 py-2 text-center text-xs font-bold transition lg:flex-row lg:justify-between lg:text-left lg:text-sm ${
                    active ? "bg-blue-50 text-[#4169e1]" : "text-slate-600 hover:bg-slate-100 hover:text-[#4169e1]"
                  }`}
                >
                  <Link href={item.href} className="flex flex-1 flex-col items-center gap-1 lg:flex-row">
                    <Icon className="h-6 w-6 shrink-0 lg:h-5 lg:w-5" />
                    <span>{item.label}</span>
                  </Link>
                  {item.children ? (
                    <ChevronRight className="hidden h-4 w-4 shrink-0 transition group-open:rotate-90 lg:block" />
                  ) : null}
                </summary>
                {item.children ? (
                  <div className="ml-5 mt-2 hidden flex-col gap-3 border-l border-slate-200 pl-4 lg:flex">
                    {item.children.map((child) => (
                      <Link key={child} href={item.href} className="relative text-sm font-semibold text-slate-500 hover:text-[#4169e1]">
                        <span className="absolute -left-4 top-1/2 h-px w-3 bg-slate-200" />
                        {child}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </details>
            );
          })}
        </div>

        <Link
          href="/san-pham"
          className="mt-3 hidden items-center justify-center gap-2 border-t border-slate-200 py-3 text-sm font-bold text-slate-500 hover:text-[#4169e1] lg:flex"
        >
          Truy cập cửa hàng
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </aside>
  );
}

function HotTopics() {
  return (
    <section className="mb-8" id="chu-de-hot">
      <SectionTitle title="Chủ đề hot" />
      <div className="overflow-x-auto pb-3">
        <div className="flex w-max gap-3 md:gap-4">
          {hotTopics.map((topic) => (
            <Link
              key={topic.label}
              href={topic.href}
              className="group relative block aspect-square w-[calc((100vw-32px)/3.2)] max-w-[136px] overflow-hidden rounded-md bg-slate-100 text-white sm:w-28 lg:w-32"
            >
              <Image src={topic.image} alt={topic.label} fill sizes="136px" className="object-cover transition duration-300 group-hover:scale-105" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              <span className="absolute bottom-0 left-0 right-0 p-2 text-xs font-extrabold drop-shadow">#{topic.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeaturedSection({ articles }: { articles: Article[] }) {
  const featured = articles.find((article) => article.isFeatured) || articles[0];
  const rest = articles.filter((article) => article !== featured);
  const sideItems = rest.slice(0, 3);

  return (
    <section className="mb-8" id="noi-bat">
      <SectionTitle title="Nổi bật nhất" />
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)] md:items-stretch">
        <Link href={featured.href} className="group relative min-h-[300px] overflow-hidden rounded-md bg-slate-900 md:min-h-[430px]">
          <Image src={featured.image} alt={featured.title} fill priority sizes="(min-width: 768px) 54vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/5" />
          <div className="absolute inset-0 flex flex-col justify-end p-4 md:p-5">
            <span className="mb-auto w-fit rounded-md bg-[#4169e1] px-3 py-1 text-sm font-bold text-white">{featured.category}</span>
            <h3 className="mb-3 line-clamp-3 text-lg font-extrabold leading-snug text-white md:text-2xl">{featured.title}</h3>
            <p className="mb-3 hidden line-clamp-2 text-sm leading-6 text-white/85 sm:block">{featured.excerpt}</p>
            <ArticleMeta author={featured.author} time={featured.time} light />
          </div>
        </Link>

        <div className="grid gap-4">
          {sideItems.map((article) => (
            <Link key={article.title} href={article.href} className="group flex gap-3 text-slate-800">
              <span className="relative block aspect-[16/10] w-[138px] shrink-0 overflow-hidden rounded-md bg-slate-100 sm:w-40">
                <Image src={article.image} alt={article.title} fill sizes="180px" className="object-cover transition duration-300 group-hover:scale-105" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="mb-1 inline-flex rounded bg-blue-50 px-2 py-0.5 text-xs font-bold text-[#4169e1]">{article.category}</span>
                <h3 className="m-0 line-clamp-3 text-sm font-extrabold leading-5 group-hover:text-[#4169e1] sm:text-base sm:leading-6">
                  {article.title}
                </h3>
                <span className="mt-2 block">
                  <ArticleMeta author={article.author} time={article.time} />
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function ArticleCard({ article }: { article: Article }) {
  return (
    <Link href={article.href} className="group block min-w-[210px] text-slate-800 sm:min-w-[230px]">
      <span className="relative block aspect-video overflow-hidden rounded-md bg-slate-100">
        <Image src={article.image} alt={article.title} fill sizes="260px" className="object-cover transition duration-300 group-hover:scale-105" />
      </span>
      <span className="mt-2 block">
        <h3 className="m-0 line-clamp-2 text-sm font-extrabold leading-5 group-hover:text-[#4169e1]">{article.title}</h3>
        <span className="mt-2 block">
          <ArticleMeta author={article.author} time={article.time} />
        </span>
      </span>
    </Link>
  );
}

function PopularRail({ articles }: { articles: Article[] }) {
  return (
    <section className="mb-8" id="xem-nhieu">
      <SectionTitle title="Xem nhiều tuần qua" />
      <div className="overflow-x-auto pb-3">
        <div className="flex gap-4">
          {articles.slice(1, 7).map((article) => (
            <ArticleCard key={article.title} article={article} />
          ))}
        </div>
      </div>
    </section>
  );
}

function PromoBanner() {
  return (
    <section className="mb-8 overflow-hidden rounded-md bg-slate-900">
      <Link href="/contact" className="group relative block aspect-[4/1.35] min-h-[150px] md:aspect-[6/1]">
        <Image
          src="https://images.unsplash.com/photo-1516321497487-e288fb19713f?auto=format&fit=crop&w=1600&q=80"
          alt="Huy Phát tư vấn giải pháp kết nối"
          fill
          sizes="(min-width: 1024px) 1016px, calc(100vw - 24px)"
          className="object-cover opacity-75 transition duration-500 group-hover:scale-105"
        />
        <span className="absolute inset-0 bg-gradient-to-r from-[#173b91]/90 via-[#173b91]/55 to-black/20" />
        <span className="absolute inset-0 flex flex-col justify-center px-5 text-white md:px-8">
          <span className="mb-2 flex items-center gap-2 text-sm font-bold uppercase">
            <Sparkles className="h-4 w-4 text-[#ff9418]" />
            Huy Phát tư vấn kỹ thuật
          </span>
          <span className="max-w-2xl text-xl font-black leading-tight md:text-3xl">
            Cần chọn cáp, hub, KVM hoặc camera cho dự án? Gửi cấu hình, đội kỹ thuật sẽ gợi ý đúng chuẩn.
          </span>
        </span>
      </Link>
    </section>
  );
}

function LatestSection({ articles }: { articles: Article[] }) {
  return (
    <section id="tin-moi" className="min-w-0">
      <SectionTitle title="Tin tức mới nhất" href="/tin-tuc#tin-moi" />
      <div className="flex flex-col gap-5">
        {articles.map((article) => (
          <Link key={article.title} href={article.href} className="group flex gap-3 md:gap-4">
            <span className="relative mt-1 block aspect-video w-[138px] shrink-0 overflow-hidden rounded-md bg-slate-100 sm:w-44 lg:w-56">
              <Image src={article.image} alt={article.title} fill sizes="240px" className="object-cover transition duration-300 group-hover:scale-105" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="mb-1 inline-flex rounded bg-orange-50 px-2 py-0.5 text-xs font-bold text-[#d66f00]">{article.category}</span>
              <h3 className="m-0 line-clamp-2 text-sm font-extrabold leading-5 text-slate-800 group-hover:text-[#4169e1] sm:text-lg sm:leading-7">
                {article.title}
              </h3>
              <p className="mt-1 hidden line-clamp-2 text-sm leading-6 text-slate-600 sm:block">{article.excerpt}</p>
              <span className="mt-2 block">
                <ArticleMeta author={article.author} time={article.time} />
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function NewsRightColumn() {
  return (
    <aside className="mt-8 w-full shrink-0 lg:mt-0 lg:w-72">
      <div className="sticky top-[86px] space-y-6">
        <section>
          <SectionTitle title="Góc chọn mua" />
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
            {quickGuides.map((guide) => {
              const Icon = guide.icon;
              return (
                <Link
                  key={guide.label}
                  href="/tin-tuc#tu-van"
                  className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-sm hover:border-[#4169e1] hover:text-[#4169e1]"
                >
                  <Icon className="h-4 w-4 text-[#ff9418]" />
                  {guide.label}
                </Link>
              );
            })}
          </div>
        </section>

        <section className="rounded-md border border-blue-100 bg-blue-50 p-4">
          <h3 className="m-0 text-base font-black text-slate-800">Xu hướng kết nối</h3>
          <div className="mt-3 space-y-3">
            {["USB-C thay thế cổng sạc riêng", "WiFi mesh cho nhà nhiều tầng", "Camera AI phát hiện chuyển động", "Màn hình kép cho dân văn phòng"].map((item) => (
              <Link key={item} href="/tin-tuc#xu-huong" className="flex items-start gap-2 text-sm font-bold text-slate-600 hover:text-[#4169e1]">
                <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-[#4169e1]" />
                {item}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </aside>
  );
}

function EventRail() {
  return (
    <section className="mt-8" id="su-kien">
      <SectionTitle title="Sự kiện & khuyến mãi" href="/tin-tuc#su-kien" />
      <div className="overflow-x-auto pb-3">
        <div className="flex gap-4">
          {eventItems.map((event) => (
            <Link key={event.title} href="/tin-tuc#su-kien" className="group block min-w-[235px] text-slate-800 sm:min-w-[260px]">
              <span className="relative block aspect-video overflow-hidden rounded-md bg-slate-100">
                <Image src={event.image} alt={event.title} fill sizes="280px" className="object-cover transition duration-300 group-hover:scale-105" />
              </span>
              <span className="mt-2 block">
                <h3 className="m-0 line-clamp-2 text-sm font-extrabold leading-5 group-hover:text-[#4169e1]">{event.title}</h3>
                <span className="mt-2 flex items-center gap-1 text-xs font-semibold text-slate-500">
                  <MapPin className="h-4 w-4 text-[#ff9418]" />
                  {event.place}
                </span>
                <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
                  <CalendarDays className="h-4 w-4 text-[#4169e1]" />
                  {event.date}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default async function NewsPage() {
  const articles = await getPublishedArticles();

  return (
    <>
      <Navbar />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-3 py-4 md:px-4 lg:flex-row lg:items-start lg:gap-6">
        <SidebarNav />

        <div className="min-w-0 flex-1">
          <h1 className="sr-only">Tin tức công nghệ Huy Phát</h1>
          <HotTopics />
          <FeaturedSection articles={articles} />
          <PopularRail articles={articles} />
          <PromoBanner />

          <div className="lg:flex lg:items-start lg:gap-7">
            <div className="min-w-0 flex-1">
              <LatestSection articles={articles} />
            </div>
            <NewsRightColumn />
          </div>

          <section className="mt-8" id="doanh-nghiep">
            <SectionTitle title="Giải pháp văn phòng" href="/tin-tuc#doanh-nghiep" />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {articles.slice(2, 5).map((article) => (
                <ArticleCard key={`office-${article.title}`} article={article} />
              ))}
            </div>
          </section>

          <EventRail />
        </div>
      </main>
      <Footer />
    </>
  );
}
