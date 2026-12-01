import { and, desc, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  activityLogs,
  auditEvents,
  goals,
  InsertUser,
  lifeEntries,
  lifeMetrics,
  privacyRequests,
  productEvents,
  supportRequests,
  tasks,
  userNotifications,
  userPreferences,
  users,
  workspaceInvitations,
  workspaceMembers,
  workspaceRecordActivities,
  workspaceRecords,
  workspaces,
  type LifeArea,
  type LifeModule,
  type SubscriptionPlan,
  type TaskArea,
  type WorkspaceRecordType,
  type WorkspaceRole,
} from "../drizzle/schema";
import { randomUUID } from "node:crypto";
import { activityLabelForMetric, clampProgress, normalizeTitle } from "./dashboardLogic";
import { recordInvitationAccepted, recordInvitationCreated, recordInvitationRevoked, recordMemberRoleChanged, recordSubscriptionPlanChange } from "./auditRecorders";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId, lastSignedIn: new Date() };
  const updateSet: Record<string, unknown> = { lastSignedIn: new Date() };
  for (const field of ["name", "email", "loginMethod"] as const) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  values.role = user.role ?? (user.openId === ENV.ownerOpenId ? "admin" : "user");
  updateSet.role = values.role;
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getDashboard(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Dashboard storage is unavailable");

  const [userTasks, userGoals, metrics, activities] = await Promise.all([
    db.select().from(tasks).where(eq(tasks.userId, userId)).orderBy(tasks.completed, desc(tasks.updatedAt)).limit(8),
    db.select().from(goals).where(eq(goals.userId, userId)).orderBy(desc(goals.updatedAt)).limit(4),
    db.select().from(lifeMetrics).where(eq(lifeMetrics.userId, userId)),
    db.select().from(activityLogs).where(eq(activityLogs.userId, userId)).orderBy(desc(activityLogs.createdAt)).limit(5),
  ]);

  return { tasks: userTasks, goals: userGoals, metrics, activities };
}

export async function listTasks(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Dashboard storage is unavailable");
  return db.select().from(tasks).where(eq(tasks.userId, userId)).orderBy(tasks.completed, desc(tasks.updatedAt));
}

export async function createTask(userId: number, input: { title: string; description?: string; category: TaskArea; priority: "low" | "medium" | "high"; status?: "pending" | "in_progress" | "review" | "completed"; cadence?: "daily" | "weekly" | "monthly" | "custom"; boardPosition?: number; projectId?: number; dueAt?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Dashboard storage is unavailable");
  const title = normalizeTitle(input.title);
  const [result] = await db.insert(tasks).values({
    userId,
    title,
    description: input.description?.trim() || null,
    category: input.category,
    priority: input.priority,
    status: input.status ?? "pending",
    cadence: input.cadence ?? "daily",
    boardPosition: input.boardPosition ?? 0,
    projectId: input.projectId ?? null,
    completed: input.status === "completed",
    dueAt: input.dueAt ? new Date(input.dueAt) : null,
  });
  await db.insert(activityLogs).values({ userId, area: "tasks", title: `Added task: ${title}` });
  await db.insert(userNotifications).values({ userId, type: "task", title: "مهمة جديدة", message: `أُضيفت المهمة «${title}».`, route: "/tasks" });
  return { id: result.insertId };
}

export async function toggleTask(userId: number, taskId: number, completed: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Dashboard storage is unavailable");
  const task = await db.select({ title: tasks.title }).from(tasks).where(and(eq(tasks.id, taskId), eq(tasks.userId, userId))).limit(1);
  if (!task[0]) throw new Error("Task not found");
  await db.update(tasks).set({ completed, status: completed ? "completed" : "pending" }).where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)));
  if (completed) {
    await db.insert(activityLogs).values({ userId, area: "tasks", title: `Completed task: ${task[0].title}` });
    await db.insert(userNotifications).values({ userId, type: "task", title: "مهمة مكتملة", message: `أحسنت، أتممت «${task[0].title}».`, route: "/tasks" });
  }
}

export async function updateTaskStatus(userId: number, taskId: number, status: "pending" | "in_progress" | "review" | "completed") {
  const db = await getDb();
  if (!db) throw new Error("Dashboard storage is unavailable");
  const result = await db.update(tasks).set({ status, completed: status === "completed" }).where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)));
  if (result[0].affectedRows === 0) throw new Error("Task not found");
  if (status === "completed") await db.insert(userNotifications).values({ userId, type: "task", title: "مهمة مكتملة", message: "تم نقل مهمة إلى مرحلة تم الانتهاء.", route: "/tasks" });
}

