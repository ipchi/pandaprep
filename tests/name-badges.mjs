import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {makeAuthenticatedApi} from '../server/auth.mjs';
import {freshProfile} from '../server/core.mjs';
import badges from '../src/name-badges.json' with {type:'json'};

const records=new Map();let queue=Promise.resolve();const db={keys:async(prefix='')=>[...records.keys()].filter(key=>key.startsWith(prefix)),get:async key=>structuredClone(records.get(key)||null),change(key,fn,initial=null){const op=queue.then(async()=>{const next=await fn(structuredClone(records.get(key)||initial));if(next!==null)records.set(key,structuredClone(next));return structuredClone(next)});queue=op.catch(()=>{});return op}};
let handler=makeAuthenticatedApi(db);const token=crypto.randomUUID(),other=crypto.randomUUID();
records.set('learner:'+token,{...freshProfile(),name:'Nishon tanlovchisi',preferences:{learningLanguage:'ar',language:'uz',theme:'light'}});
assert.ok(badges.length>=30);assert.equal(new Set(badges.map(b=>b.id)).size,badges.length);
assert.ok(badges.some(b=>b.description==='Instagram uslubi'));assert.ok(badges.some(b=>b.description==='YouTube uslubi'));
async function call(path,body,who=token,status=200){const response=await handler(new Request('https://panda.test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+who,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));assert.equal(response.status,status,path);return response.json()}
const before=await call('profile');
await call('profile/badges/purchase',{id:'check-blue'},token,409);
records.set('learner:'+token,{...records.get('learner:'+token),xp:10000});
let bought=await call('profile/badges/purchase',{id:'check-blue'});assert.equal(bought.xp,10000);assert.equal(bought.nameBadgeSpent,5000);assert.ok(bought.nameBadgeOwned.includes('check-blue'));
bought=await call('profile/badges/purchase',{id:'check-gray'});assert.equal(bought.nameBadgeSpent,10000);
await call('profile/badges/purchase',{id:'rocket'},token,409);
await call('profile',{nameBadge:'check-blue'});assert.equal((await call('rankings')).me.nameBadge,'check-blue');
await call('profile/badges/redeem',{code:'wrong'},token,400);
const unlocked=await call('profile/badges/redeem',{code:'Ali aka2012'});assert.equal(unlocked.nameBadgeOwned.length,badges.length);assert.ok(unlocked.nameBadgePromoRedeemedAt);const redeemedAt=unlocked.nameBadgePromoRedeemedAt;
const repeatedUnlock=await call('profile/badges/redeem',{code:'Ali aka2012'});assert.equal(repeatedUnlock.nameBadgeOwned.length,badges.length);assert.equal(repeatedUnlock.nameBadgePromoRedeemedAt,redeemedAt);assert.equal(repeatedUnlock.nameBadgeSpent,10000,'reusing the promo does not spend XP');
assert.equal((await call('profile',undefined,other)).nameBadge,undefined,'badge does not affect another learner');
assert.deepEqual((await call('profile',undefined,other)).nameBadgeOwned,[],'badge ownership isolated by learner');
for(const invalid of ['verified','<script>',{},[],true,24])await call('profile',{nameBadge:invalid},token,400);
assert.equal((await call('profile')).nameBadge,'check-blue','invalid selection does not change the saved badge');
handler=makeAuthenticatedApi(db);assert.equal((await call('profile')).nameBadge,'check-blue','badge survives a cold API instance');
await call('profile',{nameBadge:null});assert.equal((await call('rankings')).me.nameBadge,undefined,'removal updates public rankings');

const bundle=await build({entryPoints:['src/main.tsx'],bundle:true,write:false,format:'iife',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
const errors=[],tick=()=>new Promise(resolve=>setTimeout(resolve,25));
async function waitFor(predicate,label){for(let i=0;i<140&&!predicate();i++)await tick();assert.ok(predicate(),label)}
function environment(){const dom=new JSDOM('<div id="root"></div>',{url:'https://panda.test/#settings',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;w.localStorage.setItem('pandaprep-key',token);w.scrollTo=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>null;w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});w.Audio=function(){return {paused:true,volume:0,currentTime:0,pause(){},play(){return Promise.resolve()},addEventListener(){},removeAttribute(){},load(){}}};w.fetch=(path,options={})=>handler(new Request(new URL(path,w.location.href),options));w.addEventListener('error',e=>errors.push(e.message));w.eval(bundle.outputFiles[0].text);return dom}
let dom=environment(),w=dom.window,d=w.document;
function save(){const button=[...d.querySelectorAll('.name-badge-settings button')].find(b=>b.textContent.trim()==='Nishonni saqlash');assert.ok(button);assert.equal(button.disabled,false);button.click()}
function rightOfName(container,id){const badge=container.querySelector('[data-badge]');assert.equal(badge?.dataset.badge,id,'badge follows the username');assert.ok(badge.previousElementSibling.classList.contains('user-name-text'))}
try{
 await waitFor(()=>d.querySelectorAll('[data-badge-option]').length===badges.length+1,'all free choices plus none');
 for(const id of ['check-blue','check-gray','rocket']){
  d.querySelector(`[data-badge-option="${id}"] input`).click();await waitFor(()=>d.querySelector('.free-badge-preview .name-badge')?.dataset.badge===id,'chosen badge preview');assert.equal((await call('profile')).nameBadge,id==='check-blue'?null:id==='check-gray'?'check-blue':'check-gray','preview only until saved');save();await waitFor(()=>d.querySelector('.sidebar-profile .name-badge')?.dataset.badge===id,'selection saved');rightOfName(d.querySelector('.sidebar-profile .user-name-with-badge'),id);
 }
 dom.window.close();dom=environment();w=dom.window;d=w.document;await waitFor(()=>d.querySelector('[data-badge-option="rocket"] input')?.checked,'choice restored after reload');
 w.location.hash='profile';await waitFor(()=>d.querySelector('.pe-profile-name .name-badge'),'account profile renders chosen badge');rightOfName(d.querySelector('.pe-profile-name>p'),'rocket');assert.ok(d.querySelector('.pe-hero-top a[href="#settings"]'),'free badge picker is reachable from account');
 w.location.hash='rankings';await waitFor(()=>d.querySelector('.participant-row.is-me'),'ranking renders');rightOfName(d.querySelector('.champion-profile>.user-name-with-badge'),'rocket');const row=d.querySelector('.participant-row.is-me .user-name-with-badge');assert.equal(row.children[1].dataset.badge,'rocket');
 w.location.hash='settings';await waitFor(()=>d.querySelector('[data-badge-option="none"] input'),'settings return');d.querySelector('[data-badge-option="none"] input').click();await tick();save();await waitFor(()=>!d.querySelector('.sidebar-profile .name-badge'),'badge removed');assert.equal((await call('profile')).nameBadge,null);assert.deepEqual(errors,[]);
 console.log(`PASS ${badges.length} badges, 5,000 XP purchases, repeatable promo unlock, learner isolation, validation, public ranking updates, draft preview/save, reload, removal and right-side placement on account/sidebar/rankings.`);
}finally{dom.window.close()}
