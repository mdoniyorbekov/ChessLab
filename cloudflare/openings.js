// Opening-trainer progress and the cross-trainer dashboard for the hosted (D1) edition.
// Mirrors server/storage.py and the /api/openings routes in server/app.py.
import { assert } from './auth.js';
import { openingKeys } from './generated-openings.js';

const now = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";
const isLine = line => typeof line === 'string' && openingKeys.has(line);
const lessonXp = value => (value === 10 || value === 20 ? value : null);
function requireLine(line) {
  assert(isLine(line), 400, 'Choose an opening line from the catalog.');
  return line;
}

export async function openingProfile(db, uid) {
  const [rows, saved] = await db.batch([
    db.prepare(`SELECT line_key, side, best_xp, completions, last_completed_at FROM opening_progress
      WHERE user_id=? ORDER BY last_completed_at DESC, line_key, side`).bind(uid),
    db.prepare('SELECT line_key FROM saved_openings WHERE user_id=? ORDER BY saved_at, line_key').bind(uid),
  ]);
  const list = rows.results;
  return {
    xp: list.reduce((sum, row) => sum + row.best_xp, 0),
    sessions: list.reduce((sum, row) => sum + row.completions, 0),
    completed: Object.fromEntries(list.map(row => [row.line_key + '|' + row.side, row.best_xp])),
    lessons: list.map(row => ({ line: row.line_key, side: row.side, xp: row.best_xp, completions: row.completions, at: row.last_completed_at })),
    saved: saved.results.map(row => row.line_key),
  };
}

export async function completeOpening(db, uid, input) {
  const line = requireLine(input.line), side = input.side, xp = lessonXp(input.xp);
  assert(side === 'w' || side === 'b', 400, 'Choose White or Black.');
  assert(xp, 400, 'A finished lesson earns 10 or 20 XP.');
  const before = await db.prepare('SELECT best_xp FROM opening_progress WHERE user_id=? AND line_key=? AND side=?')
    .bind(uid, line, side).first();
  await db.prepare(`INSERT INTO opening_progress(user_id, line_key, side, best_xp) VALUES (?,?,?,?)
    ON CONFLICT(user_id, line_key, side) DO UPDATE SET best_xp=max(best_xp, excluded.best_xp),
      completions=completions+1, last_completed_at=${now}`).bind(uid, line, side, xp).run();
  return { earned: Math.max(0, xp - (before?.best_xp ?? 0)), profile: await openingProfile(db, uid) };
}

export async function saveOpening(db, uid, input) {
  const line = requireLine(input.line);
  await (input.saved === true
    ? db.prepare('INSERT OR IGNORE INTO saved_openings(user_id, line_key) VALUES (?,?)').bind(uid, line)
    : db.prepare('DELETE FROM saved_openings WHERE user_id=? AND line_key=?').bind(uid, line)).run();
  return openingProfile(db, uid);
}

export async function mergeOpenings(db, uid, input) {
  const completed = input.completed ?? {}, saved = input.saved ?? [];
  assert(completed && typeof completed === 'object' && !Array.isArray(completed) && Array.isArray(saved)
    && Object.keys(completed).length + saved.length <= 8000, 400, 'Unexpected progress format.');
  const records = new Map();
  for (const [key, value] of Object.entries(completed)) {
    const split = key.lastIndexOf('|'), line = key.slice(0, split), side = key.slice(split + 1), xp = lessonXp(value);
    if (split > 0 && isLine(line) && (side === 'w' || side === 'b') && xp) {
      const id = line + '|' + side;
      records.set(id, { line, side, xp: Math.max(xp, records.get(id)?.xp ?? 0) });
    }
  }
  const statements = [...records.values()].map(({ line, side, xp }) => db.prepare(`
    INSERT INTO opening_progress(user_id, line_key, side, best_xp) VALUES (?,?,?,?)
    ON CONFLICT(user_id, line_key, side) DO UPDATE SET best_xp=max(best_xp, excluded.best_xp)`).bind(uid, line, side, xp));
  for (const line of new Set(saved.filter(isLine)))
    statements.push(db.prepare('INSERT OR IGNORE INTO saved_openings(user_id, line_key) VALUES (?,?)').bind(uid, line));
  if (statements.length) await db.batch(statements);
  return openingProfile(db, uid);
}

export async function dashboard(db, uid) {
  const [tactics, openings, weakest] = await db.batch([
    db.prepare(`SELECT count(*) AS attempts, coalesce(sum(is_correct),0) AS solved, coalesce(sum(points),0) AS points,
        1200+coalesce(sum(rating_delta),0) AS rating,
        count(CASE WHEN attempted_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-7 days') THEN 1 END) AS week
      FROM attempts WHERE user_id=?`).bind(uid),
    db.prepare(`SELECT count(*) AS lines, coalesce(sum(best_xp),0) AS xp, count(CASE WHEN best_xp=20 THEN 1 END) AS clean
      FROM opening_progress WHERE user_id=?`).bind(uid),
    db.prepare(`SELECT t.name AS theme, count(*) AS attempts, sum(a.is_correct) AS solved
      FROM attempts a JOIN puzzle_themes pt USING(puzzle_id) JOIN themes t USING(theme_id)
      WHERE a.user_id=? GROUP BY t.name HAVING count(*) >= 3
      ORDER BY 1.0*sum(a.is_correct)/count(*), count(*) DESC, t.name LIMIT 1`).bind(uid),
  ]);
  const total = tactics.results[0].points + openings.results[0].xp;
  return { tactics: tactics.results[0], openings: openings.results[0], weakest: weakest.results[0] ?? null,
    xp: total, level: 1 + Math.floor(total / 100), level_points: total % 100 };
}