export async function updateTask(userId: number, taskId: number, input: { title?: string; description?: string; category?: TaskArea; priority?: "low" | "medium" | "high"; status?: "pending" | "in_progress" | "review" | "completed"; cadence?: "daily" | "weekly" | "monthly" | "custom"; boardPosition?: number; projectId?: number | null; dueAt?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Dashboard storage is unavailable");
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (input.title !== undefined) updates.title = normalizeTitle(input.title);
  if (input.description !== undefined) updates.description = input.description.trim() || null;
  if (input.category !== undefined) updates.category = input.category;
  if (input.priority !== undefined) updates.priority = input.priority;
  if (input.cadence !== undefined) updates.cadence = input.cadence;
  if (input.boardPosition !== undefined) updates.boardPosition = input.boardPosition;
  if (input.projectId !== undefined) updates.projectId = input.projectId;
  if (input.status !== undefined) {
    updates.status = input.status;
    updates.completed = input.status === "completed";
  }
  if (input.dueAt !== undefined) updates.dueAt = input.dueAt ? new Date(input.dueAt) : null;
  const result = await db.update(tasks).set(updates).where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)));
  if (result[0].affectedRows === 0) throw new Error("Task not found");
}

export async function deleteTask(userId: number, taskId: number) {
  const db = await getDb();
  if (!db) throw new Error("Dashboard storage is unavailable");
  const result = await db.delete(tasks).where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)));
  if (result[0].affectedRows === 0) throw new Error("Task not found");
}

export async function createGoal(userId: number, input: { title: string; area: LifeArea | "personal"; targetDate?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Dashboard storage is unavailable");
  const title = normalizeTitle(input.title);
  const [result] = await db.insert(goals).values({
    userId,
    title,
    area: input.area,
    targetDate: input.targetDate ? new Date(input.targetDate) : null,
  });
  await db.insert(activityLogs).values({ userId, area: "planning", title: `Created goal: ${title}` });
  return { id: result.insertId };
}

export async function updateGoalProgress(userId: number, goalId: number, progressValue: number) {
  const db = await getDb();
  if (!db) throw new Error("Dashboard storage is unavailable");
  const goal = await db.select({ title: goals.title }).from(goals).where(and(eq(goals.id, goalId), eq(goals.userId, userId))).limit(1);
  if (!goal[0]) throw new Error("Goal not found");
  const progress = clampProgress(progressValue);
  await db.update(goals).set({ progress }).where(and(eq(goals.id, goalId), eq(goals.userId, userId)));
  await db.insert(activityLogs).values({ userId, area: "planning", title: `Updated goal progress: ${goal[0].title}` });
}

export async function updateLifeMetric(userId: number, input: { area: LifeArea; progress: number; summary?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Dashboard storage is unavailable");
  const progress = clampProgress(input.progress);
  await db.insert(lifeMetrics).values({ userId, area: input.area, progress, summary: input.summary?.trim() || null }).onDuplicateKeyUpdate({
    set: { progress, summary: input.summary?.trim() || null, updatedAt: new Date() },
  });
  await db.insert(activityLogs).values({ userId, area: input.area, title: activityLabelForMetric(input.area, progress) });
}

export async function listLifeEntries(userId: number, module: LifeModule) {
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  return db.select().from(lifeEntries).where(and(eq(lifeEntries.userId, userId), eq(lifeEntries.module, module))).orderBy(desc(lifeEntries.updatedAt));
}

export async function getLifeSummary(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  const entries = await db.select({ module: lifeEntries.module, progress: lifeEntries.progress, status: lifeEntries.status }).from(lifeEntries).where(eq(lifeEntries.userId, userId));
  return entries.reduce<Record<string, { count: number; completed: number; averageProgress: number }>>((summary, entry) => {
    const current = summary[entry.module] ?? { count: 0, completed: 0, averageProgress: 0 };
    current.count += 1;
    current.completed += entry.status === "completed" ? 1 : 0;
    current.averageProgress += entry.progress;
    summary[entry.module] = current;
    return summary;
  }, {});
}

export async function getAdminOverview() {
  const db = await getDb();
  if (!db) throw new Error("Administration data is unavailable");
  const [userCount, taskCount, entryCount, completedTaskCount, recentUsers] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(users),
    db.select({ count: sql<number>`count(*)` }).from(tasks),
    db.select({ count: sql<number>`count(*)` }).from(lifeEntries),
    db.select({ count: sql<number>`count(*)` }).from(tasks).where(eq(tasks.completed, true)),
    db.select({ id: users.id, name: users.name, email: users.email, role: users.role, createdAt: users.createdAt, lastSignedIn: users.lastSignedIn }).from(users).orderBy(desc(users.lastSignedIn)).limit(10),
  ]);
  return {
    metrics: {
      users: Number(userCount[0]?.count ?? 0),
      tasks: Number(taskCount[0]?.count ?? 0),
      records: Number(entryCount[0]?.count ?? 0),
      completedTasks: Number(completedTaskCount[0]?.count ?? 0),
    },
    users: recentUsers,
  };
}

