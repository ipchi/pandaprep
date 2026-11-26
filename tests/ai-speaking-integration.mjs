import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {makeAuthenticatedApi} from '../server/auth.mjs';
import {memoryDb,call} from './auth.mjs';

// Provider responses are test fixtures: these tests verify real auth, storage,
// transport boundaries, and cleanup; they do not claim to evaluate a live AI.
const db=memoryDb();let clock=Date.now(),pendingStarted,pendingSignal;
const waiting=new Promise(resolve=>pendingStarted=resolve);
const provider={
 async transcribe({language}){return {text:language==='ar'?'أريد تعلم اللغة العربية':'Teach me the present perfect.',lowConfidence:false}},
 async teach({text,language,history,signal}){
  assert.ok(history.every(message=>typeof message.text==='string'));
  if(text==='Hold this request.'){
   pendingSignal=signal;pendingStarted();
   return await new Promise((resolve,reject)=>{
    const abort=()=>reject(new DOMException('Cancelled','AbortError'));
    if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true});
   });
  }
  return {text:language==='ar'?'هيا نكتب مثالًا جديدًا.':'Let us try an example.',topic:language==='ar'?'Arabic practice':'Present perfect',repeat:false,correction:null,safety:{abuse:false,targeted:false,educational:true,confidence:'high',category:'none'}};
 },
 async speak({text,language}){return {audio:Buffer.from(language+':'+text).toString('base64'),mimeType:'audio/mpeg'}}
};
const options={now:()=>clock,speakingOptions:{provider}},handler=makeAuthenticatedApi(db,options);
const route='interactive/ai-speaking';
async function student(username){
 const guest=crypto.randomUUID();
 const created=await call(handler,guest,'auth/password/set',{username,newPassword:'Learning123',confirmPassword:'Learning123'});
 assert.equal(created.status,200,'Existing password-account flow creates an authenticated student');
 assert.match(created.body.token,/^pp_[a-f0-9]{64}$/);
 return {guest,token:created.body.token,learnerId:created.body.profileId,clientId:crypto.randomUUID()};
}
const one=await student('speaking_one'),two=await student('speaking_two');
assert.notEqual(one.learnerId,two.learnerId);
const firstCall=(body)=>call(handler,one.token,route,{clientId:one.clientId,...body});
const secondCall=(body)=>call(handler,two.token,route,{clientId:two.clientId,...body});
assert.equal((await call(handler,'',route,{action:'config'})).status,401,'Speaking endpoint requires the app identity');
assert.equal((await call(handler,one.guest,route,{action:'config'})).status,401,'Registered guest key cannot bypass account login');
assert.equal((await firstCall({action:'config'})).body.configured,true);
const first=await firstCall({action:'start',language:'en'}),second=await secondCall({action:'start',language:'ar'});
assert.equal(first.status,200);assert.equal(second.status,200);
assert.notEqual(first.body.session.id,second.body.session.id);
const firstId=first.body.session.id,secondId=second.body.session.id;
assert.equal((await firstCall({action:'activate',sessionId:firstId})).body.session.language,'en');
assert.equal((await secondCall({action:'activate',sessionId:secondId})).body.session.language,'ar');
const attempt=await call(handler,two.token,route,{action:'heartbeat',sessionId:firstId,clientId:one.clientId,learnerId:one.learnerId});
assert.equal(attempt.status,404,'A second authenticated student cannot read the first session');
assert.notEqual(attempt.body.session?.id,firstId,'Error response does not expose the other student session');
assert.equal((await firstCall({action:'heartbeat',sessionId:secondId,learnerId:two.learnerId})).status,404,'Body learnerId never controls authorization');
const wrongTab=await call(handler,one.token,route,{action:'heartbeat',sessionId:firstId,clientId:crypto.randomUUID()});
assert.equal(wrongTab.status,409,'A different tab cannot take ownership of an existing call');
const cold=makeAuthenticatedApi(db,options);
const restored=await call(cold,one.token,route,{action:'config'});
assert.equal(restored.body.session.id,firstId,'A fresh API wrapper returns the durable original session');
assert.equal(restored.body.session.endsAt,first.body.serverNow+600000,'Refresh cannot silently extend the deadline');
const audioTurn=await secondCall({action:'turn',sessionId:secondId,turnId:crypto.randomUUID(),audio:Buffer.alloc(48,7).toString('base64'),mimeType:'audio/webm;codecs=opus'});
assert.equal(audioTurn.status,200);assert.equal(audioTurn.body.transcript,'أريد تعلم اللغة العربية');
assert.ok(audioTurn.body.reply.audio,'Spoken response crosses the authenticated wrapper');
assert.ok(!(await db.get('ai-speaking:learner:'+one.learnerId)).session.history.some(message=>message.text.includes('أريد')),'Conversation histories are isolated');
const pending=firstCall({action:'turn',sessionId:firstId,turnId:crypto.randomUUID(),text:'Hold this request.'});
await waiting;
assert.equal((await call(handler,one.token,'auth/logout',{})).status,200);
assert.equal(pendingSignal.aborted,true,'Authenticated logout immediately aborts the active provider request');
const cancelled=await pending;
assert.ok(cancelled.status>=400);assert.equal(cancelled.body.reply,undefined,'No obsolete answer is returned after logout');
const ended=(await db.get('ai-speaking:learner:'+one.learnerId)).session;
assert.equal(ended.status,'ended');assert.equal(ended.reason,'logout');assert.equal(ended.history,undefined,'Hang-up removes short-term transcripts');
assert.equal((await firstCall({action:'config'})).status,401,'Logged-out account credentials are revoked');
assert.equal((await secondCall({action:'heartbeat',sessionId:secondId})).body.session.status,'active','Other student call remains active');
clock=(await db.get('ai-speaking:learner:'+two.learnerId)).session.endsAt;
const expired=await call(makeAuthenticatedApi(db,options),two.token,route,{action:'heartbeat',sessionId:secondId,clientId:two.clientId});
assert.equal(expired.body.session.status,'ended');assert.equal(expired.body.session.reason,'timeout');
assert.equal((await secondCall({action:'activate',sessionId:secondId})).status,410,'Re-activation cannot revive expired credentials');
const explicitNew=await secondCall({action:'start',language:'ar'});
assert.equal(explicitNew.status,200);assert.notEqual(explicitNew.body.session.id,secondId,'An explicit new call has new credentials');

