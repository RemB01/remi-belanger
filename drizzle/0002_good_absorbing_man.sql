CREATE TABLE `communications` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`kind` text NOT NULL,
	`status` text DEFAULT 'Brouillon' NOT NULL,
	`recipient` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`project_type` text DEFAULT 'À préciser' NOT NULL,
	`amount_cents` integer,
	`notes` text DEFAULT '' NOT NULL,
	`approved_by` text,
	`approved_at` text,
	`revision` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE `requests` ADD `hidden` integer DEFAULT 0 NOT NULL;