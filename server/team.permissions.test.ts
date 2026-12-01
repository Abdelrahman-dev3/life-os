import { describe, expect, it } from "vitest";
import { assertCanCreateInvitation, assertCanRevokeInvitation, assertCanUpdateMemberRole, assertRoleChangeAllowed, assertTeamManager } from "./db";

describe("team permission rules", () => {
  it("prevents viewers and editors from managing invitations or members", () => {
    expect(() => assertTeamManager("viewer")).toThrow("permission");
    expect(() => assertTeamManager("editor")).toThrow("permission");
    expect(() => assertRoleChangeAllowed("viewer", "editor", "viewer")).toThrow("permission");
    expect(() => assertCanCreateInvitation("viewer")).toThrow("permission");
    expect(() => assertCanUpdateMemberRole("editor", "viewer", "editor")).toThrow("permission");
    expect(() => assertCanRevokeInvitation("viewer")).toThrow("permission");
  });

  it("limits managers from changing owners or manager-level access", () => {
    expect(() => assertRoleChangeAllowed("manager", "owner", "viewer")).toThrow("owner");
    expect(() => assertRoleChangeAllowed("manager", "editor", "manager")).toThrow("Only the workspace owner");
    expect(() => assertRoleChangeAllowed("manager", "manager", "viewer")).toThrow("Only the workspace owner");
  });

  it("allows the owner to assign ordinary member roles", () => {
    expect(() => assertRoleChangeAllowed("owner", "editor", "manager")).not.toThrow();
    expect(() => assertRoleChangeAllowed("owner", "viewer", "editor")).not.toThrow();
  });
});
