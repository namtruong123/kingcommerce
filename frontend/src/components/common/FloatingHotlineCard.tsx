"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import { MessageCircle, PhoneCall } from "lucide-react";
import { usePathname } from "next/navigation";

export const floatingContactStorageKey = "huyphat-floating-contact-settings";

type SalesHotline = {
  name: string;
  phone: string;
};

type FloatingContactSettings = {
  overrideName?: string;
  overridePhone?: string;
};

const salesHotlines: SalesHotline[] = [
  { name: "Ms.Trang", phone: "0963 620 629" },
  { name: "Ms.Thúy", phone: "0866 638 328" },
  { name: "Ms.Tú", phone: "0866 617 488" },
  { name: "Ms.Lan", phone: "0866 618 148" },
  { name: "Ms.Kiều", phone: "0866 616 878" },
  { name: "Ms.Nhi", phone: "0866 714 448" },
];

const messengerHref = "https://m.me/huyphatelectronics";
const workTimeShort = "T2-T6 8g30-18g • T7 8g30-13g";
const workTimeFull = "Thời gian làm việc: 8g30 - 18g (T2 - T6), 8g30 - 13g (T7), CN nghỉ";

function getWeekIndex(date: Date) {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
  const dayOffset = Math.floor((date.getTime() - firstDayOfYear.getTime()) / 86400000);
  return Math.floor((dayOffset + firstDayOfYear.getDay()) / 7);
}

function getTelHref(phone: string) {
  return `tel:${phone.replace(/\D/g, "")}`;
}

function getZaloHref(phone: string) {
  return `https://zalo.me/${phone.replace(/\D/g, "")}`;
}

function parseFloatingContactSettings(value: string | null): FloatingContactSettings {
  if (!value) return {};

  try {
    return JSON.parse(value) as FloatingContactSettings;
  } catch {
    return {};
  }
}

function resolveActiveSales(weeklySales: SalesHotline, settings: FloatingContactSettings): SalesHotline {
  const phone = settings.overridePhone?.trim();
  if (!phone) return weeklySales;

  return {
    phone,
    name: settings.overrideName?.trim() || weeklySales.name,
  };
}

export function FloatingHotlineCard() {
  const pathname = usePathname();
  const [settings, setSettings] = useState<FloatingContactSettings>({});
  const weeklySales = useMemo(() => salesHotlines[getWeekIndex(new Date()) % salesHotlines.length], []);
  const activeSales = useMemo(() => resolveActiveSales(weeklySales, settings), [settings, weeklySales]);

  useEffect(() => {
    const loadSettings = () => {
      setSettings(parseFloatingContactSettings(window.localStorage.getItem(floatingContactStorageKey)));
    };

    loadSettings();
    window.addEventListener("storage", loadSettings);
    window.addEventListener("huyphat:floating-contact-settings", loadSettings);

    return () => {
      window.removeEventListener("storage", loadSettings);
      window.removeEventListener("huyphat:floating-contact-settings", loadSettings);
    };
  }, []);

  if (pathname.startsWith("/admin") || pathname.startsWith("/login")) return null;

  return (
    <>
      <div className="fixed bottom-[222px] right-3 z-[60] flex w-[48px] flex-col items-center gap-2 md:hidden">
        <ContactIcon
          href={getTelHref(activeSales.phone)}
          title={`Hotline: ${activeSales.phone} - ${activeSales.name}. ${workTimeFull}`}
          ariaLabel={`Gọi ${activeSales.name} ${activeSales.phone}`}
          icon={<PhoneCall className="h-[22px] w-[22px]" />}
          iconClassName="bg-[#4169e1] text-white"
        />
        <ContactIcon
          href={getZaloHref(activeSales.phone)}
          title={`Zalo: ${activeSales.phone} - ${activeSales.name}. ${workTimeFull}`}
          ariaLabel={`Chat Zalo với ${activeSales.name}`}
          icon={<ZaloLogo className="h-[42px] w-[42px]" />}
          iconClassName="bg-white text-[#0166f7]"
          external
        />
        <ContactIcon
          href={messengerHref}
          title={`Messenger. ${workTimeFull}`}
          ariaLabel="Chat Messenger với Huy Phát"
          icon={<MessageCircle className="h-[22px] w-[22px] fill-current" />}
          iconClassName="bg-gradient-to-br from-[#00b2ff] via-[#4169e1] to-[#8a3ffc] text-white"
          external
        />
      </div>

      <div className="fixed bottom-28 right-5 z-[60] hidden w-[286px] space-y-2 md:block">
        <ContactPill
          href={getTelHref(activeSales.phone)}
          label={`Hotline: ${activeSales.phone}`}
          subLabel={`${activeSales.name} • ${workTimeShort}`}
          title={workTimeFull}
          ariaLabel={`Gọi ${activeSales.name} ${activeSales.phone}`}
          icon={<PhoneCall className="h-5 w-5" />}
          iconClassName="bg-[#4169e1] text-white"
        />
        <ContactPill
          href={getZaloHref(activeSales.phone)}
          label="Tư vấn Zalo"
          subLabel={workTimeShort}
          title={workTimeFull}
          ariaLabel={`Chat Zalo với ${activeSales.name}`}
          icon={<ZaloLogo className="h-8 w-8" />}
          iconClassName="bg-white"
          external
        />
        <ContactPill
          href={messengerHref}
          label="Messenger"
          subLabel={workTimeShort}
          title={workTimeFull}
          ariaLabel="Chat Messenger với Huy Phát"
          icon={<MessageCircle className="h-5 w-5 fill-current" />}
          iconClassName="bg-gradient-to-br from-[#00b2ff] via-[#4169e1] to-[#8a3ffc] text-white"
          external
        />
      </div>
    </>
  );
}

