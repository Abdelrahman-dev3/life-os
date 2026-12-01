import { describe, expect, it } from "vitest";
import { invitationCreatedAudit, invitationRevokedAudit, memberRoleChangedAudit, subscriptionPlanAudit } from "./auditEvents";
import { writeAuditEvent } from "./db";

describe("audit event payloads", () => {
  const base = { workspaceId: 7, actorUserId: 11 };

  it("documents a demo subscription change with before and after plans", () => {
    expect(subscriptionPlanAudit({ ...base, fromPlan: "free", toPlan: "pro", mode: "demo" })).toMatchObject({ eventType: "subscription_plan_changed", metadata: { fromPlan: "free", toPlan: "pro", mode: "demo" } });
  });

  it("documents invitation creation and revocation with the target details", () => {
    expect(invitationCreatedAudit({ ...base, email: "member@example.com", role: "editor", expiresAt: "2026-08-31T00:00:00.000Z" })).toMatchObject({ eventType: "invitation_created", metadata: { email: "member@example.com", role: "editor" } });
    expect(invitationRevokedAudit({ ...base, email: "member@example.com", role: "editor" })).toMatchObject({ eventType: "invitation_revoked", metadata: { email: "member@example.com" } });
  });

  it("documents a member role transition with an actor and target", () => {
    expect(memberRoleChangedAudit({ ...base, targetUserId: 19, fromRole: "viewer", toRole: "editor" })).toMatchObject({ eventType: "member_role_changed", targetUserId: 19, metadata: { fromRole: "viewer", toRole: "editor" } });
  });

  it("persists the event payload through the audit table insertion path", async () => {
    const inserted: unknown[] = [];
    const database = { insert: () => ({ values: async (values: unknown) => { inserted.push(values); } }) };
    await writeAuditEvent(subscriptionPlanAudit({ ...base, fromPlan: "free", toPlan: "team", mode: "demo" }), database);
    expect(inserted).toEqual([expect.objectContaining({ workspaceId: 7, actorUserId: 11, eventType: "subscription_plan_changed", metadata: { fromPlan: "free", toPlan: "team", mode: "demo" } })]);
  });
});
