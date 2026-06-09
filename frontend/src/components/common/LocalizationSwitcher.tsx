"use client";

import React from "react";
import { Coins, Globe2 } from "lucide-react";
import { supportedCurrencies, supportedLanguages, type CurrencyCode, type LanguageCode } from "@/lib/i18n/config";
import { useLocalization } from "@/lib/i18n/useLocalization";

export function LocalizationSwitcher({ compact = false, variant = "light" }: { compact?: boolean; variant?: "light" | "blue" }) {
  const { language, currency, setLanguage, setCurrency, t } = useLocalization();
  const isBlue = variant === "blue";

  return (
    <div
      className={`items-center gap-1 rounded-lg border p-1 shadow-sm backdrop-blur ${
        isBlue
          ? "border-white/20 bg-white/10 ring-1 ring-white/10"
          : "border-white/70 bg-white/80 ring-1 ring-slate-200"
      } ${
        compact ? "flex" : "hidden xl:flex"
      }`}
    >
      <label className={`flex h-8 items-center gap-1 rounded-md px-1.5 text-[11px] font-semibold ${isBlue ? "text-white/85" : "text-slate-600"}`}>
        <Globe2 className={`h-3.5 w-3.5 ${isBlue ? "text-white" : "text-[#4169e1]"}`} />
        <span className="sr-only">{t("common.language")}</span>
        <select
          value={language}
          onChange={(event) => setLanguage(event.target.value as LanguageCode)}
          className={`cursor-pointer bg-transparent text-xs font-semibold outline-none ${isBlue ? "text-white" : "text-slate-800"}`}
          aria-label={t("common.language")}
        >
          {supportedLanguages.map((item) => (
            <option key={item.code} value={item.code} className="text-slate-900">
              {item.shortLabel}
            </option>
          ))}
        </select>
      </label>

      <span className={`h-5 w-px ${isBlue ? "bg-white/25" : "bg-slate-200"}`} />

      <label className={`flex h-8 items-center gap-1 rounded-md px-1.5 text-[11px] font-semibold ${isBlue ? "text-white/85" : "text-slate-600"}`}>
        <Coins className="h-3.5 w-3.5 text-[#ff9418]" />
        <span className="sr-only">{t("common.currency")}</span>
        <select
          value={currency}
          onChange={(event) => setCurrency(event.target.value as CurrencyCode)}
          className={`cursor-pointer bg-transparent text-xs font-semibold outline-none ${isBlue ? "text-white" : "text-slate-800"}`}
          aria-label={t("common.currency")}
        >
          {supportedCurrencies.map((item) => (
            <option key={item.code} value={item.code} className="text-slate-900">
              {item.code}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
