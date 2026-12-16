// esbuild plugins used by build-worker.mjs.
// openingsPlugin: valid opening line keys, with the same rules as opening_catalog.py
// (the guided practice catalog plus the Lichess opening snapshot).
// migrationsPlugin: the SQL files in cloudflare/migrations/, applied by migrate.js on first use.
import { readFile, readdir } from 'node:fs/promises';

const MAX_KEY = 500;
const lineKey = (name, moves) => name + '|' + moves.join(' ');

export async function openingData() {
  const text = await readFile('web/openings/catalog.js', 'utf8');
  const match = /var CATALOG = (\[.*?\]);\s*var CATALOG_SAMPLE/s.exec(text);
  if (!match) throw new Error('Unexpected opening catalog format.');
  const lessons = JSON.parse(match[1]);
  const keys = new Set(lessons.map(lesson => lineKey(lesson.name, lesson.moves)));
  const rows = (await readFile('openings/data/openings.tsv', 'utf8')).trim().split(/\r?\n/);
  if (rows.shift() !== 'eco\tname\tpgn') throw new Error('Unexpected opening file header.');
  for (const row of rows) {
    const [, name, pgn] = row.split('\t');
    keys.add(lineKey(name, pgn.replace(/\d+\.(?:\.\.)?/g, '').trim().split(/\s+/)));
  }
  const valid = [...keys].filter(key => key.length <= MAX_KEY).sort();
  return {
    keys: valid,
    meta: { lines: valid.length, lessons: lessons.length, families: new Set(lessons.map(l => l.family)).size },
  };
}

// An esbuild plugin that provides `generated-openings.js` to the Worker bundle.
export async function openingsPlugin() {
  const data = await openingData();
  return {
    name: 'opening-keys',
    setup(api) {
      api.onResolve({ filter: /generated-openings\.js$/ }, () => ({ path: 'opening-keys', namespace: 'openings' }));
      api.onLoad({ filter: /.*/, namespace: 'openings' }, () => ({
        contents: 'export const openingKeys=new Set(' + JSON.stringify(data.keys) + ');export const openingMeta=' + JSON.stringify(data.meta) + ';',
      }));
    },
  };
}

// An esbuild plugin that provides `generated-migrations.js`: [{name, sql}] in file order.
export async function migrationsPlugin() {
  const files = (await readdir('cloudflare/migrations')).filter(name => name.endsWith('.sql')).sort();
  const migrations = await Promise.all(files.map(async name => ({ name, sql: await readFile('cloudflare/migrations/' + name, 'utf8') })));
  return {
    name: 'migrations',
    setup(api) {
      api.onResolve({ filter: /generated-migrations\.js$/ }, () => ({ path: 'migrations', namespace: 'migrations' }));
      api.onLoad({ filter: /.*/, namespace: 'migrations' }, () => ({
        contents: 'export const migrations=' + JSON.stringify(migrations) + ';',
      }));
    },
  };
}
