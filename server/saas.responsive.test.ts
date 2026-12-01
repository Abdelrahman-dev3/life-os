import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(process.cwd(), "client/src/saas-maturity.css"), "utf8");

describe("SaaS maturity responsive styles", () => {
  it("keeps privacy, onboarding, shared records, and weekly review adaptable at narrow widths", () => {
    expect(css).toContain(".privacy-grid");
    expect(css).toContain(".onboarding-nudge");
    expect(css).toContain(".shared-record-list");
    expect(css).toContain(".weekly-review");
    expect(css).toContain("@media(max-width:620px)");
    expect(css).toContain(".privacy-grid{grid-template-columns:1fr}");
    expect(css).toContain(".shared-record-list select{width:100%}");
  });
});
