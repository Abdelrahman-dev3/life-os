import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const css = fs.readFileSync(path.resolve(import.meta.dirname, "../client/src/index.css"), "utf8");

describe("LIFE OS bilingual responsive styling", () => {
  it("keeps the language switcher reachable on small screens", () => {
    expect(css).toContain(".life-global-language{top:72px;left:10px}");
    expect(css).toContain("@media(max-width:560px)");
  });

  it("contains explicit LTR overrides for workspace layout and PWA feedback", () => {
    expect(css).toContain('html[dir="ltr"] .life-app');
    expect(css).toContain('html[dir="ltr"] .pwa-install-card');
    expect(css).toContain("text-align:left");
  });
});
