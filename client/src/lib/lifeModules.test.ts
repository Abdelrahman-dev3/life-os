import { describe, expect, it } from "vitest";
import { LIFE_MODULES, moduleByKey, moduleByPath } from "./lifeModules";

describe("LIFE OS module catalogue", () => {
  it("covers every reference-inspired life area with a unique route", () => {
    expect(LIFE_MODULES).toHaveLength(14);
    expect(new Set(LIFE_MODULES.map(module => module.path)).size).toBe(LIFE_MODULES.length);
    expect(moduleByPath["/journal"]?.key).toBe("journal");
    expect(moduleByKey.finance?.path).toBe("/finance");
  });

  it("keeps each module equipped with a record action and tabs", () => {
    for (const module of LIFE_MODULES) {
      expect(module.addLabel.length).toBeGreaterThan(0);
      expect(module.recordLabel.length).toBeGreaterThan(0);
      expect(module.tabs.length).toBeGreaterThan(0);
    }
  });
});
