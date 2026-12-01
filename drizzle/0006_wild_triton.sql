CREATE TABLE `workspaceRecordActivities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`workspaceId` int NOT NULL,
	`recordId` int NOT NULL,
	`actorUserId` int NOT NULL,
	`action` enum('created','status_changed') NOT NULL,
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `workspaceRecordActivities_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `workspaceRecordActivities` ADD CONSTRAINT `workspaceRecordActivities_workspaceId_workspaces_id_fk` FOREIGN KEY (`workspaceId`) REFERENCES `workspaces`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `workspaceRecordActivities` ADD CONSTRAINT `workspaceRecordActivities_recordId_workspaceRecords_id_fk` FOREIGN KEY (`recordId`) REFERENCES `workspaceRecords`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `workspaceRecordActivities` ADD CONSTRAINT `workspaceRecordActivities_actorUserId_users_id_fk` FOREIGN KEY (`actorUserId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `workspace_record_activities_scope_idx` ON `workspaceRecordActivities` (`workspaceId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `workspace_record_activities_record_idx` ON `workspaceRecordActivities` (`recordId`,`createdAt`);