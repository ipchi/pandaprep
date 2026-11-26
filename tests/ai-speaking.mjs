import assert from 'node:assert/strict';
import {makeAISpeakingApi,endAISpeakingForLearner,AI_SPEAKING_DURATION} from '../server/ai-speaking.mjs';
import {makeSpeakingProvider,speakingAIOptions,introductions,tutorInstructions} from '../server/ai-speaking-provider.mjs';
import {makeBlobsDb} from '../server/netlify-db.mjs';
import {makeAuthenticatedApi} from '../server/auth.mjs';

function memoryDb(){const records=new Map();let queue=Promise.resolve();return {records,get:async key=>structuredClone(records.get(key)??null),change(key,fn,initial=null){const operation=queue.then(async()=>{const next=await fn(structuredClone(records.get(key)??initial));if(next!==null&&next!==undefined)records.set(key,structuredClone(next));return structuredClone(next)});queue=operation.catch(()=>{});return operation}}}
const clientId='client_test_1234567890',otherClient='client_other_12345678',learnerId='student-one',otherLearner='student-two';
const neutral={abuse:false,targeted:false,educational:false,confidence:'high',category:'none'};
const safe=text=>({safety:{...neutral},repeat:false,text:'Let us practise. Can you try one example?',topic:'present perfect',correction:null,...text});
const audio=btoa('synthetic-audio-fixture-for-transport-tests');
function fakeProvider(){const calls=[];return {calls,async transcribe(input){calls.push({kind:'transcribe',...input});return {text:'She have finished her homework.',lowConfidence:false}},async teach(input){calls.push({kind:'teach',...input});return safe({text:"Very close! Say, 'She has finished her homework.' We use has with she. Can you try again?",correction:{original:'She have finished her homework.',corrected:'She has finished her homework.',explanation:'Use has with she.'}})},async speak(input){calls.push({kind:'speak',...input});return {audio,mimeType:'audio/mpeg'}}}}
async function call(handler,body,identity=learnerId){const response=await handler(new Request('https://panda.test/api/interactive/ai-speaking',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),{learnerId:identity});assert.equal(response.headers.get('Cache-Control'),'no-store');return {status:response.status,...await response.json()}}
async function newSession(handler,language='en',identity=learnerId,client=clientId){const started=await call(handler,{action:'start',language,clientId:client},identity);assert.equal(started.status,200);const activated=await call(handler,{action:'activate',sessionId:started.session.id,clientId:client},identity);assert.equal(activated.status,200);return activated}

