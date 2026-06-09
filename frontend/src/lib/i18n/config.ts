export const supportedLanguages = [
  {
    code: "vi",
    label: "Vietnamese",
    nativeLabel: "Tiếng Việt",
    shortLabel: "VI",
    locale: "vi-VN",
    dir: "ltr",
    timeZone: "Asia/Ho_Chi_Minh",
    defaultCurrency: "VND",
  },
  {
    code: "en",
    label: "English",
    nativeLabel: "English",
    shortLabel: "EN",
    locale: "en-US",
    dir: "ltr",
    timeZone: "America/New_York",
    defaultCurrency: "USD",
  },
  {
    code: "zh",
    label: "Chinese",
    nativeLabel: "中文",
    shortLabel: "ZH",
    locale: "zh-CN",
    dir: "ltr",
    timeZone: "Asia/Shanghai",
    defaultCurrency: "CNY",
  },
  {
    code: "th",
    label: "Thai",
    nativeLabel: "ไทย",
    shortLabel: "TH",
    locale: "th-TH",
    dir: "ltr",
    timeZone: "Asia/Bangkok",
    defaultCurrency: "THB",
  },
  {
    code: "id",
    label: "Indonesian",
    nativeLabel: "Indonesia",
    shortLabel: "ID",
    locale: "id-ID",
    dir: "ltr",
    timeZone: "Asia/Jakarta",
    defaultCurrency: "IDR",
  },
  {
    code: "fil",
    label: "Filipino",
    nativeLabel: "Filipino",
    shortLabel: "PH",
    locale: "fil-PH",
    dir: "ltr",
    timeZone: "Asia/Manila",
    defaultCurrency: "PHP",
  },
] as const;

export const supportedCurrencies = [
  { code: "VND", label: "Vietnam Dong", symbol: "đ", locale: "vi-VN", rateFromVnd: 1, fractionDigits: 0 },
  { code: "USD", label: "US Dollar", symbol: "$", locale: "en-US", rateFromVnd: 0.000039, fractionDigits: 2 },
  { code: "CNY", label: "Chinese Yuan", symbol: "¥", locale: "zh-CN", rateFromVnd: 0.00028, fractionDigits: 2 },
  { code: "THB", label: "Thai Baht", symbol: "฿", locale: "th-TH", rateFromVnd: 0.00142, fractionDigits: 2 },
  { code: "IDR", label: "Indonesian Rupiah", symbol: "Rp", locale: "id-ID", rateFromVnd: 0.64, fractionDigits: 0 },
  { code: "PHP", label: "Philippine Peso", symbol: "₱", locale: "fil-PH", rateFromVnd: 0.00226, fractionDigits: 2 },
] as const;

export const regionalTaxProfiles = {
  vi: { label: "Vietnam VAT", vatRate: 0.1 },
  en: { label: "Export estimate", vatRate: 0 },
  zh: { label: "China VAT reference", vatRate: 0.13 },
  th: { label: "Thailand VAT reference", vatRate: 0.07 },
  id: { label: "Indonesia VAT reference", vatRate: 0.11 },
  fil: { label: "Philippines VAT reference", vatRate: 0.12 },
} as const;

export type LanguageCode = (typeof supportedLanguages)[number]["code"];
export type CurrencyCode = (typeof supportedCurrencies)[number]["code"];

export const defaultLanguage: LanguageCode = "vi";
export const defaultCurrency: CurrencyCode = "VND";

export const fallbackExchangeRates = supportedCurrencies.reduce(
  (rates, currency) => ({ ...rates, [currency.code]: currency.rateFromVnd }),
  {} as Record<CurrencyCode, number>,
);

export function getLanguageConfig(code: string | null | undefined) {
  return supportedLanguages.find((item) => item.code === code) ?? supportedLanguages[0];
}

export function getCurrencyConfig(code: string | null | undefined) {
  return supportedCurrencies.find((item) => item.code === code) ?? supportedCurrencies[0];
}

export function isLanguageCode(value: string | null | undefined): value is LanguageCode {
  return Boolean(value && supportedLanguages.some((item) => item.code === value));
}

export function isCurrencyCode(value: string | null | undefined): value is CurrencyCode {
  return Boolean(value && supportedCurrencies.some((item) => item.code === value));
}

export function detectLanguageFromNavigator(value?: string): LanguageCode {
  const language = (value || "").toLowerCase();
  if (language.startsWith("zh")) return "zh";
  if (language.startsWith("th")) return "th";
  if (language.startsWith("id")) return "id";
  if (language.startsWith("fil") || language.startsWith("tl")) return "fil";
  if (language.startsWith("en")) return "en";
  return "vi";
}

export function defaultCurrencyForLanguage(language: LanguageCode): CurrencyCode {
  return getLanguageConfig(language).defaultCurrency;
}