export async function getAdminOperationsSnapshot() {
  const db = await getDb();
  if (!db) throw new Error("Administration data is unavailable");
  const [pendingPrivacy, openSupport, eventCount, latestEvents] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(privacyRequests).where(eq(privacyRequests.status, "pending")),
    db.select({ count: sql<number>`count(*)` }).from(supportRequests).where(sql`${supportRequests.status} <> 'resolved'`),
    db.select({ count: sql<number>`count(*)` }).from(productEvents),
    db.select({ eventType: productEvents.eventType, createdAt: productEvents.createdAt }).from(productEvents).orderBy(desc(productEvents.createdAt)).limit(8),
  ]);
  return {
    pendingPrivacyRequests: Number(pendingPrivacy[0]?.count ?? 0),
    openSupportRequests: Number(openSupport[0]?.count ?? 0),
    consentedProductEvents: Number(eventCount[0]?.count ?? 0),
    latestEvents,
    controls: { apiRateLimiting: true, securityHeaders: true, backupRestoreDrill: "required_before_paid_launch" as const },
  };
}

export async function createSupportRequest(userId: number, input: { subject: string; message: string }) {
  const db = await getDb();
  if (!db) throw new Error("Support storage is unavailable");
  const created = await db.insert(supportRequests).values({ userId, subject: input.subject.trim(), message: input.message.trim() });
  return { id: Number(created[0].insertId), status: "open" as const };
}

export async function listUserSupportRequests(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Support storage is unavailable");
  return db.select({ id: supportRequests.id, subject: supportRequests.subject, status: supportRequests.status, createdAt: supportRequests.createdAt, updatedAt: supportRequests.updatedAt }).from(supportRequests).where(eq(supportRequests.userId, userId)).orderBy(desc(supportRequests.updatedAt));
}

export async function listAdminSupportRequests(limit = 100) {
  const db = await getDb();
  if (!db) throw new Error("Support storage is unavailable");
  return db.select({ id: supportRequests.id, subject: supportRequests.subject, message: supportRequests.message, status: supportRequests.status, createdAt: supportRequests.createdAt, updatedAt: supportRequests.updatedAt, userName: users.name, userEmail: users.email }).from(supportRequests).innerJoin(users, eq(supportRequests.userId, users.id)).orderBy(desc(supportRequests.updatedAt)).limit(Math.min(Math.max(limit, 1), 200));
}

export async function updateAdminSupportRequestStatus(requestId: number, status: "open" | "in_progress" | "resolved") {
  const db = await getDb();
  if (!db) throw new Error("Support storage is unavailable");
  const result = await db.update(supportRequests).set({ status }).where(eq(supportRequests.id, requestId));
  if (result[0].affectedRows === 0) throw new Error("Support request not found");
}

export async function getAdminAuditEvents(limit = 100) {
  const db = await getDb();
  if (!db) throw new Error("Administration data is unavailable");
  const events = await db.select().from(auditEvents).orderBy(desc(auditEvents.createdAt)).limit(Math.min(Math.max(limit, 1), 200));
  const people = await db.select({ id: users.id, name: users.name, email: users.email }).from(users);
  const peopleById = new Map(people.map(person => [person.id, person]));
  return events.map(event => ({ ...event, actor: peopleById.get(event.actorUserId) ?? null, target: event.targetUserId ? peopleById.get(event.targetUserId) ?? null : null }));
}

export async function writeAuditEvent(input: { workspaceId: number; actorUserId: number; targetUserId?: number | null; eventType: "subscription_plan_changed" | "invitation_created" | "invitation_revoked" | "invitation_accepted" | "member_role_changed"; metadata?: Record<string, unknown> }, dbOverride?: { insert: (table: typeof auditEvents) => { values: (values: unknown) => Promise<unknown> } }) {
  const db = dbOverride ?? await getDb();
  if (!db) throw new Error("Audit storage is unavailable");
  await db.insert(auditEvents).values({ workspaceId: input.workspaceId, actorUserId: input.actorUserId, targetUserId: input.targetUserId ?? null, eventType: input.eventType, metadata: input.metadata ?? null });
}