async function lifecycle(){
 const db=memoryDb(),provider=fakeProvider();let time=1700000000000;const handler=makeAISpeakingApi(db,{provider,now:()=>time});
 assert.equal((await call(handler,{action:'config'},null)).status,401);
 const disabled=makeAISpeakingApi(memoryDb());assert.deepEqual((await call(disabled,{action:'config'})).missing,['GEMINI_API_KEY']);assert.equal((await call(disabled,{action:'start',language:'en',clientId})).status,503);
 const pending=await call(handler,{action:'start',language:'en',clientId});assert.equal(pending.session.status,'pending');assert.equal(pending.session.startedAt,null);time+=30000;
 const pendingAgain=await call(handler,{action:'start',language:'en',clientId});assert.equal(pendingAgain.session.id,pending.session.id,'permission waiting never creates a parallel session');
 const first=await call(handler,{action:'activate',sessionId:pending.session.id,clientId});assert.equal(first.session.endsAt-first.session.startedAt,AI_SPEAKING_DURATION);assert.equal(first.session.startedAt,time);assert.equal(first.reply.text,introductions.en);assert.equal(provider.calls.filter(call=>call.kind==='speak').length,1);
 const sessionId=first.session.id,request=action=>({action,sessionId,clientId});
 assert.equal((await call(handler,request('activate'))).reply,undefined,'introduction is emitted once');
 const denied=await call(handler,{action:'start',language:'en',clientId:otherClient});assert.equal(denied.status,409);assert.equal(denied.code,'SESSION_OWNED');
 assert.equal((await call(handler,{...request('heartbeat'),clientId:otherClient})).status,409);
 assert.equal((await call(handler,request('heartbeat'),otherLearner)).status,404,'another learner cannot read a session by ID');
 assert.equal((await call(handler,{action:'config'},otherLearner)).session,null);
 const turn=await call(handler,{...request('turn'),turnId:'turn_00001',audio,mimeType:'audio/webm;codecs=opus',confidence:1});assert.equal(turn.status,200);assert.match(turn.transcript,/She have/);assert.equal(turn.reply.correction.corrected,'She has finished her homework.');assert.equal(provider.calls.find(call=>call.kind==='transcribe').language,'en');
 const repeated=await call(handler,{...request('turn'),turnId:'turn_00001',text:'changed replay'});assert.equal(repeated.duplicate,true);assert.equal(repeated.reply,undefined);
 assert.equal((await call(handler,{...request('turn'),turnId:'turn_00002',audio:'!!!!',mimeType:'audio/webm'})).status,400);
 assert.equal((await call(handler,{...request('turn'),turnId:'turn_00002',text:'a',audio,mimeType:'audio/webm'})).status,400);
 time+=1000;provider.transcribe=async()=>({text:'A misheard insult',lowConfidence:true});const before=provider.calls.filter(call=>call.kind==='teach').length;
 const unclear=await call(handler,{...request('turn'),turnId:'turn_00002',audio,mimeType:'audio/mp4'});assert.equal(unclear.repeat,true);assert.equal(unclear.reply.correction,undefined);assert.equal(provider.calls.filter(call=>call.kind==='teach').length,before,'low STT confidence never triggers moderation or correction');
 const oldDeadline=first.session.endsAt;time+=1000;assert.equal((await call(makeAISpeakingApi(db,{provider,now:()=>time}),{action:'start',language:'en',clientId})).session.endsAt,oldDeadline,'cold reconnect keeps deadline');
 time=oldDeadline-60000;const warning=await call(handler,{...request('warning'),remaining:60});assert.match(warning.reply.text,/one minute/);assert.equal((await call(handler,{...request('warning'),remaining:60})).reply,undefined);
 time=oldDeadline-10000;assert.match((await call(handler,{...request('warning'),remaining:10})).reply.text,/almost up/);
 time=oldDeadline;const ended=await call(handler,request('heartbeat'));assert.equal(ended.session.status,'ended');assert.equal(ended.session.reason,'timeout');
 assert.equal((await call(handler,{...request('turn'),turnId:'turn_00003',text:'Keep talking',endsAt:time+600000})).status,410,'the exact boundary refuses new work');
 assert.equal((await call(handler,request('activate'))).status,410,'expired session cannot reactivate');
 const stored=db.records.get('ai-speaking:learner:'+learnerId);assert.equal(stored.session.history,undefined);assert.equal(stored.session.topic,undefined);
 const next=await newSession(handler,'ar');assert.notEqual(next.session.id,sessionId);assert.equal(next.reply.text,introductions.ar);
 assert.equal((await call(handler,{...request('heartbeat')})).status,404,'old session cannot read the new session');
 await endAISpeakingForLearner(db,learnerId);assert.equal((await call(handler,{action:'config'})).session.reason,'logout');
 console.log('PASS AI session: authenticated scope, language, once-only spoken intro, audio turn/correction, STT uncertainty, duplicate fencing, immutable 600-second deadline, reconnect, warnings, logout, no ended transcript');
}

