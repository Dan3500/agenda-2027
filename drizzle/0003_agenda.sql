CREATE TABLE `entries` (
	`habit_id` int NOT NULL,
	`day` date NOT NULL,
	`value` int NOT NULL,
	`minutes` smallint,
	CONSTRAINT `entries_habit_id_day_pk` PRIMARY KEY(`habit_id`,`day`)
);
--> statement-breakpoint
CREATE TABLE `expenses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`day` date NOT NULL,
	`amount` decimal(10,2) NOT NULL,
	`note` varchar(120),
	CONSTRAINT `expenses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `goals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`year` smallint NOT NULL,
	`area` enum('aprendizaje','fisico','proyectos','ahorro') NOT NULL,
	`name` varchar(150) NOT NULL,
	`metric` enum('weight','savings','invested','spending'),
	`monthly_amount` decimal(10,2),
	`start_value` decimal(10,2),
	`archived_on` date,
	CONSTRAINT `goals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `habit_targets` (
	`habit_id` int NOT NULL,
	`from_day` date NOT NULL,
	`amount` int NOT NULL,
	`good_days` tinyint,
	CONSTRAINT `habit_targets_habit_id_from_day_pk` PRIMARY KEY(`habit_id`,`from_day`)
);
--> statement-breakpoint
CREATE TABLE `habits` (
	`id` int AUTO_INCREMENT NOT NULL,
	`goal_id` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`kind` enum('times','quantity','rating') NOT NULL,
	`unit` varchar(20),
	`archived_on` date,
	CONSTRAINT `habits_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `metrics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`kind` enum('weight','savings','invested') NOT NULL,
	`period` date NOT NULL,
	`value` decimal(10,2) NOT NULL,
	CONSTRAINT `metrics_id` PRIMARY KEY(`id`),
	CONSTRAINT `metrics_period_unique` UNIQUE(`user_id`,`kind`,`period`)
);
--> statement-breakpoint
CREATE TABLE `milestones` (
	`id` int AUTO_INCREMENT NOT NULL,
	`goal_id` int NOT NULL,
	`name` varchar(150) NOT NULL,
	`due_on` date NOT NULL,
	`status` enum('pending','done','dropped') NOT NULL DEFAULT 'pending',
	CONSTRAINT `milestones_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `weekly_reviews` (
	`user_id` int NOT NULL,
	`week` date NOT NULL,
	`went_well` text,
	`to_adjust` text,
	`main_project` varchar(100),
	CONSTRAINT `weekly_reviews_user_id_week_pk` PRIMARY KEY(`user_id`,`week`)
);
--> statement-breakpoint
ALTER TABLE `entries` ADD CONSTRAINT `entries_habit_id_habits_id_fk` FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `expenses` ADD CONSTRAINT `expenses_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `goals` ADD CONSTRAINT `goals_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `habit_targets` ADD CONSTRAINT `habit_targets_habit_id_habits_id_fk` FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `habits` ADD CONSTRAINT `habits_goal_id_goals_id_fk` FOREIGN KEY (`goal_id`) REFERENCES `goals`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `metrics` ADD CONSTRAINT `metrics_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `milestones` ADD CONSTRAINT `milestones_goal_id_goals_id_fk` FOREIGN KEY (`goal_id`) REFERENCES `goals`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `weekly_reviews` ADD CONSTRAINT `weekly_reviews_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `entries_day_idx` ON `entries` (`day`);--> statement-breakpoint
CREATE INDEX `expenses_day_idx` ON `expenses` (`user_id`,`day`);