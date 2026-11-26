import {build} from 'esbuild';
import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
await mkdir('test-results',{recursive:true});
const bundle=await build({entryPoints:['tests/results-preview.tsx'],bundle:true,write:false,format:'iife',platform:'browser',minify:true,loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
const js=bundle.outputFiles[0].text,assets=await readdir('dist/client/assets'),css=await readFile('dist/client/assets/'+assets.find(f=>f.endsWith('.css')),'utf8');
const html=`<!doctype html><html lang="uz"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>PandaPrep · Isolated results verification</title><style>${css}</style><style>#qa-controls{position:fixed;z-index:9999;bottom:0;left:0;right:0;padding:7px;background:#332544;color:white;display:flex;gap:6px;flex-wrap:wrap;font:11px system-ui}#qa-controls[hidden]{display:none}#qa-controls button{border:1px solid #bfaad6;border-radius:12px;background:#fff9ed;color:#48325e;padding:5px 10px;font:11px system-ui;cursor:pointer}#qa-controls button:focus-visible{outline:3px solid #ffe096}</style><div id="root"></div><div id="qa-controls"><span>ISOLATED QA · real app + API engine · test participants only</span></div><script>${js.replaceAll('</script','<\\/script')}</script></html>`;
await writeFile('test-results/results-preview.html',html);
console.log('test-results/results-preview.html');
