import {generateRegistrationOptions,verifyRegistrationResponse,generateAuthenticationOptions,verifyAuthenticationResponse} from '@simplewebauthn/server';
import {freshProfile} from './core.mjs';
import {publicTutorValue} from '../src/tutor-engine.mjs';

// One atomic storage key covers username uniqueness, credentials, recovery tokens,
// credential generations and device metadata on local, D1 and Netlify storage.
export const PASSWORD_SECURITY_KEY='auth:password:v1';
const encoder=new TextEncoder(),ITERATIONS=310000,SESSION_LIFE=30*24*60*60*1000,RESET_LIFE=15*60*1000;
const generic='Akkaunt ma’lumotlari tasdiqlanmadi. Qayta urinib ko‘ring.';
export const TEACHER_USERNAME='english';
export const TEACHER_PASSWORD='S12345s';
export const TEACHER_PROFILE_ID='11111111-1111-4111-8111-111111111111';
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
const random=(bytes=32)=>hex(crypto.getRandomValues(new Uint8Array(bytes)));
const digest=async text=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(text))));
const constantEqual=(a,b)=>{if(typeof a!=='string'||typeof b!=='string')return false;let diff=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)diff|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return diff===0};
const empty=()=>({version:1,credentials:{},usernames:{},sessions:{},resets:{},challenges:{},limits:{},googleLinks:{}});
const pathOf=request=>new URL(request.url).pathname.replace(/^\/api\//,'');
const normalizedUsername=value=>typeof value==='string'?value.trim().toLowerCase():'';
function username(value){const name=normalizedUsername(value);if(!/^[a-z][a-z0-9_]{3,23}$/.test(name))fail('Username 4–24 ta lotin harfi, raqam yoki _ dan iborat bo‘lsin.');return name}
export function validPassword(value){if(typeof value!=='string'||value.length>128)return false;if(/^\d{6,12}$/.test(value))return true;if(value.startsWith('pattern:')){if(!/^pattern:[0-8]{4,9}$/.test(value))return false;const dots=value.slice(8);return new Set(dots).size===dots.length}return value.length>=2&&/[\p{L}]/u.test(value)&&/[\p{N}]/u.test(value)}
function password(value){if(!validPassword(value))fail('Parol harf va raqamdan, kamida 6 raqamli PIN yoki kamida 4 nuqtali shakldan iborat bo‘lsin.');return value}
async function passwordHash(value,salt){const material=await crypto.subtle.importKey('raw',encoder.encode(value),'PBKDF2',false,['deriveBits']);return hex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:Uint8Array.from(salt.match(/../g),byte=>parseInt(byte,16)),iterations:ITERATIONS},material,256)))}
const reply=value=>Response.json(publicTutorValue(value),{headers:{'Cache-Control':'no-store'}});

