CREATE TABLE `auth_attempts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`kind` enum('login','recovery','register') NOT NULL,
	`ip_hash` varchar(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`created_at` datetime NOT NULL,
	CONSTRAINT `auth_attempts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `auth_challenges` (
	`id_hash` varchar(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`kind` enum('register','login') NOT NULL,
	`challenge` varchar(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`expires_at` datetime NOT NULL,
	CONSTRAINT `auth_challenges_id_hash` PRIMARY KEY(`id_hash`)
);
--> statement-breakpoint
CREATE TABLE `passkeys` (
	`credential_id` varchar(1364) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`user_id` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`public_key` blob NOT NULL,
	`counter` int unsigned NOT NULL,
	`transports` varchar(255),
	`created_at` datetime NOT NULL,
	`last_used_at` datetime,
	CONSTRAINT `passkeys_credential_id` PRIMARY KEY(`credential_id`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`token_hash` varchar(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`user_id` int NOT NULL,
	`user_agent` varchar(255),
	`created_at` datetime NOT NULL,
	`last_seen_at` datetime NOT NULL,
	`expires_at` datetime NOT NULL,
	CONSTRAINT `sessions_token_hash` PRIMARY KEY(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`webauthn_user_id` varchar(86) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`recovery_code_hash` varchar(64) CHARACTER SET ascii COLLATE ascii_bin,
	`created_at` datetime NOT NULL,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_webauthn_user_id_unique` UNIQUE(`webauthn_user_id`)
);
--> statement-breakpoint
ALTER TABLE `passkeys` ADD CONSTRAINT `passkeys_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `auth_attempts_lookup_idx` ON `auth_attempts` (`kind`,`ip_hash`,`created_at`);--> statement-breakpoint
CREATE INDEX `auth_challenges_expires_idx` ON `auth_challenges` (`expires_at`);--> statement-breakpoint
CREATE INDEX `passkeys_user_idx` ON `passkeys` (`user_id`);--> statement-breakpoint
CREATE INDEX `sessions_user_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `sessions_expires_idx` ON `sessions` (`expires_at`);