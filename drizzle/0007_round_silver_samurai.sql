CREATE TABLE `supportRequests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`subject` varchar(180) NOT NULL,
	`message` text NOT NULL,
	`status` enum('open','in_progress','resolved') NOT NULL DEFAULT 'open',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `supportRequests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `supportRequests` ADD CONSTRAINT `supportRequests_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `support_requests_user_idx` ON `supportRequests` (`userId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `support_requests_status_idx` ON `supportRequests` (`status`,`updatedAt`);