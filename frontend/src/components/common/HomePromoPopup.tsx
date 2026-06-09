"use client";

import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Gift, ShieldCheck, Sparkles, Truck, X } from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5171/api";
const POPUP_SECTION_KEY = "home-promo-popup";
const SESSION_KEY_PREFIX = "huyphat_home_promo_seen";

type HomepageSection = {
  id: string;
  key: string;
  title: string;
  payloadJson: string;
  sortOrder: number;
  isActive: boolean;
  updatedAt?: string | null;
};

export type PromoPopupSettings = {
  enabled: boolean;
  eyebrow: string;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  primaryText: string;
  primaryUrl: string;
  secondaryText: string;
  secondaryUrl: string;
  noteTitle: string;
  noteText: string;
  benefits: string[];
  delayMs: number;
};

export const defaultPromoPopupSettings: PromoPopupSettings = {
  enabled: true,
  eyebrow: "Ưu đãi trong hôm nay",
  title: "Nâng cấp góc làm việc, nhận báo giá nhanh hơn.",
  description:
    "Hub, cáp, dock, thiết bị mạng và phụ kiện máy tính đang có sẵn. Huy Phát hỗ trợ chọn đúng mã, đúng tồn kho và xuất VAT rõ ràng.",
  imageUrl: "/uploads/banners/52a8cf8eafa24a648a82781e64369bed.webp",
  imageAlt: "Ưu đãi hub, dock và phụ kiện Huy Phát",
  primaryText: "Mua ngay",
  primaryUrl: "/san-pham?sortBy=newest",
  secondaryText: "Xem UNITEK",
  secondaryUrl: "/landing-pages/unitek",
  noteTitle: "Hàng chính hãng, có VAT",
  noteText: "Hỗ trợ báo giá nhanh cho đại lý, cửa hàng và dự án.",
  benefits: ["Giá tốt", "Giao nhanh", "Có VAT"],
  delayMs: 650,
};

function normalizePopupSettings(payload?: Partial<PromoPopupSettings> | null): PromoPopupSettings {
  const next = {
    ...defaultPromoPopupSettings,
    ...(payload || {}),
  };

  return {
    ...next,
    enabled: next.enabled !== false,
    eyebrow: next.eyebrow?.trim() || defaultPromoPopupSettings.eyebrow,
    title: next.title?.trim() || defaultPromoPopupSettings.title,
    description: next.description?.trim() || defaultPromoPopupSettings.description,
    imageUrl: next.imageUrl?.trim() || defaultPromoPopupSettings.imageUrl,
    imageAlt: next.imageAlt?.trim() || defaultPromoPopupSettings.imageAlt,
    primaryText: next.primaryText?.trim() || defaultPromoPopupSettings.primaryText,
    primaryUrl: next.primaryUrl?.trim() || defaultPromoPopupSettings.primaryUrl,
    secondaryText: next.secondaryText?.trim() || defaultPromoPopupSettings.secondaryText,
    secondaryUrl: next.secondaryUrl?.trim() || defaultPromoPopupSettings.secondaryUrl,
    noteTitle: next.noteTitle?.trim() || defaultPromoPopupSettings.noteTitle,
    noteText: next.noteText?.trim() || defaultPromoPopupSettings.noteText,
    benefits: Array.isArray(next.benefits)
      ? next.benefits.map((item) => item.trim()).filter(Boolean).slice(0, 3)
      : defaultPromoPopupSettings.benefits,
    delayMs: Math.min(Math.max(Number(next.delayMs) || defaultPromoPopupSettings.delayMs, 0), 10000),
  };
}

function parsePopupSettings(payloadJson?: string) {
  if (!payloadJson) return defaultPromoPopupSettings;

  try {
    return normalizePopupSettings(JSON.parse(payloadJson) as Partial<PromoPopupSettings>);
  } catch {
    return defaultPromoPopupSettings;
  }
}

