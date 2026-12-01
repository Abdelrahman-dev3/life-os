import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getWorkspaceEntitlementSnapshot: vi.fn(async () => ({ plan: "team", role: "editor", canInvite: true, canCreateSharedRecords: true, maxMembers: 25, maxSharedRecords: 5000 })),
  listWorkspaceRecords: vi.fn(async () => ({ workspace: { id: 9 }, role: "viewer", records: [], activities: [] })),
  createWorkspaceRecord: vi.fn(async () => ({ id: 99 })),
  updateWorkspaceRecordStatus: vi.fn(async () => undefined),
  getUserPreferences: vi.fn(async () => ({ analyticsConsent: false, productEmailConsent: false })),
  updateUserPreferences: vi.fn(async () => ({ analyticsConsent: true, productEmailConsent: false })),
  exportUserData: vi.fn(async () => ({ exportedAt: "2026-08-25T00:00:00.000Z", tasks: [], lifeEntries: [] })),
  createPrivacyRequest: vi.fn(async () => ({ id: 14, reused: false })),
  listUserSupportRequests: vi.fn(async () => [{ id: 6, subject: "Need help", status: "open", createdAt: new Date(), updatedAt: new Date() }]),
  createSupportRequest: vi.fn(async () => ({ id: 6, status: "open" as const })),
  createLifeEntry: vi.fn(async () => ({ id: 91 })),
}));

const lifecycleMocks = vi.hoisted(() => ({
  listUserNotifications: vi.fn(async () => []),
  markUserNotificationRead: vi.fn(async () => undefined),
  markAllUserNotificationsRead: vi.fn(async () => undefined),
  listLifePlans: vi.fn(async () => []),
  createLifePlan: vi.fn(async () => ({ id: 21 })),
  updateLifePlan: vi.fn(async () => undefined),
  deleteLifePlan: vi.fn(async () => undefined),
  createPlanGoal: vi.fn(async () => ({ id: 22 })),
  updatePlanGoalProgress: vi.fn(async () => undefined),
  listPersonalProjects: vi.fn(async () => []),
  createPersonalProject: vi.fn(async () => ({ id: 31 })),
  updatePersonalProject: vi.fn(async () => undefined),
  deletePersonalProject: vi.fn(async () => undefined),
  createProjectMilestone: vi.fn(async () => ({ id: 32 })),
  getPersonalAnalytics: vi.fn(async () => ({ modules: [], taskMetrics: { total: 0, completed: 0, inProgress: 0, review: 0 }, planMetrics: { total: 0, completed: 0 }, projectMetrics: { total: 0, completed: 0 } })),
  createUserNotification: vi.fn(async () => ({ id: 41 })),
  ensureDirectExamplesForModule: vi.fn(async () => ({ created: 12, alreadyInitialized: false })),
  ensureAllDirectExamples: vi.fn(async () => ({ created: 45 })),
  clearDirectExamplesForModule: vi.fn(async () => ({ deleted: 12 })),
}));

const assistantMocks = vi.hoisted(() => ({
  interpretAssistantCommand: vi.fn(async () => ({ action: "create_task", reply: "Ready", title: "Walk", description: "", category: "health", status: "pending", taskId: 0, module: "none", horizon: "none", cadence: "daily" })),
  executeAssistantPlan: vi.fn(async () => ({ action: "create_task", route: "/tasks", message: "Done" })),
}));

vi.mock("./db", async importOriginal => {
  const original = await importOriginal<typeof import("./db")>();
  return { ...original, ...mocks };
});
vi.mock("./lifecycleStore", () => lifecycleMocks);
vi.mock("./lifeAssistant", () => assistantMocks);

import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const ctx: TrpcContext = { user: { id: 77, openId: "saas-user", name: "SaaS User", email: "saas@example.com", loginMethod: "manus", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() }, req: {} as TrpcContext["req"], res: {} as TrpcContext["res"] };

