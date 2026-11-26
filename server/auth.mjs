import {createRemoteJWKSet,jwtVerify} from 'jose';
import {makeApi,freshProfile} from './core.mjs';
import {makePracticeApi} from './interactive-api.mjs';
import {createIdentity} from '../src/identity.mjs';
import {publicTutorValue} from '../src/tutor-engine.mjs';
import {applyNameAnimal,profileAnimal} from '../src/profile-animal.mjs';
import {resolveRankingRemovals,visibleRankings} from './ranking-policy.mjs';
import {makePasswordSecurity} from './password-security.mjs';
import {makePremiumApi} from './premium.mjs';
import {makeHippoApi} from './hippo.mjs';
import {makeAISpeakingApi,endAISpeakingForLearner} from './ai-speaking.mjs';
import {makeSpeakingProvider} from './ai-speaking-provider.mjs';
import {handleStudyGroups} from './study-groups.mjs';
import {onlinePresence,updatePresence} from './presence.mjs';
import {explainBookExercise} from './book-explanation.mjs';
import bookExercises from '../src/book-exercises.json' with {type:'json'};
import {translateBookText} from './book-translation.mjs';
import {explainBookText} from './book-text-explanation.mjs';
import {handlePandaAI} from './panda-ai-api.mjs';
import {makeShadowApi} from './shadow.mjs';
import {handleEnglishStudio} from './english-studio.mjs';
import {handleWriting} from './ielts-writing.mjs';
import gameFlags from '../src/game-flags.json' with {type:'json'};
import {makeContentProtection,contentRequestToken} from './content-protection.mjs';
import {handleSolutions} from './solutions.mjs';

