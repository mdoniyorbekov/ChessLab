import { sql } from 'drizzle-orm';
import { sqliteTable, integer, text, primaryKey, index, check } from 'drizzle-orm/sqlite-core';

const timestamp = () => text().notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`);
const validMove = (c: ReturnType<typeof sql>) => sql`(${c} GLOB '[a-h][1-8][a-h][1-8]' OR ${c} GLOB '[a-h][1-8][a-h][1-8][qrbn]')`;
export const users = sqliteTable('users', {
  user_id: integer().primaryKey(), username: text().notNull().unique(),
  email: text().notNull().unique(), password_hash: text().notNull(), created_at: timestamp(),
  auth_version:integer().notNull().default(0)
});
export const puzzles = sqliteTable('puzzles', {
  puzzle_id: text().primaryKey(), fen: text().notNull(), rating: integer().notNull(),
  popularity: integer().notNull(), nb_plays: integer().notNull(), game_url: text().notNull()
}, t => [index('puzzles_rating').on(t.rating), check('rating_range',sql`${t.rating} between 800 and 2699`),
  check('popularity_range',sql`${t.popularity} between -100 and 100`), check('valid_plays',sql`${t.nb_plays} >= 0`)]);
export const moves = sqliteTable('puzzle_moves', {
  puzzle_id: text().notNull().references(()=>puzzles.puzzle_id,{onDelete:'cascade'}),
  move_number: integer().notNull(), uci_move: text().notNull()
}, t=>[primaryKey({columns:[t.puzzle_id,t.move_number]}),check('positive_move',sql`${t.move_number}>0`),check('valid_solution_uci',validMove(sql`${t.uci_move}`))]);
export const themes = sqliteTable('themes',{
  theme_id: integer().primaryKey(), name: text().notNull().unique(), description: text()
});
export const tags = sqliteTable('puzzle_themes',{
  puzzle_id:text().notNull().references(()=>puzzles.puzzle_id,{onDelete:'cascade'}),
  theme_id:integer().notNull().references(()=>themes.theme_id,{onDelete:'cascade'})
}, t=>[primaryKey({columns:[t.puzzle_id,t.theme_id]}),index('tags_by_theme').on(t.theme_id)]);
export const attempts = sqliteTable('attempts',{
  attempt_id:integer().primaryKey(), run_id:text().notNull().unique(),
  user_id:integer().notNull().references(()=>users.user_id,{onDelete:'restrict'}),
  puzzle_id:text().notNull().references(()=>puzzles.puzzle_id,{onDelete:'restrict'}),
  submitted_move:text().notNull(), is_correct:integer().notNull(), attempted_at:timestamp(),
  rating_delta:integer().notNull().default(0), points:integer().notNull().default(0),
  elapsed_seconds:integer(), hinted:integer().notNull().default(0), rated:integer().notNull().default(0)
}, t=>[index('recent_attempts').on(t.user_id,t.attempted_at),index('tried_puzzles').on(t.user_id,t.puzzle_id),
  check('correct_flag',sql`${t.is_correct} in (0,1)`),check('valid_submitted_uci',validMove(sql`${t.submitted_move}`))]);
export const hints = sqliteTable('training_hints',{
  user_id:integer().notNull().references(()=>users.user_id,{onDelete:'cascade'}),
  puzzle_id:text().notNull().references(()=>puzzles.puzzle_id,{onDelete:'cascade'})
}, t=>[primaryKey({columns:[t.user_id,t.puzzle_id]}),index('training_hints_puzzle').on(t.puzzle_id)]);
// Opening Explorer progress: one row per finished line and side; the best run's XP counts.
const lineKey = (c: ReturnType<typeof sql>) => sql`(length(${c}) between 3 and 500 AND ${c} GLOB '?*|?*' AND NOT ${c} GLOB '*|*|*')`;
export const openingProgress = sqliteTable('opening_progress',{
  user_id:integer().notNull().references(()=>users.user_id,{onDelete:'cascade'}),
  line_key:text().notNull(), side:text().notNull(), best_xp:integer().notNull(),
  completions:integer().notNull().default(1), first_completed_at:timestamp(), last_completed_at:timestamp()
}, t=>[primaryKey({columns:[t.user_id,t.line_key,t.side]}),index('opening_progress_recent').on(t.user_id,t.last_completed_at),
  check('opening_line_key',lineKey(sql`${t.line_key}`)),check('opening_side',sql`${t.side} in ('w','b')`),
  check('opening_xp',sql`${t.best_xp} in (10,20)`),check('opening_completions',sql`${t.completions}>0`),
  check('opening_dates',sql`${t.last_completed_at}>=${t.first_completed_at}`)]);
export const savedOpenings = sqliteTable('saved_openings',{
  user_id:integer().notNull().references(()=>users.user_id,{onDelete:'cascade'}),
  line_key:text().notNull(), saved_at:timestamp()
}, t=>[primaryKey({columns:[t.user_id,t.line_key]}),check('saved_line_key',lineKey(sql`${t.line_key}`))]);
