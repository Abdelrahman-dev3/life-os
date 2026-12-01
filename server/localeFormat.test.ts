import { describe, expect, it } from "vitest";
import { formatLocaleCurrency, formatLocaleDate, formatLocaleNumber } from "../client/src/lib/localeFormat";

describe("LIFE OS locale formatting", () => {
  it("formats number shapes for Arabic and English consistently", () => {
    expect(formatLocaleNumber(1234, "en")).toContain("1");
    expect(formatLocaleNumber(1234, "ar")).not.toBe(formatLocaleNumber(1234, "en"));
  });

  it("formats dates and SAR values through the selected locale", () => {
    expect(formatLocaleDate("2026-08-25T00:00:00.000Z", "en")).toMatch(/Aug/i);
    expect(formatLocaleCurrency(49, "en")).toContain("49");
  });
});
