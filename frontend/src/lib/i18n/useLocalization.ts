"use client";

import { useCallback, useMemo } from "react";
import {
  fallbackExchangeRates,
  getCurrencyConfig,
  getLanguageConfig,
  regionalTaxProfiles,
  type CurrencyCode,
} from "@/lib/i18n/config";
import { translate, type MessageKey } from "@/lib/i18n/messages";
import { useLocalizationStore } from "@/stores/localization.store";

export function useLocalization() {
  const language = useLocalizationStore((state) => state.language);
  const currency = useLocalizationStore((state) => state.currency);
  const rates = useLocalizationStore((state) => state.rates);
  const ratesUpdatedAt = useLocalizationStore((state) => state.ratesUpdatedAt);
  const setLanguage = useLocalizationStore((state) => state.setLanguage);
  const setCurrency = useLocalizationStore((state) => state.setCurrency);
  const languageConfig = getLanguageConfig(language);
  const currencyConfig = getCurrencyConfig(currency);
  const taxProfile = regionalTaxProfiles[language];

  const convertCurrency = useCallback(
    (valueVnd: number, targetCurrency: CurrencyCode = currency) => {
      const rate = rates[targetCurrency] ?? fallbackExchangeRates[targetCurrency] ?? 1;
      return valueVnd * rate;
    },
    [currency, rates],
  );

  const formatCurrency = useCallback(
    (valueVnd: number, targetCurrency: CurrencyCode = currency) => {
      const targetConfig = getCurrencyConfig(targetCurrency);
      const convertedValue = convertCurrency(valueVnd, targetCurrency);

      return new Intl.NumberFormat(languageConfig.locale, {
        style: "currency",
        currency: targetCurrency,
        maximumFractionDigits: targetConfig.fractionDigits,
        minimumFractionDigits: targetConfig.fractionDigits,
      }).format(convertedValue);
    },
    [convertCurrency, currency, languageConfig.locale],
  );

  const formatNumber = useCallback(
    (value: number) => new Intl.NumberFormat(languageConfig.locale).format(value),
    [languageConfig.locale],
  );

  const formatDate = useCallback(
    (value: string | number | Date, options?: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(languageConfig.locale, {
        timeZone: languageConfig.timeZone,
        ...options,
      }).format(new Date(value)),
    [languageConfig.locale, languageConfig.timeZone],
  );

  const t = useCallback(
    (key: MessageKey | string, fallback?: string, values?: Record<string, string | number>) =>
      translate(language, key, fallback, values),
    [language],
  );

  const tax = useMemo(
    () => ({
      ...taxProfile,
      rate: taxProfile.vatRate,
      calculate: (valueVnd: number) => valueVnd * taxProfile.vatRate,
      format: (valueVnd: number) => formatCurrency(valueVnd * taxProfile.vatRate),
    }),
    [formatCurrency, taxProfile],
  );

  return {
    language,
    currency,
    languageConfig,
    currencyConfig,
    rates,
    ratesUpdatedAt,
    tax,
    t,
    setLanguage,
    setCurrency,
    convertCurrency,
    formatCurrency,
    formatNumber,
    formatDate,
  };
}
