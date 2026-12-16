CREATE TABLE `attempts` (
	`attempt_id` integer PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`user_id` integer NOT NULL,
	`puzzle_id` text NOT NULL,
	`submitted_move` text NOT NULL,
	`is_correct` integer NOT NULL,
	`attempted_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`puzzle_id`) REFERENCES `puzzles`(`puzzle_id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "correct_flag" CHECK("attempts"."is_correct" in (0,1)),
	CONSTRAINT "valid_submitted_uci" CHECK(("attempts"."submitted_move" GLOB '[a-h][1-8][a-h][1-8]' OR "attempts"."submitted_move" GLOB '[a-h][1-8][a-h][1-8][qrbn]'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `attempts_run_id_unique` ON `attempts` (`run_id`);--> statement-breakpoint
CREATE INDEX `recent_attempts` ON `attempts` (`user_id`,`attempted_at`);--> statement-breakpoint
CREATE INDEX `tried_puzzles` ON `attempts` (`user_id`,`puzzle_id`);--> statement-breakpoint
CREATE TABLE `puzzle_moves` (
	`puzzle_id` text NOT NULL,
	`move_number` integer NOT NULL,
	`uci_move` text NOT NULL,
	PRIMARY KEY(`puzzle_id`, `move_number`),
	FOREIGN KEY (`puzzle_id`) REFERENCES `puzzles`(`puzzle_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "positive_move" CHECK("puzzle_moves"."move_number">0),
	CONSTRAINT "valid_solution_uci" CHECK(("puzzle_moves"."uci_move" GLOB '[a-h][1-8][a-h][1-8]' OR "puzzle_moves"."uci_move" GLOB '[a-h][1-8][a-h][1-8][qrbn]'))
);
--> statement-breakpoint
CREATE TABLE `puzzles` (
	`puzzle_id` text PRIMARY KEY NOT NULL,
	`fen` text NOT NULL,
	`rating` integer NOT NULL,
	`popularity` integer NOT NULL,
	`nb_plays` integer NOT NULL,
	`game_url` text NOT NULL,
	CONSTRAINT "rating_range" CHECK("puzzles"."rating" between 800 and 2699),
	CONSTRAINT "popularity_range" CHECK("puzzles"."popularity" between -100 and 100),
	CONSTRAINT "valid_plays" CHECK("puzzles"."nb_plays" >= 0)
);
--> statement-breakpoint
CREATE INDEX `puzzles_rating` ON `puzzles` (`rating`);--> statement-breakpoint
CREATE TABLE `puzzle_themes` (
	`puzzle_id` text NOT NULL,
	`theme_id` integer NOT NULL,
	PRIMARY KEY(`puzzle_id`, `theme_id`),
	FOREIGN KEY (`puzzle_id`) REFERENCES `puzzles`(`puzzle_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`theme_id`) REFERENCES `themes`(`theme_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `tags_by_theme` ON `puzzle_themes` (`theme_id`);--> statement-breakpoint
CREATE TABLE `themes` (
	`theme_id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `themes_name_unique` ON `themes` (`name`);--> statement-breakpoint
CREATE TABLE `users` (
	`user_id` integer PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_username_unique` ON `users` (`username`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);