type WorkspaceAccess = {
  workspace: { id: number; name: string; plan: "free" | "pro" | "team"; ownerId: number; stripeCustomerId: string | null; stripeSubscriptionId: string | null };
  role: WorkspaceRole;
};

export function assertTeamManager(role: WorkspaceRole) {
  if (role !== "owner" && role !== "manager") throw new Error("You do not have permission to manage this team");
}

export function assertRoleChangeAllowed(actorRole: WorkspaceRole, currentRole: WorkspaceRole, nextRole: Exclude<WorkspaceRole, "owner">) {
  assertTeamManager(actorRole);
  if (currentRole === "owner") throw new Error("The workspace owner role cannot be changed here");
  if (actorRole === "manager" && (currentRole === "manager" || nextRole === "manager")) throw new Error("Only the workspace owner can manage managers");
}

export function assertCanCreateInvitation(role: WorkspaceRole) {
  assertTeamManager(role);
}

export function assertCanUpdateMemberRole(role: WorkspaceRole, currentRole: WorkspaceRole, nextRole: Exclude<WorkspaceRole, "owner">) {
  assertRoleChangeAllowed(role, currentRole, nextRole);
}

export function assertCanRevokeInvitation(role: WorkspaceRole) {
  assertTeamManager(role);
}

export type WorkspaceEntitlements = {
  canInvite: boolean;
  canCreateSharedRecords: boolean;
  maxMembers: number;
  maxSharedRecords: number;
};

export function getWorkspaceEntitlements(plan: SubscriptionPlan): WorkspaceEntitlements {
  if (plan === "team") return { canInvite: true, canCreateSharedRecords: true, maxMembers: 25, maxSharedRecords: 5000 };
  if (plan === "pro") return { canInvite: false, canCreateSharedRecords: false, maxMembers: 1, maxSharedRecords: 0 };
  return { canInvite: false, canCreateSharedRecords: false, maxMembers: 1, maxSharedRecords: 0 };
}

export function assertCanWriteWorkspaceRecord(role: WorkspaceRole) {
  if (role === "viewer") throw new Error("You do not have permission to edit shared workspace records");
}

async function ensureWorkspace(userId: number): Promise<WorkspaceAccess> {
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  const existing = await db
    .select({ id: workspaces.id, name: workspaces.name, plan: workspaces.plan, ownerId: workspaces.ownerId, stripeCustomerId: workspaces.stripeCustomerId, stripeSubscriptionId: workspaces.stripeSubscriptionId, role: workspaceMembers.role })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
    .where(eq(workspaceMembers.userId, userId))
    .limit(1);
  if (existing[0]) {
    const { role, ...workspace } = existing[0];
    return { workspace, role };
  }
  const account = await db.select({ name: users.name }).from(users).where(eq(users.id, userId)).limit(1);
  const name = `${account[0]?.name?.trim() || "مساحتي"} — LIFE OS`;
  const [created] = await db.insert(workspaces).values({ ownerId: userId, name, plan: "free" });
  const workspaceId = Number(created.insertId);
  await db.insert(workspaceMembers).values({ workspaceId, userId, role: "owner" });
  return { workspace: { id: workspaceId, name, plan: "free", ownerId: userId, stripeCustomerId: null, stripeSubscriptionId: null }, role: "owner" };
}

async function requireTeamManager(userId: number) {
  const access = await ensureWorkspace(userId);
  assertTeamManager(access.role);
  return access;
}

export async function getTeamWorkspace(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  const access = await ensureWorkspace(userId);
  const [members, invitations] = await Promise.all([
    db.select({ id: workspaceMembers.id, userId: users.id, name: users.name, email: users.email, role: workspaceMembers.role, joinedAt: workspaceMembers.createdAt }).from(workspaceMembers).innerJoin(users, eq(workspaceMembers.userId, users.id)).where(eq(workspaceMembers.workspaceId, access.workspace.id)).orderBy(desc(workspaceMembers.createdAt)),
    db.select({ id: workspaceInvitations.id, email: workspaceInvitations.email, role: workspaceInvitations.role, token: workspaceInvitations.token, status: workspaceInvitations.status, expiresAt: workspaceInvitations.expiresAt, createdAt: workspaceInvitations.createdAt }).from(workspaceInvitations).where(and(eq(workspaceInvitations.workspaceId, access.workspace.id), eq(workspaceInvitations.status, "pending"))).orderBy(desc(workspaceInvitations.createdAt)),
  ]);
  return { workspace: access.workspace, currentRole: access.role, members, invitations };
}

