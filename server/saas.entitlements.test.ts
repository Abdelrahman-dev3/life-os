import { describe, expect, it } from "vitest";
import { assertCanWriteWorkspaceRecord, getWorkspaceEntitlements } from "./db";

describe("LIFE OS SaaS entitlements", () => {
  it("keeps shared collaboration unavailable outside the Team plan", () => {
    expect(getWorkspaceEntitlements("free")).toMatchObject({ canInvite: false, canCreateSharedRecords: false, maxMembers: 1 });
    expect(getWorkspaceEntitlements("pro")).toMatchObject({ canInvite: false, canCreateSharedRecords: false, maxSharedRecords: 0 });
  });

  it("grants bounded collaboration only to Team workspaces", () => {
    expect(getWorkspaceEntitlements("team")).toMatchObject({ canInvite: true, canCreateSharedRecords: true, maxMembers: 25, maxSharedRecords: 5000 });
  });

  it("never permits a viewer to mutate shared workspace records", () => {
    expect(() => assertCanWriteWorkspaceRecord("viewer")).toThrow(/permission/i);
    expect(() => assertCanWriteWorkspaceRecord("editor")).not.toThrow();
    expect(() => assertCanWriteWorkspaceRecord("manager")).not.toThrow();
    expect(() => assertCanWriteWorkspaceRecord("owner")).not.toThrow();
  });
});
