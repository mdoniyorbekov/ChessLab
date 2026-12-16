import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { extname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import worker from '../build/worker/index.js';
import { importRows } from './catalog.js';

// Exercise the deployed request handler against a disposable SQLite database.
const sqlite=new DatabaseSync(':memory:');
sqlite.exec('PRAGMA foreign_keys=ON');
// The Worker creates the tables itself on the first API request (cloudflare/migrate.js).
class Statement {
  constructor(query,args=[]){this.query=query;this.args=args;}
  bind(...args){return new Statement(this.query,args);}
  first(){return sqlite.prepare(this.query).get(...this.args);}
  all(){return {results:sqlite.prepare(this.query).all(...this.args)};}
  run(){return {meta:sqlite.prepare(this.query).run(...this.args)};}
}
const db={prepare:sql=>new Statement(sql),batch(statements){
  sqlite.exec('BEGIN');
  try{const rows=statements.map(s=>s.all());sqlite.exec('COMMIT');return rows;}
  catch(e){sqlite.exec('ROLLBACK');throw e;}
}};
// Stand-in for Workers Static Assets: serves files from web/.
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml'};
const ASSETS={async fetch(request){
  let path=new URL(request.url).pathname;if(path.endsWith('/'))path+='index.html';
  try{return new Response(readFileSync('web'+decodeURIComponent(path)),{headers:{'Content-Type':types[extname(path)]??'application/octet-stream'}});}
  catch{return new Response('Not found',{status:404});}
}};
const env={DB:db,ASSETS,ADMIN_PASSWORD:crypto.randomUUID(),SIGNING_SECRET:crypto.randomUUID()};
let cookie='';
async function call(path,body,status=200,auth=false,method=body?'POST':'GET'){
  const headers={Cookie:cookie};
  if(auth) headers.Authorization='Basic '+btoa('admin:'+env.ADMIN_PASSWORD);
  if(body) headers['Content-Type']='application/json';
  const request=new Request('https://chess.test'+path,{method,headers,body:body?JSON.stringify(body):undefined});
  const res=await worker.fetch(request,env),json=await res.json();
  assert.equal(res.status,status,JSON.stringify(json));
  if(res.headers.has('Set-Cookie'))cookie=res.headers.get('Set-Cookie').split(';')[0];
  return json;
}
const lines=readFileSync('data/puzzles.csv','utf8').trim().split(/\r?\n/);
const header=lines.shift().split(',');
const sample=lines.filter(line=>/^(0Bir2|01ngC),/.test(line)).map(line=>Object.fromEntries(line.split(',').map((v,i)=>[header[i],v])));
await call('/api/admin/import',{rows:sample},401);
assert.equal((await call('/api/admin/import',{rows:sample},200,true)).imported,2);
await call('/api/admin/import',{rows:sample},409,true);
await call('/api/admin/import',{rows:[{...sample[0],PuzzleId:'bad',Moves:'a1a8 a8a1'}]},400,true);
assert.equal((await call('/api/meta')).total,2);
assert.equal(sqlite.prepare('SELECT count(*) AS n FROM d1_migrations').get().n,readdirSync('cloudflare/migrations').filter(x=>x.endsWith('.sql')).length);
const account={username:'test_player',password:'long-enough-223',email:'test@example.invalid'};
await call('/api/register',account);
await call('/api/register',account,409);
await call('/api/logout',{});
await call('/api/login',{...account,password:'incorrect'},401);
await call('/api/login',account);
const start=()=>call('/api/puzzles?id=0Bir2');
const runA=await start();
await call('/api/move',{run:runA.run,move:'a1a8'},400);
const first=await call('/api/move',{run:runA.run,move:'c5d7'});
assert.equal(first.status,'continue');assert.equal(first.reply,'b8a8');
assert.equal((await call('/api/progress')).summary.attempts,0);
const clean=await call('/api/move',{run:first.run,move:'c1c8'});
assert.equal(clean.status,'solved');
assert.deepEqual([clean.score.rated,clean.score.delta,clean.score.earned],[true,3,11]);
await call('/api/move',{run:first.run,move:'c1c8'},409);
const replay=await start();
assert.equal(replay.rated,false);
const missed=await call('/api/move',{run:replay.run,move:'c5b7'});
assert.deepEqual([missed.status,missed.score.delta,missed.score.earned],['failed',0,0]);
const alt=await call('/api/puzzles?untried=1&band=800&theme=mateIn1');
assert.equal(alt.id,'01ngC');
assert.equal((await call('/api/move',{run:alt.run,move:'a5a3'})).status,'solved');
const stats=await call('/api/progress');
assert.deepEqual(stats.summary,{attempts:3,solved:2});
assert.equal(stats.history.length,3);assert.equal(stats.bands[0].solved,2);
await call('/api/admin/puzzles/0Bir2',{},409,true,'DELETE');
await call('/api/puzzles?untried=1',undefined,404);
await call('/api/logout',{});
await call('/api/progress',undefined,401);
await call('/api/register',{...account,username:'hint_player',email:'hint@example.invalid'});
const hintPuzzle=await call('/api/puzzles?id=01ngC');
assert.equal(hintPuzzle.rated,true);
assert.deepEqual(await call('/api/hint',{run:hintPuzzle.run}),{square:'a5'});
const restarted=await call('/api/puzzles?id=01ngC');
assert.equal(restarted.hinted,true);
const assisted=await call('/api/move',{run:restarted.run,move:'a5a3'});
assert.deepEqual([assisted.status,assisted.score.hinted,assisted.score.delta,assisted.score.earned],['solved',true,-28,5]);
assert.equal((await call('/api/player')).rating,1172);
const loss=await call('/api/move',{run:(await start()).run,move:'c5b7'});
assert.equal(loss.status,'failed');
assert.ok(loss.score.delta<0 && loss.score.earned===0);
const statsDetail=await call('/api/statistics');
assert.equal(statsDetail.summary.rated,2);
assert.equal(statsDetail.summary.hinted,1);
assert.equal(statsDetail.summary.unique_puzzles,2);
assert.equal(statsDetail.days[0].attempts,2);
assert.deepEqual(statsDetail.streak,{current:0,best:0});
await call('/api/account/profile',{username:'test_player'},409);
await call('/api/account/profile',{username:'renamed_player'});
assert.equal((await call('/api/meta')).user.username,'renamed_player');
const oldSession=cookie;
const newPassword='new-test-password-123';
await call('/api/account/password',{current_password:'wrong',new_password:newPassword,confirm_password:newPassword},403);
await call('/api/account/password',{current_password:account.password,new_password:newPassword,confirm_password:newPassword});
const rotatedSession=cookie;
cookie=oldSession;
await call('/api/player',undefined,401);
cookie=rotatedSession;
assert.equal((await call('/api/progress')).summary.attempts,2);
await call('/api/logout',{});
await call('/api/login',{username:'renamed_player',password:account.password},401);
await call('/api/login',{username:'renamed_player',password:newPassword});
await call('/api/logout',{});
const guest=await start();assert.equal((await call('/api/move',{run:guest.run,move:'c5b7'})).status,'failed');
assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM attempts').get().n,5);

// Opening Explorer: pages, catalog validation, best-run XP, guest merge and the shared dashboard.
const page=async path=>worker.fetch(new Request('https://chess.test'+path,{redirect:'manual'}),env);
const redirect=await page('/openings?line=x');
assert.deepEqual([redirect.status,redirect.headers.get('Location')],[301,'/openings/?line=x']);
const explorer=await page('/openings/');
assert.equal(explorer.status,200);assert.match(await explorer.text(),/Opening Explorer/);
assert.equal((await page('/openings/engine/stockfish-19-lite-single.wasm')).headers.get('Content-Type'),'application/wasm');
const { keys } = await (await import('./build-plugins.mjs')).openingData();
const [lineA,lineB]=[keys.find(k=>k.startsWith('Italian Game|')),keys.find(k=>k.startsWith('Sicilian Defense|'))];
const meta=await call('/api/meta');
assert.deepEqual(meta.openings,{lines:3865,lessons:284,families:100});
assert.equal((await call('/api/session')).user,null);
await call('/api/openings/progress',undefined,401);
await call('/api/dashboard',undefined,401);
await call('/api/login',{username:'renamed_player',password:newPassword});
assert.equal((await call('/api/session')).user.username,'renamed_player');
await call('/api/openings/complete',{line:'Made up|e4',side:'w',xp:20},400);
await call('/api/openings/complete',{line:lineA,side:'x',xp:20},400);
await call('/api/openings/complete',{line:lineA,side:'w',xp:15},400);
assert.equal((await call('/api/openings/complete',{line:lineA,side:'w',xp:10})).earned,10);
const better=await call('/api/openings/complete',{line:lineA,side:'w',xp:20});
assert.equal(better.earned,10);
assert.equal((await call('/api/openings/complete',{line:lineA,side:'w',xp:10})).earned,0);
assert.deepEqual([better.profile.xp,better.profile.lessons[0].completions],[20,2]);
let profile=await call('/api/openings/saved',{line:lineB,saved:true});
assert.deepEqual(profile.saved,[lineB]);
profile=await call('/api/openings/saved',{line:lineB,saved:false});
assert.deepEqual(profile.saved,[]);
profile=await call('/api/openings/merge',{completed:{[lineA+'|w']:10,[lineB+'|b']:20,'Made up|e4|w':20,[lineA+'|x']:20},saved:[lineA,'Made up|e4']});
assert.deepEqual([profile.xp,profile.sessions,profile.saved],[40,4,[lineA]]);
assert.deepEqual(profile.completed,{[lineA+'|w']:20,[lineB+'|b']:20});
await call('/api/openings/merge',{completed:[],saved:[]},400);
const summary=await call('/api/dashboard');
assert.deepEqual(summary.openings,{lines:2,xp:40,clean:2});
assert.equal(summary.tactics.attempts,2);
assert.equal(summary.xp,summary.tactics.points+40);
assert.equal(summary.level,1+Math.floor(summary.xp/100));
await call('/api/logout',{});
console.log('Hosted API passed import, validation, accounts, filters, full line, alternative mate, replay, guest, history, accuracy and opening progress checks.');

