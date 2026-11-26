import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';

// Exercises the production hook/transport, with explicit media/API fixtures. No live AI claim.
const bundle=await build({stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';import {usePandaCall} from './src/speaking/usePandaCall';function Harness(){window.__call=usePandaCall(window.__language||'en');return null}window.__root=createRoot(document.getElementById('root'));window.__root.render(React.createElement(Harness));`,resolveDir:process.cwd(),sourcefile:'speaking-hook-harness.tsx',loader:'tsx'},bundle:true,write:false,format:'iife',platform:'browser',define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:'fixture-token',setup(builder){builder.onResolve({filter:/^\.\.\/store$/},()=>({path:'store',namespace:'fixture'}));builder.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:'export const getToken=()=>window.__token;',loader:'js'}))}}]});
const flush=()=>new Promise(resolve=>setTimeout(resolve,12));
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no});return {promise,resolve,reject}};
const sound=btoa('audio-output-fixture'),recording='actual-media-recorder-blob-fixture.'.repeat(35),baseTime=1700000000000;

async function environment({configured=true,denyMic=false,language='en'}={}){
 const dom=new JSDOM('<div id="root"></div>',{url:'https://panda.test',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 const env={dom,w,requests:[],tracks:[],contexts:[],recorders:[],sources:[],intervals:new Map(),now:0,rms:0,micRequests:0,configured,denyMic,session:null,sessionNumber:0,route:null,decodeGate:null,resumeGate:null,recorderFailure:null,errors:[]};
 Object.defineProperty(w.performance,'now',{value:()=>env.now});w.Date.now=()=>baseTime+env.now;w.__language=language;w.__token='fixture-authenticated-token';
 let intervalNumber=0;w.setInterval=(fn)=>{const id=++intervalNumber;env.intervals.set(id,fn);return id};w.clearInterval=id=>env.intervals.delete(id);
 class AudioContextMock{
  constructor(){this.state='suspended';this.destination={};this.closed=false;env.contexts.push(this)}
  async resume(){if(env.resumeGate){const gate=env.resumeGate;env.resumeGate=null;await gate.promise}if(!this.closed){this.state='running';this.onstatechange?.()}}
  suspend(){this.state='suspended';this.onstatechange?.()}
  async close(){this.closed=true;this.state='closed'}
  createAnalyser(){return {fftSize:512,getFloatTimeDomainData(samples){samples.fill(env.rms)}}}
  createMediaStreamSource(){return {connect(){},disconnect(){}}}
  async decodeAudioData(bytes){if(env.decodeGate){const gate=env.decodeGate;env.decodeGate=null;await gate.promise}return {bytes,duration:1}}
  createBufferSource(){const source={started:false,stopped:false,finished:false,onended:null,connect(){},disconnect(){},start(){this.started=true},stop(){this.stopped=true},finish(){this.finished=true;this.onended?.()}};env.sources.push(source);return source}
 }
 class MediaRecorderMock{
  static isTypeSupported(type){return type==='audio/webm;codecs=opus'}
  constructor(stream,options={}){if(env.recorderFailure==='constructor')throw new Error('Recorder unavailable');this.stream=stream;this.mimeType=options.mimeType||'audio/webm';this.state='inactive';this.ondataavailable=null;this.onstop=null;env.recorders.push(this)}
  start(){if(env.recorderFailure==='start')throw new Error('Recorder failed to start');this.state='recording'}
  stop(){if(this.state==='inactive')return;this.state='inactive';this.ondataavailable?.({data:new w.Blob([recording],{type:this.mimeType})});this.onstop?.()}
 }
 w.AudioContext=AudioContextMock;w.MediaRecorder=MediaRecorderMock;
 Object.defineProperty(w.navigator,'mediaDevices',{value:{async getUserMedia(){env.micRequests++;if(env.denyMic)throw new w.DOMException('Permission denied','NotAllowedError');const track={enabled:true,stopped:false,onended:null,stop(){this.stopped=true}};env.tracks.push(track);return {getTracks:()=>[track],getAudioTracks:()=>[track]}}}});
 const response=(body,status=200)=>({ok:status>=200&&status<300,status,headers:new Map([['content-type','application/json']]),json:async()=>structuredClone(body)});
 env.response=response;
 const sessionView=()=>structuredClone(env.session),serverNow=()=>baseTime+env.now;
 w.fetch=async(url,init)=>{
  const body=JSON.parse(init.body),request={url,init,body};env.requests.push(request);
  if(env.route){const custom=await env.route(request);if(custom)return custom}
  if(body.action==='config')return response({configured:env.configured,missing:env.configured?[]:['GEMINI_API_KEY'],serverNow:serverNow()});
  if(body.action==='start'){env.session={id:'fixture-session-'+(++env.sessionNumber),language:body.language,status:'pending',startedAt:null,endsAt:null,clientId:body.clientId};return response({session:sessionView(),serverNow:serverNow()})}
  if(body.action==='activate'){env.session={...env.session,status:'active',startedAt:serverNow(),endsAt:serverNow()+600000};return response({session:sessionView(),serverNow:serverNow(),reply:{text:language==='ar'?'مرحبًا! أنا باندا.':"Hello! I'm Panda.",audio:sound,mimeType:'audio/mpeg'}})}
  if(body.action==='turn')return response({session:sessionView(),serverNow:serverNow(),transcript:body.text||'Spoken example',reply:{text:'A dynamically supplied fixture answer.',audio:sound,mimeType:'audio/mpeg',correction:{original:'She have.',corrected:'She has.',explanation:'Use has with she.'}}});
  if(body.action==='end'){if(env.session?.id===body.sessionId)env.session={...env.session,status:'ended',reason:body.reason||'hangup'};return response({session:sessionView(),serverNow:serverNow()})}
  return response({session:sessionView(),serverNow:serverNow()});
 };
 w.addEventListener('error',event=>env.errors.push(event.message));w.eval(bundle.outputFiles[0].text);await flush();
 env.hook=()=>w.__call;env.step=async(ms=80)=>{env.now+=ms;for(const fn of [...env.intervals.values()])fn();await flush()};env.finishSpeech=async()=>{env.sources.filter(source=>source.started&&!source.stopped).at(-1)?.finish();await flush()};env.close=async()=>{w.__root.unmount();await flush();dom.window.close();assert.deepEqual(env.errors,[])};
 return env;
}

async function configurationAndPermissions(){
 const missing=await environment({configured:false});assert.equal(missing.micRequests,0);assert.equal(missing.requests.length,0,'opening the hook does not ask microphone or create AI calls');await missing.hook().start();await flush();assert.equal(missing.micRequests,0,'configuration is checked before permission');assert.match(missing.hook().error,/GEMINI_API_KEY/);assert.deepEqual(missing.requests.map(r=>r.body.action),['config']);assert.equal(missing.contexts[0].closed,true);await missing.close();
 const denied=await environment({denyMic:true});await denied.hook().start();await flush();assert.equal(denied.micRequests,1);assert.match(denied.hook().error,/permission was denied/i);assert.ok(denied.requests.some(r=>r.body.action==='end'),'a reserved call is ended after microphone denial');assert.equal(denied.requests.some(r=>r.body.action==='activate'),false);assert.equal(denied.sources.length,0);await denied.close();
 console.log('PASS hook configuration/microphone lifecycle: no capture before Start, missing key before permission, denial cleanup, no fake speech');
}

async function recordedAudioAndHangup(){
 const env=await environment();await env.hook().start();await flush();assert.equal(env.hook().state,'speaking');assert.equal(env.micRequests,1);assert.equal(env.sources.filter(source=>source.started).length,1);assert.equal(env.hook().transcript.filter(message=>message.role==='assistant').length,1);assert.equal(env.recorders.length,0,'recording does not run while the introduction plays');await env.hook().start();assert.equal(env.requests.filter(r=>r.body.action==='activate').length,1,'Start cannot create a duplicate active introduction');
 await env.finishSpeech();assert.equal(env.hook().state,'listening');assert.equal(env.recorders.at(-1).state,'recording');env.rms=.03;for(let i=0;i<4;i++)await env.step(100);env.rms=0;await env.step(1200);await flush();await flush();
 const uploaded=env.requests.find(request=>request.body.action==='turn');assert.ok(uploaded,'MediaRecorder final Blob reaches the actual fetch transport');assert.equal(env.w.atob(uploaded.body.audio),recording);assert.equal(uploaded.body.mimeType,'audio/webm;codecs=opus');assert.equal(uploaded.init.headers.Authorization,'Bearer fixture-authenticated-token');assert.equal(uploaded.body.text,undefined);assert.equal(env.hook().transcript.at(-1).correction.corrected,'She has.');assert.equal(env.hook().state,'speaking');
 env.hook().end();await flush();assert.equal(env.hook().state,'ended');assert.ok(env.tracks.every(track=>track.stopped));assert.ok(env.contexts.every(context=>context.closed));assert.ok(env.sources.every(source=>!source.started||source.stopped||source.finished));assert.equal(env.recorders.at(-1).state,'inactive');assert.ok(env.requests.some(r=>r.body.action==='end'));await env.close();
 console.log('PASS hook voice transport: once-only introduction, playback/listening states, actual recorded Blob→base64→fetch, correction rendering data, End Call media cleanup');
}

async function muteAndInterruption(){
 const env=await environment();await env.hook().start();env.rms=.1;for(let i=0;i<5;i++)await env.step(100);env.rms=0;await flush();
 assert.ok(env.requests.some(request=>request.body.action==='cancel'),'sustained input voice interrupts outgoing speech');assert.equal(env.sources[0].stopped,true);assert.equal(env.hook().state,'listening');
 const deadline=env.hook().session.endsAt;env.hook().toggleMute();await flush();assert.equal(env.hook().muted,true);assert.equal(env.tracks[0].enabled,false);assert.equal(env.recorders.at(-1).state,'inactive');await env.step(1000);assert.equal(env.hook().session.endsAt,deadline,'muting never extends the session');env.hook().toggleMute();await flush();assert.equal(env.tracks[0].enabled,true);assert.equal(env.recorders.at(-1).state,'recording');
 env.rms=.03;for(let i=0;i<4;i++)await env.step(100);env.hook().submitSpeech();await flush();await flush();assert.ok(env.requests.some(request=>request.body.action==='turn'),'manual finished-speaking action sends a final microphone utterance');await env.close();
 console.log('PASS hook input controls: sustained-voice interruption, outgoing audio stop, mute/unmute capture, unchanged deadline, manual finished-speaking transmission');
}

async function timeoutAndSafety(){
 for(const [reason,status] of [['timeout',410],['inappropriate_language',200]]){
  const env=await environment({language:reason==='timeout'?'en':'ar'});await env.hook().start();await env.finishSpeech();env.route=async request=>request.body.action==='turn'?env.response({session:{...env.session,status:'ended',reason},serverNow:baseTime+env.now,...(status===410?{error:'Session expired'}:{notice:'Please use respectful language.'})},status):null;
  await env.hook().sendText('test final student input');await flush();assert.equal(env.hook().state,'ended');assert.equal(env.hook().endingReason,reason);assert.ok(env.tracks.every(track=>track.stopped));assert.equal(env.contexts[0].closed,true);assert.equal(env.sources.filter(source=>source.started).length,1,'ended response does not play further speech');await env.close();
 }
 const clock=await environment();await clock.hook().start();await clock.step(600000);assert.equal(clock.hook().state,'ended');assert.equal(clock.hook().remaining,0);assert.equal(clock.hook().endingReason,'timeout');assert.ok(clock.tracks[0].stopped);assert.ok(clock.requests.some(r=>r.body.action==='end'));await clock.close();
 console.log('PASS hook deadline/safety cleanup: server timeout, confirmed abuse response and local countdown stop media and refuse further playback');
}

async function staleWork(){
 const decode=await environment(),decodeGate=deferred();decode.decodeGate=decodeGate;const oldStart=decode.hook().start();await flush();assert.equal(decode.sources.length,0);decode.hook().end();decodeGate.resolve();await oldStart;await flush();assert.equal(decode.sources.length,0,'a decoded old greeting cannot play after hang-up');assert.ok(decode.tracks[0].stopped);await decode.hook().start();await flush();assert.equal(decode.sources.filter(source=>source.started).length,1,'only new session audio plays');await decode.close();
 const resume=await environment();await resume.hook().start();await resume.finishSpeech();const gate=deferred();resume.resumeGate=gate;const oldTurn=resume.hook().sendText('old answer');await flush();resume.hook().end();gate.resolve();await oldTurn;await flush();assert.equal(resume.sources.filter(source=>source.started).length,1,'late AudioContext.resume cannot play old answer after hang-up');assert.ok(resume.tracks[0].stopped);await resume.close();
 const inflight=await environment();await inflight.hook().start();await inflight.finishSpeech();const turnGate=deferred();let turnRequest;inflight.route=async request=>{if(request.body.action==='turn'){turnRequest=request;return turnGate.promise}return null};const pending=inflight.hook().sendText('pending request');await flush();inflight.hook().end();assert.equal(turnRequest.init.signal.aborted,true,'End Call aborts active API request');turnGate.resolve(inflight.response({session:{...inflight.session,status:'active'},serverNow:baseTime+inflight.now,reply:{text:'stale reply',audio:sound,mimeType:'audio/mpeg'}}));await pending;await flush();assert.equal(inflight.hook().state,'ended');assert.equal(inflight.sources.filter(source=>source.started).length,1,'stale completed API response cannot speak');await inflight.close();
 const cancel=await environment();await cancel.hook().start();const cancelGate=deferred();cancel.route=async request=>request.body.action==='cancel'?cancelGate.promise:null;cancel.hook().interrupt();await flush();cancel.hook().end();await flush();await cancel.hook().start();await flush();const currentId=cancel.hook().session.id;cancelGate.reject(new Error('old cancel failure'));await flush();assert.equal(cancel.hook().session.id,currentId);assert.equal(cancel.hook().state,'speaking','stale cancel failure must not terminate a new session');await cancel.close();
 const heartbeat=await environment();await heartbeat.hook().start();const heartbeatGate=deferred();heartbeat.route=async request=>request.body.action==='heartbeat'?heartbeatGate.promise:null;await heartbeat.step(6000);heartbeat.hook().end();await flush();await heartbeat.hook().start();await flush();const newId=heartbeat.hook().session.id;heartbeatGate.reject(new Error('old heartbeat failure'));await flush();assert.equal(heartbeat.hook().session.id,newId);assert.equal(heartbeat.hook().state,'speaking','stale heartbeat failure must not end a new call');await heartbeat.close();
 console.log('PASS hook stale async fencing: decode, AudioContext.resume, aborted fetch, cancel failure and heartbeat failure cannot revive or terminate a newer call');
}

async function deviceAndWarningRegressions(){
 for(const failure of ['constructor','start']){
  const env=await environment();await env.hook().start();env.recorderFailure=failure;await env.finishSpeech();assert.equal(env.hook().state,'ended');assert.equal(env.hook().endingReason,'device');assert.match(env.hook().error,/Microphone recording is unavailable/);assert.ok(env.tracks.every(track=>track.stopped),'recorder failure cannot leak microphone tracks');assert.ok(env.contexts.every(context=>context.closed));assert.ok(env.requests.some(request=>request.body.action==='end'));await env.close();
 }
 const suspended=await environment();await suspended.hook().start();const source=suspended.sources[0];suspended.contexts[0].suspend();await flush();assert.equal(suspended.hook().state,'thinking','suspended audio stops the speaking animation state');assert.equal(suspended.hook().pendingAudio,true);assert.equal(suspended.sources.length,1);await suspended.hook().resumeAudio();await flush();assert.equal(suspended.hook().state,'speaking');assert.equal(suspended.hook().pendingAudio,false);assert.equal(suspended.sources.length,1,'resuming an existing source never creates a duplicate answer');assert.equal(source.stopped,false);await suspended.close();
 const connecting=await environment(),activationGate=deferred();connecting.route=async request=>request.body.action==='activate'?activationGate.promise:null;const startup=connecting.hook().start();await flush();assert.equal(connecting.hook().state,'connecting');assert.equal(connecting.tracks.length,1);const reserved={...connecting.session};connecting.tracks[0].onended();await flush();assert.equal(connecting.hook().endingReason,'device');assert.equal(connecting.tracks[0].stopped,true);assert.equal(connecting.contexts[0].closed,true);activationGate.resolve(connecting.response({session:{...reserved,status:'active',startedAt:baseTime,endsAt:baseTime+600000},serverNow:baseTime,reply:{text:'Late introduction',audio:sound,mimeType:'audio/mpeg'}}));await startup;await flush();assert.equal(connecting.sources.length,0,'a device lost during connection cannot later play its activation reply');await connecting.close();
 const warning=await environment();await warning.hook().start();const warningGate=deferred(),oldSession={...warning.session};warning.route=async request=>request.body.action==='warning'?warningGate.promise:null;await warning.step(540000);assert.ok(warning.requests.some(request=>request.body.action==='warning'));warning.hook().end();await flush();await warning.hook().start();await flush();const current=warning.hook().session.id;warningGate.resolve(warning.response({error:'Old session expired',session:{...oldSession,status:'ended',reason:'timeout'},serverNow:baseTime+warning.now},410));await flush();assert.equal(warning.hook().session.id,current);assert.equal(warning.hook().state,'speaking','a stale warning 410 cannot terminate a newer call');assert.equal(warning.tracks.at(-1).stopped,false);await warning.close();
 console.log('PASS hook regressions: recorder constructor/start failures and device loss during connection clean media, suspended playback/resume has one source, stale warning 410 cannot end a newer session');
}
await configurationAndPermissions();await recordedAudioAndHangup();await muteAndInterruption();await timeoutAndSafety();await staleWork();await deviceAndWarningRegressions();
