"use client";

import { create } from "zustand";
import {
  defaultCurrency,
  defaultCurrencyForLanguage,
  defaultLanguage,
  detectLanguageFromNavigator,
  fallbackExchangeRates,
  isCurrencyCode,
  isLanguageCode,
  type CurrencyCode,
  type LanguageCode,
} from "@/lib/i18n/config";

const languageStorageKey = "hp-language-preference";
const currencyStorageKey = "hp-currency-preference";

interface LocalizationState {
  language: LanguageCode;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  ratesUpdatedAt?: string;
  isHydrated: boolean;
  hydrate: () => void;
  setLanguage: (language: LanguageCode, options?: { keepCurrency?: boolean }) => void;
  setCurrency: (currency: CurrencyCode) => void;
  setRates: (rates: Partial<Record<CurrencyCode, number>>, updatedAt?: string) => void;
}

function readStoredLanguage() {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(languageStorageKey);
  return isLanguageCode(stored) ? stored : null;
}

function readStoredCurrency() {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(currencyStorageKey);
  return isCurrencyCode(stored) ? stored : null;
}

function detectBrowserLanguage() {
  if (typeof navigator === "undefined") return defaultLanguage;
  return detectLanguageFromNavigator(navigator.languages?.[0] ?? navigator.language);
}

function persist(language: LanguageCode, currency: CurrencyCode) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(languageStorageKey, language);
  window.localStorage.setItem(currencyStorageKey, currency);
}

export const useLocalizationStore = create<LocalizationState>((set, get) => ({
  language: defaultLanguage,
  currency: defaultCurrency,
  rates: fallbackExchangeRates,
  isHydrated: false,
  hydrate: () => {
    if (get().isHydrated) return;

    const detectedLanguage = readStoredLanguage() ?? detectBrowserLanguage();
    const detectedCurrency = readStoredCurrency() ?? defaultCurrencyForLanguage(detectedLanguage);
    persist(detectedLanguage, detectedCurrency);

    set({
      language: detectedLanguage,
      currency: detectedCurrency,
      isHydrated: true,
    });
  },
  setLanguage: (language, options) => {
    const nextCurrency = options?.keepCurrency ? get().currency : defaultCurrencyForLanguage(language);
    persist(language, nextCurrency);
    set({ language, currency: nextCurrency, isHydrated: true });
  },
  setCurrency: (currency) => {
    persist(get().language, currency);
    set({ currency, isHydrated: true });
  },
  setRates: (rates, updatedAt) => {
    set((state) => ({
      rates: { ...state.rates, ...rates },
      ratesUpdatedAt: updatedAt ?? new Date().toISOString(),
    }));
  },
}));
