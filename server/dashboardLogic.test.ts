import { describe, expect, it } from "vitest";
import { activityLabelForMetric, clampProgress, normalizeTitle } from "./dashboardLogic";

describe("dashboard logic", () => {
  it("normalizes task and goal titles", () => {
    expect(normalizeTitle("  Plan   the  week ")).toBe("Plan the week");
  });

  it("keeps progress within the dashboard range", () => {
    expect(clampProgress(-12)).toBe(0);
    expect(clampProgress(57.6)).toBe(58);
    expect(clampProgress(160)).toBe(100);
  });

  it("describes a metric update consistently", () => {
    expect(activityLabelForMetric("health", 72)).toBe("Updated health progress to 72%");
  });
});
