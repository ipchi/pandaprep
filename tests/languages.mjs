import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {makeApi} from '../server/core.mjs';
import {memoryDb} from './auth.mjs';
import {installTestAccount} from './ui-account.mjs';
import content from '../src/language-content.json' with {type:'json'};
import {cefrTopics} from '../src/cefr-grammar/index.mjs';

assert.equal(content.topics.length,36);assert.equal(content.questions.length,1328);
for(const q of content.questions){assert.equal(new Set(q.options).size,4);assert.ok(q.options[q.correct]);assert.ok(q.explanation);assert.ok(content.topics.some(t=>t.id===q.topic&&t.curriculum===q.curriculum))}
const db=memoryDb(),handler=makeApi(db),token=crypto.randomUUID(),errors=[],audioPlayers=[];
const bundle=await build({entryPoints:['src/main.tsx'],bundle:true,write:false,format:'iife',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
const tick=()=>new Promise(resolve=>setTimeout(resolve,25));
async function waitFor(predicate,label){for(let i=0;i<160&&!predicate();i++)await tick();assert.ok(predicate(),label)}
async function call(path,body,expected=200,who=token){const response=await handler(new Request('https://panda.test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+who,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));assert.equal(response.status,expected,path);return response.json()}
function environment(route='settings'){
 const dom=new JSDOM('<div id="root"></div>',{url:'https://panda.test/#'+route,runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 w.scrollTo=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>null;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
 w.Audio=function(src){
  const player={src,paused:true,volume:0,currentTime:0,pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()},addEventListener(){},removeAttribute(){},load(){}};
  audioPlayers.push(player);
  return player;
 };
 installTestAccount(w,handler,token);w.addEventListener('error',event=>errors.push(event.message));w.eval(bundle.outputFiles[0].text);return dom;
}
let sat=await call('run/start',{topics:['m02'],count:2});const satId=sat.run.id;
let dom=environment(),w=dom.window,d=w.document;
try{
 await waitFor(()=>d.querySelectorAll('[data-learning-language]').length===3,'three curriculum choices');
 d.querySelector('[data-learning-language=en]').click();
 await waitFor(()=>d.querySelector('.dashboard[data-curriculum=en]'),'English course opens');
 assert.equal(d.documentElement.lang,'uz');assert.equal(d.documentElement.dir,'ltr');assert.equal(d.querySelector('.home-desktop-content h1').textContent,'Salom, O‘quvchi! 👋');assert.equal(d.querySelectorAll('[data-grammar-topic]').length,0);
 assert.equal((await call('profile')).run,null,'SAT draft archived');assert.equal((await call('profile')).preferences.learningLanguage,'en');w.location.hash='topics';await waitFor(()=>d.querySelector('[data-learning-language=en].grammar-library'),'English grammar library opens');assert.equal(d.querySelectorAll('[data-grammar-topic]').length,129);
 for(const [id,count] of [['A1',38],['A2',46],['B1',45]]){
  d.querySelector(`[data-grammar-level="${id}"]`).click();
  await waitFor(()=>d.querySelectorAll('[data-grammar-topic]').length===count,id+' grammar filter');
  assert.deepEqual([...d.querySelectorAll('[data-grammar-topic]')].map(tile=>tile.dataset.grammarTopic),cefrTopics.filter(t=>t.level===id).map(t=>t.id));
 }
 const topic=cefrTopics.at(-1);
 d.querySelector(`[data-grammar-topic="${topic.id}"]`).click();
 await waitFor(()=>d.querySelector(`[data-grammar-lesson="${topic.id}"]`),'CEFR lesson opens');
 assert.equal(d.querySelector('.grammar-pattern').textContent,topic.pattern);
 assert.equal(d.querySelector('.grammar-example strong').textContent,topic.examples[0].target);
 assert.equal(d.querySelector('.grammar-example p').textContent,topic.examples[0].meaning);
 w.location.hash='topics';
 await waitFor(()=>d.querySelector('[data-grammar-level=solutions]'),'back to the English library');
 d.querySelector('[data-grammar-level=solutions]').click();
 await waitFor(()=>d.querySelectorAll('[data-grammar-topic]').length===20,'existing Solutions lessons remain available');
 d.querySelector('[data-grammar-topic]').click();await waitFor(()=>d.querySelector('.grammar-lesson-page'),'real grammar lesson opens');
 assert.ok(d.querySelectorAll('.grammar-examples .grammar-example').length>=2);
 [...d.querySelectorAll('button')].find(b=>b.textContent.startsWith('Mustaqil mashqni boshlash')).click();
 await waitFor(()=>w.location.hash==='#game','English exercise opens');await waitFor(()=>d.querySelector('.question-card h2'),'English question renders');
 let p=await call('profile'),q=content.questions.find(q=>q.id===p.run.ids[0]),enId=p.run.id;
 assert.ok(p.run.ids.every(id=>id.startsWith('solutions-3e-preint-')));assert.equal(d.querySelector('.question-card h2').textContent,q.prompt);assert.ok(d.querySelector('.question-label').textContent.includes('INGLIZ TILI'));
 d.querySelectorAll('.answer')[q.correct].click();await tick();[...d.querySelectorAll('button')].find(b=>b.textContent.trim()==='Javobni tekshirish').click();
 await waitFor(()=>d.querySelector('.answer-feedback p'),'answer feedback');assert.equal(d.querySelector('.answer-feedback p').textContent,q.explanation);
 w.location.hash='settings';await waitFor(()=>d.querySelector('[data-learning-language=ar]'),'settings reopen');d.querySelector('[data-learning-language=ar]').click();await waitFor(()=>d.querySelector('.dashboard[data-curriculum=ar]'),'Arabic course opens');
 p=await call('profile');assert.equal(p.run,null);assert.equal(p.curriculumRuns.en.id,enId);assert.equal(p.curriculumRuns.en.answers.length,1);
 p=await call('run/start',{topics:['ar-g-nominal'],count:2});q=content.questions.find(q=>q.id===p.run.ids[0]);dom.window.close();dom=environment('game');w=dom.window;d=w.document;await waitFor(()=>d.querySelector('.question-card h2')?.textContent===q.prompt,'Arabic exercise');
 assert.equal(d.documentElement.dir,'ltr');assert.equal(d.querySelector('.question-label span').textContent,'ARAB TILI');if(q.passage)assert.equal(d.querySelector('.passage').dir,'rtl');assert.deepEqual([...d.querySelectorAll('.answer>span:nth-child(2)')].map(e=>e.textContent),q.options);
 w.location.hash='settings';await waitFor(()=>d.querySelector('.free-badge-preview'),'badge setting');const promoInput=d.querySelector('#badge-promo-code');Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(promoInput,'Ali aka2012');promoInput.dispatchEvent(new w.Event('input',{bubbles:true}));promoInput.dispatchEvent(new w.Event('change',{bubbles:true}));d.querySelector('.badge-promo-form button[type=submit]').click();await waitFor(()=>d.querySelector('.badge-promo-form>small')?.textContent.includes('barcha nishonlar'),'promo unlocks all badges');d.querySelector('[data-badge-option="meditating-panda"] input').click();await tick();[...d.querySelectorAll('button')].find(b=>b.textContent.trim()==='Nishonni saqlash').click();await waitFor(()=>d.querySelector('.sidebar-profile .name-badge'),'badge by name');assert.equal((await call('profile')).nameBadge,'meditating-panda');
 d.querySelector('[data-learning-language=en]').click();await waitFor(()=>d.querySelector('.dashboard[data-curriculum=en]'),'return to English');p=await call('profile');assert.equal(p.run.id,enId);assert.equal(p.run.answers.length,1);
dom.window.close();dom=environment();w=dom.window;d=w.document;await waitFor(()=>d.querySelector('[data-learning-language=en]')?.getAttribute('aria-pressed')==='true','course saved after reload');await waitFor(()=>JSON.parse(w.localStorage.getItem('pandaprep-preferences')||'{}').learningLanguage==='en','restored course persisted to browser');assert.ok(d.querySelector('.sidebar-profile .name-badge'));w.location.hash='interactive/en/videos';await waitFor(()=>d.querySelectorAll('.shadowing-card').length===10,'each English shadowing level offers ten selectable videos');for(const level of d.querySelectorAll('.shadowing-levels button')){level.click();await waitFor(()=>d.querySelectorAll('.shadowing-card').length===10,'English level has ten video choices: '+level.textContent);const ids=[...d.querySelectorAll('.shadowing-card')].map(card=>card.dataset.videoId);assert.equal(new Set(ids).size,10,'English video choices are unique');d.querySelector('.shadowing-play').click();await waitFor(()=>d.querySelector('.shadowing-player iframe')?.src.startsWith('https://www.youtube-nocookie.com/embed/'),'English video plays embedded in PandaPrep');}w.location.hash='interactive/ar/videos';await waitFor(()=>d.querySelectorAll('.shadowing-card').length===10&&d.querySelector('.shadowing-page[dir=rtl]'),'each Arabic shadowing level offers ten selectable videos in RTL');assert.equal(new Set([...d.querySelectorAll('.shadowing-card')].map(card=>card.dataset.videoId)).size,10,'Arabic video choices are unique');d.querySelector('.shadowing-play').click();await waitFor(()=>d.querySelector('.shadowing-player iframe')?.src.startsWith('https://www.youtube-nocookie.com/embed/'),'Arabic video plays embedded in PandaPrep');
 w.location.hash='settings';await waitFor(()=>d.querySelector('[data-learning-language=sat]'),'course picker after shadowing');d.querySelector('[data-learning-language=sat]').click();await waitFor(()=>d.querySelector('.dashboard'),'SAT home restored');assert.equal((await call('profile')).run.id,satId);
 w.location.hash='settings';await waitFor(()=>d.querySelector('[data-learning-language=en]'),'course picker');d.querySelector('[data-learning-language=en]').click();await waitFor(()=>d.querySelector('.dashboard[data-curriculum=en]'),'English restored');w.location.hash='topics/live';await waitFor(()=>d.querySelector('[data-grammar-topic]'),'language live topics');d.querySelector('[data-grammar-topic]').click();await waitFor(()=>d.querySelector('.mode-options'),'language game modes');assert.ok(d.querySelector('.selected-summary').textContent.trim());[...d.querySelectorAll('.mode-options button')].find(b=>b.textContent.includes('Kahoot uslubida')).click();await waitFor(()=>w.location.hash.startsWith('#room/')&&d.querySelector('.room-code'),'real English room created');
 await call('profile',{preferences:{learningLanguage:'bad'}},400);await call('profile',{nameBadge:'verified'},400);
 const host=crypto.randomUUID(),player=crypto.randomUUID();await call('profile',{preferences:{learningLanguage:'ar'}},200,host);const room=await call('rooms/create',{topics:['ar-letters'],count:4,seconds:45},200,host);await call(`rooms/${room.code}/join`,{name:'Til o‘quvchisi'},200,player);const started=await call(`rooms/${room.code}/start`,{},200,host);assert.equal(started.seconds,20);assert.equal(started.question.curriculum,'ar');assert.equal(started.question.correct,undefined);const shared=await call(`rooms/${room.code}`,undefined,200,player);assert.equal(shared.question.id,started.question.id);
 dom.window.close();
 dom=environment('mystery-grid');w=dom.window;d=w.document;
 w.structuredClone=structuredClone;
 w.matchMedia=query=>({matches:query==='(prefers-reduced-motion: reduce)',addEventListener(){},removeEventListener(){}});
 await waitFor(()=>d.querySelector('.mgb-setup'),'Mystery Grid opens');
 d.querySelector('.mgb-source-tabs[aria-label] button:nth-child(3)').click();
 await waitFor(()=>d.querySelectorAll('.mgb-topics label').length===45,'Mystery Grid B1 filter');
 const gridTopic=[...d.querySelectorAll('.mgb-topics label')].find(label=>label.textContent===topic.title);
 assert.ok(gridTopic);
 gridTopic.querySelector('input').click();
 d.querySelector('.mgb-ready button').click();
 await waitFor(()=>d.querySelector('.mgb-classroom-question'),'Mystery Grid starts from the selected topic');
 const mysteryGame=()=>JSON.parse(w.localStorage.getItem('pandaprep:mystery-grid:v3'));
 await waitFor(()=>mysteryGame().question?.id.startsWith(topic.id),'Mystery Grid selected question loaded');
 const music=()=>audioPlayers.filter(audio=>audio.src==='/audio/quiz-master-382651.mp3').at(-1);
 await waitFor(()=>music()?.loop&&!music().paused,'the exact Quiz Master file is looping');
 const firstQuestion=mysteryGame().question.id;
 const nextTurn=d.querySelector('.mgb-classroom-controls button');
 music().currentTime=37;
 nextTurn.click();
 await waitFor(()=>mysteryGame().question.id!==firstQuestion,'a new question in the same topic');
 assert.ok(mysteryGame().question.id.startsWith(topic.id));
 assert.equal(music().currentTime,37,'the next question does not restart the track');
 [...d.querySelectorAll('.mgb-classroom-controls button')].find(button=>button.textContent==='Pauza').click();
 await waitFor(()=>music().paused,'pausing the game pauses music');
 d.querySelector('.mgb-pause button').click();
 await waitFor(()=>!music().paused,'resuming the game resumes music');
 d.querySelector('[aria-label="Ustoz boshqaruvi"]').click();
 await waitFor(()=>d.querySelector('.mgb-teacher .quiz-music'),'music controls open in the teacher panel');
 [...d.querySelectorAll('.mgb-teacher-actions button')].find(button=>button.textContent==='Yakunlash').click();
 await waitFor(()=>music().paused&&music().currentTime===0,'finishing Mystery Grid releases the music');
 assert.deepEqual(errors,[]);console.log('PASS CEFR grammar filters, Mystery Grid questions and music lifecycle, Solutions and Arabic lessons, English and Arabic learning selection, native direction, scoring, saved drafts across all courses, promo badge unlock, reload persistence and shared Arabic Kahoot.');
}finally{dom.window.close()}
