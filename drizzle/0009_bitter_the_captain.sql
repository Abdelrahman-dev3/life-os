CREATE TABLE `userExampleStates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`module` enum('planning','religion','health','learning','culture','relationships','projects','finance','volunteer','journal','ideas','articles','achievements','legacy') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `userExampleStates_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_example_state_unique` UNIQUE(`userId`,`module`)
);
--> statement-breakpoint
ALTER TABLE `lifeEntries` ADD `exampleSourceId` varchar(220);--> statement-breakpoint
ALTER TABLE `lifePlans` ADD `exampleSourceId` varchar(220);--> statement-breakpoint
ALTER TABLE `personalProjects` ADD `exampleSourceId` varchar(220);--> statement-breakpoint
ALTER TABLE `userExampleStates` ADD CONSTRAINT `userExampleStates_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;