export async function getWorkspaceSubscription(userId: number) {
  const access = await ensureWorkspace(userId);
  const checkoutAvailable = Boolean(process.env.STRIPE_SECRET_KEY && process.env.VITE_STRIPE_PUBLISHABLE_KEY);
  return {
    workspaceId: access.workspace.id,
    plan: access.workspace.plan,
    stripeCustomerId: access.workspace.stripeCustomerId,
    stripeSubscriptionId: access.workspace.stripeSubscriptionId,
    checkoutAvailable,
    portalAvailable: checkoutAvailable && Boolean(access.workspace.stripeCustomerId),
    mode: checkoutAvailable ? "stripe" as const : "demo" as const,
  };
}

export async function getWorkspaceEntitlementSnapshot(userId: number) {
  const access = await ensureWorkspace(userId);
  return { workspaceId: access.workspace.id, role: access.role, plan: access.workspace.plan, ...getWorkspaceEntitlements(access.workspace.plan) };
}

type WorkspaceRecordInput = {
  type: WorkspaceRecordType;
  title: string;
  description?: string;
  status?: "planned" | "active" | "completed" | "archived";
  priority?: "low" | "medium" | "high";
  dueAt?: string;
};

export async function listWorkspaceRecords(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  const access = await ensureWorkspace(userId);
  const [records, activities] = await Promise.all([
    db.select().from(workspaceRecords).where(eq(workspaceRecords.workspaceId, access.workspace.id)).orderBy(desc(workspaceRecords.updatedAt)),
    db.select({ id: workspaceRecordActivities.id, recordId: workspaceRecordActivities.recordId, action: workspaceRecordActivities.action, metadata: workspaceRecordActivities.metadata, createdAt: workspaceRecordActivities.createdAt, actorName: users.name, actorEmail: users.email }).from(workspaceRecordActivities).innerJoin(users, eq(workspaceRecordActivities.actorUserId, users.id)).where(eq(workspaceRecordActivities.workspaceId, access.workspace.id)).orderBy(desc(workspaceRecordActivities.createdAt)).limit(20),
  ]);
  return { workspace: access.workspace, role: access.role, records, activities };
}

export async function createWorkspaceRecord(userId: number, input: WorkspaceRecordInput) {
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  const access = await ensureWorkspace(userId);
  const entitlements = getWorkspaceEntitlements(access.workspace.plan);
  assertCanWriteWorkspaceRecord(access.role);
  if (!entitlements.canCreateSharedRecords) throw new Error("Shared workspace records require the Team plan");
  const count = await db.select({ count: sql<number>`count(*)` }).from(workspaceRecords).where(eq(workspaceRecords.workspaceId, access.workspace.id));
  if (Number(count[0]?.count ?? 0) >= entitlements.maxSharedRecords) throw new Error("The shared workspace record limit has been reached");
  const [created] = await db.insert(workspaceRecords).values({
    workspaceId: access.workspace.id,
    createdByUserId: userId,
    type: input.type,
    title: normalizeTitle(input.title),
    description: input.description?.trim() || null,
    status: input.status ?? "planned",
    priority: input.priority ?? "medium",
    dueAt: input.dueAt ? new Date(input.dueAt) : null,
  });
  const recordId = Number(created.insertId);
  await db.insert(workspaceRecordActivities).values({ workspaceId: access.workspace.id, recordId, actorUserId: userId, action: "created", metadata: { type: input.type } });
  await trackProductEvent(userId, "workspace_record_created", { workspaceId: access.workspace.id, type: input.type });
  return { id: recordId };
}

export async function updateWorkspaceRecordStatus(userId: number, recordId: number, status: "planned" | "active" | "completed" | "archived") {
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  const access = await ensureWorkspace(userId);
  assertCanWriteWorkspaceRecord(access.role);
  const result = await db.update(workspaceRecords).set({ status }).where(and(eq(workspaceRecords.id, recordId), eq(workspaceRecords.workspaceId, access.workspace.id)));
  if (result[0].affectedRows === 0) throw new Error("Shared workspace record not found");
  await db.insert(workspaceRecordActivities).values({ workspaceId: access.workspace.id, recordId, actorUserId: userId, action: "status_changed", metadata: { status } });
  await trackProductEvent(userId, "workspace_record_status_changed", { workspaceId: access.workspace.id, recordId, status });
}