const googleKeys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const guestPattern=/^[a-f0-9-]{36}$/,sessionPattern=/^pp_[a-f0-9]{64}$/;
const error=(message,status=401)=>{throw Object.assign(new Error(message),{status})};
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('');
const reply=value=>Response.json(publicTutorValue(value),{headers:{'Cache-Control':'no-store'}});
export function makeAuthenticatedApi(db,{clientId='',keys=googleKeys,now=Date.now,premiumOptions={},sendPasswordReset=null,hippoEnabled=gameFlags.hippo,aiOptions={},speakingOptions={},contentOptions={}}={}){
 const content=makeContentProtection(db,{now,...contentOptions});
 const core=makeApi(db,{resolveMembers}),interactive=makePracticeApi(db,{aiOptions}),configured=/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId);
 const hippo=makeHippoApi(db,{now});
 const speaking=makeAISpeakingApi(db,{now,...speakingOptions});
 const shadow=makeShadowApi({speakingOptions});
 const groupTranscriber=(speakingOptions.key||speakingOptions.geminiKey)?makeSpeakingProvider(speakingOptions):null;
 const security=makePasswordSecurity(db,{now,sendReset:sendPasswordReset,verifyReauthentication:async(credential,{nonce,learnerId})=>{
  if(!configured)return false;
  try{const {payload}=await jwtVerify(credential,keys,{audience:clientId,issuer:['https://accounts.google.com','accounts.google.com'],algorithms:['RS256'],requiredClaims:['sub','exp','iat','nonce'],currentDate:new Date(now()),clockTolerance:5});const account=await db.get('identity:'+learnerId);return payload.sub===account?.sub&&payload.nonce===nonce&&payload.email_verified===true&&typeof payload.iat==='number'&&payload.iat>=Math.floor(now()/1000)-300&&payload.iat<=Math.floor(now()/1000)+5}catch{return false}
 }});
 const premium=makePremiumApi(db,{now,telegramUsername:'muhammmadali_001',...premiumOptions});
 async function rankingEntry(learnerId){
  const profile=await db.get('learner:'+learnerId);if(!profile)return null;
  const attempts=profile.attempts||[];
  return {id:await hash(learnerId),name:profile.name,animal:profileAnimal(profile.name,profile.animal),cosmetic:profile.cosmetic,...(profile.profileImage?{profileImage:profile.profileImage}:{}),...(profile.nameBadge?{nameBadge:profile.nameBadge}:{}),xp:profile.xp,correct:attempts.filter(a=>a.correct).length,total:attempts.length};
 }
 async function publishRanking(learnerId){
  await db.change('directory:learner:'+await hash(learnerId),()=>learnerId);
  // Read the current profile again on storage retries so an older request cannot restore stale XP.
  await db.change('leaderboard:global',async value=>{
   const entry=await rankingEntry(learnerId);if(!entry)return value;
   const removals=await db.get('leaderboard:exclusions');
   return Object.fromEntries(visibleRankings(Object.values({...value,[entry.id]:entry}),removals).map(entry=>[entry.id,entry]));
  });
 }
 async function cleanupZeroXpRankings(){
  const key='leaderboard:cleanup:v1',nowValue=now(),interval=5*24*60*60*1000;
  const due=await db.change(key,previous=>previous?.at&&nowValue-previous.at<interval?previous:{at:nowValue,removed:0});
  if(due?.at!==nowValue)return;
  // Zero-XP learners remain visible so a new user can be found in the ranking.
  await db.change('leaderboard:global',value=>value||{});
  const remaining=await db.get('leaderboard:global');
  await db.change(key,previous=>({...previous,remaining:Object.keys(remaining||{}).length,completedAt:now()}));
 }
 async function backfillRankings(){
  const migration='leaderboard:guests:v1';
  if(!db.keys||((await db.get(migration))?.complete&&(await db.get('directory:migration:v1'))?.complete))return;
  const learnerIds=(await db.keys('learner:')).map(key=>key.slice('learner:'.length)).filter(id=>guestPattern.test(id));
  for(const learnerId of learnerIds)await db.change('directory:learner:'+await hash(learnerId),()=>learnerId);
  await db.change('directory:migration:v1',()=>({complete:true}));
  await db.change('leaderboard:global',async value=>{
   const entries=await Promise.all(learnerIds.map(rankingEntry));
   const removals=await db.get('leaderboard:exclusions');
   return Object.fromEntries(visibleRankings(Object.values({...value,...Object.fromEntries(entries.filter(Boolean).map(entry=>[entry.id,entry]))}),removals).map(entry=>[entry.id,entry]));
  });
  await db.change(migration,()=>({complete:true}));
 }
 async function rankedEntries(learnerId){
  await db.change('learner:'+learnerId,p=>applyNameAnimal(p||freshProfile()));
  await cleanupZeroXpRankings();
  await backfillRankings();await publishRanking(learnerId);
  const removals=await db.change('leaderboard:exclusions',async previous=>resolveRankingRemovals(previous,Object.values(await db.get('leaderboard:global')||{})));
  const me=await hash(learnerId),entries=visibleRankings(Object.values(await db.get('leaderboard:global')||{}),removals).sort((a,b)=>b.xp-a.xp||b.correct-a.correct||a.id.localeCompare(b.id));
  return Promise.all(entries.map(async(entry,index)=>({...entry,animal:profileAnimal(entry.name,entry.animal),rank:index+1,isMe:entry.id===me,isOnline:onlinePresence(await db.get('presence:'+entry.id),now())})));
 }
 const pomodoroSessionKey=learnerId=>'pomodoro:sessions:'+learnerId;
 function pomodoroDateKey(stamp,timeZone){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(stamp));
  const values=Object.fromEntries(parts.filter(part=>part.type!=='literal').map(part=>[part.type,part.value]));
  return `${values.year}-${values.month}-${values.day}`;
 }
 function pomodoroWeek(timeZone,stamp=now()){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(stamp));
  const values=Object.fromEntries(parts.filter(part=>part.type!=='literal').map(part=>[part.type,part.value]));
  const today=Date.UTC(Number(values.year),Number(values.month)-1,Number(values.day));
  return Array.from({length:7},(_,index)=>{const date=new Date(today-(6-index)*86400000);return date.toISOString().slice(0,10)});
 }
 async function pomodoroEntry(learnerId,timeZone,week){
  const profile=await db.get('learner:'+learnerId);if(!profile)return null;
  const sessions=(await db.get(pomodoroSessionKey(learnerId))||[]).filter(session=>session&&Number.isFinite(session.completedAt)&&Number.isFinite(session.minutes));
  const days=week.map(date=>({date,minutes:sessions.filter(session=>pomodoroDateKey(session.completedAt,timeZone)===date).reduce((sum,session)=>sum+session.minutes,0)}));
  const publicId=await hash(learnerId),totalMinutes=sessions.reduce((sum,session)=>sum+session.minutes,0);
  return {id:publicId,name:profile.name||'O‘quvchi',animal:profileAnimal(profile.name,profile.animal),cosmetic:profile.cosmetic||'classic',...(profile.profileImage?{profileImage:profile.profileImage}:{}),...(profile.nameBadge?{nameBadge:profile.nameBadge}:{}),totalMinutes,totalSessions:sessions.length,weekMinutes:days.reduce((sum,day)=>sum+day.minutes,0),todayMinutes:days[6]?.minutes||0,days,isMe:false,isOnline:onlinePresence(await db.get('presence:'+publicId),now())};
 }
 async function resolveMembers(ids){
  if(!Array.isArray(ids)||ids.length>100||ids.some(id=>typeof id!=='string'||!/^\w{64}$/.test(id)))error('Ishtirokchilarni reytingdan tanlang.',400);
  const visible=visibleRankings(Object.values(await db.get('leaderboard:global')||{}),await db.get('leaderboard:exclusions'));
  const result=[];
  for(const publicId of new Set(ids)){
   if(!visible.some(entry=>entry.id===publicId))error('Tanlangan ishtirokchi reytingda topilmadi.',404);
   let learnerId=await db.get('directory:learner:'+publicId);
   // Older leaderboards predate the directory mapping; recover it from stored profiles.
   if(!learnerId&&db.keys)for(const key of await db.keys('learner:')){const candidate=key.slice(8);if(await hash(candidate)===publicId){learnerId=candidate;await db.change('directory:learner:'+publicId,()=>candidate);break}}
   const p=learnerId&&await db.get('learner:'+learnerId);if(!p)error('Ishtirokchi profili topilmadi.',404);
   result.push({id:learnerId,name:p.name,animal:profileAnimal(p.name,p.animal),role:'member',joinedAt:now()});
  }
  return result;
 }
 async function identity(token){
  if(sessionPattern.test(token)){
   const session=await db.get('session:'+await hash(token));
   if(!session||!await security.validateSession(session))error('Kirish muddati tugadi. Qayta kiring.');
   const account=await db.get('identity:'+session.learnerId),passwordAccount=await security.getAccount(session.learnerId);
   if(!account&&!passwordAccount)error('Akkauntga qayta kiring.');
   return {learnerId:session.learnerId,account:passwordAccount||(account?{name:account.name,email:account.email}:null),session};
  }
  if(!guestPattern.test(token))error('Profil kaliti topilmadi.');
  if(await db.get('identity:'+token)||await security.hasCredential(token))error('Bu profil akkauntga bog‘langan. Akkauntingizga kiring.');
  return {learnerId:token,account:null};
 }
 return async request=>{
  try{
   const url=new URL(request.url),path=url.pathname.replace(/^\/api\//,''),token=contentRequestToken(request);
   if(path==='auth/config'&&request.method==='GET')return reply({clientId:configured?clientId:null});
   if(security.isPublic(path))return await security.handle(request,null);
   const context={...await identity(token),token};
   if(path.startsWith('content/'))return await content.handle(request,context);
   await content.guard(request,context,path);
   if(path.startsWith('solutions/'))return await handleSolutions({request,db,learnerId:context.learnerId,now});
   if(path.startsWith('ielts/writing/'))return await handleWriting({request,db,learnerId:context.learnerId,options:aiOptions,now});
   if(path.startsWith('english-studio/'))return await handleEnglishStudio({request,path:path.slice('english-studio/'.length),db,learnerId:context.learnerId,speakingOptions,now});
   if(path==='book/explain'){
    if(request.method==='GET')return reply({available:!!aiOptions.key&&!!aiOptions.model});
    if(request.method!=='POST')error('POST so‘rovi kerak.',405);
    const raw=await request.text();if(raw.length>1550000)error('Rasmlar juda katta.',413);
    let body;try{body=JSON.parse(raw)}catch{error('So‘rov noto‘g‘ri.',400)}
    const question=bookExercises.questions.find(q=>q.id===body.qid),profile=await db.get('learner:'+context.learnerId);
    const attempt=[...(profile?.run?.answers||[]),...(profile?.attempts||[])].find(a=>a.qid===body.qid);
    if(!question||!attempt)error('Avval shu misolga javob berib tekshiring.',403);
    await db.change('book-explain:limit:'+context.learnerId,value=>{const active=value?.at>now()-60000,count=active?value.count+1:1;if(count>15)error('Biroz kutib qayta urining.',429);return {at:active?value.at:now(),count}});
    return reply(await explainBookExercise({question,images:body.images,answer:attempt.text??question.options[attempt.chosen]??'',options:aiOptions}));
   }
   if(path==='book/translate'&&request.method==='POST'){
    const raw=await request.text();if(raw.length>18000)error('Tarjima matni juda uzun.',413);
    let body;try{body=JSON.parse(raw)}catch{error('Tarjima so‘rovi noto‘g‘ri.',400)}
    await db.change('book-translation:limit:'+context.learnerId,value=>{const count=value?.at>now()-60000?value.count+1:1;if(count>30)error('Tarjima uchun biroz kutib, qayta urining.',429);return {at:value?.at>now()-60000?value.at:now(),count}});
    return reply(await translateBookText(body.text,{options:aiOptions}));
   }
   if(path==='book/translate-explain'&&request.method==='POST'){
    const raw=await request.text();if(raw.length>22000)error('Izoh matni juda uzun.',413);let body;try{body=JSON.parse(raw)}catch{error('Izoh so‘rovi noto‘g‘ri.',400)}
    if(typeof body?.text!=='string'||body.text.trim().length>3000)error('Avval kitobdan kichikroq matn belgilang.',400);
    return reply(await explainBookText({text:body.text,translation:body.translation,options:aiOptions}));
   }
   if(path==='panda-ai/chat')return await handlePandaAI({request,db,learnerId:context.learnerId,options:aiOptions,now});
   if(path==='shadow/chat'||path==='shadow/speak')return await shadow(request,context);
   if(path==='presence'&&request.method==='POST'){
    let body;try{body=await request.json()}catch{error('So‘rov noto‘g‘ri.',400)}
    const presence=await updatePresence(db,await hash(context.learnerId),body,now());
    return reply({isOnline:onlinePresence(presence,now())});
   }
   if(path==='groups'||path.startsWith('groups/')){
    let body={};if(request.method!=='GET'&&request.method!=='HEAD'){try{body=await request.clone().json()}catch{error('So‘rov noto‘g‘ri.',400)}}
    const profile=async()=>db.get('learner:'+context.learnerId)||freshProfile();
    const p=await profile(),admin=!!(context.account&&premiumOptions.adminIds?.includes(context.learnerId))||premiumOptions.adminPublicIds?.includes(p.publicId)||premiumOptions.adminUsernames?.includes(String(context.account?.username||p.username||'').toLowerCase());
    try{return await handleStudyGroups({path:path.split('/').filter(Boolean),request,body,token:context.learnerId,read:key=>db.get(key),mutate:(key,fn)=>db.change(key,fn),profile,directory:()=>rankedEntries(context.learnerId),resolveMembers,transcribe:groupTranscriber?.transcribe.bind(groupTranscriber),admin})}
    catch(e){return Response.json({error:e.message||'Guruh amali bajarilmadi.'},{status:e.status||500,headers:{'Cache-Control':'no-store'}})}
   }
   if(path==='interactive/ai-speaking')return await speaking(request,context);
   if(path==='hippo'||path.startsWith('hippo/')){if(!hippoEnabled)error('I HATE HIPPO vaqtincha o‘chirilgan.',503);return await hippo(request,context)}
   if(path.startsWith('auth/password/'))return await security.handle(request,context);
   if(path==='experience'||path.startsWith('experience/'))return await premium.handle(request,{...context,token});
   if(path.startsWith('auth/')){
    if(path==='auth/session'&&request.method==='GET')return reply({account:context.account,profileId:context.learnerId});
    if(request.method!=='POST')error('Bu amal uchun POST kerak.',405);
    const origin=request.headers.get('origin');
    if((origin&&origin!==url.origin)||request.headers.get('sec-fetch-site')==='cross-site')error('Kirish so‘rovi shu saytdan yuborilsin.',403);
    if(path==='auth/logout'){
     await endAISpeakingForLearner(db,context.learnerId,'logout');
     if(context.session)await db.change('session:'+await hash(token),session=>session?{...session,revoked:true}:null);
     return reply({ok:true});
    }
    if(!configured)error('Google orqali kirish hali sozlanmagan.',503);
    if(context.account)error('Avval joriy akkauntdan chiqing.',409);
    const challengeKey='challenge:'+await hash(token);
    if(path==='auth/challenge'){
     const nonce=random();await db.change(challengeKey,value=>({nonces:[...(value?.nonces||[]).filter(item=>item.expiresAt>now()&&!item.used),{nonce,expiresAt:now()+10*60*1000,used:false}].slice(-8)}));
     return reply({nonce});
    }
    if(path!=='auth/google')error('Kirish amali topilmadi.',404);
    const raw=await request.text();if(raw.length>20000)error('Kirish so‘rovi juda katta.',413);
    let body;try{body=JSON.parse(raw)}catch{error('Kirish so‘rovi noto‘g‘ri.',400)}
    if(typeof body?.credential!=='string'||typeof body?.nonce!=='string')error('Google tasdig‘i topilmadi.',400);
    let payload;
    try{({payload}=await jwtVerify(body.credential,keys,{audience:clientId,issuer:['https://accounts.google.com','accounts.google.com'],algorithms:['RS256'],requiredClaims:['sub','exp','iat','nonce'],currentDate:new Date(now()),clockTolerance:5}))}catch{error('Google tasdig‘i yaroqsiz yoki muddati tugagan. Qayta urinib ko‘ring.')}
    if(typeof payload.sub!=='string'||!/^\d{1,255}$/.test(payload.sub)||payload.email_verified!==true||typeof payload.email!=='string'||payload.nonce!==body.nonce)error('Google akkaunt tasdiqlanmadi.');
    // Consume the browser-bound nonce atomically, including on cold serverless instances.
    await db.change(challengeKey,challenge=>{
     const nonces=challenge?.nonces||(challenge?[challenge]:[]),matched=nonces.find(item=>item.nonce===payload.nonce);
     if(!matched||matched.used||matched.expiresAt<=now())error('Kirish so‘rovi eskirgan. Qayta urinib ko‘ring.');
     return {nonces:nonces.map(item=>item.nonce===payload.nonce?{...item,used:true}:item)};
    });
    const accountKey='google:'+payload.sub;
    let link=await db.change(accountKey,value=>value||{learnerId:context.learnerId});
    let account;
    // The identity record is also a lock: one guest profile cannot belong to two Google accounts.
    for(let retry=0;retry<4;retry++){
     if(!await security.claimGoogleIdentity(link.learnerId,payload.sub)){const previous=link.learnerId,replacement=createIdentity();link=await db.change(accountKey,value=>value.learnerId===previous?{learnerId:replacement}:value);continue}
     account=await db.change('identity:'+link.learnerId,value=>value&&value.sub!==payload.sub?value:{sub:payload.sub,email:payload.email,name:String(payload.name||'O‘quvchi').slice(0,120)});
     if(account.sub===payload.sub)break;
     const previous=link.learnerId,replacement=createIdentity();
     link=await db.change(accountKey,value=>value.learnerId===previous?{learnerId:replacement}:value);
    }
    if(account?.sub!==payload.sub)error('Akkaunt band. Qayta urinib ko‘ring.',409);
    const profile=await db.change('learner:'+link.learnerId,value=>{
     const p=value||freshProfile();if(!p.googleNameInitialized&&p.name==='O‘quvchi')p.name=String(payload.name||payload.given_name||p.name).trim().slice(0,24)||p.name;
     p.googleNameInitialized=true;
     return applyNameAnimal(p);
    });
    const sessionToken='pp_'+random(),expiresAt=now()+30*24*60*60*1000;
    const credentialVersion=await security.getVersion(link.learnerId);
    await db.change('session:'+await hash(sessionToken),()=>({learnerId:link.learnerId,expiresAt,revoked:false,...(credentialVersion?{credentialVersion}:{})}));
    await publishRanking(link.learnerId);
    return reply({token:sessionToken,profileId:link.learnerId,account:{name:account.name,email:account.email},profile});
   }
   if(path==='rankings'&&request.method==='GET'){
    const all=await rankedEntries(context.learnerId);
    const page=Math.max(1,Math.min(Math.ceil(all.length/50)||1,Number.parseInt(url.searchParams.get('page')||'1',10)||1));
    return reply({entries:all.slice((page-1)*50,page*50),total:all.length,page,pages:Math.ceil(all.length/50)||1,me:all.find(entry=>entry.isMe)||null});
   }
   if(path==='pomodoro/sessions'){
    if(request.method!=='POST')error('POST so‘rovi kerak.',405);
    let body;try{body=await request.json()}catch{error('Sessiya so‘rovi noto‘g‘ri.',400)}
    const id=String(body?.id||''),completedAt=Number(body?.completedAt),minutes=Number(body?.minutes);
    if(!/^[a-f0-9-]{20,80}$/i.test(id)||!Number.isInteger(completedAt)||completedAt<0||completedAt>now()+10*60*1000||!Number.isInteger(minutes)||minutes<1||minutes>60)error('Pomodoro sessiyasi ma’lumotlari noto‘g‘ri.',400);
    const taskId=typeof body?.taskId==='string'?body.taskId.slice(0,120):null;
    await db.change(pomodoroSessionKey(context.learnerId),sessions=>{const list=Array.isArray(sessions)?sessions:[];if(list.some(session=>session?.id===id))return list;return [...list,{id,completedAt,minutes,taskId}].slice(-2000)});
    return reply({ok:true,sessionId:id});
   }
   if(path==='pomodoro/leaderboard'&&request.method==='GET'){
    let timeZone='UTC';try{const candidate=url.searchParams.get('tz')||'UTC';new Intl.DateTimeFormat('en-CA',{timeZone:candidate}).format();timeZone=candidate}catch{}
    const week=pomodoroWeek(timeZone),learnerIds=db.keys?(await db.keys('learner:')).map(key=>key.slice('learner:'.length)):[];
    const entries=(await Promise.all(learnerIds.map(learnerId=>pomodoroEntry(learnerId,timeZone,week)))).filter(Boolean).sort((a,b)=>b.totalMinutes-a.totalMinutes||b.totalSessions-a.totalSessions||a.name.localeCompare(b.name));
    const me=await hash(context.learnerId),ranked=entries.map((entry,index)=>({...entry,rank:index+1,isMe:entry.id===me}));
    return reply({entries:ranked,total:ranked.length,week});
   }
   const headers=new Headers(request.headers);headers.set('authorization','Bearer '+context.learnerId);
   const response=await (path.startsWith('interactive')?interactive:core)(new Request(request,{headers}));
   if(response.ok)await publishRanking(context.learnerId);
   const responseHeaders=new Headers(response.headers);responseHeaders.set('Cache-Control','no-store');return new Response(response.body,{status:response.status,headers:responseHeaders});
  }catch(e){if(new URL(request.url).pathname.startsWith('/api/content/'))await content.audit(null,'auth.denied',e.status||500).catch(()=>{});return Response.json({error:e.status?e.message:'Kirish serverida xato. Qayta urinib ko‘ring.'},{status:e.status||500,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}})}
 };
}
