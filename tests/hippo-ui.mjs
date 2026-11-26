import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {makeAuthenticatedApi} from '../server/auth.mjs';
import {installTestAccount} from './ui-account.mjs';
import {TERMINALS} from '../src/games/hippo/world.mjs';
const enabledHippo={name:'enabled-hippo-fixture',setup(builder){builder.onLoad({filter:/game-flags\.json$/},()=>({loader:'json',contents:'{"hippo":true}'}))}};
const bundle=await build({plugins:[enabledHippo],entryPoints:['src/main.tsx'],bundle:true,write:false,format:'iife',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
const records=new Map();let queue=Promise.resolve();
const db={get:async key=>structuredClone(records.get(key)||null),async keys(prefix=''){return [...records.keys()].filter(k=>k.startsWith(prefix))},change(key,fn,initial=null){const job=queue.then(async()=>{const next=await fn(structuredClone(records.get(key)||initial));if(next)records.set(key,next);return structuredClone(next)});queue=job.catch(()=>{});return job}};
const handler=makeAuthenticatedApi(db,{hippoEnabled:true}),opened=[],errors=[],tokens=[];
const tick=()=>new Promise(done=>setTimeout(done,35));
function environment(route='games/i-hate-hippo'){
 const token=crypto.randomUUID(),dom=new JSDOM('<div id="root"></div>',{url:'https://panda.test/#'+route,runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;opened.push(dom);tokens.push(token);
 w.scrollTo=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>null;w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});w.Audio=function(){return{pause(){},play(){return Promise.resolve()},addEventListener(){},removeAttribute(){},load(){}}};
 installTestAccount(w,handler,token);w.addEventListener('error',e=>errors.push(e.message));w.eval(bundle.outputFiles[0].text);return dom;
}
async function waitFor(fn,label){for(let i=0;i<150&&!fn();i++)await tick();assert.ok(fn(),label)}
async function click(d,label){const b=[...d.querySelectorAll('button')].find(b=>b.textContent.trim()===label);assert.ok(b,'Missing '+label);assert.equal(b.disabled,false,'Disabled '+label);b.click();await tick()}
async function call(token,path,body){const r=await handler(new Request('https://panda.test/api/hippo/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token},...(body===undefined?{}:{body:JSON.stringify(body)})}));const v=await r.json();assert.equal(r.status,200,JSON.stringify(v));return v}
try{
 const solo=environment(),w=solo.window,d=w.document;await waitFor(()=>d.querySelector('.hippo-hero h1'),'game entry');assert.match(d.querySelector('.hippo-hero h1').textContent,/I HATEHIPPO/);assert.equal(d.querySelectorAll('.hippo-mode').length,3);assert.equal(d.querySelector('.hippo-mode:last-child').disabled,true);
 d.querySelector('[aria-label="Qanday o‘ynaladi"]').click();await waitFor(()=>d.querySelector('dialog[open]'),'help');assert.match(d.querySelector('.hippo-help').textContent,/65%/);await click(d,'Tushunarli, boshladik!');
 d.querySelector('[aria-label="O‘yin sozlamalari"]').click();await waitFor(()=>d.querySelector('.hippo-setting'),'settings');const checkbox=d.querySelector('.hippo-setting.check input');checkbox.click();await tick();assert.equal(JSON.parse(w.localStorage.getItem('pandaprep-hippo-settings')).reducedMotion,false);d.querySelector('[aria-label="Yopish"]').click();await tick();
 await click(d,'O‘YNASH');await waitFor(()=>d.querySelector('.hippo-stage canvas'),'playable scene');const code=w.location.hash.split('/').at(-1),token=tokens[0];assert.match(code,/^\d{6}$/);
 w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'d'}));await new Promise(r=>setTimeout(r,900));w.dispatchEvent(new w.KeyboardEvent('keyup',{key:'d'}));assert.ok(records.get('hippo:'+code).players[0].x>190,'keyboard intentions move real server state');
 // Fixture positions keep this DOM test focused on interactions; world.mjs physics is tested separately.
 records.get('hippo:'+code).players[0].x=TERMINALS[0];await waitFor(()=>d.querySelector('.hippo-stage-objective button'),'terminal proximity');await click(d,'EYECHISH');await waitFor(()=>d.querySelector('.hippo-question'),'math panel');assert.equal(d.querySelectorAll('.hippo-answers button').length,4);
 const correct=records.get('hippo:'+code).players[0].question.correct;d.querySelectorAll('.hippo-answers button')[correct].click();await waitFor(()=>records.get('hippo:'+code).players[0].correct===1,'answer accepted');await waitFor(()=>!d.querySelector('.hippo-question'),'question dismissed');
 d.querySelector('[aria-label="Pauza"]').click();await waitFor(()=>d.querySelector('.hippo-pause-actions'),'pause menu');assert.equal(records.get('hippo:'+code).status,'paused');await click(d,'Davom etish');await waitFor(()=>records.get('hippo:'+code).status==='playing','resumed');
 // Drive validated answers on the real API, keeping rewards and the result UI in the same flow.
 for(let i=1;i<20;i++){const p=records.get('hippo:'+code).players[0];p.x=TERMINALS[5];await call(token,code+'/terminal',{});const q=records.get('hippo:'+code).players[0].question;await call(token,code+'/answer',{questionId:q.id,chosen:q.correct});}
 await waitFor(()=>d.querySelector('.hippo-result.won'),'real victory screen');assert.match(d.querySelector('.hippo-result-stats').textContent,/100%/);assert.ok(records.get('learner:'+token).hippo.wins===1);await click(d,'Menyuga qaytish');await waitFor(()=>d.querySelector('.hippo-hero'),'exit to menu');assert.equal(w.sessionStorage.getItem('pandaprep-hippo-room:'+token),null);
 console.log('PASS React entry, honest mode availability, native help/settings dialogs, settings persistence, keyboard inputs, terminal answers, pause/resume, validated victory, XP and exit cleanup');
 const host=environment(),guest=environment(),hd=host.window.document,gd=guest.window.document;await waitFor(()=>hd.querySelector('.hippo-modes'),'host entry');await waitFor(()=>gd.querySelector('.hippo-modes'),'guest entry');hd.querySelectorAll('.hippo-mode')[1].click();await tick();await click(hd,'O‘YNASH');await waitFor(()=>hd.querySelector('.hippo-lobby-code strong'),'host lobby');const teamCode=hd.querySelector('.hippo-lobby-code strong').textContent;
 await call(tokens[2],teamCode+'/join',{});guest.window.location.hash='home';await tick();guest.window.location.hash='games/i-hate-hippo/'+teamCode;await waitFor(()=>gd.querySelector('.hippo-lobby'),'guest rejoins from invitation');
 await click(hd,'Men tayyorman');await click(gd,'Men tayyorman');await waitFor(()=>!([...hd.querySelectorAll('button')].find(b=>b.textContent.includes('O‘yinni boshlash'))?.disabled),'both ready');await click(hd,'O‘yinni boshlash');await waitFor(()=>gd.querySelector('.hippo-stage canvas'),'second client synchronized');assert.equal(gd.querySelectorAll('.hippo-team-strip>div').length,2);assert.equal(hd.querySelectorAll('.hippo-team-strip>div').length,2);
 assert.deepEqual(errors,[]);console.log('PASS two independent React clients: private room, invitation rejoin, ready gate, host start, shared game scene and team status');
}finally{for(const dom of opened)dom.window.close()}
