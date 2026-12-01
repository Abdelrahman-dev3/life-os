import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { message } from "@/lib/i18nMessages";
import { useLocale } from "@/contexts/LocaleContext";
import { CheckCircle2, Sparkles, X } from "lucide-react";
import { Link } from "wouter";

export default function OnboardingNudge() {
  const utils = trpc.useUtils();
  const { locale } = useLocale();
  const preferences = trpc.preferences.get.useQuery();
  const update = trpc.preferences.update.useMutation({ onSuccess: () => void utils.preferences.get.invalidate() });
  const track = trpc.product.track.useMutation();
  const complete = () => { update.mutate({ onboardingCompleted: true }); track.mutate({ eventType: "onboarding_completed" }); };
  if (preferences.isLoading || preferences.data?.onboardingCompletedAt) return null;
  return <section className="onboarding-nudge"><div className="onboarding-icon"><Sparkles size={18} /></div><div><span>{message("onboarding.kicker", locale)}</span><h2>{message("onboarding.title", locale)}</h2><p>{message("onboarding.body", locale)}</p><div className="onboarding-actions"><Link href="/tasks"><Button size="sm">إضافة أول مهمة</Button></Link><Link href="/plan"><Button size="sm" variant="outline">تحديد هدف أسبوعي</Button></Link><button onClick={complete}>أتممت الإعداد <CheckCircle2 size={14} /></button></div></div><button className="onboarding-dismiss" onClick={complete} aria-label="إخفاء التهيئة"><X size={16} /></button></section>;
}
