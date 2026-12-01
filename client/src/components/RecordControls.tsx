import { CalendarDays, ListFilter, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import type { RecordFilterState } from "@/lib/recordFilters";

type Props = {
  value: RecordFilterState;
  onChange: (value: RecordFilterState) => void;
  onReset: () => void;
  extra?: ReactNode;
  includeAmount?: boolean;
  statusOptions?: Array<{ value: string; label: string }>;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
};

export default function RecordControls({ value, onChange, onReset, extra, includeAmount = false, statusOptions, searchValue, onSearchChange }: Props) {
  const set = <K extends keyof RecordFilterState>(key: K, next: RecordFilterState[K]) => onChange({ ...value, [key]: next });
  return <div className="record-controls">
    <div className="record-controls-main"><span className="record-controls-label"><ListFilter size={15} /> تصفية وفرز</span>{onSearchChange && <label className="record-control-search"><Search size={14} /><input value={searchValue || ""} onChange={event => onSearchChange(event.target.value)} placeholder="بحث في السجلات..." /></label>}<select aria-label="الفترة الزمنية" value={value.period} onChange={event => set("period", event.target.value as RecordFilterState["period"])}><option value="all">كل الفترات</option><option value="today">اليوم</option><option value="week">آخر 7 أيام</option><option value="month">هذا الشهر</option><option value="quarter">هذا الربع</option><option value="year">هذه السنة</option><option value="custom">فترة مخصصة</option></select><select aria-label="الحالة" value={value.status} onChange={event => set("status", event.target.value)}><option value="all">كل الحالات</option>{(statusOptions || [{ value: "planned", label: "مخطط" }, { value: "active", label: "نشط" }, { value: "completed", label: "مكتمل" }, { value: "archived", label: "مؤرشف" }]).map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select><select aria-label="الأولوية" value={value.priority} onChange={event => set("priority", event.target.value)}><option value="all">كل الأولويات</option><option value="high">مرتفعة</option><option value="medium">متوسطة</option><option value="low">منخفضة</option></select>{extra}</div>
    <div className="record-controls-sort"><span><SlidersHorizontal size={14} /> فرز</span><select aria-label="ترتيب السجلات" value={value.sort} onChange={event => set("sort", event.target.value as RecordFilterState["sort"])}><option value="updated_desc">الأحدث أولًا</option><option value="date_asc">الأقدم أولًا</option><option value="progress_desc">الأعلى تقدمًا</option><option value="progress_asc">الأقل تقدمًا</option><option value="priority_desc">الأولوية الأعلى</option><option value="title_asc">العنوان أبجديًا</option>{includeAmount && <><option value="amount_desc">القيمة الأعلى</option><option value="amount_asc">القيمة الأقل</option></>}</select><button onClick={onReset} className="record-reset" title="إعادة الضبط"><RotateCcw size={14} /><span>إعادة</span></button></div>
    {value.period === "custom" && <div className="record-date-range"><CalendarDays size={15} /><label>من<input type="date" value={value.from} onChange={event => set("from", event.target.value)} /></label><label>إلى<input type="date" value={value.to} onChange={event => set("to", event.target.value)} /></label></div>}
  </div>;
}
