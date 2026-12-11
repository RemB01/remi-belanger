CREATE TABLE `media_contents` (
	`media_id` text PRIMARY KEY NOT NULL,
	`data_base64` text NOT NULL,
	FOREIGN KEY (`media_id`) REFERENCES `media_files`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`social_id` text NOT NULL,
	`message` text NOT NULL,
	`read_at` text,
	`email_status` text DEFAULT 'off' NOT NULL,
	FOREIGN KEY (`social_id`) REFERENCES `social_posts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `jobs` ADD `sector` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `jobs` ADD `appointment_time` text DEFAULT '09:00' NOT NULL;--> statement-breakpoint
ALTER TABLE `jobs` ADD `appointment_duration` integer DEFAULT 60 NOT NULL;