import type { Locale } from "@/contexts/LocaleContext";

const localeTag = (locale: Locale) => locale === "ar" ? "ar-SA" : "en-US";

export function formatLocaleDate(value: Date | string | number, locale: Locale, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) {
  return new Intl.DateTimeFormat(localeTag(locale), options).format(new Date(value));
}

export function formatLocaleNumber(value: number, locale: Locale) {
  return new Intl.NumberFormat(localeTag(locale)).format(value);
}

export function formatLocaleCurrency(value: number, locale: Locale, currency = "SAR") {
  return new Intl.NumberFormat(localeTag(locale), { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
}
