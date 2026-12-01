import { describe, expect, it } from "vitest";
import { message } from "../client/src/lib/i18nMessages";

describe("typed LIFE OS messages", () => {
  it("returns the requested language for SaaS lifecycle UI", () => {
    expect(message("onboarding.title", "ar")).toContain("LIFE OS");
    expect(message("onboarding.title", "en")).toContain("useful");
    expect(message("privacy.deletion", "en")).toBe("Request account deletion");
  });
});
