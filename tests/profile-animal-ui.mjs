import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {freshProfile,makeApi} from '../server/core.mjs';

const records=new Map();let queue=Promise.resolve();
const db={
 get:async key=>structuredClone(records.get(key)||null),
 change(key,fn,initial=null){const next=queue.then(async()=>{const value=await fn(structuredClone(records.get(key)||initial));if(value)records.set(key,value);return structuredClone(value)});queue=next.catch(()=>{});return next},
};
const handler=makeApi(db),learner=crypto.randomUUID(),host=crypto.randomUUID();
records.set('learner:'+learner,{...freshProfile(),name:'Ali',animal:'fox',xp:640,cosmetic:'crown',unlocked:['classic','star','crown']});
async function call(token,path,body){
 const response=await handler(new Request('https://panda.test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));
 const result=await response.json();assert.equal(response.status,200,JSON.stringify(result));return result;
}
const bundle=await build({entryPoints:['src/main.tsx'],bundle:true,write:false,format:'iife',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
const dom=new JSDOM('<div id="root"></div>',{url:'https://panda.test/#avatar',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,d=w.document,errors=[],profileWrites=[];
w.localStorage.setItem('pandaprep-key',learner);
w.scrollTo=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>null;
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
w.Audio=function(){return {paused:true,volume:0,currentTime:0,pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()},addEventListener(){},removeAttribute(){},load(){}}};
w.fetch=(path,options={})=>{if(path==='/api/profile'&&options.body)profileWrites.push(JSON.parse(options.body));return handler(new Request(new URL(path,w.location.href),options))};
w.addEventListener('error',event=>errors.push(event.message));w.eval(bundle.outputFiles[0].text);
const tick=()=>new Promise(resolve=>setTimeout(resolve,20));
async function waitFor(predicate,label){for(let i=0;i<120&&!predicate();i++)await tick();assert.ok(predicate(),label)}
async function input(selector,value){const el=d.querySelector(selector);assert.ok(el,selector);Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}));await tick()}
async function click(text){const el=[...d.querySelectorAll('button')].find(button=>button.textContent.trim().startsWith(text));assert.ok(el,text);el.click();await tick()}
const preview=animal=>!!d.querySelector('.avatar-preview .avatar-stage .animal-'+animal);
const animalButton=animal=>d.querySelector('.animal-grid .animal-'+animal)?.closest('button');

await waitFor(()=>preview('fox'),'saved ordinary avatar appears');
await input('.avatar-preview input','Nora MaDiNa');
assert.ok(preview('hippo'),'uppercase substring in a full name immediately forces the hippo preview');
assert.ok([...d.querySelectorAll('.animal-choice')].every(button=>button.disabled),'all avatar choices are locked while the name matches');
animalButton('wolf').click();await tick();assert.ok(preview('hippo'),'clicking a locked avatar cannot change the preview');
assert.ok(d.querySelector('.avatar-preview [role="status"]').textContent.includes('ismingizni o‘zgartiring'),'lock explains how to regain avatar choice');
assert.ok(!d.querySelector('.cosmetic-choice.chosen').disabled,'earned cosmetics remain available');
await click('Qahramonni saqlash');
await waitFor(()=>records.get('learner:'+learner).name==='Nora MaDiNa','matching name is saved');
assert.equal(records.get('learner:'+learner).animal,'hippo');
assert.equal(records.get('learner:'+learner).preferredAnimal,'fox');
assert.equal(records.get('learner:'+learner).cosmetic,'crown');
assert.equal(records.get('learner:'+learner).xp,640);
await input('.avatar-preview input','Nora');
assert.ok(preview('fox'),'removing the matching substring restores the previous avatar preview');
assert.ok(!animalButton('wolf').disabled,'renaming away unlocks avatar choices');
await click('Qahramonni saqlash');
await waitFor(()=>records.get('learner:'+learner).name==='Nora','ordinary renamed profile is saved');
assert.ok(!Object.hasOwn(profileWrites.at(-1),'animal'),'name-only unlock preserves the server remembered avatar');
assert.equal(records.get('learner:'+learner).animal,'fox');
assert.ok(!Object.hasOwn(records.get('learner:'+learner),'preferredAnimal'));

await waitFor(()=>d.querySelector('.header-avatar .animal-fox'),'previous avatar save is published to the header');await tick();
w.location.hash='settings';await waitFor(()=>d.querySelector('#settings-name'),'settings profile is ready');
await input('#settings-name','MADI');
assert.ok(d.querySelector('.settings-card [role="status"]'),'settings explains the automatic avatar before saving');
await click('Profilni saqlash');await waitFor(()=>d.querySelector('.header-avatar .animal-hippo'),'settings rename applies the automatic hippo across the profile');await tick();
await input('#settings-name','Laylo');await click('Profilni saqlash');
await waitFor(()=>d.querySelector('.header-avatar .animal-fox'),'settings rename away restores the previous avatar');

const {code}=await call(host,'rooms/create',{topics:['m02'],count:1});
await call(crypto.randomUUID(),'rooms/'+code+'/join',{name:'Other learner',animal:'hippo'});
w.location.hash='live/'+code;
await waitFor(()=>d.querySelector('input[name="join-skin"][value="hippo"]')?.disabled,'occupied ordinary hippo cannot be selected');
await input('.join-fields input','Nora MADINA');
const hippoRadio=d.querySelector('input[name="join-skin"][value="hippo"]'),foxRadio=d.querySelector('input[name="join-skin"][value="fox"]');
assert.ok(hippoRadio.checked&&!hippoRadio.disabled,'locked name may use hippo even when another learner has it');
assert.ok(foxRadio.disabled,'locked live name disables alternative skins');
foxRadio.click();await tick();assert.ok(hippoRadio.checked,'live locked skin cannot be changed');
assert.ok(d.querySelector('.join-art .animal-hippo'),'live name updates avatar preview');
await input('.join-fields input','Nora');
assert.ok(!foxRadio.disabled&&foxRadio.checked,'live rename away restores the previous selectable skin');
assert.ok(d.querySelector('.join-art .animal-fox'));
await input('.join-fields input','Nora MADINA');await click('Ulanish');
await waitFor(()=>w.location.hash==='#room/'+code&&d.querySelectorAll('.lobby-player').length===2,'locked learner joins a room with an occupied hippo');
const players=(await call(host,'rooms/'+code)).players;
assert.equal(players.find(player=>player.name==='Nora MADINA').animal,'hippo');
assert.equal(players.filter(player=>player.animal==='hippo').length,2);
assert.deepEqual(errors,[]);dom.window.close();
console.log('PASS automatic hippo UI: case-insensitive full names, immediate preview, locked selection, preserved cosmetics, avatar/settings rename recovery and live joining with occupied hippo');
