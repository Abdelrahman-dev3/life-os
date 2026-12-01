import { describe, expect, it } from "vitest";
import { defaultRecordFilters, filterAndSortRecords, isInPeriod } from "../client/src/lib/recordFilters";

const records = [
  { title: "مهمة مرتفعة", status: "active", priority: "high", progress: 30, updatedAt: "2026-08-24T12:00:00" },
  { title: "مهمة مكتملة", status: "completed", priority: "low", progress: 100, updatedAt: "2026-08-21T12:00:00" },
  { title: "مهمة متوسطة", status: "active", priority: "medium", progress: 65, updatedAt: "2026-08-23T12:00:00" },
];

describe("LIFE OS filtering and sorting", () => {
  it("filters records by a selected period", () => {
    const filters = { period: "today" as const, from: "", to: "" };
    expect(isInPeriod("2026-08-24T09:00:00", filters, new Date("2026-08-24T16:00:00"))).toBe(true);
    expect(isInPeriod("2026-08-21T09:00:00", filters, new Date("2026-08-24T16:00:00"))).toBe(false);
  });

  it("combines status filtering with progress sorting", () => {
    const result = filterAndSortRecords(records, { ...defaultRecordFilters, status: "active", sort: "progress_desc" });
    expect(result.map(record => record.title)).toEqual(["مهمة متوسطة", "مهمة مرتفعة"]);
  });

  it("includes only values inside a custom date range", () => {
    const result = filterAndSortRecords(records, { ...defaultRecordFilters, period: "custom", from: "2026-08-22", to: "2026-08-24" });
    expect(result).toHaveLength(2);
  });

  it("finds record titles and descriptions in Arabic and English", () => {
    const bilingual = [
      { title: "مراجعة الصحة", description: "Weekly wellbeing review", status: "active", priority: "medium", updatedAt: "2026-08-24T12:00:00" },
      { title: "Project plan", description: "خطة إطلاق المشروع", status: "planned", priority: "high", updatedAt: "2026-08-24T11:00:00" },
    ];
    expect(filterAndSortRecords(bilingual, defaultRecordFilters, "الصحة").map(record => record.title)).toEqual(["مراجعة الصحة"]);
    expect(filterAndSortRecords(bilingual, defaultRecordFilters, "project").map(record => record.title)).toEqual(["Project plan"]);
    expect(filterAndSortRecords(bilingual, defaultRecordFilters, "إطلاق").map(record => record.title)).toEqual(["Project plan"]);
  });
});
