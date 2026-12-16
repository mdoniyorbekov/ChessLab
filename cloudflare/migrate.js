import { migrations } from './generated-migrations.js';

// Applies the Drizzle migrations in cloudflare/migrations/ the first time a Worker instance touches D1.
// Applied files are recorded in d1_migrations, the same table `wrangler d1 migrations apply` uses,
// so a database can be set up either way.
let ready=null;

export function ensureSchema(db) {
  ready??=migrate(db).catch(error=>{ready=null;throw error;});
  return ready;
}

async function migrate(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS d1_migrations(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)').run();
  const applied=new Set((await db.prepare('SELECT name FROM d1_migrations').all()).results.map(row=>row.name));
  for (const {name,sql} of migrations) {
    if (applied.has(name)) continue;
    const statements=sql.split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean);
    await db.batch([...statements.map(s=>db.prepare(s)),db.prepare('INSERT INTO d1_migrations(name) VALUES(?)').bind(name)]);
  }
}