export function makePasswordSecurity(db,{now=Date.now,verifyReauthentication=null,sendReset=null}={}){
 async function read(){return await db.get(PASSWORD_SECURITY_KEY)||empty()}
 async function mutate(fn){return db.change(PASSWORD_SECURITY_KEY,value=>{const state=value||empty();state.googleLinks??={};state.passkeys??={};state.passkeyChallenges??={};for(const [key,challenge] of Object.entries(state.passkeyChallenges))if(challenge.expiresAt<=now())delete state.passkeyChallenges[key];return fn(state)})}
 async function getVersion(learnerId){return (await read()).credentials[learnerId]?.version||0}
 async function claimGoogleIdentity(learnerId,sub){const identity=await db.get('identity:'+learnerId);let claimed=false;await mutate(state=>{const linked=state.googleLinks[learnerId];claimed=linked===sub||(!linked&&(!state.credentials[learnerId]||identity?.sub===sub));if(claimed)state.googleLinks[learnerId]=sub;return state});return claimed}
 async function hasCredential(learnerId){return !!(await read()).credentials[learnerId]}
 async function getAccount(learnerId){const entry=(await read()).credentials[learnerId];if(!entry)return null;const identity=await db.get('identity:'+learnerId);return {name:identity?.name||entry.displayName||entry.username,email:identity?.email||null,username:entry.username,method:identity?.sub?'google':'password'}}
 async function ensureTeacherAccount(){
  const existing=await read();
  if(existing.usernames[TEACHER_USERNAME]&&existing.usernames[TEACHER_USERNAME]!==TEACHER_PROFILE_ID)return false;
  if(!existing.credentials[TEACHER_PROFILE_ID]){
   const salt=random(16),recoveryCode=random();
   await mutate(state=>{if(!state.usernames[TEACHER_USERNAME]&&!state.credentials[TEACHER_PROFILE_ID])state.usernames[TEACHER_USERNAME]=TEACHER_PROFILE_ID,state.credentials[TEACHER_PROFILE_ID]={username:TEACHER_USERNAME,salt,hash:null,algorithm:'PBKDF2-SHA256',iterations:ITERATIONS,version:1,recoveryHash:null,displayName:'English Teacher',createdAt:now(),updatedAt:now(),failedAttempts:0,lockedUntil:0};return state});
   const hash=await passwordHash(TEACHER_PASSWORD,salt),recoveryHash=await digest(recoveryCode);
   await mutate(state=>{const entry=state.credentials[TEACHER_PROFILE_ID];if(entry&&entry.hash===null){entry.hash=hash;entry.recoveryHash=recoveryHash}return state});
  }
  await db.change('identity:'+TEACHER_PROFILE_ID,value=>value||{name:'English Teacher',email:null,role:'teacher'});
  await db.change('learner:'+TEACHER_PROFILE_ID,value=>value?{...value,role:'teacher',name:value.name==='O‘quvchi'?'English Teacher':value.name}:{...freshProfile(),role:'teacher',name:'English Teacher',preferences:{learningLanguage:'en',language:'uz',theme:'light'}});
  return true;
 }
 async function validateSession(session){if(!session||session.revoked||session.expiresAt<=now())return false;const state=await read(),entry=state.credentials[session.learnerId];if(entry&&(session.credentialVersion??0)!==entry.version)return false;if(session.deviceId){const device=state.sessions[session.deviceId];if(!device||device.revoked||device.expiresAt<=now())return false}return true}
 function isPublic(path){return /^auth\/password\/(login|forgot|reset|passkey-login-options|passkey-login-verify)$/.test(path.replace(/^\/?api\//,'').replace(/^\//,''))}
 function prune(state){for(const [key,value]of Object.entries(state.limits))if(value.resetAt<=now())delete state.limits[key];for(const [key,value]of Object.entries(state.resets))if(value.expiresAt<=now()||value.used)delete state.resets[key];for(const [key,value]of Object.entries(state.challenges))if(value.expiresAt<=now()||value.used)delete state.challenges[key];for(const [key,value]of Object.entries(state.sessions))if(value.expiresAt<=now()-SESSION_LIFE)delete state.sessions[key]}
 async function rate(request,action,identifier=''){
  const ip=request.headers.get('cf-connecting-ip')||request.headers.get('x-nf-client-connection-ip')||'shared',keys=[await digest('ip:'+ip+':'+action),...(identifier?[await digest('account:'+identifier+':'+action)]:[])];
  await mutate(state=>{prune(state);for(const key of keys){let entry=state.limits[key];if(!entry||entry.resetAt<=now())entry=state.limits[key]={count:0,resetAt:now()+RESET_LIFE};entry.count++;if(entry.count>(identifier?12:40))fail('Juda ko‘p urinish. 15 daqiqadan keyin qayta urinib ko‘ring.',429)}if(Object.keys(state.limits).length>1024)fail('Hozircha qayta urinib bo‘lmaydi.',429);return state});
 }
 async function bodyOf(request){if(request.method!=='POST')fail('Bu amal uchun POST kerak.',405);const url=new URL(request.url),origin=request.headers.get('origin');if((origin&&origin!==url.origin)||request.headers.get('sec-fetch-site')==='cross-site')fail('So‘rov shu saytdan yuborilsin.',403);if(Number(request.headers.get('content-length')||0)>20000)fail('So‘rov juda katta.',413);const raw=await request.text();if(raw.length>20000)fail('So‘rov juda katta.',413);let body;try{body=JSON.parse(raw)}catch{fail('So‘rov noto‘g‘ri.')}if(!body||typeof body!=='object'||Array.isArray(body))fail('So‘rov noto‘g‘ri.');return body}
 async function reauthenticate(request,context,body,entry){
  if(entry&&typeof body.currentPassword==='string'){await rate(request,'reauth',context.learnerId);const matches=constantEqual(await passwordHash(body.currentPassword.slice(0,128),entry.salt),entry.hash);if(body.currentPassword.length>128||!matches)fail('Joriy parol noto‘g‘ri.',401);return null}
  const identity=await db.get('identity:'+context.learnerId);
  if(!identity?.sub&&!entry){if(context.account||context.session)fail('Akkauntni qayta tasdiqlang.',401);return null}
  if(!identity?.sub||!verifyReauthentication)fail('Joriy parolni kiriting yoki Google akkauntingizni qayta tasdiqlang.',401);
  if(typeof body.credential!=='string'||typeof body.nonce!=='string')fail('Google akkauntingizni qayta tasdiqlang.',401);
  const token=request.headers.get('authorization')?.replace(/^Bearer /,'')||'',binding=await digest(token),challenge=(await read()).challenges[body.nonce];
  if(!challenge||challenge.used||challenge.learnerId!==context.learnerId||challenge.binding!==binding||challenge.expiresAt<=now())fail('Google tasdiqlash so‘rovi eskirgan.',401);
  if(!await verifyReauthentication(body.credential,{nonce:body.nonce,learnerId:context.learnerId}))fail('Google akkaunt tasdiqlanmadi.',401);
  return {nonce:body.nonce,binding};
 }
 async function preparedSession(request,learnerId,version){const token='pp_'+random(),hash=await digest(token),deviceId=random(16);return {token,hash,deviceId,record:{learnerId,credentialVersion:version,deviceId,expiresAt:now()+SESSION_LIFE,revoked:false},device:{learnerId,credentialVersion:version,createdAt:now(),expiresAt:now()+SESSION_LIFE,revoked:false,label:String(request.headers.get('user-agent')||'Brauzer').slice(0,180)}}}
 function addSession(state,session){const active=Object.entries(state.sessions).filter(([,entry])=>entry.learnerId===session.record.learnerId&&!entry.revoked&&entry.expiresAt>now()).sort((a,b)=>b[1].createdAt-a[1].createdAt);for(const [id]of active.slice(19))state.sessions[id].revoked=true;state.sessions[session.deviceId]=session.device}
 async function finishSession(session,recoveryCode){await db.change('session:'+session.hash,()=>session.record);const profile=await db.get('learner:'+session.record.learnerId)||freshProfile();return reply({token:session.token,profileId:session.record.learnerId,account:await getAccount(session.record.learnerId),profile,...(recoveryCode?{recoveryCode}:{})})}
 function invalidate(state,learnerId){for(const entry of Object.values(state.sessions))if(entry.learnerId===learnerId)entry.revoked=true;for(const entry of Object.values(state.resets))if(entry.learnerId===learnerId)entry.used=true}
 async function handle(request,context=null){
  const path=pathOf(request);if(!path.startsWith('auth/password/'))return null;
  try{
   const action=path.slice('auth/password/'.length);
   if(!isPublic(path)&&!context?.learnerId)fail('Avval akkauntingizga kiring.',401);
   if(action==='status'&&request.method==='GET'){
    const entry=(await read()).credentials[context.learnerId],identity=await db.get('identity:'+context.learnerId);
    return reply({hasPassword:!!entry,passkeyCount:Object.values((await read()).passkeys||{}).filter(key=>key.learnerId===context.learnerId).length,username:entry?.username||null,googleLinked:!!identity?.sub,canGoogleReauthenticate:!!identity?.sub&&!!verifyReauthentication,resetDelivery:sendReset&&identity?.email?'email':'recovery',minimumLength:2,maximumLength:128});
   }
   if(action==='sessions'&&request.method==='GET'){
    const sessions=Object.entries((await read()).sessions).filter(([,entry])=>entry.learnerId===context.learnerId&&!entry.revoked&&entry.expiresAt>now()).map(([id,entry])=>({id,label:entry.label,createdAt:entry.createdAt,expiresAt:entry.expiresAt,current:context.session?.deviceId===id}));
    if(context.session&&!context.session.deviceId)sessions.unshift({id:'current-oauth',label:'Google · joriy brauzer',createdAt:null,expiresAt:context.session.expiresAt,current:true});
    return reply({sessions});
   }
   const body=await bodyOf(request);
   if(action.startsWith('passkey-')){
    const url=new URL(request.url),origin=request.headers.get('origin')||url.origin,rpID=url.hostname;
    if(origin!==url.origin||!(url.protocol==='https:'||['localhost','127.0.0.1','::1'].includes(rpID)))fail('Face ID uchun HTTPS yoki localhost kerak.',403);
    const binding=await digest(request.headers.get('authorization')?.replace(/^Bearer /,'')||'');
    await rate(request,'passkey',context?.learnerId||'');
    if(action==='passkey-register-options'){
     if(!context?.session)fail('Avval parol bilan akkauntingizga kiring.',401);
     const state=await read(),entry=state.credentials[context.learnerId];if(!entry)fail('Avval akkauntga parol qo‘ying.',403);
     await reauthenticate(request,context,body,entry);
     const existing=Object.values(state.passkeys||{}).filter(p=>p.learnerId===context.learnerId);
     const options=await generateRegistrationOptions({rpName:'PandaPrep',rpID,userName:entry.username,userID:encoder.encode(context.learnerId),attestationType:'none',supportedAlgorithmIDs:[-7,-257],authenticatorSelection:{residentKey:'preferred',userVerification:'required',authenticatorAttachment:'platform'},excludeCredentials:existing.map(p=>({id:p.id,transports:p.transports}))});
     await mutate(state=>{if(Object.keys(state.passkeyChallenges).length>=500)fail('Keyinroq qayta urinib ko‘ring.',429);state.passkeyChallenges[options.challenge]={kind:'register',learnerId:context.learnerId,binding,origin,rpID,expiresAt:now()+300000};return state});return reply(options);
    }
    if(action==='passkey-register-verify'){
     if(!context?.session)fail('Akkauntga qayta kiring.',401);const challenge=(await read()).passkeyChallenges?.[body.challenge];
     if(!challenge||challenge.kind!=='register'||challenge.learnerId!==context.learnerId||challenge.binding!==binding||challenge.expiresAt<=now()||challenge.origin!==origin)fail('Tasdiqlash muddati tugadi.',401);
     let verification;try{verification=await verifyRegistrationResponse({response:body.response,expectedChallenge:body.challenge,expectedOrigin:challenge.origin,expectedRPID:challenge.rpID,requireUserVerification:true})}catch{fail('Face ID tasdiqlanmadi.',401)}
     if(!verification.verified||!verification.registrationInfo)fail('Face ID tasdiqlanmadi.',401);const c=verification.registrationInfo.credential;
     await mutate(state=>{const active=state.passkeyChallenges[body.challenge];if(!active||active.expiresAt<=now()||active.binding!==binding||active.learnerId!==context.learnerId)fail('Tasdiqlash ishlatilgan.',409);if(state.passkeys[c.id])fail('Bu kalit allaqachon qo‘shilgan.',409);delete state.passkeyChallenges[body.challenge];state.passkeys[c.id]={id:c.id,learnerId:context.learnerId,publicKey:Array.from(c.publicKey),counter:c.counter,transports:c.transports||[],createdAt:now()};return state});return reply({ok:true});
    }
    if(action==='passkey-login-options'){
     const options=await generateAuthenticationOptions({rpID,userVerification:'required'});await mutate(state=>{if(Object.keys(state.passkeyChallenges).length>=500)fail('Keyinroq qayta urinib ko‘ring.',429);state.passkeyChallenges[options.challenge]={kind:'login',origin,rpID,expiresAt:now()+300000};return state});return reply(options);
    }
    if(action==='passkey-login-verify'){
     const state=await read(),challenge=state.passkeyChallenges?.[body.challenge],credential=state.passkeys?.[body.response?.id];if(!challenge||challenge.kind!=='login'||challenge.expiresAt<=now()||challenge.origin!==origin||!credential)fail('Face ID tasdiqlanmadi.',401);
     let verification;try{verification=await verifyAuthenticationResponse({response:body.response,expectedChallenge:body.challenge,expectedOrigin:challenge.origin,expectedRPID:challenge.rpID,credential:{id:credential.id,publicKey:Uint8Array.from(credential.publicKey),counter:credential.counter,transports:credential.transports},requireUserVerification:true})}catch{fail('Face ID tasdiqlanmadi.',401)}
     if(!verification.verified)fail('Face ID tasdiqlanmadi.',401);const entry=state.credentials[credential.learnerId];if(!entry)fail('Akkaunt topilmadi.',401);const session=await preparedSession(request,credential.learnerId,entry.version);
     await mutate(state=>{const active=state.passkeyChallenges[body.challenge],current=state.passkeys[credential.id],account=state.credentials[credential.learnerId];if(!active||active.expiresAt<=now()||!current||current.counter!==credential.counter||!account||account.version!==entry.version)fail('Tasdiqlash ishlatilgan yoki akkaunt o‘zgargan.',409);delete state.passkeyChallenges[body.challenge];current.counter=verification.authenticationInfo.newCounter;addSession(state,session);return state});return finishSession(session);
    }
    if(action==='passkey-remove'){
     if(!context?.session)fail('Akkauntga qayta kiring.',401);const state=await read(),entry=state.credentials[context.learnerId];await reauthenticate(request,context,body,entry);
     await mutate(state=>{for(const [key,value] of Object.entries(state.passkeys))if(value.learnerId===context.learnerId)delete state.passkeys[key];return state});return reply({ok:true});
    }
    fail('Amal topilmadi.',404);
   }
   if(action==='reauth-challenge'){
    const identity=await db.get('identity:'+context.learnerId);if(!identity?.sub||!verifyReauthentication)fail('Google tasdiqlash sozlanmagan.',503);
    await rate(request,'challenge',context.learnerId);const nonce=random(),binding=await digest(request.headers.get('authorization')?.replace(/^Bearer /,'')||'');
    await mutate(state=>{prune(state);for(const [key,value]of Object.entries(state.challenges))if(value.learnerId===context.learnerId)delete state.challenges[key];state.challenges[nonce]={learnerId:context.learnerId,binding,expiresAt:now()+5*60*1000,used:false};return state});return reply({nonce});
   }
   if(action==='set'||action==='change'){
    await rate(request,'credentials',context.learnerId);const state=await read(),previous=state.credentials[context.learnerId];
    if(action==='set'&&previous)fail('Parol allaqachon yaratilgan.',409);if(action==='change'&&!previous)fail('Avval parol yarating.',409);
    const secret=password(body.newPassword);if(secret!==body.confirmPassword)fail('Yangi parollar bir xil bo‘lsin.');const name=previous?.username||username(body.username),proof=await reauthenticate(request,context,body,previous);
    const salt=random(16),hash=await passwordHash(secret,salt),recoveryCode=random(),recoveryHash=await digest(recoveryCode),version=(previous?.version||0)+1,session=await preparedSession(request,context.learnerId,version),profile=await db.get('learner:'+context.learnerId);
    await mutate(state=>{
     const current=state.credentials[context.learnerId];if((current?.version||0)!==(previous?.version||0))fail('Akkaunt o‘zgardi. Qayta urinib ko‘ring.',409);if(state.usernames[name]&&state.usernames[name]!==context.learnerId)fail('Bu username band. Boshqasini tanlang.',409);
     if(!previous&&!proof&&state.googleLinks[context.learnerId])fail('Akkaunt Google orqali bog‘langan. Shaxsingizni qayta tasdiqlang.',409);
     if(proof){const challenge=state.challenges[proof.nonce];if(!challenge||challenge.used||challenge.expiresAt<=now()||challenge.binding!==proof.binding)fail('Google tasdiqlash so‘rovi eskirgan.',401);challenge.used=true}
     invalidate(state,context.learnerId);state.usernames[name]=context.learnerId;state.credentials[context.learnerId]={username:name,salt,hash,algorithm:'PBKDF2-SHA256',iterations:ITERATIONS,version,recoveryHash,displayName:profile?.name||name,createdAt:previous?.createdAt||now(),updatedAt:now(),failedAttempts:0,lockedUntil:0};addSession(state,session);return state;
    });return finishSession(session,recoveryCode);
   }
   if(action==='login'){
    const name=normalizedUsername(body.username),candidate=typeof body.password==='string'?body.password.slice(0,128):'';await rate(request,'login',name.slice(0,24));
    if(name===TEACHER_USERNAME&&candidate===TEACHER_PASSWORD)await ensureTeacherAccount();
    const state=await read(),learnerId=state.usernames[name],entry=state.credentials[learnerId],computed=await passwordHash(candidate,entry?.salt||'00000000000000000000000000000000');
    if(!entry||entry.lockedUntil>now()||typeof body.password!=='string'||body.password.length>128||!constantEqual(computed,entry.hash)){
     if(entry)await mutate(state=>{const current=state.credentials[learnerId];if(current?.version===entry.version){current.failedAttempts=(current.failedAttempts||0)+1;if(current.failedAttempts>=5)current.lockedUntil=now()+RESET_LIFE}return state});fail(generic,401);
    }
    const session=await preparedSession(request,learnerId,entry.version);await mutate(state=>{const current=state.credentials[learnerId];if(!current||current.version!==entry.version||current.lockedUntil>now())fail(generic,401);current.failedAttempts=0;current.lockedUntil=0;addSession(state,session);return state});return finishSession(session);
   }
   if(action==='forgot'){
    const name=normalizedUsername(body.username);await rate(request,'forgot',name.slice(0,24));const state=await read(),learnerId=state.usernames[name],entry=state.credentials[learnerId],recovery=typeof body.recoveryCode==='string'?body.recoveryCode.trim():'',verified=entry&&/^[a-f0-9]{64}$/.test(recovery)&&constantEqual(await digest(recovery),entry.recoveryHash),identity=entry?await db.get('identity:'+learnerId):null;
    const message='Ma’lumotlar tasdiqlansa, parolni tiklash imkoniyati beriladi.';
    if(!entry||(!verified&&!(sendReset&&identity?.email)))return reply({ok:true,message});
    const resetToken=random(),resetHash=await digest(resetToken);
    await mutate(state=>{const current=state.credentials[learnerId];if(!current||current.version!==entry.version)fail(generic);if(verified&&!constantEqual(current.recoveryHash,entry.recoveryHash))fail(generic);for(const reset of Object.values(state.resets))if(reset.learnerId===learnerId)reset.used=true;state.resets[resetHash]={learnerId,version:entry.version,expiresAt:now()+RESET_LIFE,used:false};return state});
    if(verified)return reply({ok:true,resetToken,expiresAt:now()+RESET_LIFE,message});
    try{await sendReset({email:identity.email,token:resetToken,expiresAt:now()+RESET_LIFE,learnerId})}catch{await mutate(state=>{if(state.resets[resetHash])state.resets[resetHash].used=true;return state})}return reply({ok:true,message});
   }
   if(action==='reset'){
    await rate(request,'reset');const secret=password(body.newPassword);if(secret!==body.confirmPassword)fail('Yangi parollar bir xil bo‘lsin.');if(typeof body.resetToken!=='string'||!/^[a-f0-9]{64}$/.test(body.resetToken))fail(generic);
    const resetHash=await digest(body.resetToken),state=await read(),reset=state.resets[resetHash],entry=reset&&state.credentials[reset.learnerId];if(!reset||reset.used||reset.expiresAt<=now()||!entry||entry.version!==reset.version)fail(generic);
    const salt=random(16),hash=await passwordHash(secret,salt),recoveryCode=random(),recoveryHash=await digest(recoveryCode),session=await preparedSession(request,reset.learnerId,entry.version+1);
    await mutate(state=>{const token=state.resets[resetHash],current=state.credentials[reset.learnerId];if(!token||token.used||token.expiresAt<=now()||current?.version!==reset.version)fail(generic);invalidate(state,reset.learnerId);Object.assign(current,{salt,hash,recoveryHash,version:current.version+1,updatedAt:now(),failedAttempts:0,lockedUntil:0});addSession(state,session);return state});return finishSession(session,recoveryCode);
   }
   if(action==='revoke'){
    await rate(request,'revoke',context.learnerId);if(typeof body.sessionId!=='string')fail('Qurilma tanlanmadi.');const token=request.headers.get('authorization')?.replace(/^Bearer /,'')||'';
    if(body.sessionId==='current-oauth'&&context.session&&!context.session.deviceId){await db.change('session:'+await digest(token),session=>session?{...session,revoked:true}:null);return reply({ok:true,currentRevoked:true})}
    await mutate(state=>{const device=state.sessions[body.sessionId];if(!device||device.learnerId!==context.learnerId)fail('Qurilma topilmadi.',404);device.revoked=true;return state});return reply({ok:true,currentRevoked:context.session?.deviceId===body.sessionId});
   }
   fail('Xavfsizlik amali topilmadi.',404);
  }catch(error){return replyError(error)}
 }
 return {handle,isPublic,validateSession,getAccount,getVersion,hasCredential,claimGoogleIdentity};
}
function replyError(error){return Response.json({error:error.status?error.message:'Xavfsizlik serverida xato. Qayta urinib ko‘ring.'},{status:error.status||500,headers:{'Cache-Control':'no-store'}})}
