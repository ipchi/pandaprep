import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {readFile,access} from 'node:fs/promises';

const assets=JSON.parse(await readFile(new URL('../src/premium-rive-assets.json',import.meta.url)));
const pending=assets.filter(asset=>asset.status!=='ready'),available=assets.filter(asset=>asset.status==='ready');
assert.deepEqual(assets.map(asset=>asset.id).sort(),['diamond','tag-label','premium','crown','sobo','panda'].sort(),'only the exact six requested listings are registered');
assert.equal(assets.some(asset=>asset.id==='panda-emotion'),false,'unrequested Panda substitute removed');
await assert.rejects(access(new URL('../public/premium/rive/panda-emotion.riv',import.meta.url)),{code:'ENOENT'},'unrequested binary removed from distributed public assets');
for(const asset of available){
 assert.equal(asset.license.verified,true);assert.equal(asset.license.commercialUse,true);assert.ok(asset.author);
 assert.match(asset.localPath,/^\/premium\/rive\/[\w-]+\.riv$/);
 const bytes=await readFile(new URL('../public'+asset.localPath,import.meta.url));
 assert.equal(bytes.subarray(0,4).toString(),'RIVE');assert.equal(bytes.length,asset.bytes);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256,'original downloaded bytes preserved');
 for(const name of [asset.artboard,asset.stateMachine].filter(Boolean))assert.ok(bytes.includes(Buffer.from(name)),`binary contains ${name}`);
}
// Explicit mock fixture exercises lifecycle without shipping a substitute file
// or claiming that the requested originals were downloaded.
const crown=assets.find(asset=>asset.id==='crown');
const local=available[0]||{...crown,localPath:'/premium/rive/crown.riv',status:'ready'};
const approval={...local,license:'CC-BY-4.0',licenseEvidence:'Isolated mock runtime fixture',attribution:'Test fixture only; not a shipped product'};
const binary=available.length?await readFile(new URL('../public'+local.localPath,import.meta.url)):Buffer.from([82,73,86,69,7,3,0,0]);
const bundle=await build({stdin:{contents:`import React from 'react';import{createRoot}from'react-dom/client';import{PremiumRive}from'./src/PremiumRive';const root=createRoot(document.getElementById('root'));window.render=items=>root.render(<>{items.map((a,i)=><PremiumRive key={a.key||i} assetId={a.id} active={a.active??true} asset={a.asset}/>)}</>);`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,format:'iife',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
const delay=()=>new Promise(resolve=>setTimeout(resolve,10));
async function until(predicate){for(let i=0;i<100;i++){if(predicate())return;await delay()}assert.ok(predicate(),'React Rive state settled')}
function setup({reduced=false,invalid=false}={}){
 const dom=new JSDOM('<div id="root"></div>',{url:'https://qa.pandaprep.test',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 const calls={fetches:[],instances:[],pauses:0,plays:0,draws:0,cleanups:0,scripts:0};
 w.TextDecoder=TextDecoder;w.matchMedia=()=>({matches:reduced,addEventListener(){},removeEventListener(){}});
 Object.defineProperty(w.document,'hidden',{value:false,configurable:true});
 w.fetch=async path=>{calls.fetches.push(path);const bytes=invalid?Buffer.from('INVALID FILE'):binary;return{ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}};
 const append=w.document.head.append.bind(w.document.head);
 w.document.head.append=(script)=>{append(script);calls.scripts++;w.rive={Rive:class{
  constructor(options){this.options=options;calls.instances.push(this);queueMicrotask(()=>options.onLoad())}
  cleanup(){calls.cleanups++}pause(){calls.pauses++}play(){calls.plays++}resizeDrawingSurfaceToCanvas(){}drawFrame(){calls.draws++}
 }};queueMicrotask(()=>script.onload())};
 w.eval(bundle.outputFiles[0].text);return{dom,w,calls};
}
for(const reduced of [false,true]){
 const {dom,w,calls}=setup({reduced});w.render(pending.map(asset=>({id:asset.id})));await until(()=>w.document.querySelectorAll('.premium-rive').length===pending.length);
 assert.equal(w.document.querySelectorAll('canvas').length,0);assert.equal(calls.fetches.length,0);assert.equal(calls.scripts,0);
 w.render([{id:'crown',asset:{id:'crown',name:'Crown',status:'ready',sourceUrl:crown.sourceUrl,localPath:'https://untrusted.test/crown.riv',license:'CC-BY-4.0',licenseEvidence:'proof',attribution:'author'}}]);await delay();
 assert.equal(calls.fetches.length,0,'external animation URL rejected');assert.equal(w.document.querySelectorAll('canvas').length,0);
 w.render([{id:'panda-emotion',asset:{id:'panda-emotion',status:'ready',localPath:'/premium/rive/panda-emotion.riv',license:'CC-BY-4.0',licenseEvidence:'fixture',attribution:'fixture'}}]);await delay();
 assert.equal(calls.fetches.length,0,'retired or unregistered animation rejected even with approved-looking metadata');
 w.render([{id:local.id,asset:approval}]);await until(()=>w.document.querySelector('[data-status="ready"]'));
 assert.deepEqual(calls.fetches,[local.localPath]);assert.equal(calls.instances[0].options.artboard,local.artboard);assert.equal(calls.instances[0].options.stateMachines,local.stateMachine);
 assert.equal(calls.instances[0].options.autoplay,!reduced);assert.equal(calls.instances[0].volume,0);
 if(reduced){assert.ok(calls.pauses>0);assert.ok(calls.draws>0)}
 Object.defineProperty(w.document,'hidden',{value:true,configurable:true});w.document.dispatchEvent(new w.Event('visibilitychange'));assert.ok(calls.pauses>0);
 Object.defineProperty(w.document,'hidden',{value:false,configurable:true});w.document.dispatchEvent(new w.Event('visibilitychange'));assert.equal(calls.plays,reduced?0:1);
 w.render([]);await until(()=>calls.cleanups===1);dom.window.close();
}
{
 const {dom,w,calls}=setup();w.render([1,2,3].map(key=>({id:local.id,key,asset:approval})));await until(()=>calls.instances.length===2);
 await until(()=>w.document.querySelectorAll('[data-status="ready"]').length===2);
 assert.equal(w.document.querySelectorAll('[data-status="ready"]').length,2,'two active renderer limit');
 w.render([2,3].map(key=>({id:local.id,key,asset:approval})));await until(()=>calls.instances.length===3);assert.equal(calls.cleanups,1,'unmount releases queued renderer');
 w.render([]);await until(()=>calls.cleanups===3);dom.window.close();
}
{
 const {dom,w,calls}=setup({invalid:true});w.render([{id:local.id,asset:approval}]);await until(()=>w.document.querySelector('[data-status="error"]'));
 assert.equal(calls.instances.length,0,'invalid RIVE header rejected before runtime');assert.equal(calls.scripts,0);assert.ok(w.document.querySelector('.premium-rive-retry'));
 w.render([]);await delay();dom.window.close();
}
console.log(`PASS exactly six requested listings, no substitute Panda, ${available.length} actual available binary checks; mocked runtime lifecycle, reduced motion, hidden-tab pause, renderer limits and rejection of retired/invalid/external assets`);
