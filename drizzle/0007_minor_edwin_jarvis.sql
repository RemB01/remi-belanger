CREATE TABLE `growth_checks` (
	`id` text PRIMARY KEY NOT NULL,
	`checked_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `growth_closures` (
	`job_id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`referral_code` text NOT NULL,
	`review_sent_at` text,
	`referral_sent_at` text,
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `growth_closures_referral_code_unique` ON `growth_closures` (`referral_code`);--> statement-breakpoint
CREATE TABLE `growth_pipeline` (
	`request_id` text PRIMARY KEY NOT NULL,
	`job_id` text,
	`stage` integer DEFAULT 0 NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`request_id`) REFERENCES `requests`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `growth_pipeline_job_id_unique` ON `growth_pipeline` (`job_id`);--> statement-breakpoint
CREATE TABLE `growth_posts` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`template` text NOT NULL,
	`job_id` text,
	`title` text NOT NULL,
	`caption` text NOT NULL,
	`channel` text DEFAULT 'facebook' NOT NULL,
	`scheduled_at` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`photo_at` text,
	`photo_note` text DEFAULT '' NOT NULL,
	`photo_seen_at` text,
	`photo_email` text DEFAULT 'off' NOT NULL,
	`asset_id` text,
	`visual` text DEFAULT '' NOT NULL,
	`remote_id` text DEFAULT '' NOT NULL,
	`delivery_note` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`asset_id`) REFERENCES `media_files`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `growth_prospects` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`pool` text NOT NULL,
	`name` text NOT NULL,
	`sector` text NOT NULL,
	`email` text DEFAULT '' NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`source` text DEFAULT '' NOT NULL,
	`eligible` integer DEFAULT 0 NOT NULL,
	`closed` integer DEFAULT 0 NOT NULL,
	`first_day` text,
	`third_day` text,
	`seventh_day` text
);
--> statement-breakpoint
ALTER TABLE `expenses` ADD `net_cost_cents` integer;--> statement-breakpoint
ALTER TABLE `timesheets` ADD `rate_cents` integer;