"use client";

import React from "react";
import {
  fallbackExchangeRates,
  getLanguageConfig,
  isCurrencyCode,
  type CurrencyCode,
} from "@/lib/i18n/config";
import { useLocalizationStore } from "@/stores/localization.store";

type RatesResponse =
  | { rates?: Partial<Record<CurrencyCode, number>>; updatedAt?: string; date?: string }
  | Partial<Record<CurrencyCode, number>>;

function normalizeRates(payload: RatesResponse) {
  const source = "rates" in payload && payload.rates ? payload.rates : payload;
  const rates: Partial<Record<CurrencyCode, number>> = {};

  Object.entries(source).forEach(([code, value]) => {
    if (isCurrencyCode(code) && typeof value === "number" && Number.isFinite(value) && value > 0) {
      rates[code] = value;
    }
  });

  return rates;
}

export function LocalizationProvider({ children }: { children: React.ReactNode }) {
  const language = useLocalizationStore((state) => state.language);
  const hydrate = useLocalizationStore((state) => state.hydrate);
  const setRates = useLocalizationStore((state) => state.setRates);

  React.useEffect(() => {
    hydrate();
  }, [hydrate]);

  React.useEffect(() => {
    const config = getLanguageConfig(language);
    document.documentElement.lang = config.code;
    document.documentElement.dir = config.dir;
  }, [language]);

  React.useEffect(() => {
    const exchangeRateUrl = process.env.NEXT_PUBLIC_EXCHANGE_RATE_URL;
    if (!exchangeRateUrl) {
      setRates(fallbackExchangeRates, "fallback");
      return;
    }

    const controller = new AbortController();

    fetch(exchangeRateUrl, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(response.statusText))))
      .then((payload: RatesResponse) => {
        const rates = normalizeRates(payload);
        if (Object.keys(rates).length > 0) {
          setRates(rates, "updatedAt" in payload ? payload.updatedAt ?? payload.date : undefined);
        }
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setRates(fallbackExchangeRates, "fallback");
      });

    return () => controller.abort();
  }, [setRates]);

  return <>{children}</>;
}
