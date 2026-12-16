import { Chess } from 'chess.js';
import { assert, ApiError, identity, matches, passwordHash, sessionCookie, sign, verify } from './auth.js';
import { isAdmin, manage, play } from './catalog.js';
import { assets } from './generated-assets.js';
import { openingMeta } from './generated-openings.js';
import { ensureSchema } from './migrate.js';
import { completeOpening, dashboard, mergeOpenings, openingProfile, saveOpening } from './openings.js';
import { player, recordAttempt } from './rating.js';

const week=7*24*3600;
const bands=Array.from({length:19},(_,i)=>800+100*i);
const results=async(stmt)=>(await stmt.all()).results;
function output(value,status=200,headers={}) {
  return Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
}
async function sessionResponse(user,env) {
  const token=await sign({kind:'session',uid:user.user_id,version:user.auth_version??0},env.SIGNING_SECRET,week);
  return output({username:user.username},200,{'Set-Cookie':sessionCookie(token,week)});
}
function validUsername(username) {
  assert(typeof username==='string' && /^[A-Za-z0-9_-]{3,50}$/.test(username),400,
    'Use 3–50 letters, numbers, hyphens or underscores for your username.');
}
async function updateAccount(path,db,env,who,input) {
  assert(who?.uid,401,'Sign in to change your account settings.');
  const uid=who.uid;
  if(path==='/api/account/profile') {
    const username=typeof input.username==='string' ? input.username.trim() : null;
    validUsername(username);
    try {
      const row=await db.prepare('UPDATE users SET username=? WHERE user_id=? AND auth_version=? RETURNING user_id,username,auth_version')
        .bind(username,uid,who.version).first();
      assert(row,409,'Your account changed. Sign in again.');
      return output({username:row.username});
    } catch(error) {
      if (/unique/i.test(error.message)) throw new ApiError(409,'That username is already taken.');
      throw error;
    }
  }
  const {current_password:current,new_password:next,confirm_password:confirmation}=input;
  assert(typeof current==='string' && current.length<=256,400,'Enter your current password.');
  assert(typeof next==='string' && next.length>=8 && next.length<=128,400,'Use 8–128 characters for the new password.');
  assert(next===confirmation,400,'The new passwords do not match.');
  assert(next!==current,400,'Choose a different password.');
  const row=await db.prepare('SELECT password_hash FROM users WHERE user_id=?').bind(uid).first();
  assert(await matches(current,row.password_hash),403,'The current password is incorrect.');
  const updated=await db.prepare('UPDATE users SET password_hash=?,auth_version=auth_version+1 WHERE user_id=? AND auth_version=? RETURNING user_id,username,auth_version')
    .bind(await passwordHash(next),uid,who.version).first();
  assert(updated,409,'Your account changed. Sign in again.');
  return sessionResponse(updated,env);
}
async function account(path,db,env,input) {
  const username=String(input.username??'').trim(),email=String(input.email??'').trim().toLowerCase();
  const password=input.password;
  assert(typeof password==='string' && password.length<=256,400,'Enter a password of at most 256 characters.');
  if (path==='/api/register') {
    validUsername(username);
    assert(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length<=255,400,'Enter a valid email address.');
    assert(password.length>=8,400,'Use at least 8 characters for your password.');
    const hash=await passwordHash(password);
    try {
      const user=await db.prepare('INSERT INTO users(username,email,password_hash) VALUES(?,?,?) RETURNING user_id,username').bind(username,email,hash).first();
      return sessionResponse(user,env);
    } catch(e) { if (/unique/i.test(e.message)) throw new ApiError(409,'That username or email is already registered.'); throw e; }
  }
  const login=username || email;
  const user=await db.prepare('SELECT * FROM users WHERE username=? OR email=? LIMIT 1').bind(login,login.toLowerCase()).first();
  const valid=await matches(password,user?.password_hash??'AAAAAAAAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
  assert(user && valid,401,'The username or password is incorrect.');
  return sessionResponse(user,env);
}
async function pick(url,db,env,who) {
  const q=url.searchParams, where=[],args=[];
  const id=q.get('id'),band=q.get('band'),theme=q.get('theme');
  if (id) {where.push('p.puzzle_id=?');args.push(id);}
  if (band) {
    assert(bands.includes(Number(band)),400,'Choose a valid rating band.');
    where.push('p.rating BETWEEN ? AND ?');args.push(+band,+band+99);
  }
  if (theme) {
    where.push('EXISTS (SELECT 1 FROM puzzle_themes pt JOIN themes t USING(theme_id) WHERE pt.puzzle_id=p.puzzle_id AND t.name=?)');
    args.push(theme);
  }
  if (q.get('untried')==='1') {
    assert(who?.uid,401,'Sign in to filter for untried puzzles.');
    where.push('NOT EXISTS (SELECT 1 FROM attempts a WHERE a.puzzle_id=p.puzzle_id AND a.user_id=?)');args.push(who.uid);
  }
  const base='SELECT p.* FROM puzzles p'+(where.length?' WHERE '+where.join(' AND '):'');
  const exclude=q.get('exclude');
  const mode=q.get('mode')==='practice'||band||theme?'practice':'rated';
  const order=[];
  if(exclude){order.push('p.puzzle_id=?');args.push(exclude);}
  if(who?.uid && mode==='rated' && !id){
    order.push('EXISTS(SELECT 1 FROM attempts WHERE user_id=? AND puzzle_id=p.puzzle_id)');
    order.push('CAST(abs(p.rating-?)/200 AS INTEGER)');
    args.push(who.uid,(await player(db,who.uid)).rating);
  }
  const sql=base+' ORDER BY '+[...order,'random()'].join(',')+' LIMIT 1';
  const row=await db.prepare(sql).bind(...args).first();
  assert(row,404,'No puzzles match these filters.');
  const tags=await results(db.prepare('SELECT t.name FROM themes t JOIN puzzle_themes pt USING(theme_id) WHERE pt.puzzle_id=? ORDER BY t.name').bind(row.puzzle_id));
  const guest=who?.guest??crypto.randomUUID();
  const run=await sign({kind:'run',id:row.puzzle_id,ply:0,mode,started:Date.now(),nonce:crypto.randomUUID(),owner:who?.uid??guest},env.SIGNING_SECRET,24*3600);
  const headers={};
  if (!who) headers['Set-Cookie']=sessionCookie(await sign({kind:'session',guest},env.SIGNING_SECRET,week),week);
  const previous=who?.uid && await db.prepare('SELECT 1 FROM attempts WHERE user_id=? AND puzzle_id=? LIMIT 1').bind(who.uid,row.puzzle_id).first();
  const hinted=who?.uid && await db.prepare('SELECT 1 FROM training_hints WHERE user_id=? AND puzzle_id=?').bind(who.uid,row.puzzle_id).first();
  return output({id:row.puzzle_id,fen:row.fen,rating:row.rating,themes:tags.map(t=>t.name),game_url:row.game_url,run,
    rated:!!who?.uid && mode==='rated' && !previous,hinted:!!hinted},200,headers);
}
async function puzzleRun(db,env,who,input) {
  const run=await verify(input.run,env.SIGNING_SECRET);
  assert(run?.kind==='run' && run.owner===(who?.uid??who?.guest),409,'Start a new puzzle to continue this session.');
  const lineRows=await results(db.prepare('SELECT p.fen,p.rating,m.uci_move FROM puzzles p JOIN puzzle_moves m USING(puzzle_id) WHERE p.puzzle_id=? ORDER BY m.move_number').bind(run.id));
  assert(lineRows.length>run.ply,409,'This puzzle is no longer available.');
  if(who.uid){
    const prior=await db.prepare('SELECT attempt_id FROM attempts WHERE run_id=?').bind(run.nonce).first();
    assert(!prior,409,'This attempt has already finished.');
  }
  return {run,lineRows};
}
async function hint(db,env,who,input) {
  const {run,lineRows}=await puzzleRun(db,env,who,input);
  if(who.uid) await db.prepare('INSERT OR IGNORE INTO training_hints(user_id,puzzle_id) VALUES(?,?)').bind(who.uid,run.id).run();
  return output({square:lineRows[run.ply].uci_move.slice(0,2)});
}
async function move(db,env,who,input) {
  const {run,lineRows}=await puzzleRun(db,env,who,input);
  const board=new Chess(lineRows[0].fen),line=lineRows.map(r=>r.uci_move);
  for(let i=0;i<run.ply;i++) board.move(line[i]);
  const played=play(board,input.move);
  assert(played,400,'That move is illegal in this position.');
  const mate=board.isCheckmate(),correct=mate||line[run.ply]===input.move;
  const done=!correct||mate||run.ply===line.length-1;
  const res={fen:board.fen(),san:played.san,last_move:input.move,reply:null,reply_san:null,run:null,
    status:done?(correct?'solved':'failed'):'continue'};
  if(!done) {
    const reply=board.move(line[run.ply+1]);
    res.fen=board.fen();res.reply=reply.lan;res.last_move=reply.lan;res.reply_san=reply.san;
    res.run=await sign({...run,ply:run.ply+2},env.SIGNING_SECRET,24*3600);
  } else {
    if(who.uid) res.score=await recordAttempt(db,who.uid,run,input.move,correct,lineRows[0].rating);
    const replay=new Chess(lineRows[0].fen);
    const solution=mate?[...line.slice(0,run.ply),input.move]:line;
    res.solution=solution.map(uci=>replay.move(uci).san);
  }
  return output(res);
}
async function progress(db,who) {
  assert(who?.uid,401,'Sign in to see your progress.');
  const queries=[
    'SELECT count(*) AS attempts, coalesce(sum(is_correct),0) AS solved FROM attempts WHERE user_id=?',
    'SELECT a.puzzle_id,p.rating,a.is_correct,a.submitted_move,a.attempted_at,a.elapsed_seconds,a.rating_delta,a.points,a.rated FROM attempts a JOIN puzzles p USING(puzzle_id) WHERE a.user_id=? ORDER BY a.attempt_id DESC LIMIT 100',
    'SELECT cast(p.rating/100 AS integer)*100 AS band,count(*) AS attempts,sum(a.is_correct) AS solved FROM attempts a JOIN puzzles p USING(puzzle_id) WHERE a.user_id=? GROUP BY band ORDER BY band',
    'SELECT t.name AS theme,count(*) AS attempts,sum(a.is_correct) AS solved FROM attempts a JOIN puzzle_themes pt USING(puzzle_id) JOIN themes t USING(theme_id) WHERE a.user_id=? GROUP BY t.name ORDER BY attempts DESC,t.name'
  ];
  const [summary,history,bands,themes]=await db.batch(queries.map(sql=>db.prepare(sql).bind(who.uid)));
  return output({summary:summary.results[0],history:history.results.map(h=>({...h,is_correct:!!h.is_correct})),bands:bands.results,themes:themes.results,player:await player(db,who.uid)});
}
async function statistics(db,who) {
  assert(who?.uid,401,'Sign in to see your statistics.');
  const queries=[
    `SELECT count(*) AS attempts, count(DISTINCT puzzle_id) AS unique_puzzles,
       coalesce(sum(is_correct),0) AS solved, coalesce(sum(rated),0) AS rated,
       count(CASE WHEN rated=1 AND is_correct=1 AND hinted=0 THEN 1 END) AS clean,
       count(CASE WHEN rated=1 AND hinted=1 THEN 1 END) AS hinted,
       round(avg(CASE WHEN is_correct=1 THEN elapsed_seconds END)) AS average_time,
       min(CASE WHEN is_correct=1 THEN elapsed_seconds END) AS fastest_time,
       1200+coalesce(sum(rating_delta),0) AS rating
     FROM attempts WHERE user_id=?`,
    `SELECT substr(attempted_at,1,10) AS day,count(*) AS attempts,sum(is_correct) AS solved,
       sum(rating_delta) AS delta FROM attempts
     WHERE user_id=? AND attempted_at>=date('now','-27 days') GROUP BY day ORDER BY day`,
    `SELECT CASE WHEN is_correct=1 AND hinted=0 THEN 1 ELSE 0 END AS clean
     FROM attempts WHERE user_id=? AND rated=1 ORDER BY attempt_id`,
    `SELECT t.name AS theme,count(*) AS attempts,sum(a.is_correct) AS solved
     FROM attempts a JOIN puzzle_themes pt USING(puzzle_id) JOIN themes t USING(theme_id)
     WHERE a.user_id=? GROUP BY t.name HAVING count(*)>=3 ORDER BY attempts DESC,t.name`
  ];
  const [summary,days,streak,themes]=await db.batch(queries.map(sql=>db.prepare(sql).bind(who.uid)));
  let current=0,best=0;
  for(const row of streak.results) {
    current=row.clean?current+1:0;
    best=Math.max(best,current);
  }
  return output({summary:summary.results[0],days:days.results,streak:{current,best},themes:themes.results});
}
async function handle(request,env) {
  const url=new URL(request.url),path=url.pathname;
  const admin=path==='/admin'||path.startsWith('/api/admin/');
  if(admin && !isAdmin(request,env)) return output({error:'Administrator credentials required.'},401,{'WWW-Authenticate':'Basic realm="CAU Puzzle Administration", charset="UTF-8"'});
  if(request.method==='GET'||request.method==='HEAD') {
    if(path==='/openings') return new Response(null,{status:301,headers:{Location:'/openings/'+url.search}});
    const asset=assets[path.endsWith('/')?path+'index.html':path==='/admin'?'/admin.html':path==='/admin.html'?'':path];
    if(asset){
      const body=asset.binary?Uint8Array.from(atob(asset.data),ch=>ch.charCodeAt(0)):asset.data;
      return new Response(request.method==='HEAD'?null:body,{headers:{'Content-Type':asset.type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Cache-Control':admin?'no-store':'public, max-age=300'}});
    }
    if(path==='/robots.txt') return new Response('User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nSitemap: '+url.origin+'/sitemap.xml\n',{headers:{'Content-Type':'text/plain'}});
    if(path==='/sitemap.xml') return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+url.origin+'/</loc></url><url><loc>'+url.origin+'/openings/</loc></url></urlset>',{headers:{'Content-Type':'application/xml'}});
    // On Cloudflare Pages every request reaches this Worker; the static files come from env.ASSETS.
    if(env.ASSETS && !path.startsWith('/api/')) return env.ASSETS.fetch(request);
  }
  assert(path.startsWith('/api/'),404,'Page not found.');
  let input={};
  if(request.method!=='GET'){
    const origin=request.headers.get('Origin');
    assert(!origin||origin===url.origin,403,'Cross-origin request rejected.');
    assert(request.headers.get('Content-Type')?.includes('application/json'),415,'Send a JSON request.');
    const content=await request.text();
    assert(content.length<250000,413,'Request is too large.');
    try{input=JSON.parse(content||'{}');}catch{throw new ApiError(400,'Invalid JSON.');}
    assert(input && typeof input==='object' && !Array.isArray(input),400,'Expected a JSON object.');
  }
  assert(env.DB,503,'The database is not connected. Add a D1 binding named DB.');
  assert(env.SIGNING_SECRET,503,'The site is missing its SIGNING_SECRET setting.');
  await ensureSchema(env.DB);
  if(admin) return output(await manage(request,env,path,input));
  const db=env.DB;
  let who=await identity(request,env);
  if(who?.uid) {
    const user=await db.prepare('SELECT username,auth_version FROM users WHERE user_id=?').bind(who.uid).first();
    const version=who.version??0;
    who=user && user.auth_version===version ? {...who,name:user.username,version} : null;
  }
  if(path==='/api/meta' && request.method==='GET'){
    const [total,tags,featured]=await db.batch([db.prepare('SELECT COUNT(*) AS n FROM puzzles'),db.prepare('SELECT name FROM themes ORDER BY name'),db.prepare("SELECT puzzle_id FROM puzzles ORDER BY puzzle_id!='0Bir2',rating LIMIT 1")]);
    return output({total:total.results[0].n,themes:tags.results.map(x=>x.name),bands,user:who?.uid?{username:who.name}:null,featured:featured.results[0]?.puzzle_id??null,openings:openingMeta});
  }
  if(path==='/api/session' && request.method==='GET') return output({user:who?.uid?{username:who.name}:null});
  if(path.startsWith('/api/openings/')||path==='/api/dashboard') {
    const signIn=path==='/api/dashboard'?'Sign in to see your training summary.':path==='/api/openings/saved'?'Sign in to sync saved openings.':'Sign in to sync opening progress.';
    if(path==='/api/dashboard' && request.method==='GET') { assert(who?.uid,401,signIn); return output(await dashboard(db,who.uid)); }
    if(path==='/api/openings/progress' && request.method==='GET') { assert(who?.uid,401,signIn); return output(await openingProfile(db,who.uid)); }
    if(request.method==='POST') {
      const run={'/api/openings/complete':completeOpening,'/api/openings/saved':saveOpening,'/api/openings/merge':mergeOpenings}[path];
      if(run) { assert(who?.uid,401,signIn); return output(await run(db,who.uid,input)); }
    }
  }
  if(path==='/api/puzzles' && request.method==='GET') return pick(url,db,env,who);
  if(path==='/api/progress' && request.method==='GET') return progress(db,who);
  if(path==='/api/statistics' && request.method==='GET') return statistics(db,who);
  if(path==='/api/player' && request.method==='GET') {
    assert(who?.uid,401,'Sign in to see your puzzle rating.');
    return output(await player(db,who.uid));
  }
  if(request.method==='POST') {
    if(path==='/api/move') return move(db,env,who,input);
    if(path==='/api/hint') return hint(db,env,who,input);
    if(['/api/account/profile','/api/account/password'].includes(path)) return updateAccount(path,db,env,who,input);
    if(['/api/login','/api/register'].includes(path)) return account(path,db,env,input);
    if(path==='/api/logout') return output({ok:true},200,{'Set-Cookie':sessionCookie('',0)});
  }
  throw new ApiError(404,'Unknown operation.');
}
export default {async fetch(request,env) {
  try{return await handle(request,env);}catch(e){
    if(!(e instanceof ApiError)) console.error('Request failure',e.message);
    return output({error:e instanceof ApiError?e.message:'The server could not complete this request.'},e instanceof ApiError?e.status:500);
  }
}};

