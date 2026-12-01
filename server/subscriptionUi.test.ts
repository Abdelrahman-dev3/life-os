import { describe, expect, it } from "vitest";
import { blockedCheckoutPresentation } from "../client/src/lib/subscriptionUi";

describe("blocked checkout presentation", () => {
  it("shows a clear blocked state for a paid-plan choice without Stripe", () => {
    expect(blockedCheckoutPresentation("team", false)).toMatchObject({ title: "لم تتغير باقتك بعد" });
    expect(blockedCheckoutPresentation("team", false)?.description).toContain("فريق");
  });

  it("does not claim a blocked subscription state without a paid-plan attempt", () => {
    expect(blockedCheckoutPresentation(null, false)).toBeNull();
    expect(blockedCheckoutPresentation("pro", true)).toBeNull();
  });
});
