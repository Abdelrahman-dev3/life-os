import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as db from "./db";
import * as lifecycle from "./lifecycleStore";
import * as assistant from "./lifeAssistant";

const taskAreas = ["focus", "health", "finance", "learning", "spirituality", "personal", "planning", "religion", "culture", "relationships", "projects", "volunteer", "journal", "ideas", "articles", "achievements", "legacy"] as const;
const taskStatuses = ["pending", "in_progress", "review", "completed"] as const;
const taskCadences = ["daily", "weekly", "monthly", "custom"] as const;
const planningHorizons = ["weekly", "monthly", "yearly", "three_year", "five_year", "ten_year"] as const;
const planningStatuses = ["active", "paused", "completed", "archived"] as const;
const projectStatuses = ["new", "in_progress", "review", "done", "cancelled"] as const;
const assistantActions = ["create_task", "change_task_status", "create_goal", "create_life_entry", "create_plan", "create_project", "open_analytics_export", "none"] as const;
const lifeAreas = ["health", "spirituality", "finance", "learning"] as const;
const lifeModules = ["planning", "religion", "health", "learning", "culture", "relationships", "projects", "finance", "volunteer", "journal", "ideas", "articles", "achievements", "legacy"] as const;
const exampleSections = [...lifeModules, "tasks"] as const;
const entryInput = z.object({
  module: z.enum(lifeModules),
  kind: z.string().max(64).optional(),
  category: z.string().trim().min(1).max(64).optional(),
  cadence: z.enum(taskCadences).optional(),
  title: z.string().min(1).max(255),
  description: z.string().max(5000).optional(),
  status: z.enum(["planned", "active", "completed", "archived"]).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  progress: z.number().int().min(0).max(100).optional(),
  value: z.number().int().optional(),
  targetValue: z.number().int().optional(),
  amountCents: z.number().int().optional(),
  tags: z.array(z.string().max(48)).max(12).optional(),
  isPrivate: z.boolean().optional(),
  occurredAt: z.string().datetime().optional(),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      ctx.res.clearCookie(COOKIE_NAME, { ...getSessionCookieOptions(ctx.req), maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  dashboard: router({
    get: protectedProcedure.query(({ ctx }) => db.getDashboard(ctx.user.id)),
    createTask: protectedProcedure
      .input(z.object({ title: z.string().min(1).max(255), description: z.string().max(5000).optional(), category: z.enum(taskAreas).default("focus"), priority: z.enum(["low", "medium", "high"]).default("medium"), status: z.enum(taskStatuses).optional(), cadence: z.enum(taskCadences).optional(), projectId: z.number().int().positive().optional(), dueAt: z.string().datetime().optional() }))
      .mutation(({ ctx, input }) => db.createTask(ctx.user.id, input)),
    toggleTask: protectedProcedure
      .input(z.object({ taskId: z.number().int().positive(), completed: z.boolean() }))
      .mutation(({ ctx, input }) => db.toggleTask(ctx.user.id, input.taskId, input.completed)),
    createGoal: protectedProcedure
      .input(z.object({ title: z.string().min(1).max(255), area: z.enum([...lifeAreas, "personal"]).default("personal"), targetDate: z.string().datetime().optional() }))
      .mutation(({ ctx, input }) => db.createGoal(ctx.user.id, input)),
    updateGoalProgress: protectedProcedure
      .input(z.object({ goalId: z.number().int().positive(), progress: z.number().int().min(0).max(100) }))
      .mutation(({ ctx, input }) => db.updateGoalProgress(ctx.user.id, input.goalId, input.progress)),
    updateMetric: protectedProcedure
      .input(z.object({ area: z.enum(lifeAreas), progress: z.number().int().min(0).max(100), summary: z.string().max(255).optional() }))
      .mutation(({ ctx, input }) => db.updateLifeMetric(ctx.user.id, input)),
  }),
  tasks: router({
    list: protectedProcedure.query(({ ctx }) => db.listTasks(ctx.user.id)),
    updateStatus: protectedProcedure.input(z.object({ taskId: z.number().int().positive(), status: z.enum(taskStatuses), boardPosition: z.number().int().min(0).optional() })).mutation(({ ctx, input }) => db.updateTask(ctx.user.id, input.taskId, input)),
    update: protectedProcedure.input(z.object({ taskId: z.number().int().positive(), title: z.string().min(1).max(255).optional(), description: z.string().max(5000).optional(), category: z.enum(taskAreas).optional(), priority: z.enum(["low", "medium", "high"]).optional(), status: z.enum(taskStatuses).optional(), cadence: z.enum(taskCadences).optional(), boardPosition: z.number().int().min(0).optional(), projectId: z.number().int().positive().nullable().optional(), dueAt: z.string().datetime().optional() })).mutation(({ ctx, input }) => {
      const { taskId, ...update } = input;
      return db.updateTask(ctx.user.id, taskId, update);
    }),
    delete: protectedProcedure.input(z.object({ taskId: z.number().int().positive() })).mutation(({ ctx, input }) => db.deleteTask(ctx.user.id, input.taskId)),
  }),
  life: router({
    list: protectedProcedure.input(z.object({ module: z.enum(lifeModules) })).query(({ ctx, input }) => db.listLifeEntries(ctx.user.id, input.module)),
    summary: protectedProcedure.query(({ ctx }) => db.getLifeSummary(ctx.user.id)),
    create: protectedProcedure.input(entryInput).mutation(({ ctx, input }) => db.createLifeEntry(ctx.user.id, input)),
    update: protectedProcedure.input(entryInput.omit({ module: true }).partial().extend({ entryId: z.number().int().positive() })).mutation(({ ctx, input }) => {
      const { entryId, ...update } = input;
      return db.updateLifeEntry(ctx.user.id, entryId, update);
    }),
    delete: protectedProcedure.input(z.object({ entryId: z.number().int().positive() })).mutation(({ ctx, input }) => db.deleteLifeEntry(ctx.user.id, input.entryId)),
  }),
  workspace: router({
    entitlements: protectedProcedure.query(({ ctx }) => db.getWorkspaceEntitlementSnapshot(ctx.user.id)),
    records: protectedProcedure.query(({ ctx }) => db.listWorkspaceRecords(ctx.user.id)),
    createRecord: protectedProcedure.input(z.object({
      type: z.enum(["task", "goal", "project", "note"]),
      title: z.string().min(1).max(255),
      description: z.string().max(5000).optional(),
      status: z.enum(["planned", "active", "completed", "archived"]).optional(),
      priority: z.enum(["low", "medium", "high"]).optional(),
      dueAt: z.string().datetime().optional(),
    })).mutation(({ ctx, input }) => db.createWorkspaceRecord(ctx.user.id, input)),
    updateRecordStatus: protectedProcedure.input(z.object({ recordId: z.number().int().positive(), status: z.enum(["planned", "active", "completed", "archived"]) })).mutation(({ ctx, input }) => db.updateWorkspaceRecordStatus(ctx.user.id, input.recordId, input.status)),
  }),
  team: router({
    get: protectedProcedure.query(({ ctx }) => db.getTeamWorkspace(ctx.user.id)),
    invite: protectedProcedure.input(z.object({ email: z.string().email().max(320), role: z.enum(["manager", "editor", "viewer"]) })).mutation(({ ctx, input }) => db.createWorkspaceInvitation(ctx.user.id, input)),
    updateRole: protectedProcedure.input(z.object({ memberId: z.number().int().positive(), role: z.enum(["manager", "editor", "viewer"]) })).mutation(({ ctx, input }) => db.updateWorkspaceMemberRole(ctx.user.id, input.memberId, input.role)),
    revokeInvite: protectedProcedure.input(z.object({ invitationId: z.number().int().positive() })).mutation(({ ctx, input }) => db.revokeWorkspaceInvitation(ctx.user.id, input.invitationId)),
    acceptInvite: protectedProcedure.input(z.object({ token: z.string().min(24).max(96) })).mutation(({ ctx, input }) => db.acceptWorkspaceInvitation(ctx.user.id, input.token)),
  }),
  subscription: router({
    get: protectedProcedure.query(({ ctx }) => db.getWorkspaceSubscription(ctx.user.id)),
    setDemoPlan: protectedProcedure.input(z.object({ plan: z.enum(["free", "pro", "team"]) })).mutation(({ ctx, input }) => db.setDemoSubscriptionPlan(ctx.user.id, input.plan)),
    prepareCheckout: protectedProcedure.input(z.object({ plan: z.enum(["pro", "team"]) })).mutation(({ ctx, input }) => db.prepareSubscriptionCheckout(ctx.user.id, input.plan)),
  }),
  preferences: router({
    get: protectedProcedure.query(({ ctx }) => db.getUserPreferences(ctx.user.id)),
    update: protectedProcedure.input(z.object({ analyticsConsent: z.boolean().optional(), productEmailConsent: z.boolean().optional(), onboardingCompleted: z.boolean().optional(), weeklyReviewDismissed: z.boolean().optional() })).mutation(({ ctx, input }) => db.updateUserPreferences(ctx.user.id, input)),
  }),
  privacy: router({
    exportData: protectedProcedure.query(({ ctx }) => db.exportUserData(ctx.user.id)),
    request: protectedProcedure.input(z.object({ type: z.enum(["export", "deletion"]) })).mutation(({ ctx, input }) => db.createPrivacyRequest(ctx.user.id, input.type)),
  }),
  product: router({
    track: protectedProcedure.input(z.object({ eventType: z.string().min(3).max(96).regex(/^[a-z0-9_]+$/), metadata: z.record(z.string(), z.unknown()).optional() })).mutation(({ ctx, input }) => db.trackProductEvent(ctx.user.id, input.eventType, input.metadata)),
  }),
  assistant: router({
    plan: protectedProcedure.input(z.object({ command: z.string().trim().min(2).max(1200) })).mutation(({ input }) => assistant.interpretAssistantCommand(input.command)),
    execute: protectedProcedure.input(z.object({ action: z.enum(assistantActions), reply: z.string().max(1000), title: z.string().max(255), description: z.string().max(5000), category: z.enum(taskAreas), status: z.enum(taskStatuses), taskId: z.number().int().min(0), module: z.enum([...lifeModules, "none"]), horizon: z.enum([...planningHorizons, "none"]), cadence: z.enum(taskCadences) })).mutation(({ ctx, input }) => assistant.executeAssistantPlan(ctx.user.id, input)),
  }),
  notifications: router({
    list: protectedProcedure.input(z.object({ limit: z.number().int().min(1).max(100).default(40) }).optional()).query(({ ctx, input }) => lifecycle.listUserNotifications(ctx.user.id, input?.limit ?? 40)),
    markRead: protectedProcedure.input(z.object({ notificationId: z.number().int().positive() })).mutation(({ ctx, input }) => lifecycle.markUserNotificationRead(ctx.user.id, input.notificationId)),
    markAllRead: protectedProcedure.mutation(({ ctx }) => lifecycle.markAllUserNotificationsRead(ctx.user.id)),
  }),
  planning: router({
    list: protectedProcedure.query(({ ctx }) => lifecycle.listLifePlans(ctx.user.id)),
    create: protectedProcedure.input(z.object({ title: z.string().trim().min(1).max(255), description: z.string().max(5000).optional(), horizon: z.enum(planningHorizons), startAt: z.string().datetime().optional(), targetAt: z.string().datetime().optional() })).mutation(({ ctx, input }) => lifecycle.createLifePlan(ctx.user.id, input)),
    update: protectedProcedure.input(z.object({ planId: z.number().int().positive(), title: z.string().trim().min(1).max(255).optional(), description: z.string().max(5000).optional(), status: z.enum(planningStatuses).optional(), progress: z.number().int().min(0).max(100).optional(), startAt: z.string().datetime().optional(), targetAt: z.string().datetime().optional() })).mutation(({ ctx, input }) => { const { planId, ...update } = input; return lifecycle.updateLifePlan(ctx.user.id, planId, update); }),
    delete: protectedProcedure.input(z.object({ planId: z.number().int().positive() })).mutation(({ ctx, input }) => lifecycle.deleteLifePlan(ctx.user.id, input.planId)),
    createGoal: protectedProcedure.input(z.object({ planId: z.number().int().positive(), title: z.string().trim().min(1).max(255), area: z.string().trim().min(1).max(64).optional(), targetAt: z.string().datetime().optional() })).mutation(({ ctx, input }) => lifecycle.createPlanGoal(ctx.user.id, input)),
    updateGoalProgress: protectedProcedure.input(z.object({ goalId: z.number().int().positive(), progress: z.number().int().min(0).max(100) })).mutation(({ ctx, input }) => lifecycle.updatePlanGoalProgress(ctx.user.id, input.goalId, input.progress)),
  }),
  projects: router({
    list: protectedProcedure.query(({ ctx }) => lifecycle.listPersonalProjects(ctx.user.id)),
    create: protectedProcedure.input(z.object({ name: z.string().trim().min(1).max(255), code: z.string().trim().max(48).optional(), description: z.string().max(5000).optional(), plannedStartAt: z.string().datetime().optional(), plannedEndAt: z.string().datetime().optional(), budgetCents: z.number().int().min(0).optional() })).mutation(({ ctx, input }) => lifecycle.createPersonalProject(ctx.user.id, input)),
    update: protectedProcedure.input(z.object({ projectId: z.number().int().positive(), name: z.string().trim().min(1).max(255).optional(), code: z.string().trim().max(48).optional(), description: z.string().max(5000).optional(), status: z.enum(projectStatuses).optional(), progress: z.number().int().min(0).max(100).optional(), plannedStartAt: z.string().datetime().optional(), plannedEndAt: z.string().datetime().optional(), budgetCents: z.number().int().min(0).optional() })).mutation(({ ctx, input }) => { const { projectId, ...update } = input; return lifecycle.updatePersonalProject(ctx.user.id, projectId, update); }),
    delete: protectedProcedure.input(z.object({ projectId: z.number().int().positive() })).mutation(({ ctx, input }) => lifecycle.deletePersonalProject(ctx.user.id, input.projectId)),
    createMilestone: protectedProcedure.input(z.object({ projectId: z.number().int().positive(), title: z.string().trim().min(1).max(255), dueAt: z.string().datetime().optional() })).mutation(({ ctx, input }) => lifecycle.createProjectMilestone(ctx.user.id, input)),
  }),
  analytics: router({
    get: protectedProcedure.input(z.object({ modules: z.array(z.enum(lifeModules)).max(lifeModules.length).optional(), taskStatuses: z.array(z.enum(taskStatuses)).max(taskStatuses.length).optional(), from: z.string().datetime().optional(), to: z.string().datetime().optional(), sort: z.enum(["progress_desc", "progress_asc", "count_desc", "recent"]).optional() }).optional()).query(({ ctx, input }) => lifecycle.getPersonalAnalytics(ctx.user.id, input ?? {})),
  }),
  examples: router({
    initializeAll: protectedProcedure.mutation(({ ctx }) => lifecycle.ensureAllDirectExamples(ctx.user.id)),
    initializeModule: protectedProcedure.input(z.object({ module: z.enum(exampleSections) })).mutation(({ ctx, input }) => lifecycle.ensureDirectExamplesForModule(ctx.user.id, input.module)),
    clearModule: protectedProcedure.input(z.object({ module: z.enum(exampleSections) })).mutation(({ ctx, input }) => lifecycle.clearDirectExamplesForModule(ctx.user.id, input.module)),
  }),
  support: router({
    list: protectedProcedure.query(({ ctx }) => db.listUserSupportRequests(ctx.user.id)),
    create: protectedProcedure.input(z.object({ subject: z.string().trim().min(3).max(180), message: z.string().trim().min(10).max(5000) })).mutation(({ ctx, input }) => db.createSupportRequest(ctx.user.id, input)),
  }),
  admin: router({
    overview: adminProcedure.query(() => db.getAdminOverview()),
    operations: adminProcedure.query(() => db.getAdminOperationsSnapshot()),
    support: adminProcedure.input(z.object({ limit: z.number().int().min(1).max(200).default(100) }).optional()).query(({ input }) => db.listAdminSupportRequests(input?.limit ?? 100)),
    updateSupportStatus: adminProcedure.input(z.object({ requestId: z.number().int().positive(), status: z.enum(["open", "in_progress", "resolved"]) })).mutation(({ input }) => db.updateAdminSupportRequestStatus(input.requestId, input.status)),
    audit: adminProcedure.input(z.object({ limit: z.number().int().min(1).max(200).default(100) }).optional()).query(({ input }) => db.getAdminAuditEvents(input?.limit ?? 100)),
  }),
});

export type AppRouter = typeof appRouter;
