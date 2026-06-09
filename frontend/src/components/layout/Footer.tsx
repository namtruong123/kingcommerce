"use client";

import { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck, Truck, Zap } from "lucide-react";
import { NewsletterSubscribeForm } from "@/components/newsletter";
import { getCategoryPageHref } from "@/lib/category-routes";
import { getProductsPageHref } from "@/lib/product-routes";

type FooterNavLink = {
  label: string;
  href: string;
};

const policyLinks: FooterNavLink[] = [
  { label: "Quy chế hoạt động", href: "/tin-tuc?topic=quy-che-hoat-dong" },
  { label: "Chính sách bảo mật", href: "/tin-tuc?topic=bao-mat" },
  { label: "Chính sách vận chuyển", href: "/tin-tuc?topic=chinh-sach-van-chuyen" },
  { label: "Đổi trả và hoàn tiền", href: "/tin-tuc?topic=doi-tra-hoan-tien" },
  { label: "Bảo hành sản phẩm", href: "/tin-tuc?topic=bao-hanh" },
  { label: "Thông tin website", href: "/tin-tuc?topic=thong-tin-website" },
];

const serviceLinks: FooterNavLink[] = [
  { label: "Tất cả sản phẩm", href: getProductsPageHref({ sortBy: "newest" }) },
  { label: "Cáp & Dây kết nối", href: getCategoryPageHref("cap") },
  { label: "Hub, Dock & Bộ chuyển đổi", href: getCategoryPageHref("bo-chuyen") },
  { label: "Bàn phím, Chuột & Gaming", href: getCategoryPageHref("ban-phim-chuot-gaming") },
  { label: "Landing page UNITEK", href: "/landing-pages/unitek" },
  { label: "Tra cứu đơn hàng", href: "/orders" },
];

const supportContacts = [
  { name: "Ms.Trang", phone: "0963 620 629" },
  { name: "Ms.Thúy", phone: "0866 638 328" },
  { name: "Ms.Tú", phone: "0866 617 488" },
  { name: "Ms.Lan", phone: "0866 618 148" },
  { name: "Ms.Kiều", phone: "0866 616 878" },
  { name: "Ms.Nhi", phone: "0866 714 448" },
];

const valueProps = [
  { label: "Báo giá nhanh", icon: Zap },
  { label: "Giao hàng toàn quốc", icon: Truck },
  { label: "Hàng chính hãng", icon: ShieldCheck },
];

export const Footer = () => {
  return (
    <footer id="layout-footer" className="mt-6 border-t border-slate-200 bg-white text-slate-800">
      <div className="hidden border-b border-slate-100 bg-slate-50 sm:block">
        <div className="mx-auto grid max-w-7xl gap-2 px-3 py-3 md:grid-cols-3 md:px-4">
          {valueProps.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-100">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-[#4169e1]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-sm font-semibold">{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-3 px-3 py-4 sm:grid-cols-2 md:grid-cols-4 md:gap-4 md:px-4 md:py-5">
        <section className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-100">
          <Link href="/" className="relative mb-4 block h-12 w-44">
            <Image
              src="/images/hp-electronics-logo-transparent.png"
              alt="Huy Phát Electronics"
              fill
              sizes="176px"
              className="object-contain object-left"
            />
          </Link>
          <div className="space-y-2 text-sm">
            <a href="tel:0989188768" className="flex items-center gap-2 font-semibold text-slate-900 hover:text-[#4169e1]">
              <Phone className="h-4 w-4 text-[#ff9418]" />
              0989 188 768
            </a>
            <a href="mailto:hotro@huyphatelectronics.com" className="flex items-center gap-2 font-semibold text-slate-900 hover:text-[#4169e1]">
              <Mail className="h-4 w-4 text-[#4169e1]" />
              hotro@huyphatelectronics.com
            </a>
            <a
              href="https://www.google.com/maps/search/?api=1&query=Huy%20Phat%20Electronics"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 font-semibold text-slate-900 hover:text-[#4169e1]"
            >
              <MapPin className="h-4 w-4 text-emerald-600" />
              TP. Hồ Chí Minh
            </a>
          </div>
          <div className="mt-4 hidden sm:block">
            <NewsletterSubscribeForm compact />
          </div>
        </section>

        <FooterPanel title="Chính sách">
          <FooterList links={policyLinks} />
        </FooterPanel>

        <FooterPanel title="Liên kết nhanh">
          <FooterList links={serviceLinks} />
          <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm font-medium leading-6 text-slate-700">
            Cần báo giá số lượng hoặc dự án? Huy Phát hỗ trợ kiểm tra tồn kho và tư vấn đúng mã trước khi đặt.
          </div>
        </FooterPanel>

        <FooterPanel title="Tư vấn Zalo">
          <div className="grid gap-2">
            {supportContacts.map((contact, index) => {
              const phoneDigits = contact.phone.replace(/\D/g, "");
              return (
                <a
                  key={`${contact.name}-${contact.phone}`}
                  href={`https://zalo.me/${phoneDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${index > 2 ? "hidden md:flex" : "flex"} items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 transition hover:border-blue-200 hover:bg-blue-50`}
                >
                  <span>
                    <span className="block text-sm font-bold text-slate-900">{contact.name}</span>
                    <span className="block text-xs font-semibold text-slate-500">Kinh doanh</span>
                  </span>
                  <span className="text-sm font-bold text-[#4169e1]">{contact.phone}</span>
                </a>
              );
            })}
          </div>
        </FooterPanel>
      </div>

      <div className="border-t border-slate-100 bg-slate-50">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-3 py-3 text-xs font-medium text-slate-500 md:flex-row md:items-center md:justify-between md:px-4">
          <span>© Huy Phát Electronics. Thiết bị kết nối, phụ kiện máy tính và giải pháp công nghệ.</span>
          <span>Thời gian làm việc: T2-T6 8g30-18g, T7 8g30-13g, CN nghỉ.</span>
        </div>
      </div>
    </footer>
  );
};

function FooterPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
      <p className="mb-3 text-base font-semibold text-slate-950">{title}</p>
      {children}
    </section>
  );
}

function FooterList({ links }: { links: FooterNavLink[] }) {
  return (
    <ul className="space-y-2 text-sm">
      {links.map((link) => (
        <li key={link.label}>
          <FooterLink href={link.href}>{link.label}</FooterLink>
        </li>
      ))}
    </ul>
  );
}

function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  const external = href.startsWith("http") || href.startsWith("mailto:");

  if (external) {
    return (
      <a
        href={href}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
        className="font-medium text-slate-600 transition hover:text-[#4169e1]"
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className="font-medium text-slate-600 transition hover:text-[#4169e1]">
      {children}
    </Link>
  );
}