export async function setDemoSubscriptionPlan(userId: number, plan: SubscriptionPlan) {
  const subscription = await getWorkspaceSubscription(userId);
  if (subscription.checkoutAvailable) throw new Error("Demo plan changes are disabled while Stripe checkout is configured");
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  await db.update(workspaces).set({ plan }).where(eq(workspaces.id, subscription.workspaceId));
  await recordSubscriptionPlanChange({ workspaceId: subscription.workspaceId, actorUserId: userId, fromPlan: subscription.plan, toPlan: plan, mode: "demo" }, writeAuditEvent);
  return { ...subscription, plan, mode: "demo" as const };
}

export async function prepareSubscriptionCheckout(userId: number, plan: Exclude<SubscriptionPlan, "free">) {
  const subscription = await getWorkspaceSubscription(userId);
  if (!subscription.checkoutAvailable) {
    return { ready: false as const, plan, message: "Stripe is not configured for this project yet" };
  }
  return { ready: false as const, plan, message: "Checkout products have not been configured yet" };
}

export async function createWorkspaceInvitation(userId: number, input: { email: string; role: Exclude<WorkspaceRole, "owner"> }) {
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  const access = await requireTeamManager(userId);
  assertCanCreateInvitation(access.role);
  const entitlements = getWorkspaceEntitlements(access.workspace.plan);
  if (!entitlements.canInvite) throw new Error("Team invitations require the Team plan");
  const memberCount = await db.select({ count: sql<number>`count(*)` }).from(workspaceMembers).where(eq(workspaceMembers.workspaceId, access.workspace.id));
  if (Number(memberCount[0]?.count ?? 0) >= entitlements.maxMembers) throw new Error("The workspace member limit has been reached");
  const email = input.email.trim().toLowerCase();
  if (!email) throw new Error("Email is required");
  const token = randomUUID().replace(/-/g, "");
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
  const [created] = await db.insert(workspaceInvitations).values({ workspaceId: access.workspace.id, email, role: input.role, token, invitedBy: userId, expiresAt });
  await recordInvitationCreated({ workspaceId: access.workspace.id, actorUserId: userId, email, role: input.role, expiresAt: expiresAt.toISOString() }, writeAuditEvent);
  return { id: Number(created.insertId), token, expiresAt };
}

export async function updateWorkspaceMemberRole(userId: number, memberId: number, role: Exclude<WorkspaceRole, "owner">) {
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  const access = await requireTeamManager(userId);
  const member = await db.select({ id: workspaceMembers.id, userId: workspaceMembers.userId, role: workspaceMembers.role }).from(workspaceMembers).where(and(eq(workspaceMembers.id, memberId), eq(workspaceMembers.workspaceId, access.workspace.id))).limit(1);
  if (!member[0]) throw new Error("Team member not found");
  assertCanUpdateMemberRole(access.role, member[0].role, role);
  await db.update(workspaceMembers).set({ role }).where(eq(workspaceMembers.id, memberId));
  await recordMemberRoleChanged({ workspaceId: access.workspace.id, actorUserId: userId, targetUserId: member[0].userId, fromRole: member[0].role, toRole: role }, writeAuditEvent);
}

export async function revokeWorkspaceInvitation(userId: number, invitationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  const access = await requireTeamManager(userId);
  assertCanRevokeInvitation(access.role);
  const invitation = await db.select({ email: workspaceInvitations.email, role: workspaceInvitations.role }).from(workspaceInvitations).where(and(eq(workspaceInvitations.id, invitationId), eq(workspaceInvitations.workspaceId, access.workspace.id), eq(workspaceInvitations.status, "pending"))).limit(1);
  if (!invitation[0]) throw new Error("Invitation not found");
  const result = await db.update(workspaceInvitations).set({ status: "revoked" }).where(and(eq(workspaceInvitations.id, invitationId), eq(workspaceInvitations.workspaceId, access.workspace.id), eq(workspaceInvitations.status, "pending")));
  if (result[0].affectedRows === 0) throw new Error("Invitation not found");
  await recordInvitationRevoked({ workspaceId: access.workspace.id, actorUserId: userId, email: invitation[0].email, role: invitation[0].role }, writeAuditEvent);
}

