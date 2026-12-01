import { formatLocaleDate } from "@/lib/localeFormat";
import { useLocale } from "@/contexts/LocaleContext";
import { Activity } from "lucide-react";

type ActivityItem = { id: number; recordId: number; action: "created" | "status_changed"; metadata: unknown; createdAt: Date | string; actorName: string | null; actorEmail: string | null };

export default function WorkspaceActivityPanel({ activities }: { activities: ActivityItem[] }) {
  const { locale } = useLocale();
  return <section className="team-panel workspace-activity"><div className="team-panel-head"><div><span>نشاط التعاون</span><h2>آخر ما حدث في العناصر المشتركة</h2></div></div>{activities.length ? <div className="workspace-activity-list">{activities.map(item => <article key={item.id}><span><Activity size={14} /></span><div><b>{item.actorName || item.actorEmail || "عضو في الفريق"}</b><p>{item.action === "created" ? "أضاف سجلًا مشتركًا" : "حدّث حالة سجل مشترك"} · {formatLocaleDate(item.createdAt, locale, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</p></div></article>)}</div> : <div className="team-empty"><Activity size={20} /> سيظهر هنا نشاط السجلات المشتركة عند بدء التعاون.</div>}</section>;
}
