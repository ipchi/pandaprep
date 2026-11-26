import {createIdentity} from '../src/identity.mjs';
import {makeSpeakingProvider,introductions,notices} from './ai-speaking-provider.mjs';

export {speakingAIOptions} from './ai-speaking-provider.mjs';
export const AI_SPEAKING_DURATION=600000;
const controllers=new Map(),keyFor=id=>'ai-speaking:learner:'+id;
const fail=(message,status=400,code)=>{throw Object.assign(new Error(message),{status,code})};
const clean=(value,max=2500)=>typeof value==='string'?value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim().slice(0,max):'';
const validClient=value=>typeof value==='string'&&/^[a-zA-Z0-9_-]{16,100}$/.test(value);
const publicSession=s=>s?{id:s.id,language:s.language,status:s.status,startedAt:s.startedAt,endsAt:s.endsAt,reason:s.reason||null,clientId:s.clientId,ownerClientId:s.clientId}:null;
const stop=(s,reason,time)=>{
 if(!s||s.status==='ended')return;
 s.status='ended';s.reason=reason;s.endedAt=time;s.generation=(s.generation||0)+1;
 // Retain no audio or conversation after hang-up. Safety records contain no transcript.
 delete s.history;delete s.topic;delete s.operation;delete s.seen;delete s.lastTurnAt;
};
const expire=(record,time)=>{
 if(record?.session?.status==='active'&&record.session.endsAt<=time)stop(record.session,'timeout',time);
 if(record?.session?.status==='pending'&&record.session.createdAt+300000<=time)stop(record.session,'not_started',time);
 return record;
};
function abortLearner(learnerId){for(const [key,entry] of controllers){if(entry.learnerId===learnerId){entry.controller.abort();controllers.delete(key)}}}
export async function endAISpeakingForLearner(db,learnerId,reason='logout'){
 abortLearner(learnerId);await db.change(keyFor(learnerId),record=>{if(record)stop(record.session,reason,Date.now());return record});
}

