// Builds the Cloudflare Workers deployment that wrangler.jsonc points to:
//   build/site/            the public files (served by Workers Static Assets)
//   build/worker/index.js  the API and the password-protected admin page
// Then deploy with: npm run deploy
import { build } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { migrationsPlugin, openingsPlugin } from './build-plugins.mjs';

await rm('build', { recursive: true, force: true });
const site = 'build/site';
await mkdir(site, { recursive: true });
await cp('web', site, { recursive: true });
const index = (await readFile('web/index.html', 'utf8')).replace(/ *<link rel="canonical"[^>]+>\r?\n/, '');
await writeFile(site + '/index.html', index);
await writeFile(site + '/404.html', '<!doctype html><title>Page not found</title><a href="/">Chess Lab</a>');

// The admin page is not a public file: the Worker serves it only after a password check.
const admin = await readFile('cloudflare/admin.html', 'utf8');
const adminPage = {
  name: 'protected-page',
  setup(api) {
    api.onResolve({ filter: /generated-assets\.js$/ }, () => ({ path: 'admin', namespace: 'embedded' }));
    api.onLoad({ filter: /.*/, namespace: 'embedded' }, () => ({
      contents: 'export const assets=' + JSON.stringify({ '/admin.html': { type: 'text/html; charset=utf-8', data: admin } }),
    }));
  },
};
await build({
  entryPoints: ['cloudflare/worker.js'], outfile: 'build/worker/index.js', bundle: true, format: 'esm', target: 'es2022', minify: true,
  plugins: [adminPage, await openingsPlugin(), await migrationsPlugin()],
});
console.log('Built build/site and build/worker/index.js. Deploy with: npm run deploy');