export async function acceptWorkspaceInvitation(userId: number, token: string) {
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  const invitation = await db.select().from(workspaceInvitations).where(eq(workspaceInvitations.token, token)).limit(1);
  if (!invitation[0] || invitation[0].status !== "pending") throw new Error("Invitation is no longer available");
  if (invitation[0].expiresAt.getTime() < Date.now()) {
    await db.update(workspaceInvitations).set({ status: "expired" }).where(eq(workspaceInvitations.id, invitation[0].id));
    throw new Error("Invitation has expired");
  }
  const account = await db.select({ email: users.email }).from(users).where(eq(users.id, userId)).limit(1);
  if (!account[0]?.email || account[0].email.toLowerCase() !== invitation[0].email.toLowerCase()) throw new Error("Sign in with the email address that received this invitation");
  const workspace = await db.select({ plan: workspaces.plan }).from(workspaces).where(eq(workspaces.id, invitation[0].workspaceId)).limit(1);
  const entitlements = getWorkspaceEntitlements(workspace[0]?.plan ?? "free");
  if (!entitlements.canInvite) throw new Error("This workspace no longer accepts team invitations");
  const existingMembership = await db.select({ id: workspaceMembers.id }).from(workspaceMembers).where(and(eq(workspaceMembers.workspaceId, invitation[0].workspaceId), eq(workspaceMembers.userId, userId))).limit(1);
  if (!existingMembership[0]) {
    const memberCount = await db.select({ count: sql<number>`count(*)` }).from(workspaceMembers).where(eq(workspaceMembers.workspaceId, invitation[0].workspaceId));
    if (Number(memberCount[0]?.count ?? 0) >= entitlements.maxMembers) throw new Error("The workspace member limit has been reached");
  }
  await db.insert(workspaceMembers).values({ workspaceId: invitation[0].workspaceId, userId, role: invitation[0].role }).onDuplicateKeyUpdate({ set: { role: invitation[0].role } });
  await db.update(workspaceInvitations).set({ status: "accepted" }).where(eq(workspaceInvitations.id, invitation[0].id));
  await recordInvitationAccepted({ workspaceId: invitation[0].workspaceId, actorUserId: userId, targetUserId: userId, role: invitation[0].role }, writeAuditEvent);
  return { workspaceId: invitation[0].workspaceId };
}

type LifeEntryInput = {
  module: LifeModule;
  kind?: string;
  category?: string;
  cadence?: "daily" | "weekly" | "monthly" | "custom";
  title: string;
  description?: string;
  status?: "planned" | "active" | "completed" | "archived";
  priority?: "low" | "medium" | "high";
  progress?: number;
  value?: number;
  targetValue?: number;
  amountCents?: number;
  tags?: string[];
  isPrivate?: boolean;
  occurredAt?: string;
};

export async function createLifeEntry(userId: number, input: LifeEntryInput) {
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  const title = normalizeTitle(input.title);
  const [result] = await db.insert(lifeEntries).values({
    userId,
    module: input.module,
    kind: input.kind?.trim() || "entry",
    category: input.category?.trim() || "general",
    cadence: input.cadence ?? "custom",
    title,
    description: input.description?.trim() || null,
    status: input.status ?? "active",
    priority: input.priority ?? "medium",
    progress: clampProgress(input.progress ?? 0),
    value: input.value ?? null,
    targetValue: input.targetValue ?? null,
    amountCents: input.amountCents ?? null,
    tags: input.tags?.filter(Boolean) ?? null,
    isPrivate: input.isPrivate ?? false,
    occurredAt: input.occurredAt ? new Date(input.occurredAt) : null,
  });
  await db.insert(activityLogs).values({ userId, area: "planning", title: `Added ${input.module} record: ${title}` });
  await db.insert(userNotifications).values({ userId, type: "module", title: "سجل جديد", message: `أُضيف «${title}» إلى قسمك الشخصي.`, route: `/${input.module}` });
  return { id: result.insertId };
}

