import {createIdentity} from '../src/identity.mjs';
import {assertSpeakingAccountAllowed,blockSpeakingAccount,blockedMessage,clearSpeakingAbuse,rewardableSentence,speechLanguage} from './speaking-policy.mjs';

const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const clean=(value,max=1800)=>String(value||'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim().slice(0,max);
const normalize=value=>clean(value).toLocaleLowerCase().normalize('NFKC').replace(/[\p{P}\p{S}\s]+/gu,' ').trim();
const sentenceLanguage=(text,language)=>{
 const words=text.trim().split(/\s+/u).filter(Boolean);
 if(words.length<2||words.length>32)return false;
 const letters=[...text].filter(char=>/\p{L}/u.test(char));
 if(letters.length<5)return false;
 const arabic=letters.filter(char=>/\p{Script=Arabic}/u.test(char)).length;
 const latin=letters.filter(char=>/\p{Script=Latin}/u.test(char)).length;
 return language==='ar'?arabic/letters.length>=.7:latin/letters.length>=.8;
};
const soundsUzbek=text=>{const words=normalize(text).split(' '),markers=new Set(['men','sen','siz','biz','ular','bilan','uchun','kerak','qanday','yaxshi','yomon','emas','gaplash','gapir','o‘zbekcha','ozbekcha','bo‘ldi','boldi','bo‘ladi','boladi','yo‘q','yoq','qilaman','qildim']);return words.some(word=>markers.has(word))||/[қғўҳʼ‘’]/iu.test(text)};
const publicRoom=(room,learnerId)=>({id:room.id,language:room.language,mode:room.mode,status:room.status,startedAt:room.startedAt,endsAt:room.endsAt,participants:room.participants.map(({learnerId:_id,...p})=>p),selfId:room.participants.find(p=>p.learnerId===learnerId)?.id,signals:room.signals.filter(m=>m.to===room.participants.find(p=>p.learnerId===learnerId)?.id||m.to==='*').slice(-100),transcripts:room.transcripts.slice(-30),score:room.participants.find(p=>p.learnerId===learnerId)?.score||{earned:0,repeats:0}});

export function makeSpeakingClubApi(db,{now=Date.now}={}){return async request=>{
 try{
  const url=new URL(request.url),token=request.headers.get('authorization')?.replace(/^Bearer /,''),learnerId=token;
  if(!learnerId||!/^[a-f0-9-]{36}$/.test(learnerId))fail('Profil kaliti topilmadi.',401);
  if(request.method!=='POST')fail('POST kerak.',405);
  const body=await request.json();if(!body||typeof body!=='object'||Array.isArray(body))fail('So‘rov noto‘g‘ri.');
  const profileKey='learner:'+learnerId,profile=await db.get(profileKey);if(!profile)fail('O‘quv profili topilmadi.',404);
  const queueKey='speaking:queue',action=String(body.action||''),time=now();
  await assertSpeakingAccountAllowed(db,learnerId,time);
const findRoom=(state)=>Object.values(state.rooms||{}).filter(room=>room.participants.some(p=>p.learnerId===learnerId)).sort((a,b)=>Number(b.status==='active')-Number(a.status==='active')||b.startedAt-a.startedAt)[0];
  let state=await db.get(queueKey)||{waiting:[],rooms:{}};
  if(action==='join'){
   const language=body.language,mode=body.mode;
   if(!['en','ar'].includes(language))fail('English yoki Arabic tilini tanlang.');
   if(!['male','female','group'].includes(mode))fail('Suhbat turini tanlang.');
   const existing=findRoom(state);if(existing&&existing.status==='active'&&existing.endsAt>time)return Response.json({status:'active',room:publicRoom(existing,learnerId)},{headers:{'Cache-Control':'no-store'}});
   const id=createIdentity(),name=clean(profile.name,40)||'O‘quvchi';
   state=await db.change(queueKey,current=>{
    current??={waiting:[],rooms:{}};current.waiting=(current.waiting||[]).filter(p=>p.expiresAt>time);current.rooms=Object.fromEntries(Object.entries(current.rooms||{}).filter(([,r])=>r.endsAt>time-60000));
    const prior=current.waiting.find(p=>p.learnerId===learnerId);if(prior){prior.expiresAt=time+90000;return current}
    const group=current.waiting.filter(p=>p.language===language&&p.mode===mode),need=mode==='group'?3:2;
    const joiner={id,learnerId,name,language,mode,joinedAt:time,expiresAt:time+90000,score:{earned:0,repeats:0},seen:{}};
    if(group.length+1>=need){const selected=[...group.slice(0,need-1),joiner];current.waiting=current.waiting.filter(p=>!selected.some(x=>x.id===p.id));const roomId=createIdentity();current.rooms[roomId]={id:roomId,language,mode,status:'active',createdAt:time,startedAt:time,endsAt:time+180000,participants:selected,signals:[],transcripts:[]};}
    else current.waiting.push(joiner);
    return current;
   });
   const room=findRoom(state);
   if(room)return Response.json({status:'active',room:publicRoom(room,learnerId)},{headers:{'Cache-Control':'no-store'}});
   const waiting=state.waiting.find(p=>p.learnerId===learnerId);
   return Response.json({status:'waiting',language,mode,waitingSince:waiting?.joinedAt||time,expiresAt:waiting?.expiresAt||time+90000},{headers:{'Cache-Control':'no-store'}});
  }
  if(action==='poll'){
   state=await db.change(queueKey,current=>{current??={waiting:[],rooms:{}};current.waiting=(current.waiting||[]).filter(p=>p.expiresAt>time);for(const room of Object.values(current.rooms||{})){if(room.participants.some(p=>p.learnerId===learnerId)&&room.status==='active'){room.participants.find(p=>p.learnerId===learnerId).lastSeen=time;if(room.endsAt<=time)room.status='finished';}}return current});
   const room=findRoom(state);if(room)return Response.json({status:room.status,room:publicRoom(room,learnerId)},{headers:{'Cache-Control':'no-store'}});
   const waiting=state.waiting.find(p=>p.learnerId===learnerId);return Response.json(waiting?{status:'waiting',language:waiting.language,mode:waiting.mode,expiresAt:waiting.expiresAt}:{status:'idle'},{headers:{'Cache-Control':'no-store'}});
  }
  if(action==='signal'){
   const payload=clean(JSON.stringify(body.payload||{}),12000);let result;
   state=await db.change(queueKey,current=>{const room=current&&Object.values(current.rooms||{}).find(r=>r.id===body.roomId&&r.status==='active'&&r.endsAt>time);if(!room)fail('Qo‘ng‘iroq tugagan yoki uzilgan.',410);const sender=room.participants.find(p=>p.learnerId===learnerId);if(!sender)fail('Bu suhbatga ulanmagansiz.',403);if(!['offer','answer','candidate','bye'].includes(body.type))fail('Signal turi noto‘g‘ri.');const target=body.to==='*'?'*':String(body.to||'');if(target!=='*'&&!room.participants.some(p=>p.id===target&&p.id!==sender.id))fail('Suhbatdoshingiz topilmadi.');room.signals.push({id:createIdentity(),from:sender.id,to:target,type:body.type,payload:JSON.parse(payload),at:time});room.signals=room.signals.slice(-250);result=publicRoom(room,learnerId);return current});
   return Response.json({status:'active',room:result},{headers:{'Cache-Control':'no-store'}});
  }
  if(action==='sentence'){
   const text=clean(body.text,280),normalized=normalize(text);let outcome;
   if(!normalized)fail('STT matni bo‘sh.');
   if(clearSpeakingAbuse(text)){await blockSpeakingAccount(db,learnerId,time);state=await db.change(queueKey,current=>{const room=current&&Object.values(current.rooms||{}).find(r=>r.id===body.roomId);if(room)room.status='finished';return current});return Response.json({accepted:false,delta:0,blocked:true,reason:'Haqorat',error:blockedMessage},{status:403,headers:{'Cache-Control':'no-store'}})}
   state=await db.change(queueKey,current=>{const room=current&&Object.values(current.rooms||{}).find(r=>r.id===body.roomId&&r.status==='active'&&r.endsAt>time);if(!room)fail('Qo‘ng‘iroq tugagan.',410);const participant=room.participants.find(p=>p.learnerId===learnerId);if(!participant)fail('Bu suhbatga ulanmagansiz.',403);if(speechLanguage(text,room.language)!=='target'){const penalize=soundsUzbek(text);outcome={accepted:false,delta:penalize?-50:0,reason:penalize?'Boshqa tilda gapirildi':'Til yoki jumla aniqlanmadi'};return current;}if(!rewardableSentence(text)){outcome={accepted:false,delta:0,reason:'Jumla juda qisqa'};return current;}participant.seen??={};if(participant.seen[normalized]){participant.score.repeats++;participant.score.earned=Math.max(0,participant.score.earned-50);outcome={accepted:false,delta:-50,reason:'Takrorlangan jumla'};return current;}if(participant.lastScoredAt&&time-participant.lastScoredAt<1300){outcome={accepted:false,delta:0,reason:'Jumla oralig‘i juda qisqa'};return current;}participant.lastScoredAt=time;participant.seen[normalized]=time;participant.score.earned+=100;room.transcripts.push({id:createIdentity(),speaker:participant.id,name:participant.name,text,at:time,language:room.language});room.transcripts=room.transcripts.slice(-100);outcome={accepted:true,delta:100,reason:'Yangi jumla'};return current});
   if(outcome.delta)await db.change(profileKey,p=>{const current=Math.max(0,Number(p.xp)||0),delta=outcome.delta<0?-Math.min(50,current):100;outcome.delta=delta;return {...p,xp:current+delta}});
   state=await db.get(queueKey);const room=findRoom(state);return Response.json({...(room?{status:room.status,room:publicRoom(room,learnerId)}:{}),...outcome,profile:await db.get(profileKey)},{headers:{'Cache-Control':'no-store'}});
  }
  if(action==='leave'){
   state=await db.change(queueKey,current=>{if(!current)return current;current.waiting=(current.waiting||[]).filter(p=>p.learnerId!==learnerId);for(const room of Object.values(current.rooms||{})){const p=room.participants.find(x=>x.learnerId===learnerId);if(p&&room.status==='active'){p.leftAt=time;room.status='finished';room.signals.push({id:createIdentity(),from:p.id,to:'*',type:'bye',payload:{},at:time});}}return current});
   return Response.json({status:'idle'},{headers:{'Cache-Control':'no-store'}});
  }
  fail('Speaking Club amali topilmadi.',404);
 }catch(error){return Response.json({error:error.status?error.message:'Speaking Club server xatosi.'},{status:error.status||500,headers:{'Cache-Control':'no-store'}})}
}}
