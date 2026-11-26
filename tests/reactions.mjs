import {installTestAccount} from './ui-account.mjs';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {makeApi} from '../server/core.mjs';

globalThis.crypto??=webcrypto;
const content=JSON.parse(await readFile(new URL('../src/content.json',import.meta.url)));
const bundle=await build({entryPoints:['src/main.tsx'],bundle:true,write:false,format:'iife',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
const tick=ms=>new Promise(resolve=>setTimeout(resolve,ms??60));

// Model the published Rive 2.20 file reference ownership. A canvas borrows a
// file reference only once loaded, and cleanup releases that reference.
function runtime(w,mode){
 const files=[],instances=[],pending=[],observers=[];
 class RiveFile{
  constructor(options){this.options=options;this.refs=0;this.deleted=false;files.push(this)}
  async init(){w.setTimeout(()=>this.options.onLoad(),0)}
  getInstance(){if(this.deleted)throw new Error('BindingError: File instance already deleted');this.refs++;return this}
  cleanup(){if(this.deleted)throw new Error('BindingError: File instance already deleted');if(--this.refs<=0)this.deleted=true}
 }
 const artboards=['Happy','Love','Surprise','Cool','Party','Sad'].map(name=>({name,animations:[{name:'idle'}],stateMachines:[]}));
 class Rive{
  constructor(options){this.options=options;this.cleanups=0;this.loaded=false;instances.push(this);const load=()=>{try{options.riveFile.getInstance();this.loaded=true;options.artboard&&mode==='load-error'?options.onLoadError():options.onLoad()}catch(error){options.onLoadError(error)}};if(options.artboard&&mode==='pending')pending.push(load);else w.setTimeout(load,0)}
  get contents(){return {artboards}}
  cleanup(){this.cleanups++;if(this.cleanups>1)throw new Error('Canvas disposed twice');this.options.riveFile.cleanup();if(this.options.artboard&&mode==='cleanup-error')throw new Error('Decorative cleanup failed')}
  resizeDrawingSurfaceToCanvas(){}
  drawFrame(){if(this.options.artboard&&mode==='draw-error')throw new Error('Decorative draw failed')}
  play(){}
  pause(){}
 }
 w.rive={Rive,RiveFile};
 w.ResizeObserver=class{constructor(callback){this.callback=callback;observers.push(this)}observe(){}disconnect(){this.disconnected=true}};
 return {files,instances,pending,observers};
}

for(const mode of ['healthy','cleanup-error','pending','load-error','draw-error']){
 const data=new Map();let queue=Promise.resolve();
 const db={get:async k=>structuredClone(data.get(k)||null),change(k,fn,initial=null){const op=queue.then(async()=>{const next=await fn(structuredClone(data.get(k)||initial));if(next)data.set(k,next);return structuredClone(next)});queue=op.catch(()=>{});return op}};
 const handler=makeApi(db),host=crypto.randomUUID(),guest=crypto.randomUUID(),other=crypto.randomUUID();
 async function call(token,path,body){const res=await handler(new Request('http://test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));const out=await res.json();assert.equal(res.status,200,JSON.stringify(out));return out}
 const room=await call(host,'rooms/create',{topics:['m02'],count:2});
 await call(guest,'rooms/'+room.code+'/join',{name:'Learner',animal:'panda'});
 await call(other,'rooms/'+room.code+'/join',{name:'Friend',animal:'fox'});
 const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'http://pandaprep.test/#room/'+room.code,runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,errors=[];
 w.localStorage.setItem('pandaprep-key',guest);w.TextDecoder=TextDecoder;
 w.Audio=function(){return {pause(){},play(){return Promise.resolve()}}};w.scrollTo=()=>{};
 w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
 w.HTMLCanvasElement.prototype.getContext=()=>null;w.HTMLCanvasElement.prototype.toDataURL=()=> 'data:image/png;base64,AA==';
 installTestAccount(w,handler,guest);const accountFetch=w.fetch;
 w.fetch=(path,opts={})=>String(path).endsWith('.riv')?Promise.resolve(new Response(new TextEncoder().encode('RIVE-test'))):accountFetch(path,opts);
 w.addEventListener('error',event=>errors.push(event.message));
 const sdk=runtime(w,mode);w.eval(bundle.outputFiles[0].text);await tick();await tick();
 assert.equal(sdk.files.length,1,mode);assert.ok(!sdk.files[0].deleted,mode);
 assert.equal(sdk.instances.length,7,mode);
 if(['healthy','cleanup-error'].includes(mode))assert.equal(w.document.querySelectorAll('.rive-loaded').length,6,mode);
 if(mode==='pending'){
  w.location.hash='live/'+room.code;await tick();
  assert.ok(w.document.querySelector('.join-panel'));
  // Late loading must borrow before disposal, leaving the cached file alive.
  sdk.pending.splice(0).forEach(load=>load());await tick();
  assert.equal(sdk.files[0].refs,1);assert.ok(!sdk.files[0].deleted);
  sdk.observers.forEach(observer=>observer.callback());await tick();
  w.location.hash='room/'+room.code;await tick();sdk.pending.splice(0).forEach(load=>load());await tick();
 }
 const active=await call(host,'rooms/'+room.code+'/start',{});await tick(420);
 const question=content.questions.find(q=>q.id===active.question.id);
 w.document.querySelectorAll('.answer')[question.correct].click();await tick();
 assert.equal((await call(host,'rooms/'+room.code)).status,'question');
 assert.equal(w.document.querySelector('.room-results-screen'),null,'No answer spoilers');
 await call(other,'rooms/'+room.code+'/answer',{round:0,chosen:question.correct});await tick(420);
 assert.ok(w.document.querySelector('.room-results-screen[data-screen=ranking]'),mode+' must survive reaction cleanup on question close');
 assert.ok(w.document.querySelector('.phone-results .personal-round-result'));
 assert.equal(w.document.querySelector('.leaderboard,.round-distribution,.teacher-round-stats'),null,'Class standings and statistics belong to the teacher');
 assert.equal(w.document.querySelector('.question-card'),null);
 assert.equal(sdk.files[0].refs,1);assert.ok(!sdk.files[0].deleted);
 assert.ok(sdk.instances.every(instance=>instance.cleanups<=1));
 const score=(await call(guest,'rooms/'+room.code)).players.find(p=>p.isMe).score;
 w.location.hash='live/'+room.code;await tick();await tick();
 const returnButton=[...w.document.querySelectorAll('button')].find(b=>b.textContent.trim()==='O‘yinga qaytish');
 assert.ok(returnButton&&!returnButton.disabled,'Existing participant can return after game starts');returnButton.click();await tick();await tick();
 assert.ok(w.document.querySelector('.room-results-screen'));
 assert.equal((await call(guest,'rooms/'+room.code)).players.find(p=>p.isMe).score,score);
 assert.equal((await call(host,'rooms/'+room.code)).players.length,2);
 await call(host,'rooms/'+room.code+'/next',{round:0});await tick(420);
 if(mode==='pending'){sdk.pending.splice(0).forEach(load=>load());await tick()}
 assert.ok(w.document.querySelector('.question-card'));assert.equal(sdk.files.length,1);
 assert.ok(!sdk.files[0].deleted);assert.deepEqual(errors,[]);dom.window.close();

 // A host opening their own invitation is a return, not a second player.
 if(mode==='healthy'){
  assert.equal((await call(host,'rooms/'+room.code+'/skins')).host,true);
  const hostDom=new JSDOM('<!doctype html><div id="root"></div>',{url:'http://pandaprep.test/#live/'+room.code,runScripts:'outside-only',pretendToBeVisual:true}),hw=hostDom.window;
  hw.localStorage.setItem('pandaprep-key',host);hw.scrollTo=()=>{};hw.Audio=function(){return {pause(){},play(){return Promise.resolve()}}};hw.TextDecoder=TextDecoder;runtime(hw,'healthy');hw.HTMLCanvasElement.prototype.getContext=()=>null;hw.HTMLCanvasElement.prototype.toDataURL=()=> 'data:image/png;base64,AA==';installTestAccount(hw,handler,host);const hostFetch=hw.fetch;hw.fetch=(path,opts={})=>String(path).endsWith('.riv')?Promise.resolve(new Response(new TextEncoder().encode('RIVE-test'))):hostFetch(path,opts);hw.eval(bundle.outputFiles[0].text);await tick();await tick();
  const back=[...hw.document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Boshlovchi ekraniga qaytish');assert.ok(back&&!back.disabled);back.click();await tick();await tick();
  assert.ok(hw.document.querySelector('.host-view'));assert.equal((await call(host,'rooms/'+room.code)).players.length,2);hostDom.window.close();
 }
 console.log('PASS Rive '+mode+': server-close→fullscreen ranking, safe cleanup, cached file reuse and reconnect without duplicate points');
}