export function HomePromoPopup() {
  const [visible, setVisible] = useState(false);
  const [settings, setSettings] = useState(defaultPromoPopupSettings);
  const [version, setVersion] = useState("default");
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadPopup() {
      try {
        const response = await axios.get<HomepageSection[]>(`${API_BASE_URL}/homepage-sections`);
        const section = response.data.find((item) => item.key === POPUP_SECTION_KEY);
        if (!section || cancelled) {
          if (!cancelled) setIsReady(true);
          return;
        }

        setSettings(parsePopupSettings(section.payloadJson));
        setVersion(section.updatedAt || section.id);
        setIsReady(true);
      } catch {
        if (!cancelled) {
          setSettings(defaultPromoPopupSettings);
          setVersion("default");
          setIsReady(true);
        }
      }
    }

    loadPopup();

    return () => {
      cancelled = true;
    };
  }, []);

  const sessionKey = useMemo(() => `${SESSION_KEY_PREFIX}:${version}`, [version]);

  useEffect(() => {
    if (!isReady || !settings.enabled) return;
    const seen = sessionStorage.getItem(sessionKey);
    if (seen) return;

    const timer = window.setTimeout(() => setVisible(true), settings.delayMs);
    return () => window.clearTimeout(timer);
  }, [isReady, sessionKey, settings.delayMs, settings.enabled]);

  function close() {
    sessionStorage.setItem(sessionKey, "1");
    setVisible(false);
  }

  if (!visible || !settings.enabled) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/62 px-3 py-6 backdrop-blur-sm">
      <div className="relative w-full max-w-[880px] overflow-hidden rounded-[30px] border border-white/40 bg-white shadow-[0_35px_110px_rgba(15,23,42,0.42)]">
        <button
          type="button"
          onClick={close}
          aria-label="Đóng khuyến mãi"
          className="absolute right-3 top-3 z-20 grid h-11 w-11 place-items-center rounded-full bg-slate-950/85 text-white shadow-lg transition hover:scale-105 hover:bg-[#d70018]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid md:grid-cols-[0.94fr_1.06fr]">
          <div className="relative min-h-[260px] overflow-hidden bg-[#f4f7fb] md:min-h-[520px]">
            <Image
              src={settings.imageUrl}
              alt={settings.imageAlt}
              fill
              priority
              sizes="(min-width: 768px) 420px, 100vw"
              className="object-cover object-center"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(15,23,42,0.58))]" />
            <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/30 bg-white/88 p-3 shadow-lg backdrop-blur">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <ShieldCheck className="h-4 w-4 text-[#4169e1]" />
                {settings.noteTitle}
              </div>
              <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">{settings.noteText}</p>
            </div>
          </div>

          <div className="relative overflow-hidden bg-white p-5 md:p-7">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_94%_8%,rgba(255,148,24,0.16),transparent_28%),radial-gradient(circle_at_12%_92%,rgba(65,105,225,0.12),transparent_32%)]" />
            <div className="relative">
              <div className="inline-flex items-center gap-2 rounded-full border border-red-100 bg-red-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#d70018]">
                <Gift className="h-4 w-4" />
                {settings.eyebrow}
              </div>

              <h2 className="mt-4 text-3xl font-bold leading-tight tracking-normal text-slate-950 md:text-5xl">{settings.title}</h2>
              <p className="mt-4 text-sm font-medium leading-7 text-slate-500 md:text-base">{settings.description}</p>

              <div className="mt-5 grid gap-2 sm:grid-cols-3">
                {settings.benefits.map((label, index) => {
                  const icons = [Sparkles, Truck, CheckCircle2];
                  const PromoIcon = icons[index] || Sparkles;
                  return (
                    <div key={label} className="rounded-2xl border border-slate-200 bg-white/80 p-3 shadow-sm">
                      <PromoIcon className="h-5 w-5 text-[#4169e1]" />
                      <p className="mt-2 text-sm font-bold text-slate-900">{label}</p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={settings.primaryUrl}
                  onClick={close}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#d70018] px-5 text-sm font-bold text-white shadow-[0_18px_36px_rgba(215,0,24,0.24)] transition hover:bg-[#b80014]"
                >
                  {settings.primaryText}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={settings.secondaryUrl}
                  onClick={close}
                  className="inline-flex h-12 items-center justify-center rounded-2xl border border-slate-200 px-5 text-sm font-bold text-slate-700 transition hover:border-[#4169e1]/30 hover:text-[#4169e1]"
                >
                  {settings.secondaryText}
                </Link>
              </div>

              <button type="button" onClick={close} className="mt-4 text-xs font-bold text-slate-400 transition hover:text-slate-700">
                Để tôi xem sau
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
