CREATE TABLE `lifeEntries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`module` enum('planning','religion','health','learning','culture','relationships','projects','finance','volunteer','journal','ideas','articles','achievements','legacy') NOT NULL,
	`kind` varchar(64) NOT NULL DEFAULT 'entry',
	`title` varchar(255) NOT NULL,
	`description` text,
	`status` enum('planned','active','completed','archived') NOT NULL DEFAULT 'active',
	`priority` enum('low','medium','high') NOT NULL DEFAULT 'medium',
	`progress` int NOT NULL DEFAULT 0,
	`value` int,
	`targetValue` int,
	`amountCents` int,
	`tags` json,
	`isPrivate` boolean NOT NULL DEFAULT false,
	`occurredAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `lifeEntries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `tasks` ADD `description` text;--> statement-breakpoint
ALTER TABLE `tasks` ADD `status` enum('pending','in_progress','completed') DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE `lifeEntries` ADD CONSTRAINT `lifeEntries_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `life_entries_user_module_idx` ON `lifeEntries` (`userId`,`module`,`status`);--> statement-breakpoint
CREATE INDEX `life_entries_user_occurred_idx` ON `lifeEntries` (`userId`,`occurredAt`);