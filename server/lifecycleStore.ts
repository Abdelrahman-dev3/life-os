import { and, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { lifeEntries, lifeModules as allLifeModules, lifePlans, personalProjects, planGoals, projectMilestones, tasks, userExampleStates, userNotifications, type LifeModule } from "../drizzle/schema";
import { clampProgress, normalizeTitle } from "./dashboardLogic";
import { getDb } from "./db";
import { getModuleExamples, type ExampleModule } from "../shared/lifeExamples";

type NotificationInput = { type: "task" | "plan" | "module" | "project" | "assistant" | "system"; title: string; message: string; route?: string; metadata?: Record<string, unknown> };
type PlanHorizon = "weekly" | "monthly" | "yearly" | "three_year" | "five_year" | "ten_year";
type ProjectStatus = "new" | "in_progress" | "review" | "done" | "cancelled";

function planHorizonForCadence(cadence: "daily" | "weekly" | "monthly" | "custom"): PlanHorizon {
  if (cadence === "monthly") return "monthly";
  return "weekly";
}

export async function ensureDirectExamplesForModule(userId: number, module: ExampleModule) {
  const db = await getDb();
  if (!db) throw new Error("Example storage is unavailable");
  const state = await db.select({ id: userExampleStates.id }).from(userExampleStates).where(and(eq(userExampleStates.userId, userId), eq(userExampleStates.module, module))).limit(1);
  if (state[0]) return { created: 0, alreadyInitialized: true };
  const templates = getModuleExamples(module);
  if (!templates.length) return { created: 0, alreadyInitialized: false };
  await db.insert(userExampleStates).values({ userId, module });
  const entryTemplates = templates.filter(template => template.entity === "life_entry");
  const planTemplates = templates.filter(template => template.entity === "plan");
  const projectTemplates = templates.filter(template => template.entity === "project");
  const taskTemplates = templates.filter(template => template.entity === "task");
  if (entryTemplates.length) await db.insert(lifeEntries).values(entryTemplates.map(template => ({ userId, module: template.module as LifeModule, kind: template.category, category: template.category, cadence: template.cadence, title: template.title, description: template.description, status: "active" as const, priority: template.priority, progress: template.progress, amountCents: template.amountCents ?? null, tags: ["مثال جاهز"], isPrivate: true, exampleSourceId: template.id })));
  if (taskTemplates.length) await db.insert(tasks).values(taskTemplates.map((template, index) => ({ userId, title: template.title, description: template.description, category: template.category as "health" | "finance" | "planning", cadence: template.cadence, priority: template.priority, status: "pending" as const, boardPosition: index, completed: false, exampleSourceId: template.id })));
  if (planTemplates.length) await db.insert(lifePlans).values(planTemplates.map(template => ({ userId, title: template.title, description: template.description, horizon: planHorizonForCadence(template.cadence), status: "active" as const, progress: template.progress, exampleSourceId: template.id })));
  if (projectTemplates.length) await db.insert(personalProjects).values(projectTemplates.map(template => ({ userId, name: template.title, description: `${template.category} — ${template.description}`, status: "new" as const, progress: template.progress, exampleSourceId: template.id })));
  await createUserNotification(userId, { type: "system", title: "أمثلة بداية جاهزة", message: "أُضيفت أمثلة قابلة للتعديل داخل هذا القسم فقط.", route: module === "legacy" ? "/will" : `/${module}` });
  return { created: templates.length, alreadyInitialized: false };
}

export async function ensureAllDirectExamples(userId: number) {
  const results = await Promise.all([...allLifeModules, "tasks" as const].map(module => ensureDirectExamplesForModule(userId, module)));
  return { created: results.reduce((sum, result) => sum + result.created, 0) };
}

export async function clearDirectExamplesForModule(userId: number, module: ExampleModule) {
  const db = await getDb();
  if (!db) throw new Error("Example storage is unavailable");
  let deleted = 0;
  if (module === "tasks") {
    const result = await db.delete(tasks).where(and(eq(tasks.userId, userId), isNotNull(tasks.exampleSourceId)));
    deleted += result[0].affectedRows;
  } else if (module === "planning") {
    const result = await db.delete(lifePlans).where(and(eq(lifePlans.userId, userId), isNotNull(lifePlans.exampleSourceId)));
    deleted += result[0].affectedRows;
  } else if (module === "projects") {
    const result = await db.delete(personalProjects).where(and(eq(personalProjects.userId, userId), isNotNull(personalProjects.exampleSourceId)));
    deleted += result[0].affectedRows;
  } else {
    const result = await db.delete(lifeEntries).where(and(eq(lifeEntries.userId, userId), eq(lifeEntries.module, module), isNotNull(lifeEntries.exampleSourceId)));
    deleted += result[0].affectedRows;
  }
  await createUserNotification(userId, { type: "system", title: "حُذفت أمثلة البداية", message: "حُذفت أمثلة هذا القسم فقط، وبقيت سجلاتك الأصلية كما هي.", route: module === "legacy" ? "/will" : `/${module}` });
  return { deleted };
}

export async function listUserNotifications(userId: number, limit = 40) {
  const db = await getDb();
  if (!db) throw new Error("Notification storage is unavailable");
  return db.select().from(userNotifications).where(eq(userNotifications.userId, userId)).orderBy(desc(userNotifications.createdAt)).limit(Math.min(Math.max(limit, 1), 100));
}

export async function createUserNotification(userId: number, input: NotificationInput) {
  const db = await getDb();
  if (!db) throw new Error("Notification storage is unavailable");
  const result = await db.insert(userNotifications).values({ userId, type: input.type, title: input.title.trim(), message: input.message.trim(), route: input.route ?? null, metadata: input.metadata ?? null });
  return { id: Number(result[0].insertId) };
}

export async function markUserNotificationRead(userId: number, notificationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Notification storage is unavailable");
  const result = await db.update(userNotifications).set({ readAt: new Date() }).where(and(eq(userNotifications.id, notificationId), eq(userNotifications.userId, userId)));
  if (result[0].affectedRows === 0) throw new Error("Notification not found");
}

export async function markAllUserNotificationsRead(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Notification storage is unavailable");
  await db.update(userNotifications).set({ readAt: new Date() }).where(and(eq(userNotifications.userId, userId), isNull(userNotifications.readAt)));
}

export async function listLifePlans(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Planning storage is unavailable");
  const [plans, goals] = await Promise.all([
    db.select().from(lifePlans).where(eq(lifePlans.userId, userId)).orderBy(desc(lifePlans.updatedAt)),
    db.select().from(planGoals).where(eq(planGoals.userId, userId)).orderBy(desc(planGoals.updatedAt)),
  ]);
  return plans.map(plan => ({ ...plan, goals: goals.filter(goal => goal.planId === plan.id) }));
}

export async function createLifePlan(userId: number, input: { title: string; description?: string; horizon: PlanHorizon; startAt?: string; targetAt?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Planning storage is unavailable");
  const title = normalizeTitle(input.title);
  const result = await db.insert(lifePlans).values({ userId, title, description: input.description?.trim() || null, horizon: input.horizon, startAt: input.startAt ? new Date(input.startAt) : null, targetAt: input.targetAt ? new Date(input.targetAt) : null });
  await createUserNotification(userId, { type: "plan", title: "خطة جديدة", message: `أُنشئت خطة «${title}».`, route: "/planning" });
  return { id: Number(result[0].insertId) };
}

export async function updateLifePlan(userId: number, planId: number, input: { title?: string; description?: string; status?: "active" | "paused" | "completed" | "archived"; progress?: number; startAt?: string; targetAt?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Planning storage is unavailable");
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (input.title !== undefined) updates.title = normalizeTitle(input.title);
  if (input.description !== undefined) updates.description = input.description.trim() || null;
  if (input.status !== undefined) updates.status = input.status;
  if (input.progress !== undefined) updates.progress = clampProgress(input.progress);
  if (input.startAt !== undefined) updates.startAt = input.startAt ? new Date(input.startAt) : null;
  if (input.targetAt !== undefined) updates.targetAt = input.targetAt ? new Date(input.targetAt) : null;
  const result = await db.update(lifePlans).set(updates).where(and(eq(lifePlans.id, planId), eq(lifePlans.userId, userId)));
  if (result[0].affectedRows === 0) throw new Error("Plan not found");
}

export async function deleteLifePlan(userId: number, planId: number) {
  const db = await getDb();
  if (!db) throw new Error("Planning storage is unavailable");
  const result = await db.delete(lifePlans).where(and(eq(lifePlans.id, planId), eq(lifePlans.userId, userId)));
  if (result[0].affectedRows === 0) throw new Error("Plan not found");
}

export async function createPlanGoal(userId: number, input: { planId: number; title: string; area?: string; targetAt?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Planning storage is unavailable");
  const owner = await db.select({ id: lifePlans.id }).from(lifePlans).where(and(eq(lifePlans.id, input.planId), eq(lifePlans.userId, userId))).limit(1);
  if (!owner[0]) throw new Error("Plan not found");
  const result = await db.insert(planGoals).values({ userId, planId: input.planId, title: normalizeTitle(input.title), area: input.area?.trim() || "personal", targetAt: input.targetAt ? new Date(input.targetAt) : null });
  return { id: Number(result[0].insertId) };
}

export async function updatePlanGoalProgress(userId: number, goalId: number, progress: number) {
  const db = await getDb();
  if (!db) throw new Error("Planning storage is unavailable");
  const result = await db.update(planGoals).set({ progress: clampProgress(progress), updatedAt: new Date() }).where(and(eq(planGoals.id, goalId), eq(planGoals.userId, userId)));
  if (result[0].affectedRows === 0) throw new Error("Plan goal not found");
}

export async function listPersonalProjects(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Project storage is unavailable");
  const [projects, milestones, projectTasks] = await Promise.all([
    db.select().from(personalProjects).where(eq(personalProjects.userId, userId)).orderBy(desc(personalProjects.updatedAt)),
    db.select().from(projectMilestones).where(eq(projectMilestones.userId, userId)).orderBy(desc(projectMilestones.updatedAt)),
    db.select().from(tasks).where(and(eq(tasks.userId, userId), isNotNull(tasks.projectId))).orderBy(desc(tasks.updatedAt)),
  ]);
  return projects.map(project => ({ ...project, milestones: milestones.filter(milestone => milestone.projectId === project.id), tasks: projectTasks.filter(task => task.projectId === project.id) }));
}

export async function createPersonalProject(userId: number, input: { name: string; code?: string; description?: string; plannedStartAt?: string; plannedEndAt?: string; budgetCents?: number }) {
  const db = await getDb();
  if (!db) throw new Error("Project storage is unavailable");
  const name = normalizeTitle(input.name);
  const result = await db.insert(personalProjects).values({ userId, name, code: input.code?.trim() || null, description: input.description?.trim() || null, plannedStartAt: input.plannedStartAt ? new Date(input.plannedStartAt) : null, plannedEndAt: input.plannedEndAt ? new Date(input.plannedEndAt) : null, budgetCents: input.budgetCents ?? null });
  await createUserNotification(userId, { type: "project", title: "مشروع جديد", message: `أُنشئ مشروع «${name}».`, route: "/projects" });
  return { id: Number(result[0].insertId) };
}

export async function updatePersonalProject(userId: number, projectId: number, input: { name?: string; code?: string; description?: string; status?: ProjectStatus; progress?: number; plannedStartAt?: string; plannedEndAt?: string; budgetCents?: number }) {
  const db = await getDb();
  if (!db) throw new Error("Project storage is unavailable");
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (input.name !== undefined) updates.name = normalizeTitle(input.name);
  if (input.code !== undefined) updates.code = input.code.trim() || null;
  if (input.description !== undefined) updates.description = input.description.trim() || null;
  if (input.status !== undefined) updates.status = input.status;
  if (input.progress !== undefined) updates.progress = clampProgress(input.progress);
  if (input.plannedStartAt !== undefined) updates.plannedStartAt = input.plannedStartAt ? new Date(input.plannedStartAt) : null;
  if (input.plannedEndAt !== undefined) updates.plannedEndAt = input.plannedEndAt ? new Date(input.plannedEndAt) : null;
  if (input.budgetCents !== undefined) updates.budgetCents = input.budgetCents;
  const result = await db.update(personalProjects).set(updates).where(and(eq(personalProjects.id, projectId), eq(personalProjects.userId, userId)));
  if (result[0].affectedRows === 0) throw new Error("Project not found");
}

export async function deletePersonalProject(userId: number, projectId: number) {
  const db = await getDb();
  if (!db) throw new Error("Project storage is unavailable");
  const result = await db.delete(personalProjects).where(and(eq(personalProjects.id, projectId), eq(personalProjects.userId, userId)));
  if (result[0].affectedRows === 0) throw new Error("Project not found");
}

export async function createProjectMilestone(userId: number, input: { projectId: number; title: string; dueAt?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Project storage is unavailable");
  const project = await db.select({ id: personalProjects.id }).from(personalProjects).where(and(eq(personalProjects.id, input.projectId), eq(personalProjects.userId, userId))).limit(1);
  if (!project[0]) throw new Error("Project not found");
  const result = await db.insert(projectMilestones).values({ userId, projectId: input.projectId, title: normalizeTitle(input.title), dueAt: input.dueAt ? new Date(input.dueAt) : null });
  return { id: Number(result[0].insertId) };
}

export async function getPersonalAnalytics(userId: number, filters: { modules?: LifeModule[]; taskStatuses?: Array<"pending" | "in_progress" | "review" | "completed">; from?: string; to?: string; sort?: "progress_desc" | "progress_asc" | "count_desc" | "recent" }) {
  const db = await getDb();
  if (!db) throw new Error("Analytics storage is unavailable");
  const [entries, personalTasks, plans, projects] = await Promise.all([
    db.select().from(lifeEntries).where(eq(lifeEntries.userId, userId)),
    db.select().from(tasks).where(eq(tasks.userId, userId)),
    db.select().from(lifePlans).where(eq(lifePlans.userId, userId)),
    db.select().from(personalProjects).where(eq(personalProjects.userId, userId)),
  ]);
  const from = filters.from ? new Date(filters.from) : null;
  const to = filters.to ? new Date(filters.to) : null;
  const inRange = (date: Date) => (!from || date >= from) && (!to || date <= to);
  const selectedModules = filters.modules?.length ? new Set(filters.modules) : null;
  const filteredEntries = entries.filter(entry => inRange(entry.updatedAt) && (!selectedModules || selectedModules.has(entry.module)));
  const filteredTasks = personalTasks.filter(task => inRange(task.updatedAt) && (!filters.taskStatuses?.length || filters.taskStatuses.includes(task.status)));
  const moduleStats = filteredEntries.reduce<Record<string, { module: LifeModule; count: number; completed: number; totalProgress: number; updatedAt: Date }>>((accumulator, entry) => {
    const current = accumulator[entry.module] ?? { module: entry.module, count: 0, completed: 0, totalProgress: 0, updatedAt: entry.updatedAt };
    current.count += 1;
    current.completed += entry.status === "completed" ? 1 : 0;
    current.totalProgress += entry.progress;
    if (entry.updatedAt > current.updatedAt) current.updatedAt = entry.updatedAt;
    accumulator[entry.module] = current;
    return accumulator;
  }, {});
  const modules = Object.values(moduleStats).map(item => ({ module: item.module, count: item.count, completed: item.completed, progress: item.count ? Math.round(item.totalProgress / item.count) : 0, updatedAt: item.updatedAt }));
  const sort = filters.sort ?? "progress_desc";
  modules.sort((left, right) => sort === "progress_asc" ? left.progress - right.progress : sort === "count_desc" ? right.count - left.count : sort === "recent" ? right.updatedAt.getTime() - left.updatedAt.getTime() : right.progress - left.progress);
  return {
    modules,
    taskMetrics: { total: filteredTasks.length, completed: filteredTasks.filter(task => task.status === "completed").length, inProgress: filteredTasks.filter(task => task.status === "in_progress").length, review: filteredTasks.filter(task => task.status === "review").length },
    planMetrics: { total: plans.filter(plan => inRange(plan.updatedAt)).length, completed: plans.filter(plan => inRange(plan.updatedAt) && plan.status === "completed").length },
    projectMetrics: { total: projects.filter(project => inRange(project.updatedAt)).length, completed: projects.filter(project => inRange(project.updatedAt) && project.status === "done").length },
  };
}
