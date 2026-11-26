import {build} from 'esbuild';
import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
await mkdir('test-results',{recursive:true});
const result=await build({entryPoints:['tests/grades-preview.tsx'],bundle:true,write:false,format:'iife',platform:'browser',minify:true,loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
const assets=await readdir('dist/client/assets');
const css=await readFile('dist/client/assets/'+assets.find(name=>/^index-.*\.css$/.test(name)),'utf8');
await writeFile('test-results/grades-preview.html',`<!doctype html><html lang="uz"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>PandaPrep · Isolated grade verification</title><style>${css}</style><style>#qa-controls{position:fixed;z-index:9999;bottom:0;left:0;display:flex;gap:6px;padding:6px;border-radius:0 12px 0 0;background:#352646}#qa-controls button{font:10px system-ui;border:1px solid #a28aba;border-radius:10px;padding:7px;color:#68467d;background:#f8edff;cursor:pointer}</style><div id="root"></div><div id="qa-controls" aria-label="Isolated test participants"></div><script>${result.outputFiles[0].text.replaceAll('</script','<\\/script')}</script></html>`);
console.log('test-results/grades-preview.html · isolated test participants; no real student data');