function ContactIcon({
  href,
  title,
  ariaLabel,
  icon,
  iconClassName,
  external = false,
}: {
  href: string;
  title: string;
  ariaLabel: string;
  icon: ReactNode;
  iconClassName: string;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      title={title}
      aria-label={ariaLabel}
      className={`grid h-12 w-12 place-items-center rounded-full shadow-xl shadow-blue-950/20 ring-[3px] ring-white transition active:scale-95 ${iconClassName}`}
    >
      {icon}
    </a>
  );
}

function ContactPill({
  href,
  label,
  subLabel,
  title,
  ariaLabel,
  icon,
  iconClassName,
  external = false,
}: {
  href: string;
  label: string;
  subLabel: string;
  title?: string;
  ariaLabel: string;
  icon: ReactNode;
  iconClassName: string;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      aria-label={ariaLabel}
      title={title}
      className="group relative flex h-[52px] items-center gap-2.5 overflow-hidden rounded-full border border-blue-100 bg-white px-2 pr-3 text-slate-950 shadow-[0_10px_22px_rgba(15,23,42,0.13)] ring-1 ring-white transition hover:-translate-y-0.5 hover:border-[#4169e1]/35 hover:shadow-[0_18px_38px_rgba(65,105,225,0.2)] md:h-[60px] md:gap-3 md:px-2.5 md:pr-4 md:shadow-[0_12px_26px_rgba(15,23,42,0.13)]"
    >
      <span className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-blue-100 to-transparent" />
      <span className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-full shadow-lg shadow-blue-950/15 ring-[3px] ring-white md:h-11 md:w-11 md:ring-4 ${iconClassName}`}>{icon}</span>
      <span className="min-w-0 leading-none">
        <b className="block truncate text-[13px] font-black leading-5 tracking-wide text-slate-950 md:text-[15px]">{label}</b>
        <span className="block truncate text-[10px] font-bold leading-4 text-slate-500 md:text-[11px]">{subLabel}</span>
      </span>
    </a>
  );
}

function ZaloLogo({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 169 169" aria-hidden="true">
      <g fill="#FEFEFE">
        <path d="M81.31 147.51C73.03 146.01 62.27 142.69 57.03 140.01C53.52 138.22 53.26 138.22 47.96 140.01C42.2 141.95 30 143.71 30 142.61C30 142.25 31.19 140.16 32.65 137.95C34.26 135.53 35.48 132.04 35.76 129.11C36.18 124.8 35.83 123.67 32.6 118.88C27.8 111.77 23.54 100.53 21.46 89.48C19.38 78.41 19.91 56.93 22.51 47C25.12 37.05 32.08 23.16 37.42 17.27C41.38 12.88 43.24 11.7 48.83 9.97C52.5 8.83 60.45 7.42 66.5 6.84C79.65 5.56 105.73 6.44 115.31 8.48C132.56 12.14 148.17 24.07 155.26 39C161.25 51.63 162.46 59.29 162.41 84.5C162.35 109.96 161.2 117.18 155.26 129C151.83 135.85 151.02 136.74 146 139.23C138.4 143.01 129.39 145.92 120.24 147.55C110.62 149.27 90.86 149.25 81.31 147.51ZM69.07 96.96C70.16 96.38 71 94.88 71 93.5C71 91.09 70.9 91.06 60.1 90.78L49.2 90.5L55.65 82.5C67.24 68.12 71 62.83 71 60.9C71 59.11 70.06 59 55.5 59H40V66H50C55.5 66 60 66.23 60 66.5C60 66.78 55.28 72.85 49.5 80C42.43 88.75 39 93.82 39 95.5V98H53.07C60.85 98 68 97.54 69.07 96.96ZM92.31 96.65C95.03 95.51 95.75 95.51 96.81 96.65C97.51 97.39 98.96 98 100.04 98C101.9 98 102 97.23 102 83V68H99.08C97.48 68 96 68.51 95.79 69.14C95.5 70 94.87 70 93.27 69.14C89.91 67.35 82.88 67.77 79.24 69.99C69.28 76.07 69.71 90.28 80.01 95.73C84.96 98.34 87.75 98.55 92.31 96.65ZM81.63 88.93C79.61 87.34 79 85.97 79 83.04C79 77.45 81.74 74.55 87 74.55C92.26 74.55 95 77.45 95 83.04C95 87.5 91.49 91 87 91C85.5 91 83.08 90.07 81.63 88.93ZM114 78.5V59H107V77.92C107 97.87 106.97 97.75 111.75 97.92L114 98V78.5ZM139.6 96.1C145.51 93.41 148.36 88.38 147.8 81.62C147.27 75.22 144.92 71.73 139.25 68.93C126.45 62.59 113 77.2 119.86 89.99C121.91 93.82 128.76 98.01 132.91 97.98C134.33 97.97 137.34 97.12 139.6 96.1ZM127.63 88.93C125.58 87.31 125 85.98 125 82.88C125 75.05 132.79 71.34 138.64 76.37C146.86 83.44 136.16 95.64 127.63 88.93Z" />
      </g>
      <g fill="#0166F7">
        <path d="M59.5 161C34.25 157.2 16.16 141.34 9.33 117C6.67 107.51 6.63 61.66 9.27 52.07C13.3 37.48 22.97 23.88 34.25 16.94L39.34 13.81L36.76 16.87C31.86 22.69 27.08 31.64 24.11 40.55C15.21 67.22 18.58 98.11 32.84 120.45C34.58 123.17 36 126.09 35.99 126.95C35.98 130.34 33.79 136.09 31.46 138.86C30.11 140.47 29 142.13 29 142.54C29 143.78 44.18 142.25 49.16 140.51C53.59 138.95 54.02 138.97 57.66 140.8C69.18 146.58 83.22 149.41 100.5 149.42C116.86 149.43 127.25 147.59 139.93 142.45C144.57 140.57 148.52 139.19 148.71 139.38C148.9 139.57 146.25 142.33 142.81 145.52C134.63 153.09 123.47 158.44 111.62 160.48C102.18 162.1 69.01 162.43 59.5 161Z" />
        <path d="M79.3 95.04C71.58 90.34 70.35 79.42 76.8 72.97C81.5 68.27 86.43 67.08 92.07 69.3C94.23 70.14 96 70.43 96 69.92C96 69.41 97.35 69 99 69H102V83C102 96.94 101.99 97 99.7 97C98.43 97 96.91 96.51 96.31 95.91C95.52 95.12 94.65 95.12 93.17 95.91C89.93 97.64 82.84 97.2 79.3 95.04ZM93.75 88.45C98.82 82.68 94.77 74.1 86.94 74.03C78.07 73.95 74.75 85.38 82.28 90.07C86.31 92.58 90.65 91.97 93.75 88.45Z" />
        <path d="M125.3 95.04C121.24 92.57 118.68 87.67 118.67 82.38C118.66 71.63 129.69 64.91 139.62 69.62C150 74.55 150.21 90.22 139.97 95.52C135.94 97.6 129.13 97.38 125.3 95.04ZM139.75 88.45C144.95 82.54 140.99 74 133.05 74C123.95 74 120.6 85.29 128.28 90.07C132.31 92.58 136.65 91.97 139.75 88.45Z" />
        <path d="M39 96.59C39 94.51 42.25 89.72 50.93 79L61.05 66.5L50.52 66.22L40 65.93V60H55C68.96 60 70 60.13 70 61.86C70 62.88 65.28 69.61 59.5 76.81C53.72 84.01 49 90.15 49 90.45C49 90.75 53.75 91 59.57 91H70.13L69.82 93.75L69.5 96.5L54.25 96.78C45.86 96.93 39 96.84 39 96.59Z" />
        <path d="M107.61 95.42C107.27 94.55 107 86.22 107 76.92V60H113V97H110.61C109.29 97 107.94 96.29 107.61 95.42Z" />
      </g>
    </svg>
  );
}
