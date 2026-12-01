import { describe, expect, it } from "vitest";
import { LIFE_MODULES, moduleByKey, moduleByPath } from "../client/src/lib/lifeModules";

describe("reference-inspired LIFE OS module inventory", () => {
  it("maps all fourteen extended modules to unique dedicated routes", () => {
    expect(LIFE_MODULES).toHaveLength(14);
    expect(new Set(LIFE_MODULES.map(module => module.path)).size).toBe(14);
    expect(moduleByKey.journal.path).toBe("/journal");
    expect(moduleByPath["/finance"].key).toBe("finance");
  });

  it("keeps an actionable record model and a tab structure for every module", () => {
    LIFE_MODULES.forEach(module => {
      expect(module.recordLabel).not.toHaveLength(0);
      expect(module.addLabel).not.toHaveLength(0);
      expect(module.tabs.length).toBeGreaterThan(0);
    });
  });
});
