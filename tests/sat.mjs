import {installTestAccount} from './ui-account.mjs';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {makeApi,freshProfile} from '../server/core.mjs';
import content from '../src/content.json' with {type:'json'};
const bundle=await build({entryPoints:['src/main.tsx'],bundle:true,write:false,format:'iife',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
const records=new Map();let queue=Promise.resolve();
const handler=makeApi({get:async key=>structuredClone(records.get(key)??null),change(key,fn,initial=null){const operation=queue.then(()=>{const next=fn(structuredClone(records.get(key)??initial));if(next!=null)records.set(key,structuredClone(next));return structuredClone(next)});queue=operation.catch(()=>{});return operation}});
const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'http://qa.pandaprep.test/#exam',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,errors=[];
w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>null;w.Audio=function(){return {play:async()=>{},pause(){}}};w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')};
installTestAccount(w,handler,w.localStorage.getItem('pandaprep-key')||undefined);w.addEventListener('error',e=>errors.push(e.message));
const played=[];w.Audio=function(src){return {src,play:async function(){played.push(this.src)},pause(){}}};
const tick=()=>new Promise(resolve=>setTimeout(resolve,45));w.eval(bundle.outputFiles[0].text);await tick();await tick();
const doc=w.document,text=()=>doc.body.textContent,profile=()=>records.get('learner:'+w.localStorage.getItem('pandaprep-key'))??freshProfile();
async function click(label,scope=doc){const button=[...scope.querySelectorAll('button')].find(b=>b.textContent.trim()===label);assert.ok(button,'Missing '+label);assert.ok(!button.disabled,label);button.click();await tick()}
async function route(hash){w.location.hash=hash;await tick()}
assert.equal(doc.querySelectorAll('.sat-mode-card').length,6);
assert.ok(text().includes('2soat14daqiqa'));assert.ok(text().includes('98 savol'));assert.ok(text().includes('54'));assert.ok(text().includes('64'));assert.ok(text().includes('44'));assert.ok(text().includes('70'));
assert.ok(text().includes('PandaPrep mashqi adaptiv emas'));assert.ok(!text().includes('12 daqiqalik SAT sprint'));
assert.ok(doc.querySelector('a[href="https://satsuite.collegeboard.org/sat/whats-on-the-test/structure"]'));
doc.querySelector('.sat-rules summary').click();await tick();assert.ok(doc.querySelector('.sat-rules details').open);assert.ok(text().includes('CAS'));assert.ok(text().includes('tanaffusda ham'));
const xp=profile().xp;
// Correct and incorrect sample paths reveal explanations only after submission.
assert.equal(doc.querySelector('.sat-sample-feedback'),null);
doc.querySelector('.sat-sample-options button').click();await tick();await click('Javobni tekshirish');assert.ok(doc.querySelector('.sat-sample-feedback.success'));await click('Keyingi namuna');assert.equal(doc.querySelector('.sat-sample-feedback'),null);
doc.querySelector('.sat-sample-options button').click();await tick();await click('Javobni tekshirish');assert.ok(doc.querySelector('.sat-sample-feedback.retry'));
const rwTab=doc.querySelector('#sat-tab-rw');rwTab.focus();rwTab.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));await tick();assert.equal(doc.activeElement.id,'sat-tab-math');assert.equal(doc.querySelector('#sat-tab-math').getAttribute('aria-selected'),'true');
doc.querySelectorAll('.sat-sample-options button')[1].click();await tick();await click('Javobni tekshirish');await click('Keyingi namuna');
const input=doc.querySelector('.sat-number-answer input');Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(input,'14');input.dispatchEvent(new w.Event('input',{bubbles:true}));await tick();await click('Javobni tekshirish');assert.ok(doc.querySelector('.sat-sample-feedback.success'));
// Each logic level has 16 questions: 8 per opening, then 8 unseen questions.
const contentBundle=await build({entryPoints:['src/sat-content.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {logicSamples}=await import('data:text/javascript;base64,'+Buffer.from(contentBundle.outputFiles[0].text).toString('base64'));
w.dispatchEvent(new w.Event('pointerdown'));
for(const level of ['easy','hard','impossible']){
 assert.equal(logicSamples[level].length,16);const previous=[];
 for(let session=0;session<2;session++){
  await click('O‘ylab ko‘ramiz',doc.querySelector('.sat-logic-card.'+level));
  const seen=[];
  for(let i=0;i<8;i++){
   const modal=doc.querySelector('dialog[open]');assert.ok(modal.classList.contains('sat-logic-modal'));assert.ok(modal.querySelector('.sat-logic-session'));assert.ok(modal.textContent.includes('rasmiy SAT savollari emas'));
   const qid=modal.querySelector('[data-question-id]').dataset.questionId,item=logicSamples[level].find(q=>q.id===qid);assert.ok(item);assert.ok(!seen.includes(qid));assert.ok(!previous.includes(qid));seen.push(qid);
   modal.querySelectorAll('.sat-sample-options button')[item.correct].click();await tick();await click('Javobni tekshirish',modal);assert.ok(modal.querySelector('.sat-sample-feedback.success'));assert.ok(modal.querySelector('.sat-laugh-button'));
   if(session===0&&i===0){const before=played.length;await click('Kulib olaylik 😂',modal);assert.equal(played.length,before+1);assert.equal(played.at(-1),'https://www.myinstants.com/media/sounds/cat-laugh-meme-1.mp3')}
   await click(i===7?'Mashqni yakunlash':'Keyingi savol',modal);
  }
  previous.push(...seen);assert.equal(doc.querySelector('dialog[open]'),null);
 }
}
assert.equal(profile().xp,xp);assert.equal(profile().run,null);assert.equal(profile().history.length,0);
// Subject tests use real module counts, suppress correctness, and reveal scores at completion.
async function finishModule(scope=doc){await click('Mashqni yakunlash',scope);await click('Yakunlash',scope.querySelector('dialog[open]'));await tick()}
for(const [label,section,count,seconds] of [['R&W mashqi','rw',27,1920],['Math mashqi','math',22,2100]]){
 await route('exam');await click(label);assert.equal(w.location.hash,'#game');
 const run=profile().run;assert.equal(run.mode,'exam-'+section);assert.equal(run.ids.length,count*2);assert.equal(new Set(run.ids).size,count*2);assert.ok(run.ids.every(id=>content.questions.find(q=>q.id===id).section===section));assert.deepEqual(run.modules.map(m=>[m.end-m.start,m.seconds]),[[count,seconds],[count,seconds]]);
 assert.equal(doc.querySelectorAll('.question-map button').length,count);assert.equal(doc.querySelector('.round-stats'),null);assert.equal(doc.querySelector('.answer-feedback'),null);
 const beforeSounds=played.length,q=content.questions.find(q=>q.id===run.ids[0]);assert.equal(doc.querySelectorAll('.answer').length,4);doc.querySelectorAll('.answer')[q.correct].click();await tick();assert.equal(profile().run.drafts[q.id],q.correct);assert.equal(doc.querySelector('.answer-feedback'),null);assert.equal(doc.querySelector('.correct-answer,.wrong-answer'),null);assert.equal(profile().run.answers.length,0);await click('Keyingi');const next=content.questions.find(q=>q.id===run.ids[1]),wrong=(next.correct+1)%4;doc.querySelectorAll('.answer')[wrong].click();await tick();assert.equal(profile().run.drafts[next.id],wrong);assert.equal(doc.querySelector('.answer-feedback,.correct-answer,.wrong-answer'),null);assert.equal(played.length,beforeSounds);
 // An unfinished module cannot be replaced by another SAT mode.
 const unfinished=profile().run.id;await route('exam');await click('Quick Drillni boshlash');assert.equal(profile().run.id,unfinished);assert.equal(w.location.hash,'#game');
 await finishModule();assert.equal(profile().run.stage,1);assert.equal(doc.querySelectorAll('.question-map button').length,count);assert.equal(doc.querySelector('.answer-feedback'),null);await finishModule();assert.equal(w.location.hash,'#results');assert.ok(doc.querySelector('.sat-score'));assert.equal(profile().run.satScore.total,null);assert.ok(profile().run.satScore[section]);assert.equal(profile().run.satScore[section==='rw'?'math':'rw'],null);assert.equal(doc.querySelector('.podium-celebration'),null);
}
await route('exam');await click('Quick Drillni boshlash');assert.equal(profile().run.mode,'sprint');assert.equal(profile().run.deadline-profile().run.startedAt,720000);assert.equal(profile().run.modules.length,1);assert.equal(doc.querySelector('.answer-feedback'),null);
await route('exam');await click('To‘liq mashqni boshlash');assert.ok(doc.querySelector('dialog[open]').textContent.includes('barcha savollar variantli'));await click('Mashqni davom ettirish');assert.equal(profile().run.mode,'sprint');await finishModule();assert.equal(profile().run.satScore,null);
// Full simulation: an all-correct test produces 800 + 800 = 1600, without mid-test feedback.
await route('exam');await click('To‘liq mashqni boshlash');await click('To‘liq sinovni boshlash');assert.equal(profile().run.ids.length,98);assert.deepEqual(profile().run.modules.map(m=>m.seconds),[1920,1920,2100,2100]);
const token=w.localStorage.getItem('pandaprep-key');
for(let stage=0;stage<4;stage++){
 const run=profile().run,m=run.modules[stage];
 for(const qid of run.ids.slice(m.start,m.end)){
  const q=content.questions.find(q=>q.id===qid);const response=await handler(new Request('http://qa.pandaprep.test/api/run/draft',{method:'POST',headers:{authorization:'Bearer '+token},body:JSON.stringify({qid,chosen:q.correct})}));assert.equal(response.status,200);
 }
 await finishModule();
 if(stage===1)await click('Mashq uchun tanaffusni o‘tkazish');
 if(stage<3){assert.equal(doc.querySelector('.answer-feedback'),null);assert.equal(doc.querySelector('.sat-score'),null)}
}
assert.equal(w.location.hash,'#results');assert.equal(profile().run.satScore.rw.score,800);assert.equal(profile().run.satScore.math.score,800);assert.equal(profile().run.satScore.total,1600);assert.ok(doc.querySelector('.sat-score-total strong').textContent.includes('1600'));assert.ok(doc.querySelector('.sat-score').textContent.includes('taxminiy baho'));assert.deepEqual(errors,[]);dom.window.close();
console.log('PASS SAT screen: verified format, large centered logic dialog, 48 varied logic questions, 8-question sessions, clean humour/laugh sound, no repeated questions before exhaustion, subject module counts, silent answers, protected resume, Quick Drill, full 98-question completion and 800+800/1600 results');
