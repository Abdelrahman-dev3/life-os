export type BlockedPlan = "pro" | "team" | null;

export function blockedCheckoutPresentation(plan: BlockedPlan, checkoutAvailable: boolean) {
  if (!plan || checkoutAvailable) return null;
  return {
    title: "لم تتغير باقتك بعد",
    description: `اختيار باقة ${plan === "team" ? "فريق" : "احترافية"} محفوظ لهذه الجلسة. فعّل Stripe من إعدادات الدفع لإكمال Checkout وتحديث الاشتراك بأمان.`,
  };
}
