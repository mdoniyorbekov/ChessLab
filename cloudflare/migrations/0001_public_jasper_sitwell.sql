CREATE TABLE `training_hints` (
	`user_id` integer NOT NULL,
	`puzzle_id` text NOT NULL,
	PRIMARY KEY(`user_id`, `puzzle_id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`puzzle_id`) REFERENCES `puzzles`(`puzzle_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `training_hints_puzzle` ON `training_hints` (`puzzle_id`);--> statement-breakpoint
ALTER TABLE `attempts` ADD `rating_delta` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `attempts` ADD `points` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `attempts` ADD `elapsed_seconds` integer;--> statement-breakpoint
ALTER TABLE `attempts` ADD `hinted` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `attempts` ADD `rated` integer DEFAULT 0 NOT NULL;