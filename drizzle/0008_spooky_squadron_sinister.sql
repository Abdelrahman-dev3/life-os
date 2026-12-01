CREATE TABLE `lifePlans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`horizon` enum('weekly','monthly','yearly','three_year','five_year','ten_year') NOT NULL,
	`status` enum('active','paused','completed','archived') NOT NULL DEFAULT 'active',
	`progress` int NOT NULL DEFAULT 0,
	`startAt` timestamp,
	`targetAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `lifePlans_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `personalProjects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`code` varchar(48),
	`description` text,
	`status` enum('new','in_progress','review','done','cancelled') NOT NULL DEFAULT 'new',
	`progress` int NOT NULL DEFAULT 0,
	`plannedStartAt` timestamp,
	`plannedEndAt` timestamp,
	`budgetCents` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `personalProjects_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `planGoals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`planId` int NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`area` varchar(64) NOT NULL DEFAULT 'personal',
	`progress` int NOT NULL DEFAULT 0,
	`targetAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `planGoals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `projectMilestones` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`status` enum('planned','active','completed') NOT NULL DEFAULT 'planned',
	`dueAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `projectMilestones_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `userNotifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` enum('task','plan','module','project','assistant','system') NOT NULL DEFAULT 'system',
	`title` varchar(180) NOT NULL,
	`message` varchar(600) NOT NULL,
	`route` varchar(255),
	`metadata` json,
	`readAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `userNotifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `tasks` MODIFY COLUMN `category` enum('focus','health','finance','learning','spirituality','personal','planning','religion','culture','relationships','projects','volunteer','journal','ideas','articles','achievements','legacy') NOT NULL DEFAULT 'focus';--> statement-breakpoint
ALTER TABLE `tasks` MODIFY COLUMN `status` enum('pending','in_progress','review','completed') NOT NULL DEFAULT 'pending';--> statement-breakpoint
ALTER TABLE `lifeEntries` ADD `category` varchar(64) DEFAULT 'general' NOT NULL;--> statement-breakpoint
ALTER TABLE `lifeEntries` ADD `cadence` enum('daily','weekly','monthly','custom') DEFAULT 'custom' NOT NULL;--> statement-breakpoint
ALTER TABLE `tasks` ADD `cadence` enum('daily','weekly','monthly','custom') DEFAULT 'daily' NOT NULL;--> statement-breakpoint
ALTER TABLE `tasks` ADD `boardPosition` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `tasks` ADD `projectId` int;--> statement-breakpoint
ALTER TABLE `lifePlans` ADD CONSTRAINT `lifePlans_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `personalProjects` ADD CONSTRAINT `personalProjects_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `planGoals` ADD CONSTRAINT `planGoals_planId_lifePlans_id_fk` FOREIGN KEY (`planId`) REFERENCES `lifePlans`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `planGoals` ADD CONSTRAINT `planGoals_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `projectMilestones` ADD CONSTRAINT `projectMilestones_projectId_personalProjects_id_fk` FOREIGN KEY (`projectId`) REFERENCES `personalProjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `projectMilestones` ADD CONSTRAINT `projectMilestones_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `userNotifications` ADD CONSTRAINT `userNotifications_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `life_plans_user_horizon_idx` ON `lifePlans` (`userId`,`horizon`,`status`);--> statement-breakpoint
CREATE INDEX `personal_projects_user_status_idx` ON `personalProjects` (`userId`,`status`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `plan_goals_plan_idx` ON `planGoals` (`planId`,`progress`);--> statement-breakpoint
CREATE INDEX `plan_goals_user_idx` ON `planGoals` (`userId`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `project_milestones_project_idx` ON `projectMilestones` (`projectId`,`status`,`dueAt`);--> statement-breakpoint
CREATE INDEX `user_notifications_user_read_idx` ON `userNotifications` (`userId`,`readAt`,`createdAt`);--> statement-breakpoint
CREATE INDEX `user_notifications_user_type_idx` ON `userNotifications` (`userId`,`type`,`createdAt`);--> statement-breakpoint
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_projectId_personalProjects_id_fk` FOREIGN KEY (`projectId`) REFERENCES `personalProjects`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `life_entries_user_category_idx` ON `lifeEntries` (`userId`,`module`,`category`,`cadence`);--> statement-breakpoint
CREATE INDEX `tasks_user_board_idx` ON `tasks` (`userId`,`status`,`boardPosition`);--> statement-breakpoint
CREATE INDEX `tasks_project_idx` ON `tasks` (`projectId`,`status`);