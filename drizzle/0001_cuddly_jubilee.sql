ALTER TABLE `requests` ADD `appointment_date` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `requests` ADD `appointment_time` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `requests` ADD `appointment_duration` integer DEFAULT 60 NOT NULL;--> statement-breakpoint
ALTER TABLE `requests` ADD `appointment_status` text DEFAULT 'À préparer' NOT NULL;--> statement-breakpoint
ALTER TABLE `requests` ADD `site_address` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `requests` ADD `sms_phone` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `requests` ADD `sms_draft` text DEFAULT '' NOT NULL;