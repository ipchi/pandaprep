import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {makeAuthenticatedApi} from '../server/auth.mjs';
import {freshProfile} from '../server/core.mjs';
import {clientId,keys,memoryDb} from './auth.mjs';
const bundle=await build({entryPoints:['src/main.tsx'],bundle:true,write:false,format:'iife',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
const db=memoryDb(),handler=makeAuthenticatedApi(db,{clientId,keys}),tick=()=>new Promise(resolve=>setTimeout(resolve,25));
const dom=new JSDOM('<div id="root"></div>',{url:'https://panda.test/#home',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,d=w.document,errors=[];
const guest=crypto.randomUUID(),guestName='Reyting o‘quvchisi',guestXp=340;
w.localStorage.setItem('pandaprep-key',guest);
await db.change('learner:'+guest,()=>({...freshProfile(),name:guestName,xp:guestXp}));
w.scrollTo=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>null;w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
w.Audio=function(){return {paused:true,volume:0,currentTime:0,pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()},addEventListener(){},removeAttribute(){},load(){}}};
w.fetch=(path,options={})=>handler(new Request(new URL(path,w.location.href),options));w.addEventListener('error',event=>errors.push(event.message));w.eval(bundle.outputFiles[0].text);
async function waitFor(predicate,label){for(let i=0;i<120&&!predicate();i++)await tick();assert.ok(predicate(),label)}
await waitFor(()=>d.querySelector('.app-shell'),'guest profile opens the app shell');
assert.equal(d.querySelector('a[href="#games/i-hate-hippo"],.hippo-home-entry'),null,'Hippo is temporarily hidden');w.location.hash='games/i-hate-hippo';await waitFor(()=>w.location.hash==='#home'&&d.querySelector('.dashboard'),'disabled Hippo links return home');
assert.ok(!d.querySelector('.auth-gate'),'Google sign-in is not a gate');assert.ok(!d.querySelector('.google-button-mount'),'Google sign-in UI is not rendered');
assert.ok(d.body.textContent.includes('O‘quv maydoni'));
assert.equal(d.querySelector('a[href^="#mastery"],.mastery-home-entry,.mastery-app'),null,'Mastery entry points are removed');
for(const route of ['mastery','mastery/courses','mastery/panda/home','mastery/panda/live/123456']){
 w.location.hash=route;await waitFor(()=>w.location.hash==='#home'&&d.querySelector('.dashboard'),'retired Mastery links return home');
 assert.equal(d.querySelector('.mastery-app'),null);
 assert.ok(d.title.startsWith('PandaPrep'));
 assert.ok(!d.documentElement.classList.contains('board-route'));
}
assert.ok(!d.querySelector('a[href="#math-playground"]'),'math playground navigation is removed');
for(const route of ['math-playground','math-playground/parabola']){
 w.location.hash=route;await waitFor(()=>d.querySelector('.empty-state h2')?.textContent==='Bu sahifa topilmadi','removed playground route is unavailable');
 assert.ok(!d.querySelector('.mp-page'),'removed playground does not render');
}
w.location.hash='practice';await waitFor(()=>d.querySelector('h1')?.textContent==='Senga mos shaxsiy mashq','personal practice remains available');assert.ok([...d.querySelectorAll('button')].some(b=>b.textContent.includes('Panda Lab mashqlari bilan mustaqil test')),'independent practice offers a Panda Lab mixed test');[...d.querySelectorAll('button')].find(b=>b.textContent.includes('Panda Lab mashqlari bilan mustaqil test')).click();await waitFor(()=>w.location.hash==='#interactive/sat'&&d.querySelector('[data-practice-subject=sat]'),'Panda Lab independent test opens the SAT-only practice page');assert.equal(d.querySelector('.ip-subjects'),null,'subject pages cannot switch to another Panda Lab subject');d.querySelector('.header-login-button').click();await waitFor(()=>w.location.hash==='#login'&&d.querySelector('#account-username'),'header login opens a dedicated login page');
const onlineFetch=w.fetch;
w.fetch=(path,options={})=>path.startsWith('/api/interactive')?Promise.resolve(new Response('<html>Static deployment</html>',{headers:{'Content-Type':'text/html'}})):onlineFetch(path,options);
w.location.hash='interactive/en';
await waitFor(()=>d.querySelector('h1')?.textContent==='Ulanishni tekshiramiz','Panda Lab reports a missing server without a blank screen');
const retry=[...d.querySelectorAll('main button')].find(button=>button.textContent.includes('Qayta urinish'));
assert.ok(retry,'Panda Lab provides a retry control');w.fetch=onlineFetch;retry.click();
await waitFor(()=>d.querySelector('[data-practice-subject=en]'),'Panda Lab retries and opens the same subject when the API returns');
assert.equal(w.location.hash,'#interactive/en');
w.location.hash='rankings';await waitFor(()=>d.querySelector('.champion-card'),'guest learner appears in the global rankings');
assert.ok(Number.parseInt(d.querySelector('.participants-count')?.textContent,10)>0,'global rankings show real participants');
assert.equal(d.querySelector('.champion-profile .user-name-text')?.textContent,guestName,'own ranking shows the saved guest name');
assert.equal(d.querySelector('.champion-profile .coin-amount strong')?.textContent,String(guestXp),'own ranking shows actual saved XP');
assert.equal(d.querySelector('.participant-row.is-me .participant-xp strong')?.textContent,String(guestXp),'guest XP also appears in the global list');
assert.deepEqual(errors,[]);dom.window.close();
console.log('PASS guest UI, Google gate removed, Mastery removal and retired links, math playground removal, Panda Lab mixed independent test, dedicated login page, and real guest XP in global rankings');
