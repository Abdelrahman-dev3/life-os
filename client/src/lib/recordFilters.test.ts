import { describe, expect, it } from "vitest";
import { defaultRecordFilters, filterAndSortRecords, isInPeriod } from "./recordFilters";

const records = [
  { title: "مهمة مرتفعة", status: "active", priority: "high", progress: 30, updatedAt: "2026-08-24T12:00:00" },
  { title: "مهمة مكتملة", status: "completed", priority: "low", progress: 100, updatedAt: "2026-08-21T12:00:00" },
  { title: "مهمة متوسطة", status: "active", priority: "medium", progress: 65, updatedAt: "2026-08-23T12:00:00" },
];

describe("record filtering and sorting", () => {
  it("filters records by rolling time period", () => {
    expect(isInPeriod("2026-08-24T09:00:00", { period: "today", from: "", to: "" }, new Date("2026-08-24T16:00:00"))).toBe(true);
    expect(isInPeriod("2026-08-21T09:00:00", { period: "today", from: "", to: "" }, new Date("2026-08-24T16:00:00"))).toBe(false);
  });
  it("combines status and priority filtering with progress sorting", () => {
    const result = filterAndSortRecords(records, { ...defaultRecordFilters, status: "active", sort: "progress_desc" });
    expect(result.map(record => record.title)).toEqual(["مهمة متوسطة", "مهمة مرتفعة"]);
  });
  it("supports a custom date range", () => {
    const result = filterAndSortRecords(records, { ...defaultRecordFilters, period: "custom", from: "2026-08-22", to: "2026-08-24" });
    expect(result).toHaveLength(2);
  });
});