async function moderation(){
 for(const language of ['en','ar']){
  const db=memoryDb(),provider=fakeProvider();let time=1700000000000;const handler=makeAISpeakingApi(db,{provider,now:()=>time});const first=await newSession(handler,language),base={sessionId:first.session.id,clientId};
  for(const [index,text] of ['What does “you are an idiot” mean?','ما معنى «أنت غبي»؟','“sen ahmoqsan” nimani anglatadi?'].entries()){
   // These are upstream moderation fixtures, not a claim of a live model evaluation.
   provider.teach=async()=>safe({safety:{...neutral,educational:true},text:language==='ar'?'إنها عبارة غير مهذبة. لنستخدم كلمات محترمة.':'That phrase is rude. Let us use respectful language.'});time+=1000;
   const allowed=await call(handler,{action:'turn',...base,turnId:'quote_0000'+index,text});assert.equal(allowed.session.status,'active');
  }
  for(const [index,judgment] of [{abuse:true,targeted:true,educational:false,confidence:'medium',category:'insult'},{abuse:true,targeted:false,educational:false,confidence:'high',category:'insult'},{abuse:true,targeted:true,educational:true,confidence:'high',category:'insult'}].entries()){
   provider.teach=async()=>safe({safety:judgment});time+=1000;assert.equal((await call(handler,{action:'turn',...base,turnId:'unclear_000'+index,text:'ambiguous input'})).session.status,'active');
  }
  for(const abuseLanguage of ['en','ar','uz']){
   if(abuseLanguage!=='en'){time+=6000;await newSession(handler,language);base.sessionId=(await call(handler,{action:'config'})).session.id}
   const text={en:'You are an idiot',ar:'أنت غبي',uz:'sen ahmoqsan'}[abuseLanguage];provider.teach=async()=>safe({safety:{abuse:true,targeted:true,educational:false,confidence:'high',category:'insult'},text:''});time+=1000;
   const speechBefore=provider.calls.filter(call=>call.kind==='speak').length;const ended=await call(handler,{action:'turn',...base,turnId:'abuse_turn_'+abuseLanguage,text});assert.equal(ended.session.reason,'inappropriate_language');assert.equal(provider.calls.filter(call=>call.kind==='speak').length,speechBefore,'abuse is never spoken back');
   const record=db.records.get('ai-speaking:learner:'+learnerId);assert.equal(record.session.history,undefined);assert.equal(record.safetyEvents.at(-1).category,'insult');assert.ok(!JSON.stringify(record.safetyEvents).includes(text),'safety event stores no raw words');
  }
 }
 assert.match(tutorInstructions('en'),/Uzbek/);assert.match(tutorInstructions('ar'),/Modern Standard Arabic/);assert.match(tutorInstructions('en'),/quoting/);assert.match(tutorInstructions('en'),/Never infer pronunciation/);
 console.log('PASS AI safety orchestration: English/Arabic/Uzbek fixture classifications, quote exemption, uncertain/non-targeted exemption, confirmed hang-up before TTS, minimal events; live model accuracy remains untested');
}

async function inFlight(){
 const db=memoryDb(),provider=fakeProvider();let time=1700000000000;const handler=makeAISpeakingApi(db,{provider,now:()=>time});let release,entered;
 const session=await newSession(handler),base={sessionId:session.session.id,clientId};
 provider.teach=async()=>{entered?.();await new Promise(resolve=>release=resolve);return safe()};
 let waiting=new Promise(resolve=>entered=resolve);const pending=call(handler,{action:'turn',...base,turnId:'turn_pending1',text:'test'});await waiting;
 const busy=await call(makeAISpeakingApi(db,{provider,now:()=>time}),{action:'turn',...base,turnId:'turn_pending2',text:'test'});assert.equal(busy.status,409,'durable one-turn lock spans cold instances');
 await call(makeAISpeakingApi(db,{provider,now:()=>time}),{action:'cancel',...base});release();const stale=await pending;assert.equal(stale.status,409);assert.equal(stale.reply,undefined);
 time+=1000;waiting=new Promise(resolve=>entered=resolve);const final=call(handler,{action:'turn',...base,turnId:'turn_expiring',text:'test'});await waiting;time=session.session.endsAt;release();const expiry=await final;assert.equal(expiry.status,410);assert.equal(expiry.reply,undefined);assert.equal(expiry.session.reason,'timeout');
 const rateDb=memoryDb();let rateTime=1700000000000;const rateHandler=makeAISpeakingApi(rateDb,{provider:fakeProvider(),now:()=>rateTime});for(let i=0;i<8;i++){const s=await newSession(rateHandler);await call(rateHandler,{action:'end',sessionId:s.session.id,clientId});rateTime+=6000}assert.equal((await call(rateHandler,{action:'start',language:'en',clientId})).status,429);
 console.log('PASS AI in-flight cancellation, stale-generation fencing, expiry during generation, one-turn locking, session rate limit');
}

