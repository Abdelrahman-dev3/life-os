CREATE TABLE `privacyRequests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` enum('export','deletion') NOT NULL,
	`status` enum('pending','processing','completed','cancelled') NOT NULL DEFAULT 'pending',
	`requestedAt` timestamp NOT NULL DEFAULT (now()),
	`processedAt` timestamp,
	CONSTRAINT `privacyRequests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `productEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`workspaceId` int,
	`eventType` varchar(96) NOT NULL,
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `productEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `userPreferences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`analyticsConsent` boolean NOT NULL DEFAULT false,
	`productEmailConsent` boolean NOT NULL DEFAULT false,
	`onboardingCompletedAt` timestamp,
	`weeklyReviewDismissedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `userPreferences_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_preferences_user_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `workspaceRecords` (
	`id` int AUTO_INCREMENT NOT NULL,
	`workspaceId` int NOT NULL,
	`createdByUserId` int NOT NULL,
	`type` enum('task','goal','project','note') NOT NULL DEFAULT 'task',
	`title` varchar(255) NOT NULL,
	`description` text,
	`status` enum('planned','active','completed','archived') NOT NULL DEFAULT 'planned',
	`priority` enum('low','medium','high') NOT NULL DEFAULT 'medium',
	`dueAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `workspaceRecords_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `privacyRequests` ADD CONSTRAINT `privacyRequests_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `productEvents` ADD CONSTRAINT `productEvents_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `productEvents` ADD CONSTRAINT `productEvents_workspaceId_workspaces_id_fk` FOREIGN KEY (`workspaceId`) REFERENCES `workspaces`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `userPreferences` ADD CONSTRAINT `userPreferences_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `workspaceRecords` ADD CONSTRAINT `workspaceRecords_workspaceId_workspaces_id_fk` FOREIGN KEY (`workspaceId`) REFERENCES `workspaces`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `workspaceRecords` ADD CONSTRAINT `workspaceRecords_createdByUserId_users_id_fk` FOREIGN KEY (`createdByUserId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `privacy_requests_user_status_idx` ON `privacyRequests` (`userId`,`status`,`requestedAt`);--> statement-breakpoint
CREATE INDEX `product_events_type_created_idx` ON `productEvents` (`eventType`,`createdAt`);--> statement-breakpoint
CREATE INDEX `product_events_user_created_idx` ON `productEvents` (`userId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `workspace_records_scope_idx` ON `workspaceRecords` (`workspaceId`,`status`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `workspace_records_creator_idx` ON `workspaceRecords` (`createdByUserId`,`createdAt`);