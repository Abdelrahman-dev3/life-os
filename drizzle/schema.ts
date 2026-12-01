import {
  boolean,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const taskAreas = ["focus", "health", "finance", "learning", "spirituality", "personal", "planning", "religion", "culture", "relationships", "projects", "volunteer", "journal", "ideas", "articles", "achievements", "legacy"] as const;
export const lifeAreas = ["health", "spirituality", "finance", "learning"] as const;
export const taskStatuses = ["pending", "in_progress", "review", "completed"] as const;
export const taskCadences = ["daily", "weekly", "monthly", "custom"] as const;
export const projectStatuses = ["new", "in_progress", "review", "done", "cancelled"] as const;

export const personalProjects = mysqlTable(
  "personalProjects",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    code: varchar("code", { length: 48 }),
    description: text("description"),
    status: mysqlEnum("status", projectStatuses).default("new").notNull(),
    progress: int("progress").default(0).notNull(),
    plannedStartAt: timestamp("plannedStartAt"),
    plannedEndAt: timestamp("plannedEndAt"),
    budgetCents: int("budgetCents"),
    exampleSourceId: varchar("exampleSourceId", { length: 220 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("personal_projects_user_status_idx").on(table.userId, table.status, table.updatedAt)],
);

export const projectMilestones = mysqlTable(
  "projectMilestones",
  {
    id: int("id").autoincrement().primaryKey(),
    projectId: int("projectId").notNull().references(() => personalProjects.id, { onDelete: "cascade" }),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    status: mysqlEnum("status", ["planned", "active", "completed"]).default("planned").notNull(),
    dueAt: timestamp("dueAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("project_milestones_project_idx").on(table.projectId, table.status, table.dueAt)],
);

export const tasks = mysqlTable(
  "tasks",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    category: mysqlEnum("category", taskAreas).default("focus").notNull(),
    priority: mysqlEnum("priority", ["low", "medium", "high"]).default("medium").notNull(),
    status: mysqlEnum("status", taskStatuses).default("pending").notNull(),
    cadence: mysqlEnum("cadence", taskCadences).default("daily").notNull(),
    boardPosition: int("boardPosition").default(0).notNull(),
    projectId: int("projectId").references(() => personalProjects.id, { onDelete: "set null" }),
    exampleSourceId: varchar("exampleSourceId", { length: 220 }),
    dueAt: timestamp("dueAt"),
    completed: boolean("completed").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("tasks_user_completed_idx").on(table.userId, table.completed), index("tasks_user_board_idx").on(table.userId, table.status, table.boardPosition), index("tasks_project_idx").on(table.projectId, table.status)],
);

export const goals = mysqlTable(
  "goals",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    area: mysqlEnum("area", [...lifeAreas, "personal"]).default("personal").notNull(),
    progress: int("progress").default(0).notNull(),
    targetDate: timestamp("targetDate"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("goals_user_updated_idx").on(table.userId, table.updatedAt)],
);

export const planningHorizons = ["weekly", "monthly", "yearly", "three_year", "five_year", "ten_year"] as const;
export const planningStatuses = ["active", "paused", "completed", "archived"] as const;

export const lifePlans = mysqlTable(
  "lifePlans",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    horizon: mysqlEnum("horizon", planningHorizons).notNull(),
    status: mysqlEnum("status", planningStatuses).default("active").notNull(),
    progress: int("progress").default(0).notNull(),
    startAt: timestamp("startAt"),
    targetAt: timestamp("targetAt"),
    exampleSourceId: varchar("exampleSourceId", { length: 220 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("life_plans_user_horizon_idx").on(table.userId, table.horizon, table.status)],
);

export const planGoals = mysqlTable(
  "planGoals",
  {
    id: int("id").autoincrement().primaryKey(),
    planId: int("planId").notNull().references(() => lifePlans.id, { onDelete: "cascade" }),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    area: varchar("area", { length: 64 }).default("personal").notNull(),
    progress: int("progress").default(0).notNull(),
    targetAt: timestamp("targetAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("plan_goals_plan_idx").on(table.planId, table.progress), index("plan_goals_user_idx").on(table.userId, table.updatedAt)],
);

export const lifeMetrics = mysqlTable(
  "lifeMetrics",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    area: mysqlEnum("area", lifeAreas).notNull(),
    progress: int("progress").default(0).notNull(),
    summary: varchar("summary", { length: 255 }),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [uniqueIndex("life_metrics_user_area_unique").on(table.userId, table.area)],
);

export const activityLogs = mysqlTable(
  "activityLogs",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    area: mysqlEnum("area", [...lifeAreas, "tasks", "planning"]).notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("activity_logs_user_created_idx").on(table.userId, table.createdAt)],
);

export const lifeModules = [
  "planning",
  "religion",
  "health",
  "learning",
  "culture",
  "relationships",
  "projects",
  "finance",
  "volunteer",
  "journal",
  "ideas",
  "articles",
  "achievements",
  "legacy",
] as const;
export const exampleSections = [...lifeModules, "tasks"] as const;

export const lifeEntries = mysqlTable(
  "lifeEntries",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    module: mysqlEnum("module", lifeModules).notNull(),
    kind: varchar("kind", { length: 64 }).default("entry").notNull(),
    category: varchar("category", { length: 64 }).default("general").notNull(),
    cadence: mysqlEnum("cadence", taskCadences).default("custom").notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    status: mysqlEnum("status", ["planned", "active", "completed", "archived"]).default("active").notNull(),
    priority: mysqlEnum("priority", ["low", "medium", "high"]).default("medium").notNull(),
    progress: int("progress").default(0).notNull(),
    value: int("value"),
    targetValue: int("targetValue"),
    amountCents: int("amountCents"),
    tags: json("tags"),
    isPrivate: boolean("isPrivate").default(false).notNull(),
    exampleSourceId: varchar("exampleSourceId", { length: 220 }),
    occurredAt: timestamp("occurredAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("life_entries_user_module_idx").on(table.userId, table.module, table.status),
    index("life_entries_user_category_idx").on(table.userId, table.module, table.category, table.cadence),
    index("life_entries_user_occurred_idx").on(table.userId, table.occurredAt),
  ],
);

export const userExampleStates = mysqlTable(
  "userExampleStates",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    module: mysqlEnum("module", exampleSections).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [uniqueIndex("user_example_state_unique").on(table.userId, table.module)],
);

export const subscriptionPlans = ["free", "pro", "team"] as const;
export const workspaceRoles = ["owner", "manager", "editor", "viewer"] as const;

export const workspaces = mysqlTable(
  "workspaces",
  {
    id: int("id").autoincrement().primaryKey(),
    ownerId: int("ownerId").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    plan: mysqlEnum("plan", subscriptionPlans).default("free").notNull(),
    stripeCustomerId: varchar("stripeCustomerId", { length: 255 }),
    stripeSubscriptionId: varchar("stripeSubscriptionId", { length: 255 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("workspaces_owner_idx").on(table.ownerId)],
);

export const workspaceMembers = mysqlTable(
  "workspaceMembers",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    role: mysqlEnum("role", workspaceRoles).default("viewer").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [uniqueIndex("workspace_members_unique").on(table.workspaceId, table.userId), index("workspace_members_user_idx").on(table.userId)],
);

export const workspaceInvitations = mysqlTable(
  "workspaceInvitations",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    email: varchar("email", { length: 320 }).notNull(),
    role: mysqlEnum("role", workspaceRoles).default("viewer").notNull(),
    token: varchar("token", { length: 96 }).notNull().unique(),
    status: mysqlEnum("status", ["pending", "accepted", "revoked", "expired"]).default("pending").notNull(),
    invitedBy: int("invitedBy").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expiresAt").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("workspace_invites_workspace_idx").on(table.workspaceId, table.status), index("workspace_invites_email_idx").on(table.email)],
);

export const workspaceRecordTypes = ["task", "goal", "project", "note"] as const;

export const workspaceRecords = mysqlTable(
  "workspaceRecords",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    createdByUserId: int("createdByUserId").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: mysqlEnum("type", workspaceRecordTypes).default("task").notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    status: mysqlEnum("status", ["planned", "active", "completed", "archived"]).default("planned").notNull(),
    priority: mysqlEnum("priority", ["low", "medium", "high"]).default("medium").notNull(),
    dueAt: timestamp("dueAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("workspace_records_scope_idx").on(table.workspaceId, table.status, table.updatedAt),
    index("workspace_records_creator_idx").on(table.createdByUserId, table.createdAt),
  ],
);

export const workspaceRecordActivityTypes = ["created", "status_changed"] as const;

export const workspaceRecordActivities = mysqlTable(
  "workspaceRecordActivities",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    recordId: int("recordId").notNull().references(() => workspaceRecords.id, { onDelete: "cascade" }),
    actorUserId: int("actorUserId").notNull().references(() => users.id, { onDelete: "cascade" }),
    action: mysqlEnum("action", workspaceRecordActivityTypes).notNull(),
    metadata: json("metadata"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("workspace_record_activities_scope_idx").on(table.workspaceId, table.createdAt), index("workspace_record_activities_record_idx").on(table.recordId, table.createdAt)],
);

export const userPreferences = mysqlTable(
  "userPreferences",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    analyticsConsent: boolean("analyticsConsent").default(false).notNull(),
    productEmailConsent: boolean("productEmailConsent").default(false).notNull(),
    onboardingCompletedAt: timestamp("onboardingCompletedAt"),
    weeklyReviewDismissedAt: timestamp("weeklyReviewDismissedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [uniqueIndex("user_preferences_user_unique").on(table.userId)],
);

export const privacyRequestTypes = ["export", "deletion"] as const;
export const privacyRequestStatuses = ["pending", "processing", "completed", "cancelled"] as const;

export const privacyRequests = mysqlTable(
  "privacyRequests",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: mysqlEnum("type", privacyRequestTypes).notNull(),
    status: mysqlEnum("status", privacyRequestStatuses).default("pending").notNull(),
    requestedAt: timestamp("requestedAt").defaultNow().notNull(),
    processedAt: timestamp("processedAt"),
  },
  table => [index("privacy_requests_user_status_idx").on(table.userId, table.status, table.requestedAt)],
);

export const supportRequestStatuses = ["open", "in_progress", "resolved"] as const;

export const supportRequests = mysqlTable(
  "supportRequests",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    subject: varchar("subject", { length: 180 }).notNull(),
    message: text("message").notNull(),
    status: mysqlEnum("status", supportRequestStatuses).default("open").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("support_requests_user_idx").on(table.userId, table.createdAt), index("support_requests_status_idx").on(table.status, table.updatedAt)],
);

export const notificationTypes = ["task", "plan", "module", "project", "assistant", "system"] as const;

export const userNotifications = mysqlTable(
  "userNotifications",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: mysqlEnum("type", notificationTypes).default("system").notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    message: varchar("message", { length: 600 }).notNull(),
    route: varchar("route", { length: 255 }),
    metadata: json("metadata"),
    readAt: timestamp("readAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("user_notifications_user_read_idx").on(table.userId, table.readAt, table.createdAt), index("user_notifications_user_type_idx").on(table.userId, table.type, table.createdAt)],
);

export const productEvents = mysqlTable(
  "productEvents",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").references(() => users.id, { onDelete: "set null" }),
    workspaceId: int("workspaceId").references(() => workspaces.id, { onDelete: "set null" }),
    eventType: varchar("eventType", { length: 96 }).notNull(),
    metadata: json("metadata"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("product_events_type_created_idx").on(table.eventType, table.createdAt), index("product_events_user_created_idx").on(table.userId, table.createdAt)],
);

export const auditEventTypes = [
  "subscription_plan_changed",
  "invitation_created",
  "invitation_revoked",
  "invitation_accepted",
  "member_role_changed",
] as const;

export const auditEvents = mysqlTable(
  "auditEvents",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    actorUserId: int("actorUserId").notNull().references(() => users.id, { onDelete: "cascade" }),
    targetUserId: int("targetUserId").references(() => users.id, { onDelete: "set null" }),
    eventType: mysqlEnum("eventType", auditEventTypes).notNull(),
    metadata: json("metadata"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [
    index("audit_events_workspace_created_idx").on(table.workspaceId, table.createdAt),
    index("audit_events_actor_created_idx").on(table.actorUserId, table.createdAt),
  ],
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type TaskArea = (typeof taskAreas)[number];
export type TaskStatus = (typeof taskStatuses)[number];
export type TaskCadence = (typeof taskCadences)[number];
export type LifeArea = (typeof lifeAreas)[number];
export type LifeModule = (typeof lifeModules)[number];
export type PlanningHorizon = (typeof planningHorizons)[number];
export type ProjectStatus = (typeof projectStatuses)[number];
export type SubscriptionPlan = (typeof subscriptionPlans)[number];
export type WorkspaceRole = (typeof workspaceRoles)[number];
export type AuditEventType = (typeof auditEventTypes)[number];
export type WorkspaceRecordType = (typeof workspaceRecordTypes)[number];
