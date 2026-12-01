import { invitationAcceptedAudit, invitationCreatedAudit, invitationRevokedAudit, memberRoleChangedAudit, subscriptionPlanAudit } from "./auditEvents";

type Persist = (event: ReturnType<typeof subscriptionPlanAudit> | ReturnType<typeof invitationCreatedAudit> | ReturnType<typeof invitationRevokedAudit> | ReturnType<typeof invitationAcceptedAudit> | ReturnType<typeof memberRoleChangedAudit>) => Promise<unknown>;

export function recordSubscriptionPlanChange(input: Parameters<typeof subscriptionPlanAudit>[0], persist: Persist) { return persist(subscriptionPlanAudit(input)); }
export function recordInvitationCreated(input: Parameters<typeof invitationCreatedAudit>[0], persist: Persist) { return persist(invitationCreatedAudit(input)); }
export function recordInvitationRevoked(input: Parameters<typeof invitationRevokedAudit>[0], persist: Persist) { return persist(invitationRevokedAudit(input)); }
export function recordInvitationAccepted(input: Parameters<typeof invitationAcceptedAudit>[0], persist: Persist) { return persist(invitationAcceptedAudit(input)); }
export function recordMemberRoleChanged(input: Parameters<typeof memberRoleChangedAudit>[0], persist: Persist) { return persist(memberRoleChangedAudit(input)); }
