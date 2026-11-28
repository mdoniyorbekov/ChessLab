import {Chess} from 'chess.js';
import {assert,constantEqual} from './auth.js';

export function isAdmin(request,env) {
  const header=request.headers.get('Authorization')||'';
  if (!env.ADMIN_PASSWORD || !header.startsWith('Basic ')) return false;
  try { return constantEqual(atob(header.slice(6)),'admin:'+env.ADMIN_PASSWORD); } catch { return false; }
}
export function play(board,uci) {
  if (typeof uci!=='string' || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return null;
  try {
    const move=board.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]});
    if (move.lan===uci) return move;
    board.undo();
  } catch {}
  return null;
}
function numeric(v,low,high,label) {
  assert(/^-?\d+$/.test(String(v)) && +v>=low && +v<=high,400,'Invalid '+label+'.');
  return Number(v);
}
export function parseRaw(row) {
  const id=String(row.PuzzleId||'').trim();
  assert(/^[a-zA-Z0-9]{1,10}$/.test(id),400,'Invalid puzzle ID.');
  const url=String(row.GameUrl||'').trim();
  assert(/^https:\/\/lichess\.org\/(?:game\/)?[a-zA-Z0-9]{8}(?:\/(?:black|white))?(?:#\d+)?$/.test(url),400,'Invalid Lichess game URL.');
  const tags=[...new Set(String(row.Themes??'').split(/\s+/).filter(Boolean))];
  assert(tags.every(x=>/^[A-Za-z0-9_-]{1,50}$/.test(x)),400,'Invalid theme.');
  let board;
  try { board=new Chess(row.FEN); } catch { assert(false,400,'Invalid FEN.'); }
  assert(typeof row.FEN==='string' && row.FEN.trim().split(/\s+/).length===6,400,'Invalid FEN.');
  const line=String(row.Moves||'').trim().split(/\s+/);
  assert(line.length>=2 && line.length%2===0 && line.length<=200,400,'Include the setup move and end on a player move.');
  let fen;
  line.forEach((uci,i)=>{
    assert(play(board,uci),400,'Illegal move at ply '+(i+1)+'.');
    if (i===0) fen=board.fen();
  });
  return {id,fen,url,line:line.slice(1),tags,rating:numeric(row.Rating,800,2699,'rating'),
    popularity:numeric(row.Popularity,-100,100,'popularity'),plays:numeric(row.NbPlays,0,2147483647,'play count')};
}
// Each batch imports the metadata, full lines and tags in one D1 transaction.
export async function importRows(db,rows,skipExisting=false) {
  assert(Array.isArray(rows) && rows.length>0 && rows.length<=100,400,'Import 1 to 100 rows per batch.');
  let records=rows.map((row,i)=>{try{return parseRaw(row);}catch(e){e.message='Row '+(i+1)+': '+e.message;throw e;}});
  assert(new Set(records.map(r=>r.id)).size===records.length,400,'Duplicate puzzle ID in batch.');
  const existing=await db.prepare("SELECT puzzle_id FROM puzzles WHERE puzzle_id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(records.map(r=>r.id))).all();
  const found=new Set(existing.results.map(r=>r.puzzle_id));
  assert(!found.size || skipExisting,409,'A puzzle with that ID already exists.');
  records=records.filter(r=>!found.has(r.id));
  if (!records.length) return {imported:0,skipped:found.size};
  const json=JSON.stringify(records);
  const queries=[
    "INSERT INTO puzzles(puzzle_id,fen,rating,popularity,nb_plays,game_url) SELECT value->>'id',value->>'fen',value->>'rating',value->>'popularity',value->>'plays',value->>'url' FROM json_each(?)",
    "INSERT INTO puzzle_moves(puzzle_id,move_number,uci_move) SELECT p.value->>'id',m.key+1,m.value FROM json_each(?) p, json_each(p.value,'$.line') m",
    "INSERT OR IGNORE INTO themes(name) SELECT DISTINCT tag.value FROM json_each(?) p, json_each(p.value,'$.tags') tag",
    "INSERT INTO puzzle_themes(puzzle_id,theme_id) SELECT p.value->>'id',t.theme_id FROM json_each(?) p, json_each(p.value,'$.tags') tag JOIN themes t ON t.name=tag.value"
  ];
  await db.batch(queries.map(q=>db.prepare(q).bind(json)));
  return {imported:records.length,skipped:found.size};
}
export async function manage(request,env,path,input) {
  const db=env.DB;
  if (path==='/api/admin/import' && request.method==='POST') return importRows(db,input.rows,input.skipExisting===true);
  const id=path.match(/^\/api\/admin\/puzzles\/([a-zA-Z0-9]{1,10})$/)?.[1];
  assert(id,404,'Unknown admin operation.');
  const row=await db.prepare('SELECT * FROM puzzles WHERE puzzle_id=?').bind(id).first();
  assert(row,404,'Puzzle not found.');
  if (request.method==='GET') return row;
  if (request.method==='PUT') {
    const rating=numeric(input.rating,800,2699,'rating'),popularity=numeric(input.popularity,-100,100,'popularity');
    await db.prepare('UPDATE puzzles SET rating=?,popularity=? WHERE puzzle_id=?').bind(rating,popularity,id).run();
    return {updated:id};
  }
  assert(request.method==='DELETE',405,'Unsupported method.');
  const removed=await db.prepare('DELETE FROM puzzles WHERE puzzle_id=? AND NOT EXISTS(SELECT 1 FROM attempts WHERE puzzle_id=?)').bind(id,id).run();
  assert(removed.meta.changes,409,'This puzzle has recorded attempts.');
  return {deleted:id};
}