/** Auth is supplied by the existing authentication router, never derived from request body. */
export function makeAISpeakingApi(db,{now=Date.now,provider:injectedProvider,fetcher=fetch,...options}={}){
 const provider=injectedProvider||makeSpeakingProvider(options,fetcher),configured=Boolean(options.geminiKey||options.key||injectedProvider),providerName=options.geminiKey?'gemini':options.key?'openai':injectedProvider?'injected':'none';
 const missing=configured?[]:['GEMINI_API_KEY'];
 return async (request,context={})=>{
  let learnerId,body={},currentSession=null;
  const respond=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  try{
   learnerId=context.learnerId;if(typeof learnerId!=='string'||!learnerId)fail('Avval profilingizga kiring.',401,'unauthorized');
   if(request.method!=='POST')fail('POST kerak.',405);
   const raw=await request.text();if(raw.length>1050000)fail('Audio yozuv juda katta. Qisqaroq gapiring.',413,'audio_too_large');
   try{body=JSON.parse(raw)}catch{fail('So‘rov JSON formati noto‘g‘ri.')}
   if(!body||typeof body!=='object'||Array.isArray(body))fail('So‘rov noto‘g‘ri.');
   const action=body.action,key=keyFor(learnerId);
   const mutate=async fn=>{
    const record=await db.change(key,value=>{
     value=expire(value||{session:null,starts:[],safetyEvents:[]},now());
     return fn(value)||value;
    });currentSession=record?.session||null;return record;
   };
   const owned=(record,{allowEnded=false}={})=>{
    const s=record.session;
    if(!s||s.id!==body.sessionId)fail('Suhbat topilmadi.',404,'session_not_found');
    if(!validClient(body.clientId)||s.clientId!==body.clientId)fail('Bu suhbat boshqa oynada ochilgan.',409,'SESSION_OWNED');
    if(!allowEnded&&s.status==='ended')fail('Suhbat tugagan. Yangi suhbatni aniq boshlang.',410,s.reason==='timeout'?'session_expired':'session_ended');
    return s;
   };
   if(action==='config'){
    const record=await mutate(record=>record);
    return respond({configured,missing,provider:providerName,session:publicSession(record.session),serverNow:now(),architecture:'server-stt-tutor-tts',maxDurationSeconds:600});
   }
   if(!['start','activate','turn','heartbeat','warning','cancel','end','preview'].includes(action))fail('AI Speaking amali topilmadi.',404);
   if(action==='preview'){
    if(!['en','ar'].includes(body.language))fail('English yoki Arabic tilini tanlang.');
    if(!configured)fail('AI Speaking ishlashi uchun serverda GEMINI_API_KEY ni kiriting.',503,'missing_configuration');
    const audio=await provider.speak({text:introductions[body.language],language:body.language,signal:request.signal});
    return respond({serverNow:now(),reply:{text:introductions[body.language],...audio}});
   }
   if(!validClient(body.clientId))fail('Suhbat oynasi kaliti noto‘g‘ri.');
   if(['start','activate','turn','warning'].includes(action)&&!configured)fail('AI Speaking ishlashi uchun serverda GEMINI_API_KEY ni kiriting.',503,'missing_configuration');
   if(action==='start'){
    if(!['en','ar'].includes(body.language))fail('English yoki Arabic tilini tanlang.');
    const id=createIdentity();
    const record=await mutate(record=>{
     if(record.session&&record.session.status!=='ended'){
      if(record.session.clientId!==body.clientId)fail('Faol suhbat boshqa oynada ochilgan.',409,'SESSION_OWNED');
      if(record.session.language!==body.language)fail('Tilni almashtirishdan oldin joriy suhbatni tugating.',409,'language_conflict');
      return record;
     }
     const time=now();record.starts=(record.starts||[]).filter(at=>at>time-3600000);
     if(record.starts.length>=8||(record.starts.length&&time-record.starts.at(-1)<5000))fail('Yangi suhbatlar juda tez ochilmoqda. Biroz kuting.',429,'rate_limit');
     record.starts.push(time);record.session={id,language:body.language,clientId:body.clientId,status:'pending',createdAt:time,startedAt:null,endsAt:null,generation:0,introduced:false,warnings:[],history:[],seen:[],turnCount:0};
     return record;
    });
    return respond({session:publicSession(record.session),serverNow:now()});
   }
   if(action==='heartbeat'){
    const record=await mutate(record=>{owned(record,{allowEnded:true});return record});
    if(record.session.status==='ended')abortLearner(learnerId);
    return respond({session:publicSession(record.session),serverNow:now()});
   }
   if(action==='end'){
    const record=await mutate(record=>{const s=owned(record,{allowEnded:true});stop(s,['navigation','logout','device_error','network_error'].includes(body.reason)?body.reason:'hangup',now());return record});
    abortLearner(learnerId);return respond({session:publicSession(record.session),serverNow:now()});
   }
   if(action==='cancel'){
    const record=await mutate(record=>{const s=owned(record);s.generation++;delete s.operation;return record});
    abortLearner(learnerId);return respond({session:publicSession(record.session),serverNow:now()});
   }
   // Claim a durable operation before any network effect. CAS callbacks may be retried.
   const operationId=createIdentity();let duplicate=false,skip=false;
   if(action==='turn'){
    if(typeof body.turnId!=='string'||!/^[a-zA-Z0-9_-]{8,100}$/.test(body.turnId))fail('Xabar kaliti noto‘g‘ri.');
    const text=clean(body.text);if(body.text!==undefined&&(!text||body.text.length>2500))fail('Matn 1–2500 belgidan iborat bo‘lsin.');
    if(Boolean(text)===Boolean(body.audio))fail('Matn yoki yakunlangan audio yuboring.');
    if(body.audio&&(typeof body.audio!=='string'||body.audio.length>950000||body.audio.length<24||body.audio.length%4!==0||!/^([A-Za-z0-9+/]{4})*([A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(body.audio)||typeof body.mimeType!=='string'||!/^audio\/(webm|mp4|mpeg|ogg|wav|x-wav|aac|x-m4a)(;codecs=[\w., -]+)?$/i.test(body.mimeType)))fail('Audio yozuv formati yoki hajmi noto‘g‘ri.');
   }
   const record=await mutate(record=>{
    duplicate=false;skip=false;const s=owned(record),time=now();
    if(action==='activate'){
     if(s.status==='pending'){s.status='active';s.startedAt=time;s.endsAt=time+AI_SPEAKING_DURATION;}
     if(s.introduced){skip=true;return record}
    }else if(s.status!=='active')fail('Mikrofonni yoqib suhbatni boshlang.',409,'not_active');
    if(action==='warning'){
     const remaining=body.remaining;if(![60,10].includes(remaining))fail('Vaqt bildirishnomasi noto‘g‘ri.');
     const left=s.endsAt-time;if(left>remaining*1000+1500)fail('Bildirishnoma vaqti hali kelmadi.',409);
     if(s.warnings.includes(remaining)){skip=true;return record}
     // Do not queue stale notifications behind a student turn.
     if(s.operation&&s.operation.until>time)fail('Panda oldingi xabarni yakunlayapti.',409,'turn_in_progress');
    }
    if(action==='turn'&&s.seen.includes(body.turnId)){duplicate=true;return record}
    if(s.operation&&s.operation.until>time)fail('Panda oldingi xabarni yakunlayapti.',409,'turn_in_progress');
    if(action==='turn'){
     if(s.turnCount>=180)fail('Suhbat xabarlari chegarasiga yetildi.',429,'turn_limit');
     if(s.lastTurnAt&&time-s.lastTurnAt<600)fail('Xabarlar juda tez yuborilmoqda.',429,'rate_limit');
     s.lastTurnAt=time;s.turnCount++;
    }
    s.generation++;s.operation={id:operationId,generation:s.generation,kind:action,until:Math.min(s.endsAt,time+45000)};
    return record;
   });
   if(duplicate||skip)return respond({session:publicSession(record.session),serverNow:now(),...(duplicate?{duplicate:true}:{})});
   const captured=record.session,operation=captured.operation,controller=new AbortController();
   const disconnect=()=>controller.abort();request.signal.addEventListener('abort',disconnect,{once:true});if(request.signal.aborted)controller.abort();
   const controllerKey=learnerId+':'+operationId;controllers.set(controllerKey,{learnerId,controller});
   const deadline=setTimeout(()=>controller.abort(),Math.max(1,Math.min(44000,captured.endsAt-now())));
   let checking=false;
   const checkpoint=async()=>{
    const state=expire(await db.get(key),now()),s=state?.session;currentSession=s||null;
    if(controller.signal.aborted||!s||s.id!==captured.id||s.status!=='active'||s.endsAt<=now()||s.operation?.id!==operationId||s.operation.generation!==operation.generation){
     controller.abort();fail(s?.reason==='timeout'?'Suhbatning 10 daqiqasi tugadi.':'Xabar bekor qilindi.',s?.reason==='timeout'?410:409,s?.reason==='timeout'?'session_expired':'turn_cancelled');
    }
   };
   // A cancel on a different server instance revokes the durable generation as well.
   const monitor=setInterval(async()=>{if(checking)return;checking=true;try{await checkpoint()}catch{controller.abort()}finally{checking=false}},750);
   let transcript='',reply,repeat=false;
   try{
    await checkpoint();
    if(action==='activate')reply={text:introductions[captured.language]};
    else if(action==='warning')reply={text:notices[captured.language][body.remaining]};
    else{
     let lowConfidence=false;
     if(body.audio){const result=await provider.transcribe({audio:body.audio,mimeType:body.mimeType,language:captured.language,signal:controller.signal});transcript=clean(result.text);lowConfidence=result.lowConfidence!==false;await checkpoint()}
     else transcript=clean(body.text);
     if(!transcript||lowConfidence){repeat=true;reply={text:notices[captured.language].repeat}}
     else{
      const result=await provider.teach({text:transcript,language:captured.language,history:captured.history||[],topic:captured.topic||'',signal:controller.signal});await checkpoint();
      const safety=result.safety;
      if(safety?.abuse===true&&safety.targeted===true&&safety.educational===false&&safety.confidence==='high'&&safety.category!=='none'){
       await mutate(record=>{const s=owned(record);if(s.operation?.id!==operationId)fail('Xabar bekor qilindi.',409,'turn_cancelled');record.safetyEvents=[...(record.safetyEvents||[]).filter(event=>event.at>now()-86400000),{at:now(),category:safety.category,language:s.language}].slice(-10);stop(s,'inappropriate_language',now());return record});
       abortLearner(learnerId);return respond({session:publicSession(currentSession),serverNow:now(),blocked:true,notice:'This conversation has ended because inappropriate language was detected. Please use respectful language when speaking with Panda.'});
      }
      repeat=Boolean(result.repeat);reply={text:clean(result.text,1600)||notices[captured.language].repeat,...(result.correction&&!repeat?{correction:result.correction}:{})};
      captured.topic=clean(result.topic,160);
     }
    }
    await checkpoint();const audio=await provider.speak({text:reply.text,language:captured.language,signal:controller.signal});await checkpoint();reply={...reply,...audio};
    await mutate(record=>{
     const s=owned(record);if(s.operation?.id!==operationId||s.generation!==operation.generation)fail('Xabar bekor qilindi.',409,'turn_cancelled');
     if(action==='activate'){s.introduced=true;s.history=[{role:'assistant',text:reply.text}];}
     if(action==='warning')s.warnings.push(body.remaining);
     if(action==='turn'){s.seen=[...s.seen,body.turnId].slice(-180);s.topic=captured.topic||s.topic||'';if(!repeat)s.history=[...(s.history||[]),{role:'student',text:transcript},{role:'assistant',text:reply.text,...(reply.correction?{correction:reply.correction}:{})}].slice(-16);}
     delete s.operation;return record;
    });
    return respond({session:publicSession(currentSession),serverNow:now(),reply,...(transcript?{transcript}:{}),...(repeat?{repeat:true}:{})});
   }finally{
    clearTimeout(deadline);clearInterval(monitor);request.signal.removeEventListener('abort',disconnect);controllers.delete(controllerKey);
    await mutate(record=>{const s=record.session;if(s?.id===captured.id&&s.operation?.id===operationId)delete s.operation;return record});
   }
  }catch(error){
   if(learnerId){const record=await db.change(keyFor(learnerId),record=>expire(record,now())).catch(()=>null);currentSession=record?.session||currentSession;}
   const expired=currentSession?.status==='ended'&&currentSession.reason==='timeout';
   return respond({error:expired?'Suhbatning 10 daqiqasi tugadi.':error.status?error.message:error.name==='AbortError'?'AI javobi uzildi. Qayta urinib ko‘ring.':'AI Speaking xizmatida xato. Qayta urinib ko‘ring.',...(error.code?{code:error.code}:expired?{code:'session_expired'}:{}),...(currentSession?{session:publicSession(currentSession)}:{}),...(missing.length?{missing}:{}),serverNow:now()},expired?410:error.status|| (error.name==='AbortError'?504:500));
  }
 };
}
