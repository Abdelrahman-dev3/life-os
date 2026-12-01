import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, CalendarCheck2 } from "lucide-react";
import { Link } from "wouter";

export default function WeeklyReviewCard({ completedTasks, totalTasks }: { completedTasks: number; totalTasks: number }) {
  const utils = trpc.useUtils();
  const preferences = trpc.preferences.get.useQuery();
  const update = trpc.preferences.update.useMutation({ onSuccess: () => void utils.preferences.get.invalidate() });
  const track = trpc.product.track.useMutation();
  const dismissedAt = preferences.data?.weeklyReviewDismissedAt ? new Date(preferences.data.weeklyReviewDismissedAt) : null;
  const sameWeek = dismissedAt ? Date.now() - dismissedAt.getTime() < 1000 * 60 * 60 * 24 * 7 : false;
  if (preferences.isLoading || sameWeek) return null;
  const nextStep = totalTasks - completedTasks > 0 ? "اختر مهمة واحدة تنهي بها أسبوعك بهدوء." : "اختر هدفًا صغيرًا يمنح الأسبوع القادم اتجاهًا واضحًا.";
  return <section className="weekly-review"><div className="weekly-review-icon"><CalendarCheck2 size={19} /></div><div><span>مراجعة الأسبوع</span><h2>لحظة قصيرة لرؤية ما تقدّم</h2><p>أنجزت {completedTasks} من {totalTasks} من المهام الحديثة. {nextStep}</p><div><Link href="/tasks"><Button size="sm">مراجعة مهامي <ArrowLeft size={14} /></Button></Link><Link href="/plan"><Button size="sm" variant="outline">تحديد خطوة الأسبوع القادم</Button></Link></div></div><button onClick={() => { update.mutate({ weeklyReviewDismissed: true }); track.mutate({ eventType: "weekly_review_completed" }); }} aria-label="إنهاء مراجعة الأسبوع">تمت المراجعة</button></section>;
}
