import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getTeamWorkspace: vi.fn(async () => ({ workspace: { id: 7, name: "LIFE OS Team", plan: "team", ownerId: 11, stripeCustomerId: null, stripeSubscriptionId: null }, currentRole: "owner", members: [], invitations: [] })),
  createWorkspaceInvitation: vi.fn(async () => ({ id: 14, token: "a".repeat(32), expiresAt: new Date() })),
  updateWorkspaceMemberRole: vi.fn(async () => undefined),
  revokeWorkspaceInvitation: vi.fn(async () => undefined),
}));

vi.mock("./db", async importOriginal => {
  const original = await importOriginal<typeof import("./db")>();
  return { ...original, getTeamWorkspace: mocks.getTeamWorkspace, createWorkspaceInvitation: mocks.createWorkspaceInvitation, updateWorkspaceMemberRole: mocks.updateWorkspaceMemberRole, revokeWorkspaceInvitation: mocks.revokeWorkspaceInvitation };
});

import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const ctx: TrpcContext = {
  user: { id: 11, openId: "team-owner", name: "Workspace Owner", email: "owner@example.com", loginMethod: "manus", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
  req: {} as TrpcContext["req"],
  res: {} as TrpcContext["res"],
};

describe("team router", () => {
  it("loads a workspace through the authenticated user identity", async () => {
    const caller = appRouter.createCaller(ctx);
    await expect(caller.team.get()).resolves.toMatchObject({ workspace: { id: 7 }, currentRole: "owner" });
    expect(mocks.getTeamWorkspace).toHaveBeenCalledWith(11);
  });

  it("creates invitations only with a safe assignable role", async () => {
    const caller = appRouter.createCaller(ctx);
    await expect(caller.team.invite({ email: "member@example.com", role: "editor" })).resolves.toMatchObject({ id: 14 });
    expect(mocks.createWorkspaceInvitation).toHaveBeenCalledWith(11, { email: "member@example.com", role: "editor" });
    await expect(caller.team.invite({ email: "member@example.com", role: "owner" as never })).rejects.toBeDefined();
  });

  it("routes role updates and invitation revocations through the authenticated user", async () => {
    const caller = appRouter.createCaller(ctx);
    await expect(caller.team.updateRole({ memberId: 23, role: "viewer" })).resolves.toBeUndefined();
    expect(mocks.updateWorkspaceMemberRole).toHaveBeenCalledWith(11, 23, "viewer");
    await expect(caller.team.revokeInvite({ invitationId: 31 })).resolves.toBeUndefined();
    expect(mocks.revokeWorkspaceInvitation).toHaveBeenCalledWith(11, 31);
  });
});
