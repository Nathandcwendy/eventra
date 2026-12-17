CREATE TABLE `categories` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`name` varchar(80) NOT NULL,
	`slug` varchar(100) NOT NULL,
	`description` varchar(255),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `categories_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_categories_name` UNIQUE(`name`),
	CONSTRAINT `uq_categories_slug` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `event_categories` (
	`event_id` bigint unsigned NOT NULL,
	`category_id` bigint unsigned NOT NULL,
	CONSTRAINT `pk_event_categories` PRIMARY KEY(`event_id`,`category_id`)
);
--> statement-breakpoint
CREATE TABLE `events` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`organiser_id` bigint unsigned NOT NULL,
	`title` varchar(180) NOT NULL,
	`slug` varchar(220) NOT NULL,
	`description` text NOT NULL,
	`venue_name` varchar(180) NOT NULL,
	`venue_address` varchar(255) NOT NULL,
	`city` varchar(100) NOT NULL,
	`start_time` datetime NOT NULL,
	`end_time` datetime NOT NULL,
	`banner_image_url` varchar(500),
	`status` enum('draft','published','cancelled','completed') NOT NULL DEFAULT 'draft',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `events_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_events_slug` UNIQUE(`slug`),
	CONSTRAINT `chk_events_time_order` CHECK(`events`.`end_time` > `events`.`start_time`)
);
--> statement-breakpoint
CREATE TABLE `organiser_profiles` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`organisation_name` varchar(150) NOT NULL,
	`bio` text,
	`website_url` varchar(500),
	`contact_email` varchar(255),
	`logo_url` varchar(500),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `organiser_profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_organiser_profiles_user_id` UNIQUE(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `reservations` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`booking_reference` varchar(20) NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`event_id` bigint unsigned NOT NULL,
	`ticket_type_id` bigint unsigned NOT NULL,
	`quantity` int unsigned NOT NULL,
	`unit_price` decimal(10,2) NOT NULL,
	`total_amount` decimal(10,2) NOT NULL,
	`status` enum('confirmed','cancelled','checked_in') NOT NULL DEFAULT 'confirmed',
	`cancelled_at` datetime,
	`checked_in_at` datetime,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `reservations_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_reservations_booking_reference` UNIQUE(`booking_reference`),
	CONSTRAINT `chk_reservations_qty_range` CHECK(`reservations`.`quantity` BETWEEN 1 AND 10),
	CONSTRAINT `chk_reservations_unit_price` CHECK(`reservations`.`unit_price` >= 0),
	CONSTRAINT `chk_reservations_total_amount` CHECK(`reservations`.`total_amount` >= 0)
);
--> statement-breakpoint
CREATE TABLE `ticket_types` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`event_id` bigint unsigned NOT NULL,
	`name` varchar(100) NOT NULL,
	`description` varchar(255),
	`price` decimal(10,2) NOT NULL DEFAULT '0.00',
	`total_quantity` int unsigned NOT NULL,
	`available_quantity` int unsigned NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `ticket_types_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_ticket_types_event_name` UNIQUE(`event_id`,`name`),
	CONSTRAINT `chk_ticket_types_price` CHECK(`ticket_types`.`price` >= 0),
	CONSTRAINT `chk_ticket_types_total_qty` CHECK(`ticket_types`.`total_quantity` >= 1),
	CONSTRAINT `chk_ticket_types_avail_lte_total` CHECK(`ticket_types`.`available_quantity` <= `ticket_types`.`total_quantity`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`full_name` varchar(120) NOT NULL,
	`email` varchar(255) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`role` enum('attendee','organiser','admin') NOT NULL DEFAULT 'attendee',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_users_email` UNIQUE(`email`)
);
--> statement-breakpoint
ALTER TABLE `event_categories` ADD CONSTRAINT `event_categories_event_id_events_id_fk` FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `event_categories` ADD CONSTRAINT `event_categories_category_id_categories_id_fk` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `events` ADD CONSTRAINT `events_organiser_id_users_id_fk` FOREIGN KEY (`organiser_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `organiser_profiles` ADD CONSTRAINT `organiser_profiles_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `reservations` ADD CONSTRAINT `reservations_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `reservations` ADD CONSTRAINT `reservations_event_id_events_id_fk` FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `reservations` ADD CONSTRAINT `reservations_ticket_type_id_ticket_types_id_fk` FOREIGN KEY (`ticket_type_id`) REFERENCES `ticket_types`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ticket_types` ADD CONSTRAINT `ticket_types_event_id_events_id_fk` FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `idx_event_categories_category_id` ON `event_categories` (`category_id`);--> statement-breakpoint
CREATE INDEX `idx_events_organiser_id` ON `events` (`organiser_id`);--> statement-breakpoint
CREATE INDEX `idx_events_status_start_time` ON `events` (`status`,`start_time`);--> statement-breakpoint
CREATE INDEX `idx_events_city` ON `events` (`city`);--> statement-breakpoint
CREATE INDEX `idx_reservations_user_id_created_at` ON `reservations` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_reservations_event_id_status` ON `reservations` (`event_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_reservations_ticket_type_id` ON `reservations` (`ticket_type_id`);--> statement-breakpoint
CREATE INDEX `idx_ticket_types_event_id` ON `ticket_types` (`event_id`);--> statement-breakpoint
CREATE INDEX `idx_ticket_types_price` ON `ticket_types` (`price`);--> statement-breakpoint
CREATE INDEX `idx_users_role` ON `users` (`role`);