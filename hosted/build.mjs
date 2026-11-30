import { build } from 'esbuild';
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
const types={'.wasm':'application/wasm','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8'};
await mkdir('web/assets',{recursive:true});
await build({entryPoints:['node_modules/chess.js/dist/esm/chess.js'],bundle:true,minify:true,format:'esm',outfile:'web/assets/chess.js',legalComments:'inline'});
await cp('node_modules/chess.js/LICENSE','web/assets/chess-license.txt');
const utilities=await readFile('node_modules/bootstrap/dist/css/bootstrap-utilities.min.css','utf8');
await writeFile('web/assets/bootstrap-utilities.min.css',utilities.replace(/\/\*# sourceMappingURL=.*?\*\//g,''));
await cp('node_modules/bootstrap/LICENSE','web/assets/bootstrap-license.txt');
const assets={};
async function add(file,route){
  const ext=path.extname(file),type=types[ext];
  if(!type)throw new Error('Unrecognized asset type: '+file);
  const binary=!['.html','.css','.js','.txt','.md','.svg'].includes(ext);
  assets[route]={type,binary,data:await readFile(file,binary?'base64':'utf8')};
}
async function load(directory,prefix){
  for(const entry of await readdir(directory,{withFileTypes:true})){
    const file=path.join(directory,entry.name),route=prefix+'/'+entry.name;
    if(entry.isDirectory())await load(file,route);
    else if(!entry.name.startsWith('.'))await add(file,route);
  }
}
await load('web','');
await add('hosted/admin.html','/admin.html');
await mkdir('dist/.openai',{recursive:true});
await cp('.openai/hosting.json','dist/.openai/hosting.json');
await build({entryPoints:['hosted/worker.js'],bundle:true,format:'esm',target:'es2022',outfile:'dist/server/index.js',plugins:[{
  name:'site-assets',
  setup(api){
    api.onResolve({filter:/generated-assets\.js$/},()=>({path:'site-assets',namespace:'virtual'}));
    api.onLoad({filter:/.*/,namespace:'virtual'},()=>({contents:'export const assets='+JSON.stringify(assets)}));
  }
}]});
console.log('Built Worker with '+Object.keys(assets).length+' local assets.');

