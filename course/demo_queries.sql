-- Run with psql or pgAdmin. Change the example band, theme and username to suit the demo.
-- 1. List puzzles from a chosen 100-point band.
SELECT puzzle_id, rating, fen FROM puzzles
WHERE rating BETWEEN 1200 AND 1299 ORDER BY rating, puzzle_id LIMIT 20;

-- 2. Find puzzles tagged as forks.
SELECT p.puzzle_id, p.rating FROM puzzles p
JOIN puzzle_themes pt USING (puzzle_id) JOIN themes t USING (theme_id)
WHERE t.name = 'fork' ORDER BY p.rating, p.puzzle_id LIMIT 20;

-- 3. Inspect a player's latest attempts.
SELECT a.puzzle_id, p.rating, a.submitted_move, a.is_correct, a.attempted_at
FROM attempts a JOIN puzzles p USING (puzzle_id) JOIN users u USING (user_id)
WHERE u.username = 'demo_player' ORDER BY a.attempted_at DESC, a.attempt_id DESC LIMIT 20;

-- 4. Calculate accuracy as the percentage of completed attempts solved in each band.
SELECT (p.rating / 100) * 100 AS band, COUNT(*) AS attempts,
       COUNT(*) FILTER (WHERE a.is_correct) AS solved,
       ROUND(100 * AVG(a.is_correct::int), 1) AS accuracy_percent
FROM attempts a JOIN puzzles p USING (puzzle_id) JOIN users u USING (user_id)
WHERE u.username = 'demo_player' GROUP BY band ORDER BY band;

-- 5. Find puzzles a player has never finished.
SELECT p.puzzle_id, p.rating FROM puzzles p CROSS JOIN users u
WHERE u.username = 'demo_player'
  AND NOT EXISTS (SELECT 1 FROM attempts a WHERE a.puzzle_id=p.puzzle_id AND a.user_id=u.user_id)
ORDER BY p.rating, p.puzzle_id LIMIT 20;

-- Dataset audit: every band should contain 200 distinct IDs in the original snapshot.
SELECT (rating / 100) * 100 AS band, COUNT(DISTINCT puzzle_id) AS puzzles
FROM puzzles GROUP BY band ORDER BY band;
