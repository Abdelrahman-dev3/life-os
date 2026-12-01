import { describe, expect, it, vi } from "vitest";
import { recordInvitationAccepted, recordInvitationCreated, recordInvitationRevoked, recordMemberRoleChanged, recordSubscriptionPlanChange } from "./auditRecorders";

describe("audit action recorders", () => {
  const base = { workspaceId: 5, actorUserId: 7 };

  it("persists a plan-change action", async () => {
    const persist = vi.fn(async () => undefined);
    await recordSubscriptionPlanChange({ ...base, fromPlan: "free", toPlan: "pro", mode: "demo" }, persist);
    expect(persist).toHaveBeenCalledWith(expect.objectContaining({ eventType: "subscription_plan_changed" }));
  });

  it("persists invitation create, revoke, and acceptance actions", async () => {
    const persist = vi.fn(async () => undefined);
    await recordInvitationCreated({ ...base, email: "member@example.com", role: "editor", expiresAt: "2026-08-31T00:00:00.000Z" }, persist);
    await recordInvitationRevoked({ ...base, email: "member@example.com", role: "editor" }, persist);
    await recordInvitationAccepted({ ...base, targetUserId: 9, role: "editor" }, persist);
    expect(persist.mock.calls.map(([event]) => event.eventType)).toEqual(["invitation_created", "invitation_revoked", "invitation_accepted"]);
  });

  it("persists a member-role action with the target user", async () => {
    const persist = vi.fn(async () => undefined);
    await recordMemberRoleChanged({ ...base, targetUserId: 9, fromRole: "viewer", toRole: "editor" }, persist);
    expect(persist).toHaveBeenCalledWith(expect.objectContaining({ eventType: "member_role_changed", targetUserId: 9 }));
  });
});
