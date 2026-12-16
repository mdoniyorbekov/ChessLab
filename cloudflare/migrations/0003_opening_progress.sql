CREATE TABLE `opening_progress` (
	`user_id` integer NOT NULL,
	`line_key` text NOT NULL,
	`side` text NOT NULL,
	`best_xp` integer NOT NULL,
	`completions` integer DEFAULT 1 NOT NULL,
	`first_completed_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`last_completed_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	PRIMARY KEY(`user_id`, `line_key`, `side`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "opening_line_key" CHECK((length("opening_progress"."line_key") between 3 and 500 AND "opening_progress"."line_key" GLOB '?*|?*' AND NOT "opening_progress"."line_key" GLOB '*|*|*')),
	CONSTRAINT "opening_side" CHECK("opening_progress"."side" in ('w','b')),
	CONSTRAINT "opening_xp" CHECK("opening_progress"."best_xp" in (10,20)),
	CONSTRAINT "opening_completions" CHECK("opening_progress"."completions">0),
	CONSTRAINT "opening_dates" CHECK("opening_progress"."last_completed_at">="opening_progress"."first_completed_at")
);
--> statement-breakpoint
CREATE INDEX `opening_progress_recent` ON `opening_progress` (`user_id`,`last_completed_at`);--> statement-breakpoint
CREATE TABLE `saved_openings` (
	`user_id` integer NOT NULL,
	`line_key` text NOT NULL,
	`saved_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	PRIMARY KEY(`user_id`, `line_key`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "saved_line_key" CHECK((length("saved_openings"."line_key") between 3 and 500 AND "saved_openings"."line_key" GLOB '?*|?*' AND NOT "saved_openings"."line_key" GLOB '*|*|*'))
);
