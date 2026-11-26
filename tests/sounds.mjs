import {installTestAccount} from './ui-account.mjs';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {makeApi} from '../server/core.mjs';
import content from '../src/content.json' with {type:'json'};
const entry=`import React from 'react';import {createRoot} from 'react-dom/client';import {unlockSound,playFeedback,playAnswerFeedback,playAllWrongSound,setHostSoundMuted,setHostSoundMode,SoundToggle,HostSoundToggle,wrongStreakSoundUrl} from './src/sound';window.qa={unlockSound,playFeedback,playAnswerFeedback,playAllWrongSound,setHostSoundMuted,setHostSoundMode,wrongStreakSoundUrl,renderToggle:()=>createRoot(document.getElementById('root')).render(<SoundToggle/>),renderHostToggle:()=>createRoot(document.getElementById('root')).render(<HostSoundToggle/>)};`;
const bundle=await build({stdin:{contents:entry,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,format:'iife',platform:'browser',define:{'process.env.NODE_ENV':'"production"'}});
const tick=()=>new Promise(resolve=>setTimeout(resolve,35));
function environment(storage={}){
 const dom=new JSDOM('<div id="root"></div>',{url:'https://qa.pandaprep.test',runScripts:'outside-only'}),w=dom.window,played=[],notes=[];
 for(const [key,value] of Object.entries(storage))w.localStorage.setItem(key,value);
 w.Math.random=()=>0;
 w.Audio=function(src){return {src,readyState:4,volume:0,currentTime:0,pause(){},play(){played.push(this.src);return Promise.resolve()}}};
 w.AudioContext=function(){return {currentTime:0,destination:{},resume:async()=>{},createOscillator(){return {frequency:{setValueAtTime(){}},connect(){},start(){notes.push(1)},stop(){}}},createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}}};
 w.eval(bundle.outputFiles[0].text);return {dom,w,played,notes};
}
const e=environment(),q=e.w.qa;q.playFeedback(true);assert.equal(e.played.length,0);q.unlockSound();e.played.length=0;
for(let i=0;i<13;i++)q.playFeedback(true);assert.equal(new Set(e.played).size,13);const previous=e.played.at(-1);q.playFeedback(true);assert.notEqual(e.played.at(-1),previous);
e.played.length=0;for(let i=0;i<16;i++)q.playFeedback(false);assert.equal(new Set(e.played).size,16);const wrongPrevious=e.played.at(-1);q.playFeedback(false);assert.notEqual(e.played.at(-1),wrongPrevious);
const wrong=n=>Array.from({length:n},()=>({correct:false,chosen:0}));
q.playAnswerFeedback(wrong(2));assert.notEqual(e.played.at(-1),q.wrongStreakSoundUrl);
q.playAnswerFeedback(wrong(3));assert.equal(e.played.at(-1),'https://www.myinstants.com/media/sounds/are-you-out-of-your-mind-greenscreen-change-quality-and-end-wont-cut-off.mp3');
q.playAnswerFeedback(wrong(4));assert.notEqual(e.played.at(-1),q.wrongStreakSoundUrl);
q.playAnswerFeedback([...wrong(2),{correct:true,chosen:1},...wrong(2)]);assert.notEqual(e.played.at(-1),q.wrongStreakSoundUrl);
q.playAnswerFeedback([...wrong(2),{correct:false,chosen:-1},...wrong(2)]);assert.notEqual(e.played.at(-1),q.wrongStreakSoundUrl);
const before=e.played.length;q.playAnswerFeedback([{correct:false,chosen:-1}]);q.setHostSoundMuted(true);q.playFeedback(false,3);assert.equal(e.played.length,before);q.setHostSoundMuted(false);
q.renderToggle();await tick();e.w.document.querySelector('.sound-toggle').click();await tick();q.playFeedback(false,3);assert.equal(e.played.length,before);
e.w.document.querySelector('.sound-toggle').click();await tick();q.playFeedback(false,3);assert.equal(e.played.at(-1),q.wrongStreakSoundUrl);
const storage=Object.fromEntries(Array.from({length:e.w.localStorage.length},(_,i)=>{const k=e.w.localStorage.key(i);return [k,e.w.localStorage.getItem(k)]}));
q.playFeedback(true);const expectedAfterReload=e.played.at(-1);
const reopened=environment(storage);reopened.w.qa.unlockSound();reopened.w.qa.playFeedback(true);assert.equal(reopened.played.at(-1),expectedAfterReload);reopened.dom.window.close();e.dom.window.close();
// Hosts start silent, can unlock their own effects, and remember that choice.
const hostSound=environment({'pandaprep-sound':'off'}),hq=hostSound.w.qa;
hq.setHostSoundMode(true);hq.unlockSound();hostSound.played.length=0;hq.playAllWrongSound();assert.equal(hostSound.played.length,0);
hq.renderHostToggle();await tick();const hostToggle=hostSound.w.document.querySelector('.host-sound-toggle');assert.equal(hostToggle.disabled,false);assert.equal(hostToggle.getAttribute('aria-pressed'),'false');
hostToggle.click();await tick();hq.playAllWrongSound();assert.equal(hostSound.played.at(-1),hq.wrongStreakSoundUrl);assert.equal(hostToggle.getAttribute('aria-pressed'),'true');
assert.equal(hostSound.w.localStorage.getItem('pandaprep-host-sound'),'on');assert.equal(hostSound.w.localStorage.getItem('pandaprep-sound'),'on');
const restoredHost=environment({'pandaprep-host-sound':'on'});restoredHost.w.qa.setHostSoundMode(true);restoredHost.w.qa.unlockSound();restoredHost.w.qa.playAllWrongSound();assert.equal(restoredHost.played.at(-1),hq.wrongStreakSoundUrl);restoredHost.dom.window.close();
hostToggle.click();await tick();const beforeHostMute=hostSound.played.length;hq.playAllWrongSound();assert.equal(hostSound.played.length,beforeHostMute);assert.equal(hostSound.w.localStorage.getItem('pandaprep-host-sound'),'off');
hq.setHostSoundMode(false);hq.playAllWrongSound();assert.equal(hostSound.played.length,beforeHostMute+1);hostSound.dom.window.close();
// The live result carries the learner's own streak; host views carry no personal result.
const records=new Map(),host=crypto.randomUUID(),learner=crypto.randomUUID();
const server=makeApi({get:async key=>structuredClone(records.get(key)??null),async change(key,fn,initial=null){const next=fn(structuredClone(records.get(key)??initial));if(next!=null)records.set(key,structuredClone(next));return structuredClone(next)}});
async function call(token,path,body){const response=await server(new Request('http://test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));const value=await response.json();assert.equal(response.status,200,JSON.stringify(value));return value}
const {code}=await call(host,'rooms/create',{count:6,topics:['m02']});await call(learner,`rooms/${code}/join`,{name:'Sound test',animal:'panda'});await call(host,`rooms/${code}/start`,{});
for(let round=0;round<6;round++){
 const room=await call(learner,`rooms/${code}`),question=content.questions.find(q=>q.id===room.question.id),correct=round===4;
 await call(learner,`rooms/${code}/answer`,{round,chosen:correct?question.correct:(question.correct+1)%4});
 const result=await call(learner,`rooms/${code}`);assert.equal(result.roundResult.me.wrongStreak,[1,2,3,4,0,1][round]);assert.equal((await call(host,`rooms/${code}`)).roundResult.me,null);
 if(round<5)await call(host,`rooms/${code}/next`,{round});
}
console.log('PASS sound feedback: activation, clip variety and persistence, wrong streak, global mute, host effects toggle and preference, all-wrong sound');