async function coldConcurrency(){
 const records=new Map(),store={async get(key){return structuredClone(records.get(key)?.data??null)},async getWithMetadata(key){return structuredClone(records.get(key)??null)},async setJSON(key,data,options){await Promise.resolve();const prior=records.get(key);if(options.onlyIfNew?Boolean(prior):prior?.etag!==options.onlyIfMatch)return {modified:false};records.set(key,{data:structuredClone(data),etag:String(Number(prior?.etag||0)+1)});return {modified:true}}};
 const provider=fakeProvider(),cold=()=>makeAISpeakingApi(makeBlobsDb(store),{provider});
 const races=await Promise.all([clientId,otherClient].map(clientId=>call(cold(),{action:'start',language:'en',clientId})));assert.deepEqual(races.map(result=>result.status).sort(),[200,409]);const winner=races.find(result=>result.status===200).session;
 const first=await Promise.all([0,1].map(()=>call(cold(),{action:'activate',sessionId:winner.id,clientId:winner.clientId})));assert.equal(first.filter(result=>result.reply).length,1);assert.equal(provider.calls.filter(call=>call.kind==='speak').length,1,'CAS retries do not duplicate external effects');
 console.log('PASS AI cold Netlify CAS concurrency: one owner, once-only intro, no provider effects inside retried database mutations');
}

async function providerContract(){
 const requests=[],options=speakingAIOptions({OPENAI_API_KEY:'server-secret'}),fetcher=async(url,init)=>{
  requests.push({url,init});if(url.endsWith('/transcriptions'))return Response.json({text:'Hello',logprobs:[{logprob:-.1,token:'Hello'}]});
  if(url.endsWith('/responses'))return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(safe())}]}]});return new Response(new Uint8Array([1,2,3]),{headers:{'Content-Type':'audio/mpeg'}});
 };
 const provider=makeSpeakingProvider(options,fetcher);const stt=await provider.transcribe({audio,mimeType:'audio/webm;codecs=opus',language:'ar'});assert.equal(stt.lowConfidence,false);assert.equal(requests[0].init.body.get('language'),'ar');assert.equal(requests[0].init.body.get('include[]'),'logprobs');assert.equal(requests[0].init.body.get('file').name,'student.webm');
 await provider.teach({text:'student input',language:'ar'});const payload=JSON.parse(requests[1].init.body);assert.equal(payload.store,false);assert.equal(payload.text.format.strict,true);assert.equal(payload.model,'gpt-4.1-mini');assert.match(payload.instructions,/Modern Standard Arabic/);
 const spoken=await provider.speak({text:'مرحبًا',language:'ar'});assert.equal(spoken.mimeType,'audio/mpeg');assert.equal(JSON.parse(requests[2].init.body).voice,'coral');assert.equal(requests[2].init.headers.Authorization,'Bearer server-secret');
 assert.equal((await makeSpeakingProvider(options,async()=>Response.json({text:'unclear'})).transcribe({audio,mimeType:'audio/mp4',language:'en'})).lowConfidence,true);
 await assert.rejects(()=>makeSpeakingProvider({},fetcher).speak({text:'test',language:'en'}),error=>error.status===503);
 const bad=makeSpeakingProvider(options,async()=>Response.json({output:[{content:[{type:'output_text',text:'{}'}]}]}));await assert.rejects(()=>bad.teach({text:'hi',language:'en'}),error=>error.status===502);
 console.log('PASS OpenAI REST contract fixtures: multipart selected-language STT/logprobs, strict structured tutor/moderation, non-retained Responses, Arabic TTS/voice, missing-key and invalid-output failures');
}

