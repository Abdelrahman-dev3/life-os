import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { blockedCheckoutPresentation } from "@/lib/subscriptionUi";
import { Check, CreditCard, Crown, Sparkles, UsersRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const plans = [
  { key: "free", title: "شخصي", price: "0", icon: Sparkles, detail: "للبداية الهادئة", features: ["مهام وأهداف شخصية", "مجالات الحياة الأساسية", "تصفية وفرز متقدم"] },
  { key: "pro", title: "احترافي", price: "49", icon: Crown, detail: "لإيقاع أكثر تخصيصًا", features: ["كل مزايا الشخصي", "مراجعات وتحليلات أعمق", "أدوات مساعد LIFE المتقدمة"] },
  { key: "team", title: "فريق", price: "149", icon: UsersRound, detail: "للمساحات المشتركة", features: ["كل مزايا الاحترافي", "دعوات وأدوار فريق", "مساحة إدارة وتعاون أوضح"] },
] as const;

export default function BillingPage() {
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const subscription = trpc.subscription.get.useQuery(undefined, { enabled: isAuthenticated });
  const [blockedPlan, setBlockedPlan] = useState<"pro" | "team" | null>(null);
  const prepareCheckout = trpc.subscription.prepareCheckout.useMutation({ onSuccess: result => { setBlockedPlan(result.plan); toast.info("الترقية جاهزة، والدفع يحتاج إعدادًا واحدًا", { description: "أضف مفاتيح Stripe من Settings → Payment ليتم فتح Checkout الآمن." }); }, onError: error => toast.error(error.message) });
  const setDemoPlan = trpc.subscription.setDemoPlan.useMutation({ onSuccess: async result => { await utils.subscription.get.invalidate(); setBlockedPlan(null); toast.success("تم تغيير الباقة التجريبية", { description: `أنت الآن تختبر باقة ${result.plan === "team" ? "فريق" : result.plan === "pro" ? "احترافية" : "شخصي"} دون أي رسوم أو عملية دفع.` }); }, onError: error => toast.error(error.message) });
  if (!isAuthenticated) return <div className="billing-access"><CreditCard size={26} /><h1>اختر ما يناسب إيقاعك</h1><p>أنشئ حسابًا أو سجّل الدخول لرؤية حالة الاشتراك وإدارة الباقة.</p><Button onClick={startLogin}>إنشاء حساب أو تسجيل الدخول</Button></div>;
  const currentPlan = subscription.data?.plan || "free";
  const blockedCheckout = blockedCheckoutPresentation(blockedPlan, Boolean(subscription.data?.checkoutAvailable));
  const demoMode = subscription.data?.mode === "demo";
  const choosePlan = (plan: "free" | "pro" | "team") => { if (plan === currentPlan) return toast.message("هذه هي باقتك الحالية"); if (demoMode) return setDemoPlan.mutate({ plan }); if (plan === "free") return toast.message("يمكنك البقاء على الباقة المجانية"); prepareCheckout.mutate({ plan }); };
  const pending = prepareCheckout.isPending || setDemoPlan.isPending;
  return <div className="billing-page"><section className="billing-hero"><span><CreditCard size={15} /> الاشتراك والباقات</span><h1>باقة تناسب طريقتك في التقدم.</h1><p>ابدأ مجانًا، ثم اختر مستوى الدعم والتعاون الذي تحتاجه عندما يكبر إيقاعك.</p><div className="billing-status"><i /> الباقة الحالية: <b>{currentPlan === "team" ? "فريق" : currentPlan === "pro" ? "احترافية" : "شخصي"}</b>{demoMode && <em>وضع تجريبي</em>}</div></section>{demoMode && <section className="billing-demo" role="status"><span><Sparkles size={18} /></span><div><b>وضع تجريبي — لا توجد مدفوعات</b><p>يمكنك تغيير الباقات لاختبار الصلاحيات ورسائل النجاح. لن يتم إنشاء Checkout أو سحب أي مبلغ.</p></div></section>}{blockedCheckout && <section className="billing-blocked" role="status"><span><CreditCard size={18} /></span><div><b>{blockedCheckout.title}</b><p>{blockedCheckout.description}</p></div></section>}<section className="billing-plans">{plans.map(plan => { const Icon = plan.icon; const current = plan.key === currentPlan; return <article key={plan.key} className={plan.key === "pro" ? "billing-plan featured" : "billing-plan"}><span className="plan-icon"><Icon size={19} /></span>{plan.key === "pro" && <em>الأكثر توازنًا</em>}<h2>{plan.title}</h2><p>{plan.detail}</p><strong><small>ر.س</small>{plan.price}<i>/ شهريًا</i></strong><ul>{plan.features.map(feature => <li key={feature}><Check size={14} /> {feature}</li>)}</ul><Button variant={current ? "outline" : "default"} disabled={pending} onClick={() => choosePlan(plan.key)}>{current ? "الباقة الحالية" : pending ? "جارِ التحديث..." : demoMode ? `تجربة ${plan.title}` : `اختيار ${plan.title}`}</Button></article>; })}</section><section className={`billing-note ${subscription.data?.checkoutAvailable ? "ready" : ""}`}><CreditCard size={17} /><div><b>{demoMode ? "وضع الاشتراك التجريبي فعّال" : subscription.data?.checkoutAvailable ? "الدفع الآمن مهيأ" : "الدفع الآمن بانتظار التفعيل"}</b><p>{demoMode ? "يمكنك العودة إلى الباقة الشخصية في أي وقت من هذه الصفحة. ستبقى كل التغييرات محاكاة حتى تفعيل Stripe." : subscription.data?.checkoutAvailable ? "سيتم فتح Stripe Checkout عند اختيار الباقة، ويمكن إدارة الفواتير من بوابة العميل." : "أضف مفاتيح Stripe الخاصة بمشروعك من Settings → Payment لتظهر صفحة Checkout وإدارة الفواتير."}</p></div></section></div>;
}
