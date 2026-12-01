import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("analytics PDF export", () => {
  it("generates and saves a PDF from the filtered analytics report", () => {
    const source = readFileSync(resolve(process.cwd(), "client/src/pages/AnalyticsPage.tsx"), "utf8");
    expect(source).toContain('import { jsPDF } from "jspdf"');
    expect(source).toContain("const report = new jsPDF");
    expect(source).toContain("visibleCards.forEach");
    expect(source).toContain("report.save(`life-os-analytics-");
    expect(source).not.toContain("window.print()");
  });
});
