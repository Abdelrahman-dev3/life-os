import { describe, expect, it, vi } from "vitest";
vi.mock("./db", async importOriginal => {
  const original = await importOriginal<typeof import("./db")>();
  return { ...original, getAdminOverview: vi.fn(async () => ({ metrics: { users: 4, tasks: 12, records: 20, completedTasks: 8 }, users: [] })), getAdminOperationsSnapshot: vi.fn(async () => ({ pendingPrivacyRequests: 1, openSupportRequests: 2, consentedProductEvents: 3, latestEvents: [], controls: { apiRateLimiting: true, securityHeaders: true, backupRestoreDrill: "required_before_paid_launch" } })), getAdminAuditEvents: vi.fn(async () => [{ id: 1, eventType: "subscription_plan_changed", createdAt: new Date(), actor: { name: "Admin", email: "admin@example.com" }, target: null, metadata: { fromPlan: "free", toPlan: "pro" } }]), listAdminSupportRequests: vi.fn(async () => [{ id: 2, subject: "Need help", status: "open", userName: "Member", userEmail: "member@example.com" }]), updateAdminSupportRequestStatus: vi.fn(async () => undefined) };
});
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function userContext(role: "user" | "admin"): TrpcContext {
  return {
    user: {
      id: 99,
      openId: `${role}-account`,
      name: "Test Account",
      email: "test@example.com",
      loginMethod: "manus",
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {} as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("admin.overview", () => {
  it("rejects a regular user before querying platform data", async () => {
    const caller = appRouter.createCaller(userContext("user"));
    await expect(caller.admin.overview()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("returns the platform overview to an administrator", async () => {
    const caller = appRouter.createCaller(userContext("admin"));
    await expect(caller.admin.overview()).resolves.toMatchObject({ metrics: { users: 4, tasks: 12, records: 20, completedTasks: 8 } });
  });

  it("protects audit events from regular users and returns them to an administrator", async () => {
    const regularCaller = appRouter.createCaller(userContext("user"));
    await expect(regularCaller.admin.audit({ limit: 20 })).rejects.toMatchObject({ code: "FORBIDDEN" });
    const adminCaller = appRouter.createCaller(userContext("admin"));
    await expect(adminCaller.admin.audit({ limit: 20 })).resolves.toMatchObject([{ eventType: "subscription_plan_changed" }]);
  });

  it("protects operational and privacy signals from regular users", async () => {
    const regularCaller = appRouter.createCaller(userContext("user"));
    await expect(regularCaller.admin.operations()).rejects.toMatchObject({ code: "FORBIDDEN" });
    const adminCaller = appRouter.createCaller(userContext("admin"));
    await expect(adminCaller.admin.operations()).resolves.toMatchObject({ pendingPrivacyRequests: 1, controls: { apiRateLimiting: true } });
  });

  it("limits all support operations to platform administrators", async () => {
    const regularCaller = appRouter.createCaller(userContext("user"));
    await expect(regularCaller.admin.support()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(regularCaller.admin.updateSupportStatus({ requestId: 2, status: "resolved" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    const adminCaller = appRouter.createCaller(userContext("admin"));
    await expect(adminCaller.admin.support()).resolves.toMatchObject([{ id: 2, status: "open" }]);
    await expect(adminCaller.admin.updateSupportStatus({ requestId: 2, status: "resolved" })).resolves.toBeUndefined();
  });
});