describe("SaaS privacy and workspace routers", () => {
  it("rejects a guest before returning shared workspace records or activity", async () => {
    const guest = appRouter.createCaller({ ...ctx, user: null });
    await expect(guest.workspace.records()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("keeps entitlement and activity results scoped to the authenticated member", async () => {
    const caller = appRouter.createCaller(ctx);
    await expect(caller.workspace.entitlements()).resolves.toMatchObject({ plan: "team", role: "editor" });
    await expect(caller.workspace.records()).resolves.toMatchObject({ role: "viewer", activities: [] });
    expect(mocks.getWorkspaceEntitlementSnapshot).toHaveBeenCalledWith(77);
    expect(mocks.listWorkspaceRecords).toHaveBeenCalledWith(77);
  });

  it("delegates shared record mutations to the server authorization layer", async () => {
    const caller = appRouter.createCaller(ctx);
    await expect(caller.workspace.createRecord({ type: "task", title: "Launch review" })).resolves.toEqual({ id: 99 });
    await expect(caller.workspace.updateRecordStatus({ recordId: 99, status: "completed" })).resolves.toBeUndefined();
    expect(mocks.createWorkspaceRecord).toHaveBeenCalledWith(77, expect.objectContaining({ title: "Launch review" }));
    expect(mocks.updateWorkspaceRecordStatus).toHaveBeenCalledWith(77, 99, "completed");
  });

  it("returns only the authenticated user's privacy preferences and export", async () => {
    const caller = appRouter.createCaller(ctx);
    await expect(caller.preferences.get()).resolves.toMatchObject({ analyticsConsent: false });
    await expect(caller.preferences.update({ analyticsConsent: true })).resolves.toMatchObject({ analyticsConsent: true });
    await expect(caller.privacy.exportData()).resolves.toMatchObject({ tasks: [] });
    await expect(caller.privacy.request({ type: "deletion" })).resolves.toEqual({ id: 14, reused: false });
    expect(mocks.updateUserPreferences).toHaveBeenCalledWith(77, { analyticsConsent: true });
    expect(mocks.exportUserData).toHaveBeenCalledWith(77);
    expect(mocks.createPrivacyRequest).toHaveBeenCalledWith(77, "deletion");
  });

  it("surfaces server-side entitlement denial rather than trusting the client", async () => {
    mocks.createWorkspaceRecord.mockRejectedValueOnce(new Error("Shared workspace records require the Team plan"));
    const caller = appRouter.createCaller(ctx);
    await expect(caller.workspace.createRecord({ type: "project", title: "Restricted" })).rejects.toThrow(/Team plan/);
  });

  it("keeps support tickets scoped to the signed-in account", async () => {
    const caller = appRouter.createCaller(ctx);
    await expect(caller.support.list()).resolves.toMatchObject([{ id: 6, status: "open" }]);
    await expect(caller.support.create({ subject: "Need help", message: "I need help with my workspace." })).resolves.toEqual({ id: 6, status: "open" });
    expect(mocks.listUserSupportRequests).toHaveBeenCalledWith(77);
    expect(mocks.createSupportRequest).toHaveBeenCalledWith(77, { subject: "Need help", message: "I need help with my workspace." });
  });

  it("rejects guests before exposing or creating support tickets", async () => {
    const guest = appRouter.createCaller({ ...ctx, user: null });
    await expect(guest.support.list()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(guest.support.create({ subject: "Need help", message: "I need help with my workspace." })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("scopes notification, planning, project, and analytics calls to the authenticated user", async () => {
    const caller = appRouter.createCaller(ctx);
    await expect(caller.notifications.list()).resolves.toEqual([]);
    await expect(caller.planning.create({ title: "Weekly focus", horizon: "weekly" })).resolves.toEqual({ id: 21 });
    await expect(caller.planning.delete({ planId: 21 })).resolves.toBeUndefined();
    await expect(caller.projects.create({ name: "Private project" })).resolves.toEqual({ id: 31 });
    await expect(caller.projects.delete({ projectId: 31 })).resolves.toBeUndefined();
    await expect(caller.analytics.get({ taskStatuses: ["review"], sort: "recent" })).resolves.toMatchObject({ taskMetrics: { total: 0 } });
    expect(lifecycleMocks.listUserNotifications).toHaveBeenCalledWith(77, 40);
    expect(lifecycleMocks.createLifePlan).toHaveBeenCalledWith(77, expect.objectContaining({ title: "Weekly focus", horizon: "weekly" }));
    expect(lifecycleMocks.deleteLifePlan).toHaveBeenCalledWith(77, 21);
    expect(lifecycleMocks.createPersonalProject).toHaveBeenCalledWith(77, expect.objectContaining({ name: "Private project" }));
    expect(lifecycleMocks.deletePersonalProject).toHaveBeenCalledWith(77, 31);
    expect(lifecycleMocks.getPersonalAnalytics).toHaveBeenCalledWith(77, expect.objectContaining({ taskStatuses: ["review"], sort: "recent" }));
  });

  it("requires sign-in before new lifecycle and assistant routes are callable", async () => {
    const guest = appRouter.createCaller({ ...ctx, user: null });
    await expect(guest.notifications.list()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(guest.planning.list()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(guest.planning.delete({ planId: 21 })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(guest.projects.list()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(guest.projects.delete({ projectId: 31 })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(guest.analytics.get()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(guest.assistant.plan({ command: "أضف مهمة" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("requires an explicit second assistant call to execute a validated action", async () => {
    const caller = appRouter.createCaller(ctx);
    const plan = await caller.assistant.plan({ command: "أضف مهمة للمشي" });
    await expect(caller.assistant.execute(plan)).resolves.toMatchObject({ route: "/tasks", message: "Done" });
    expect(assistantMocks.interpretAssistantCommand).toHaveBeenCalledWith("أضف مهمة للمشي");
    expect(assistantMocks.executeAssistantPlan).toHaveBeenCalledWith(77, plan);
  });

  it("initializes and clears direct examples only within the authenticated user's account", async () => {
    const caller = appRouter.createCaller(ctx);
    await expect(caller.examples.initializeAll()).resolves.toEqual({ created: 45 });
    await expect(caller.examples.initializeModule({ module: "finance" })).resolves.toEqual({ created: 12, alreadyInitialized: false });
    await expect(caller.examples.clearModule({ module: "finance" })).resolves.toEqual({ deleted: 12 });
    expect(lifecycleMocks.ensureAllDirectExamples).toHaveBeenCalledWith(77);
    expect(lifecycleMocks.ensureDirectExamplesForModule).toHaveBeenCalledWith(77, "finance");
    expect(lifecycleMocks.clearDirectExamplesForModule).toHaveBeenCalledWith(77, "finance");
  });

  it("rejects guests before direct examples can be initialized or cleared", async () => {
    const guest = appRouter.createCaller({ ...ctx, user: null });
    await expect(guest.examples.initializeAll()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(guest.examples.initializeModule({ module: "health" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(guest.examples.clearModule({ module: "health" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
