import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { Button } from "@/components/ui/button";
import ClearSectionExamplesButton from "@/components/ClearSectionExamplesButton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import RecordControls from "@/components/RecordControls";
import { LIFE_MODULES, moduleByKey, type LifeModuleKey } from "@/lib/lifeModules";
import { defaultRecordFilters, filterAndSortRecords, type RecordFilterState } from "@/lib/recordFilters";
import { trpc } from "@/lib/trpc";
import { Archive, CheckCircle2, ChevronLeft, Circle, Edit3, FileText, Lock, Plus, Search, Trash2 } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { toast } from "sonner";

type EntryForm = { title: string; description: string; progress: string; status: "planned" | "active" | "completed" | "archived"; priority: "low" | "medium" | "high"; category: string; cadence: "daily" | "weekly" | "monthly" | "custom"; tags: string; isPrivate: boolean; amount: string; };
const emptyForm: EntryForm = { title: "", description: "", progress: "0", status: "active", priority: "medium", category: "general", cadence: "custom", tags: "", isPrivate: false, amount: "" };

export default function ModulePage({ moduleKey }: { moduleKey: LifeModuleKey }) {
  const module = moduleByKey[moduleKey];
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const query = trpc.life.list.useQuery({ module: moduleKey }, { enabled: isAuthenticated });
  const [activeTab, setActiveTab] = useState(module.tabs[0]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<RecordFilterState>(defaultRecordFilters);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<EntryForm>(emptyForm);
  const entries = query.data ?? [];

  const stats = useMemo(() => {
    const count = entries.length;
    const complete = entries.filter(entry => entry.status === "completed").length;
    const progress = count ? Math.round(entries.reduce((sum, entry) => sum + entry.progress, 0) / count) : 0;
    return [count, complete, progress];
  }, [entries]);
  const filtered = useMemo(() => {
    const tabFiltered = entries.filter(entry => {
    const text = `${entry.title} ${entry.description || ""}`.toLowerCase();
    const tabStatus = activeTab === "المكتملة" ? entry.status === "completed" : activeTab === "نشطة" ? entry.status === "active" : activeTab === "جديدة" ? entry.status === "planned" : true;
    return tabStatus && (activeCategory === "all" || entry.category === activeCategory) && text.includes(search.toLowerCase());
    });
    return filterAndSortRecords(tabFiltered, filters);
  }, [entries, activeTab, activeCategory, search, filters]);

  const closeDialog = () => { setDialogOpen(false); setEditing(null); setForm(emptyForm); };
  const refresh = () => void utils.life.list.invalidate({ module: moduleKey });
  const create = trpc.life.create.useMutation({ onSuccess: () => { refresh(); closeDialog(); toast.success(`تمت إضافة ${module.recordLabel} بنجاح`); }, onError: error => toast.error(error.message) });
  const update = trpc.life.update.useMutation({ onSuccess: () => { refresh(); closeDialog(); toast.success("تم تحديث السجل"); }, onError: error => toast.error(error.message) });
  const remove = trpc.life.delete.useMutation({ onSuccess: refresh, onError: error => toast.error(error.message) });

  function openCreate() {
    if (!isAuthenticated) return startLogin();
    setEditing(null); setForm({ ...emptyForm, category: module.categories[0] ?? "general", cadence: module.periods[0] ?? "custom" }); setDialogOpen(true);
  }
  function openEdit(entry: typeof entries[number]) {
    setEditing(entry.id);
    setForm({ title: entry.title, description: entry.description || "", progress: String(entry.progress), status: entry.status, priority: entry.priority, category: entry.category || module.categories[0] || "general", cadence: entry.cadence || module.periods[0] || "custom", tags: Array.isArray(entry.tags) ? entry.tags.join(", ") : "", isPrivate: entry.isPrivate, amount: entry.amountCents ? String(entry.amountCents / 100) : "" });
    setDialogOpen(true);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.title.trim()) return;
    const values = { title: form.title, description: form.description || undefined, progress: Number(form.progress), status: form.status, priority: form.priority, category: form.category, cadence: form.cadence, tags: form.tags.split(",").map(tag => tag.trim()).filter(Boolean), isPrivate: form.isPrivate, amountCents: form.amount ? Math.round(Number(form.amount) * 100) : undefined };
    if (editing) update.mutate({ entryId: editing, ...values });
    else create.mutate({ module: moduleKey, kind: module.recordLabel, ...values });
  }

  return <div className="module-page">
    <section className={`module-hero ${module.accent}`}>
      <div><span className="module-kicker">LIFE OS / {module.label}</span><h1>{module.title}</h1><p>{module.description}</p></div>
      <div className="module-heading-actions"><ClearSectionExamplesButton module={moduleKey} onCleared={() => { void utils.life.list.invalidate({ module: moduleKey }); }} /><Button onClick={openCreate} className="module-add"><Plus size={15} /> {module.addLabel}</Button></div>
    </section>

    <section className="module-stats">{module.stats.map((label, index) => <div key={label} className="module-stat"><span className="module-stat-icon">{index === 0 ? <FileText size={17} /> : index === 1 ? <CheckCircle2 size={17} /> : <Archive size={17} />}</span><strong>{index === 2 ? `${stats[index]}%` : stats[index]}</strong><small>{label}</small></div>)}</section>

    {moduleKey === "religion" && <div className="respectful-note"><MoonIcon /><div><strong>متابعة خاصة ومحترمة</strong><span>سجّل ما ترغب به فقط؛ لا يتم إدراج أي ممارسات دينية تلقائيًا.</span></div></div>}
    {moduleKey === "legacy" && <div className="respectful-note"><Lock size={19} /><div><strong>قائمة تخطيط خاصة</strong><span>أضف بنودك وإرشاداتك العامة فقط. لا تضع معلومات شديدة الحساسية هنا.</span></div></div>}

    <section className="module-records">
      <div className="module-records-head"><div><h2>سجلاتي</h2><p>{module.recordLabel}اتك محفوظة ضمن حسابك فقط.</p></div><button onClick={openCreate} className="module-text-action"><Plus size={15} /> {module.addLabel}</button></div>
      <div className="module-tools"><div className="module-tools-top"><div className="module-tabs">{module.tabs.map(tab => <button key={tab} onClick={() => setActiveTab(tab)} className={activeTab === tab ? "active" : ""}>{tab}</button>)}</div><label className="module-search"><Search size={15} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="بحث في السجلات..." /></label></div><div className="module-category-tabs"><button className={activeCategory === "all" ? "active" : ""} onClick={() => setActiveCategory("all")}>كل التقسيمات</button>{module.categories.map(category => <button key={category} className={activeCategory === category ? "active" : ""} onClick={() => setActiveCategory(category)}>{category}</button>)}</div><RecordControls value={filters} onChange={setFilters} onReset={() => { setFilters(defaultRecordFilters); setActiveCategory("all"); }} includeAmount={moduleKey === "finance"} /></div>
      {query.isLoading ? <div className="module-empty"><Circle className="animate-spin" size={19} /> جارِ تحميل سجلاتك...</div> : filtered.length ? <div className="record-grid">{filtered.map(entry => <article key={entry.id} className="record-card"><div className="record-card-top"><span className={`status-chip ${entry.status}`}>{statusLabel(entry.status)}</span>{entry.isPrivate && <span className="record-private"><Lock size={12} /> خاص</span>}</div><h3>{entry.title}</h3>{entry.description && <p>{entry.description}</p>}<div className="record-meta"><span>{entry.category || entry.kind}</span><span>{cadenceLabel(entry.cadence)}</span><span className={`priority-chip ${entry.priority}`}>{priorityLabel(entry.priority)}</span></div><div className="record-progress"><div><span>التقدم</span><b>{entry.progress}%</b></div><div className="progress-track"><span style={{ width: `${entry.progress}%` }} /></div></div>{entry.amountCents !== null && <div className="record-amount">{new Intl.NumberFormat("ar-SA", { style: "currency", currency: "SAR" }).format(entry.amountCents / 100)}</div>}<footer><button className="record-complete" onClick={() => update.mutate({ entryId: entry.id, status: entry.status === "completed" ? "active" : "completed", progress: entry.status === "completed" ? entry.progress : 100 })}><CheckCircle2 size={14} /> {entry.status === "completed" ? "إعادة فتح" : "تم"}</button><button onClick={() => openEdit(entry)}><Edit3 size={14} /> تعديل</button><button className="danger" onClick={() => { if (window.confirm("هل تريد حذف هذا السجل؟")) remove.mutate({ entryId: entry.id }); }}><Trash2 size={14} /> حذف</button></footer></article>)}</div> : <div className="module-empty"><span className="empty-orbit"><Plus size={20} /></span><h3>ابدأ بـ {module.recordLabel} واحد</h3><p>أضف أول سجل لك لتظهر المؤشرات والتقدم هنا.</p><Button onClick={openCreate} className="module-add"><Plus size={15} /> {module.addLabel}</Button></div>}
    </section>

    <Dialog open={dialogOpen} onOpenChange={open => !open && closeDialog()}><DialogContent className="entry-dialog" dir="rtl"><DialogHeader><DialogTitle>{editing ? `تعديل ${module.recordLabel}` : module.addLabel}</DialogTitle><DialogDescription>أضف التفاصيل والتقسيم والفترة التي تساعدك على متابعة تقدمك بوضوح.</DialogDescription></DialogHeader><form onSubmit={submit} className="entry-form"><FormField label="العنوان"><Input autoFocus value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} placeholder={`عنوان ${module.recordLabel}`} /></FormField><FormField label="وصف مختصر"><textarea value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} placeholder="تفاصيل مفيدة لنفسك..." /></FormField><div className="form-row"><FormField label="التقسيم"><select value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}>{module.categories.map(category => <option key={category} value={category}>{category}</option>)}</select></FormField><FormField label="الفترة"><select value={form.cadence} onChange={event => setForm({ ...form, cadence: event.target.value as EntryForm["cadence"] })}>{module.periods.map(period => <option key={period} value={period}>{cadenceLabel(period)}</option>)}</select></FormField></div><div className="form-row"><FormField label="الحالة"><select value={form.status} onChange={event => setForm({ ...form, status: event.target.value as EntryForm["status"] })}><option value="planned">مخطط</option><option value="active">نشط</option><option value="completed">مكتمل</option><option value="archived">مؤرشف</option></select></FormField><FormField label="الأولوية"><select value={form.priority} onChange={event => setForm({ ...form, priority: event.target.value as EntryForm["priority"] })}><option value="low">منخفضة</option><option value="medium">متوسطة</option><option value="high">مرتفعة</option></select></FormField></div><div className="form-row"><FormField label="التقدم %"><Input type="number" min="0" max="100" value={form.progress} onChange={event => setForm({ ...form, progress: event.target.value })} /></FormField>{moduleKey === "finance" ? <FormField label="القيمة (ر.س)"><Input type="number" min="0" value={form.amount} onChange={event => setForm({ ...form, amount: event.target.value })} /></FormField> : <FormField label="وسوم"><Input value={form.tags} onChange={event => setForm({ ...form, tags: event.target.value })} placeholder="مثال: تطوير، عمل" /></FormField>}</div><label className="private-toggle"><input type="checkbox" checked={form.isPrivate} onChange={event => setForm({ ...form, isPrivate: event.target.checked })} /> <Lock size={14} /> اجعله خاصًا</label><Button disabled={create.isPending || update.isPending} className="entry-submit">{create.isPending || update.isPending ? "جارِ الحفظ..." : editing ? "حفظ التعديلات" : "إضافة السجل"}<ChevronLeft size={16} /></Button></form></DialogContent></Dialog>
  </div>;
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) { return <label className="form-field"><span>{label}</span>{children}</label>; }
function MoonIcon() { return <span className="text-amber-500"><Circle size={19} /></span>; }
function statusLabel(status: string) { return ({ planned: "مخطط", active: "نشط", completed: "مكتمل", archived: "مؤرشف" } as Record<string, string>)[status] || status; }
function priorityLabel(priority: string) { return ({ low: "منخفضة", medium: "متوسطة", high: "مرتفعة" } as Record<string, string>)[priority] || priority; }
function cadenceLabel(cadence: string) { return ({ daily: "يومي", weekly: "أسبوعي", monthly: "شهري", custom: "مخصص" } as Record<string, string>)[cadence] || cadence; }
