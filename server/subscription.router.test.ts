import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getWorkspaceSubscription: vi.fn(async () => ({ workspaceId: 5, plan: "free", stripeCustomerId: null, stripeSubscriptionId: null, checkoutAvailable: false, portalAvailable: false })),
  prepareSubscriptionCheckout: vi.fn(async (_userId: number, plan: "pro" | "team") => ({ ready: false as const, plan, message: "Stripe is not configured for this project yet" })),
  setDemoSubscriptionPlan: vi.fn(async (_userId: number, plan: "free" | "pro" | "team") => ({ workspaceId: 5, plan, checkoutAvailable: false, portalAvailable: false, mode: "demo" as const })),
}));

vi.mock("./db", async importOriginal => {
  const original = await importOriginal<typeof import("./db")>();
  return { ...original, getWorkspaceSubscription: mocks.getWorkspaceSubscription, prepareSubscriptionCheckout: mocks.prepareSubscriptionCheckout, setDemoSubscriptionPlan: mocks.setDemoSubscriptionPlan };
});

import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const ctx: TrpcContext = { user: { id: 31, openId: "subscription-user", name: "Subscription User", email: "member@example.com", loginMethod: "manus", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() }, req: {} as TrpcContext["req"], res: {} as TrpcContext["res"] };

describe("subscription router", () => {
  it("returns the workspace subscription state for the authenticated user", async () => {
    const caller = appRouter.createCaller(ctx);
    await expect(caller.subscription.get()).resolves.toMatchObject({ workspaceId: 5, plan: "free", checkoutAvailable: false });
    expect(mocks.getWorkspaceSubscription).toHaveBeenCalledWith(31);
  });

  it("prepares a safe blocked checkout response when Stripe is not configured", async () => {
    const caller = appRouter.createCaller(ctx);
    await expect(caller.subscription.prepareCheckout({ plan: "team" })).resolves.toMatchObject({ ready: false, plan: "team" });
    expect(mocks.prepareSubscriptionCheckout).toHaveBeenCalledWith(31, "team");
  });

  it("permits a clearly labeled demo plan transition without initiating checkout", async () => {
    const caller = appRouter.createCaller(ctx);
    await expect(caller.subscription.setDemoPlan({ plan: "pro" })).resolves.toMatchObject({ plan: "pro", mode: "demo" });
    expect(mocks.setDemoSubscriptionPlan).toHaveBeenCalledWith(31, "pro");
    expect(mocks.prepareSubscriptionCheckout).not.toHaveBeenCalledWith(31, "pro");
  });
});