async function authenticatedRoute(){
 const db=memoryDb(),provider=fakeProvider(),tokenOne=crypto.randomUUID(),tokenTwo=crypto.randomUUID();
 const handler=makeAuthenticatedApi(db,{speakingOptions:{provider,key:'private-api-key'}});
 async function routed(body,token=tokenOne,path='interactive/ai-speaking'){
  const response=await handler(new Request('https://panda.test/api/'+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)}));return {status:response.status,...await response.json()};
 }
 const first=await routed({action:'start',language:'en',clientId,learnerId:tokenTwo});assert.equal(first.status,200);const sessionId=first.session.id;
 assert.equal((await routed({action:'heartbeat',sessionId,clientId},tokenTwo)).status,404,'the auth router supplies identity, ignoring body identity');
 assert.equal((await routed({action:'config'},'forged')).status,401);
 const config=await routed({action:'config'});assert.ok(!JSON.stringify(config).includes('private-api-key'));assert.ok(!JSON.stringify(config).includes('You are Panda'));
 await routed({},tokenOne,'auth/logout');assert.equal((await routed({action:'config'})).session.reason,'logout');
 console.log('PASS existing authenticated API integration: ignored forged body identity, rejected invalid auth, cross-student isolation, no secret/prompt exposure, existing logout revokes speaking');
}

async function requestAbort(){
 const db=memoryDb(),provider=fakeProvider();let time=1700000000000;const handler=makeAISpeakingApi(db,{provider,now:()=>time}),session=await newSession(handler);let reached,upstreamSignal;
 const entered=new Promise(resolve=>reached=resolve);provider.teach=async({signal})=>{upstreamSignal=signal;reached();return new Promise((resolve,reject)=>{signal.addEventListener('abort',()=>reject(new DOMException('Client disconnected','AbortError')),{once:true})})};
 const controller=new AbortController(),request=new Request('https://panda.test/api/interactive/ai-speaking',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'turn',sessionId:session.session.id,clientId,turnId:'disconnect_turn',text:'pending student question'})});
 const pending=handler(request,{learnerId});await entered;controller.abort();const aborted=await pending,result=await aborted.json();assert.equal(upstreamSignal.aborted,true,'a disconnected HTTP caller aborts the current provider request');assert.ok(aborted.status>=400);assert.equal(result.reply,undefined);assert.equal(db.records.get('ai-speaking:learner:'+learnerId).session.operation,undefined,'aborted work releases its durable operation');assert.equal(provider.calls.filter(call=>call.kind==='speak').length,1,'an aborted student turn never reaches speech synthesis');
 time+=1000;provider.teach=async({signal})=>{upstreamSignal=signal;return safe()};const completedController=new AbortController();const completed=await handler(new Request('https://panda.test/api/interactive/ai-speaking',{method:'POST',signal:completedController.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'turn',sessionId:session.session.id,clientId,turnId:'complete_turn',text:'new question'})}),{learnerId});assert.equal(completed.status,200);completedController.abort();assert.equal(upstreamSignal.aborted,false,'completed request removes the disconnect listener');
 console.log('PASS AI request disconnect regression: upstream abort, no late speech, operation release and completed listener cleanup');
}
await lifecycle();await moderation();await inFlight();await coldConcurrency();await providerContract();await authenticatedRoute();await requestAbort();
