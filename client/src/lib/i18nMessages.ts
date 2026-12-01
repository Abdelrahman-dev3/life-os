import type { Locale } from "@/contexts/LocaleContext";

export const messages = {
  "onboarding.kicker": { ar: "خطوة البداية", en: "Getting started" },
  "onboarding.title": { ar: "اجعل LIFE OS مفيدًا لك خلال دقائق", en: "Make LIFE OS useful in minutes" },
  "onboarding.body": { ar: "ابدأ بمهمة واحدة، ثم أضف هدفًا صغيرًا. تظل سجلاتك الشخصية خاصة بحسابك.", en: "Start with one task, then add a small goal. Your personal records stay private to your account." },
  "review.kicker": { ar: "مراجعة الأسبوع", en: "Weekly review" },
  "review.title": { ar: "لحظة قصيرة لرؤية ما تقدّم", en: "A short moment to see your progress" },
  "privacy.export": { ar: "تنزيل بياناتي", en: "Download my data" },
  "privacy.deletion": { ar: "طلب حذف الحساب", en: "Request account deletion" },
} as const;

export type MessageKey = keyof typeof messages;

export function message(key: MessageKey, locale: Locale) {
  return messages[key][locale];
}
