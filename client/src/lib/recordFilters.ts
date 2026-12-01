export type PeriodFilter = "all" | "today" | "week" | "month" | "quarter" | "year" | "custom";
export type SortOption = "updated_desc" | "date_asc" | "progress_desc" | "progress_asc" | "priority_desc" | "title_asc" | "amount_desc" | "amount_asc";

export type RecordFilterState = {
  period: PeriodFilter;
  from: string;
  to: string;
  status: string;
  priority: string;
  sort: SortOption;
};

export const defaultRecordFilters: RecordFilterState = {
  period: "all",
  from: "",
  to: "",
  status: "all",
  priority: "all",
  sort: "updated_desc",
};

export type SortableRecord = {
  title: string;
  status: string;
  priority: string;
  progress?: number;
  amountCents?: number | null;
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
  occurredAt?: Date | string | null;
  dueAt?: Date | string | null;
};

const priorityWeight: Record<string, number> = { high: 3, medium: 2, low: 1 };

function toDate(value?: Date | string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function recordDate(record: SortableRecord) {
  return toDate(record.occurredAt) ?? toDate(record.dueAt) ?? toDate(record.updatedAt) ?? toDate(record.createdAt);
}

function startOfDay(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

function endOfDay(date: Date) {
  const result = startOfDay(date);
  result.setDate(result.getDate() + 1);
  return result;
}

export function isInPeriod(dateValue: Date | string | null | undefined, filters: Pick<RecordFilterState, "period" | "from" | "to">, now = new Date()) {
  if (filters.period === "all") return true;
  const date = toDate(dateValue);
  if (!date) return false;
  const today = startOfDay(now);
  const tomorrow = endOfDay(now);
  if (filters.period === "today") return date >= today && date < tomorrow;
  if (filters.period === "week") {
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    return date >= start && date < tomorrow;
  }
  if (filters.period === "month") {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return date >= start && date < tomorrow;
  }
  if (filters.period === "quarter") {
    const startMonth = Math.floor(today.getMonth() / 3) * 3;
    const start = new Date(today.getFullYear(), startMonth, 1);
    return date >= start && date < tomorrow;
  }
  if (filters.period === "year") return date.getFullYear() === today.getFullYear();
  const from = filters.from ? new Date(`${filters.from}T00:00:00`) : null;
  const to = filters.to ? new Date(`${filters.to}T23:59:59.999`) : null;
  return (!from || date >= from) && (!to || date <= to);
}

export function filterAndSortRecords<T extends SortableRecord>(records: T[], filters: RecordFilterState, search = "") {
  const query = search.trim().toLocaleLowerCase();
  const filtered = records.filter(record => {
    const matchesSearch = !query || `${record.title} ${(record as T & { description?: string | null }).description || ""}`.toLocaleLowerCase().includes(query);
    const matchesStatus = filters.status === "all" || record.status === filters.status;
    const matchesPriority = filters.priority === "all" || record.priority === filters.priority;
    return matchesSearch && matchesStatus && matchesPriority && isInPeriod(recordDate(record), filters);
  });
  return [...filtered].sort((left, right) => {
    const leftDate = recordDate(left)?.getTime() ?? 0;
    const rightDate = recordDate(right)?.getTime() ?? 0;
    if (filters.sort === "date_asc") return leftDate - rightDate;
    if (filters.sort === "progress_desc") return (right.progress ?? 0) - (left.progress ?? 0);
    if (filters.sort === "progress_asc") return (left.progress ?? 0) - (right.progress ?? 0);
    if (filters.sort === "priority_desc") return (priorityWeight[right.priority] ?? 0) - (priorityWeight[left.priority] ?? 0);
    if (filters.sort === "title_asc") return left.title.localeCompare(right.title, "ar");
    if (filters.sort === "amount_desc") return (right.amountCents ?? 0) - (left.amountCents ?? 0);
    if (filters.sort === "amount_asc") return (left.amountCents ?? 0) - (right.amountCents ?? 0);
    return rightDate - leftDate;
  });
}
