import { assert } from './auth.js';

export function playerStats(rating, points) {
  return {rating, points, level:1+Math.floor(points/100), level_points:points%100, next_level:100};
}

export async function player(db, uid) {
  const row=await db.prepare(
    'SELECT 1200+coalesce(sum(rating_delta),0) AS rating, coalesce(sum(points),0) AS points FROM attempts WHERE user_id=?'
  ).bind(uid).first();
  return playerStats(row.rating,row.points);
}

export async function recordAttempt(db, uid, run, move, solved, puzzleRating) {
  const seconds=Math.max(0,Math.floor((Date.now()-(run.started??Date.now()))/1000));
  // Recompute if another tab finishes an attempt or asks for a hint before this write.
  for (let retry=0; retry<5; retry++) {
    const current=await db.prepare(`
      SELECT count(*) AS revision, 1200+coalesce(sum(rating_delta),0) AS rating,
        coalesce(sum(points),0) AS points, coalesce(max(puzzle_id=?),0) AS tried,
        EXISTS(SELECT 1 FROM training_hints WHERE user_id=? AND puzzle_id=?) AS hinted
      FROM attempts WHERE user_id=?`
    ).bind(run.id,uid,run.id,uid).first();
    const rated=run.mode!=='practice' && !current.tried;
    const clean=solved && !current.hinted;
    const expected=1/(1+10**((puzzleRating-current.rating)/400));
    const delta=rated ? (clean ? Math.max(1,Math.round(32*(1-expected)))
      : -Math.min(current.rating-100,Math.max(1,Math.round(32*expected)))) : 0;
    const earned=rated && solved ? (clean ? 10+Math.round(10*(1-expected)) : 5) : 0;
    const res=await db.prepare(`
      INSERT INTO attempts(run_id,user_id,puzzle_id,submitted_move,is_correct,rating_delta,points,elapsed_seconds,hinted,rated)
      SELECT ?,?,?,?,?,?,?,?,?,?
      WHERE (SELECT count(*) FROM attempts WHERE user_id=?)=?
        AND EXISTS(SELECT 1 FROM training_hints WHERE user_id=? AND puzzle_id=?)=?
      ON CONFLICT(run_id) DO NOTHING`
    ).bind(run.nonce,uid,run.id,move,+solved,delta,earned,seconds,current.hinted,+rated,
      uid,current.revision,uid,run.id,current.hinted).run();
    if(res.meta.changes) return {seconds,rated,hinted:!!current.hinted,delta,earned,
      player:playerStats(current.rating+delta,current.points+earned)};
    const finished=await db.prepare('SELECT 1 FROM attempts WHERE run_id=?').bind(run.nonce).first();
    assert(!finished,409,'This attempt has already finished.');
  }
  assert(false,409,'Your rating changed in another tab. Try the move again.');
}