export async function updateLifeEntry(userId: number, entryId: number, input: Omit<LifeEntryInput, "module" | "title"> & { title?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  const existing = await db.select({ id: lifeEntries.id }).from(lifeEntries).where(and(eq(lifeEntries.id, entryId), eq(lifeEntries.userId, userId))).limit(1);
  if (!existing[0]) throw new Error("Record not found");
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (input.title !== undefined) updates.title = normalizeTitle(input.title);
  if (input.kind !== undefined) updates.kind = input.kind.trim() || "entry";
  if (input.category !== undefined) updates.category = input.category.trim() || "general";
  if (input.cadence !== undefined) updates.cadence = input.cadence;
  if (input.description !== undefined) updates.description = input.description.trim() || null;
  if (input.status !== undefined) updates.status = input.status;
  if (input.priority !== undefined) updates.priority = input.priority;
  if (input.progress !== undefined) updates.progress = clampProgress(input.progress);
  if (input.value !== undefined) updates.value = input.value;
  if (input.targetValue !== undefined) updates.targetValue = input.targetValue;
  if (input.amountCents !== undefined) updates.amountCents = input.amountCents;
  if (input.tags !== undefined) updates.tags = input.tags.filter(Boolean);
  if (input.isPrivate !== undefined) updates.isPrivate = input.isPrivate;
  if (input.occurredAt !== undefined) updates.occurredAt = input.occurredAt ? new Date(input.occurredAt) : null;
  await db.update(lifeEntries).set(updates).where(and(eq(lifeEntries.id, entryId), eq(lifeEntries.userId, userId)));
}

export async function deleteLifeEntry(userId: number, entryId: number) {
  const db = await getDb();
  if (!db) throw new Error("Workspace storage is unavailable");
  const result = await db.delete(lifeEntries).where(and(eq(lifeEntries.id, entryId), eq(lifeEntries.userId, userId)));
  if (result[0].affectedRows === 0) throw new Error("Record not found");
}

export async function getUserPreferences(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Preference storage is unavailable");
  const existing = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).limit(1);
  if (existing[0]) return existing[0];
  const [created] = await db.insert(userPreferences).values({ userId });
  const preferences = await db.select().from(userPreferences).where(eq(userPreferences.id, Number(created.insertId))).limit(1);
  return preferences[0]!;
}

export async function updateUserPreferences(userId: number, input: { analyticsConsent?: boolean; productEmailConsent?: boolean; onboardingCompleted?: boolean; weeklyReviewDismissed?: boolean }) {
  const db = await getDb();
  if (!db) throw new Error("Preference storage is unavailable");
  await getUserPreferences(userId);
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (input.analyticsConsent !== undefined) updates.analyticsConsent = input.analyticsConsent;
  if (input.productEmailConsent !== undefined) updates.productEmailConsent = input.productEmailConsent;
  if (input.onboardingCompleted) updates.onboardingCompletedAt = new Date();
  if (input.weeklyReviewDismissed) updates.weeklyReviewDismissedAt = new Date();
  await db.update(userPreferences).set(updates).where(eq(userPreferences.userId, userId));
  return getUserPreferences(userId);
}

export async function createPrivacyRequest(userId: number, type: "export" | "deletion") {
  const db = await getDb();
  if (!db) throw new Error("Privacy request storage is unavailable");
  const existing = await db.select({ id: privacyRequests.id }).from(privacyRequests).where(and(eq(privacyRequests.userId, userId), eq(privacyRequests.type, type), eq(privacyRequests.status, "pending"))).limit(1);
  if (existing[0]) return { id: existing[0].id, reused: true };
  const [created] = await db.insert(privacyRequests).values({ userId, type });
  return { id: Number(created.insertId), reused: false };
}

export async function exportUserData(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Export storage is unavailable");
  const [account, userTasks, userGoals, entries, metrics, preferences, requests] = await Promise.all([
    db.select({ id: users.id, name: users.name, email: users.email, createdAt: users.createdAt }).from(users).where(eq(users.id, userId)).limit(1),
    db.select().from(tasks).where(eq(tasks.userId, userId)),
    db.select().from(goals).where(eq(goals.userId, userId)),
    db.select().from(lifeEntries).where(eq(lifeEntries.userId, userId)),
    db.select().from(lifeMetrics).where(eq(lifeMetrics.userId, userId)),
    db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).limit(1),
    db.select().from(privacyRequests).where(eq(privacyRequests.userId, userId)),
  ]);
  return { exportedAt: new Date().toISOString(), account: account[0] ?? null, tasks: userTasks, goals: userGoals, lifeEntries: entries, lifeMetrics: metrics, preferences: preferences[0] ?? null, privacyRequests: requests };
}

export async function trackProductEvent(userId: number, eventType: string, metadata?: Record<string, unknown>) {
  const preferences = await getUserPreferences(userId);
  if (!preferences.analyticsConsent) return { tracked: false };
  const db = await getDb();
  if (!db) return { tracked: false };
  await db.insert(productEvents).values({ userId, eventType: eventType.slice(0, 96), metadata: metadata ?? null });
  return { tracked: true };
}
