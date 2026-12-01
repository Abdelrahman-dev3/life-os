import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { LIFE_MODULES, type LifeModuleKey } from "@/lib/lifeModules";
import { trpc } from "@/lib/trpc";
import { BarChart3, CalendarDays, CheckCircle2, Circle, FileDown, Filter, FolderKanban, ListChecks, Sparkles, Target, Trophy } from "lucide-react";
import { jsPDF } from "jspdf";
import { useMemo, useState } from "react";
import { toast } from "sonner";

type Period = "all" | "week" | "month" | "quarter" | "year";
const taskStatuses = [{ value: "all", label: "كل حالات المهام" }, { value: "pending", label: "جديد" }, { value: "in_progress", label: "قيد التنفيذ" }, { value: "review", label: "المراجعة" }, { value: "completed", label: "تم الانتهاء" }] as const;
const sortOptions = [{ value: "progress_desc", label: "الأعلى تقدمًا" }, { value: "progress_asc", label: "الأقل تقدمًا" }, { value: "count_desc", label: "الأكثر سجلات" }, { value: "recent", label: "الأحدث تحديثًا" }] as const;
const moduleReportLabels: Record<LifeModuleKey, string> = { planning: "Plans", religion: "Spiritual", health: "Health", learning: "Learning", culture: "Culture", relationships: "Relationships", projects: "Projects", finance: "Finances", volunteer: "Volunteering", journal: "Journal", ideas: "Ideas", articles: "Articles", achievements: "Achievements", legacy: "My will" };

function periodStart(period: Period) { const date = new Date(); if (period === "week") date.setDate(date.getDate() - 7); if (period === "month") date.setMonth(date.getMonth() - 1); if (period === "quarter") date.setMonth(date.getMonth() - 3); if (period === "year") date.setFullYear(date.getFullYear() - 1); return period === "all" ? undefined : date.toISOString(); }
function formatPeriod(period: Period) { return ({ all: "كل الفترة", week: "آخر 7 أيام", month: "آخر 30 يومًا", quarter: "آخر 3 أشهر", year: "آخر سنة" } as Record<Period, string>)[period]; }

