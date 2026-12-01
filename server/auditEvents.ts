type AuditBase = { workspaceId: number; actorUserId: number; targetUserId?: number | null };

export function subscriptionPlanAudit(input: AuditBase & { fromPlan: string; toPlan: string; mode: "demo" | "stripe" }) {
  return { ...input, eventType: "subscription_plan_changed" as const, metadata: { fromPlan: input.fromPlan, toPlan: input.toPlan, mode: input.mode } };
}

export function invitationCreatedAudit(input: AuditBase & { email: string; role: string; expiresAt: string }) {
  return { ...input, eventType: "invitation_created" as const, metadata: { email: input.email, role: input.role, expiresAt: input.expiresAt } };
}

export function invitationRevokedAudit(input: AuditBase & { email: string; role: string }) {
  return { ...input, eventType: "invitation_revoked" as const, metadata: { email: input.email, role: input.role } };
}

export function invitationAcceptedAudit(input: AuditBase & { role: string }) {
  return { ...input, eventType: "invitation_accepted" as const, metadata: { role: input.role } };
}

export function memberRoleChangedAudit(input: AuditBase & { fromRole: string; toRole: string }) {
  return { ...input, eventType: "member_role_changed" as const, metadata: { fromRole: input.fromRole, toRole: input.toRole } };
}