// Exercise the production Node adapter with an isolated database directory.
const directory=await mkdtemp(join(tmpdir(),'pandaprep-speaking-integration-'));
const previous=process.env.PANDAPREP_DATA_DIR;process.env.PANDAPREP_DATA_DIR=directory;
function responseMock(){
 const res=new EventEmitter();res.statusCode=200;res.headers={};res.writableEnded=false;
 res.setHeader=(key,value)=>res.headers[key.toLowerCase()]=String(value);
 res.writeHead=(status,headers)=>{res.statusCode=status;for(const [key,value] of Object.entries(headers||{}))res.setHeader(key,value)};
 res.end=data=>{res.body=data;res.writableEnded=true};
 return res;
}
try{
 const {middleware}=await import('../server/local.mjs');
 const {assetResponse}=await import('../server/serve.mjs');
 async function local(path,body){
  const raw=Buffer.from(body),res=responseMock();let next=false;
  const req={url:path,method:'POST',headers:{host:'localhost:5173',authorization:'Bearer '+crypto.randomUUID(),'content-type':'application/json'},socket:{},async *[Symbol.asyncIterator](){yield raw.subarray(0,100);yield raw.subarray(100)}};
  await middleware(req,res,()=>next=true);assert.equal(next,false);return res;
 }
 const normalLimit=await local('/api/profile',JSON.stringify({padding:'a'.repeat(40000)}));
 assert.equal(normalLimit.statusCode,413,'Ordinary app endpoints retain the 40 KB body limit');
 const accepted=await local('/api/interactive/ai-speaking?transport=voice',JSON.stringify({action:'config',padding:'a'.repeat(60000)}));
 assert.equal(accepted.statusCode,200,'Voice route accepts a legitimate larger JSON request');
 const voiceLimit=await local('/api/interactive/ai-speaking',JSON.stringify({action:'turn',padding:'a'.repeat(1600000)}));
 assert.equal(voiceLimit.statusCode,413,'Local adapter rejects oversized voice requests before parsing');
 assert.match(voiceLimit.headers['content-type'],/application\/json/);
 const multiByteLimit=await local('/api/interactive/ai-speaking',JSON.stringify({padding:'ع'.repeat(810000)}));
 assert.equal(multiByteLimit.statusCode,413,'Request limit counts UTF-8 bytes');
 const video=await readFile(new URL('../public/tutor/panda-teacher.mp4',import.meta.url));
 const asset=(method,range)=>{const res=responseMock();assetResponse({method,headers:range?{range}:{}},res,video,'.mp4');return res};
 const full=asset('GET');assert.equal(full.statusCode,200);assert.equal(full.headers['content-type'],'video/mp4');assert.equal(full.headers['accept-ranges'],'bytes');assert.equal(Number(full.headers['content-length']),video.length);
 const ranged=asset('GET','bytes=0-15');assert.equal(ranged.statusCode,206);assert.equal(ranged.headers['content-range'],`bytes 0-15/${video.length}`);assert.deepEqual(ranged.body,video.subarray(0,16));
 const suffix=asset('GET','bytes=-8');assert.equal(suffix.statusCode,206);assert.deepEqual(suffix.body,video.subarray(-8));
 const head=asset('HEAD','bytes=16-31');assert.equal(head.statusCode,206);assert.equal(head.body,undefined);assert.equal(head.headers['content-length'],'16');
 const invalid=asset('GET',`bytes=${video.length}-`);assert.equal(invalid.statusCode,416);assert.equal(invalid.headers['content-range'],`bytes */${video.length}`);
 assert.equal(asset('GET','bytes=0-1,4-5').statusCode,416,'Unsupported multiple ranges fail clearly');
 assert.equal(asset('GET','bytes=-0').statusCode,416);
}finally{
 if(previous===undefined)delete process.env.PANDAPREP_DATA_DIR;else process.env.PANDAPREP_DATA_DIR=previous;
 await rm(directory,{recursive:true,force:true});
}
console.log('PASS AI Speaking integration: authenticated accounts, two-student isolation, tab ownership, durable expiry, logout cancellation, local request limits and actual MP4 HTTP ranges (injected provider, no live AI call)');