export default function AnalyticsPage() {
  const { isAuthenticated } = useAuth();
  const [period, setPeriod] = useState<Period>("all");
  const [selectedModules, setSelectedModules] = useState<LifeModuleKey[]>([]);
  const [taskStatus, setTaskStatus] = useState<(typeof taskStatuses)[number]["value"]>("all");
  const [sort, setSort] = useState<(typeof sortOptions)[number]["value"]>("progress_desc");
  const input = useMemo(() => ({ modules: selectedModules.length ? selectedModules : undefined, taskStatuses: taskStatus === "all" ? undefined : [taskStatus], from: periodStart(period), sort }), [period, selectedModules, sort, taskStatus]);
  const analytics = trpc.analytics.get.useQuery(input, { enabled: isAuthenticated });
  const data = analytics.data;
  const statsByModule = new Map(data?.modules.map(item => [item.module, item]) ?? []);
  const cards = LIFE_MODULES.map(module => { const stat = statsByModule.get(module.key); return { key: module.key, label: module.label, progress: stat?.progress ?? 0, count: stat?.count ?? 0, completed: stat?.completed ?? 0 }; });
  const visibleCards = selectedModules.length ? cards.filter(card => selectedModules.includes(card.key)) : cards;
  const lifeScore = visibleCards.length ? Math.round(visibleCards.reduce((sum, card) => sum + card.progress, 0) / visibleCards.length) : 0;
  const taskMetrics = data?.taskMetrics ?? { total: 0, completed: 0, inProgress: 0, review: 0 };
  const planMetrics = data?.planMetrics ?? { total: 0, completed: 0 };
  const projectMetrics = data?.projectMetrics ?? { total: 0, completed: 0 };
  function toggleModule(module: LifeModuleKey) { setSelectedModules(current => current.includes(module) ? current.filter(item => item !== module) : [...current, module]); }
  function exportPdf() {
    if (!isAuthenticated) return toast.message("سجّل الدخول أولًا لتصدير تحليلاتك الخاصة.");
    const report = new jsPDF({ unit: "pt", format: "a4" });
    const generatedAt = new Date().toLocaleString("en-GB");
    report.setProperties({ title: "LIFE OS Analytics Report", subject: "Personal analytics export", author: "LIFE OS" });
    report.setFont("helvetica", "bold");
    report.setFontSize(20);
    report.text("LIFE OS Analytics Report", 42, 52);
    report.setFont("helvetica", "normal");
    report.setFontSize(9);
    report.setTextColor(92, 105, 132);
    report.text(`Generated: ${generatedAt}`, 42, 72);
    report.text(`Period: ${formatPeriod(period)}`, 42, 86);
    report.text(`Life score: ${lifeScore}/100`, 42, 100);
    report.setDrawColor(220, 225, 236);
    report.line(42, 112, 553, 112);
    report.setTextColor(48, 60, 86);
    report.setFont("helvetica", "bold");
    report.setFontSize(12);
    report.text("Life areas", 42, 136);
    report.setFont("helvetica", "normal");
    report.setFontSize(9);
    let y = 154;
    visibleCards.forEach(card => { if (y > 700) { report.addPage(); y = 48; } report.text(`${moduleReportLabels[card.key]}  |  Progress: ${card.progress}%  |  Completed: ${card.completed}/${card.count}`, 42, y); y += 16; });
    y += 8;
    if (y > 690) { report.addPage(); y = 48; }
    report.setFont("helvetica", "bold");
    report.setFontSize(12);
    report.text("Execution summary", 42, y);
    report.setFont("helvetica", "normal");
    report.setFontSize(9);
    report.text(`Tasks: ${taskMetrics.completed}/${taskMetrics.total} completed, ${taskMetrics.inProgress} in progress, ${taskMetrics.review} in review`, 42, y + 18);
    report.text(`Plans: ${planMetrics.total} total, ${planMetrics.completed} completed`, 42, y + 34);
    report.text(`Projects: ${projectMetrics.total} total, ${projectMetrics.completed} completed`, 42, y + 50);
    report.setTextColor(122, 135, 158);
    report.setFontSize(8);
    report.text("This report contains only the signed-in user's filtered LIFE OS data.", 42, 800);
    report.save(`life-os-analytics-${new Date().toISOString().slice(0, 10)}.pdf`);
    toast.success("تم إنشاء تقرير PDF وتنزيله.");
  }

  return <div className="analytics-page" data-analytics-report="true"><section className="page-heading analytics-heading"><div><span className="page-kicker"><BarChart3 size={14} /> تحليلات LIFE OS</span><h1>لوحة التقدم المتكاملة</h1><p>عرض واحد لمؤشرات جميع مجالات حياتك، من بياناتك الشخصية فقط.</p></div><Button onClick={exportPdf} className="analytics-export"><FileDown size={15} /> حفظ تقرير PDF</Button></section>
    <section className="analytics-filter-panel"><div className="analytics-filter-head"><div><Filter size={16} /><strong>الفلاتر والتحكم</strong><small>تُطبق على السجلات والمهام ضمن حسابك فقط.</small></div><button onClick={() => { setPeriod("all"); setSelectedModules([]); setTaskStatus("all"); setSort("progress_desc"); }}>إعادة ضبط</button></div><div className="analytics-filter-grid"><label><span><CalendarDays size={13} /> الفترة</span><select value={period} onChange={event => setPeriod(event.target.value as Period)}><option value="all">كل الفترة</option><option value="week">آخر 7 أيام</option><option value="month">آخر 30 يومًا</option><option value="quarter">آخر 3 أشهر</option><option value="year">آخر سنة</option></select></label><label><span><ListChecks size={13} /> حالة المهمة</span><select value={taskStatus} onChange={event => setTaskStatus(event.target.value as typeof taskStatus)}>{taskStatuses.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label><label><span><BarChart3 size={13} /> الفرز</span><select value={sort} onChange={event => setSort(event.target.value as typeof sort)}>{sortOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label></div><div className="analytics-module-filter"><span>المجالات والأقسام</span><div>{LIFE_MODULES.map(module => <button key={module.key} className={selectedModules.includes(module.key) ? "active" : ""} onClick={() => toggleModule(module.key)}>{module.label}</button>)}</div></div></section>
    {analytics.isLoading ? <div className="module-empty"><Circle className="animate-spin" size={19} /> جارِ تجهيز تحليلاتك...</div> : analytics.isError ? <div className="module-empty"><h3>تعذر تحميل التحليلات</h3><p>تحقق من الاتصال ثم أعد المحاولة.</p><Button onClick={() => void analytics.refetch()}>إعادة المحاولة</Button></div> : <><section className="analytics-score"><div className="score-orbit"><span>{lifeScore}</span><small>/ 100</small></div><div><span className="page-kicker"><Sparkles size={14} /> مؤشر الحياة</span><h2>{lifeScore ? "إيقاعك يتشكل بوضوح" : "ابدأ بسجل صغير ليظهر إيقاعك"}</h2><p>مبني على تقدم السجلات المطابقة للفلاتر الحالية: {formatPeriod(period)}.</p></div><Target size={42} className="analytics-mark" /></section><section className="analytics-area-grid analytics-all-areas">{visibleCards.map(card => <article key={card.key} className="analytics-area"><div><span>{card.label}</span><b>{card.progress}</b></div><div className="progress-track"><span style={{ width: `${card.progress}%` }} /></div><small>{card.completed} مكتمل من {card.count} سجلات</small></article>)}</section><section className="analytics-lower analytics-kpis"><article className="analytics-panel"><div className="panel-title"><div><span className="page-kicker"><CheckCircle2 size={13} /> أداء التنفيذ</span><h2>المهام</h2></div><span className="panel-icon"><Trophy size={18} /></span></div><div className="task-number"><b>{taskMetrics.completed}</b><span>من {taskMetrics.total} مهام ضمن الفلاتر</span></div><div className="progress-track large"><span style={{ width: `${taskMetrics.total ? (taskMetrics.completed / taskMetrics.total) * 100 : 0}%` }} /></div><div className="analytics-kpi-meta"><span>{taskMetrics.inProgress} قيد التنفيذ</span><span>{taskMetrics.review} للمراجعة</span></div></article><article className="analytics-panel"><div className="panel-title"><div><span className="page-kicker"><Target size={13} /> التخطيط</span><h2>الخطط</h2></div><span className="panel-icon"><Target size={18} /></span></div><div className="task-number"><b>{planMetrics.total}</b><span>{planMetrics.completed} خطط مكتملة</span></div><p className="analytics-copy">أنشئ خططًا أسبوعية أو طويلة المدى لتظهر مؤشرات المتابعة هنا.</p></article><article className="analytics-panel"><div className="panel-title"><div><span className="page-kicker"><FolderKanban size={13} /> المشاريع</span><h2>المشاريع</h2></div><span className="panel-icon"><FolderKanban size={18} /></span></div><div className="task-number"><b>{projectMetrics.total}</b><span>{projectMetrics.completed} مشاريع منتهية</span></div><p className="analytics-copy">تتضمن المتابعة مهام ومعالم المشروع ضمن مساحة العمل الشخصية.</p></article></section></>}</div>;
}
