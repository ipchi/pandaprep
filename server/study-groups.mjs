import {clearSpeakingAbuse} from './speaking-policy.mjs';
import {validateGroupPhoto} from './group-photo.mjs';
const BLOCK_MS=48*60*60*1000;
const badWords=/\b(?:fuck(?:ing)?|shit|bitch|asshole|bastard|motherfucker|damn|dick|piss|сука|блядь|ебать|пизда|хуй|нахуй|қотақ|котак|сик|сука|la'nat|la’nat|haromi|ahmoq)\b/i;
const clean=s=>String(s||'').replace(/[<>]/g,'').trim();
const fail=(message,status=400)=>{const e=new Error(message);e.status=status;throw e};
const code=()=>Math.random().toString(36).slice(2,8).toUpperCase();
const member=(g,token)=>g.members.find(m=>m.id===token);
const checkText=s=>clearSpeakingAbuse(s)||badWords.test(s);
const safeMessages=(messages,token)=>(messages||[]).filter(m=>!m.hiddenFor?.includes(token)).map(({hiddenFor,...m})=>m);
const safeGroup=(g,token)=>({...g,requests:['owner','admin'].includes(member(g,token)?.role)?g.requests||[]:[],messages:safeMessages(g.messages,token).slice(-200)});

export async function handleStudyGroups({path,request,body,token,read,mutate,profile,fail:outerFail,transcribe,admin=false,directory,resolveMembers}){
 const reject=outerFail||fail,method=request.method,now=Date.now();
 const blockKey='group-moderation:'+token;
 async function assertNotBlocked(){const b=await read(blockKey);if(b?.blockedUntil>now)reject('Guruhlarda yozish 48 soatga bloklangan. Admin blokni muddatidan oldin ochishi mumkin.',403)}
 async function moderate(text,source,groupCode=''){
  if(!checkText(text))return;
  await mutate(blockKey,()=>({blockedUntil:now+BLOCK_MS,createdAt:now,source,groupCode,reason:'Haqoratli yoki so‘kinish mazmuni'}));
  await mutate('group-moderation:active',rows=>[...(rows||[]).filter(x=>x.learnerId!==token),{learnerId:token,blockedUntil:now+BLOCK_MS,createdAt:now,source,groupCode,reason:'Haqoratli yoki so‘kinish mazmuni'}]);
  reject('Haqoratli so‘z sababli yozish 48 soatga bloklandi. Admin blokni muddatidan oldin ochishi mumkin.',403);
 }
 const user=await profile();
 const memberProfiles=new Map();
 async function publicGroup(group){const members=await Promise.all(group.members.map(async m=>{if(!memberProfiles.has(m.id))memberProfiles.set(m.id,m.id===token?Promise.resolve(user):read('learner:'+m.id));const p=await memberProfiles.get(m.id);return {...m,animal:p?.animal||m.animal||'panda',cosmetic:p?.cosmetic||'classic',name:p?.name||m.name}}));return safeGroup({...group,members},token)}
 if(path[1]==='admin'&&path[2]==='moderation'){
  if(!admin)reject('Faqat administrator bu blokni boshqara oladi.',403);
  if(method==='GET')return Response.json((await read('group-moderation:active')||[]).filter(x=>x.blockedUntil>now),{headers:{'Cache-Control':'no-store'}});
  const learner=String(body.learnerId||'');if(!/^[a-f0-9-]{36}$/.test(learner))reject('Foydalanuvchi topilmadi.');
  await mutate('group-moderation:'+learner,()=>null);await mutate('group-moderation:active',rows=>(rows||[]).filter(x=>x.learnerId!==learner));
  return Response.json({ok:true});
 }
 if(path[1]==='moderation'&&method==='GET')return Response.json(await read(blockKey)||null,{headers:{'Cache-Control':'no-store'}});
 if(path.length===1&&method==='GET'){
  const index=await read('study-groups:user:'+token)||[];
  const groups=await Promise.all(index.map(c=>read('study-group:'+c)));
  return Response.json({groups:await Promise.all(groups.filter(g=>g&&member(g,token)).map(g=>publicGroup(g))),blocked:await read(blockKey)||null},{headers:{'Cache-Control':'no-store'}});
 }
 if(path[1]==='create'&&method==='POST'){
  const name=clean(body.name);if(name.length<3||name.length>36)reject('Guruh nomi 3–36 belgi bo‘lsin.');
  const subject=['sat-math','reading-writing','general'].includes(body.subject)?body.subject:'sat-math';
  const privacy=['public','private','invite'].includes(body.privacy)?body.privacy:'invite';
  const photo=body.photo===undefined?'':validateGroupPhoto(body.photo);
  let invite;do{invite=code()}while(await read('study-group:'+invite));
  const invited=body.memberIds?.length?await resolveMembers(body.memberIds):[];
  const g={code:invite,name,subject,privacy,photo,description:clean(body.description).slice(0,160),approval:!!body.approval,createdAt:now,members:[{id:token,name:user.name||'O‘quvchi',animal:user.animal||'panda',role:'owner',joinedAt:now},...invited.filter(m=>m.id!==token)],messages:[],requests:[],pinned:[]};
  await mutate('study-group:'+invite,()=>g);for(const m of g.members)await mutate('study-groups:user:'+m.id,x=>[...new Set([...(x||[]),invite])]);
  return Response.json({group:g});
 }
 if(path[1]==='join'&&method==='POST'){
  const c=clean(body.code).toUpperCase().replace(/[^A-Z0-9]/g,'');const g=await read('study-group:'+c);if(!g||g.archived)reject('Taklif kodi topilmadi.',404);
  if(member(g,token))return Response.json({group:await publicGroup(g)});
  if(g.privacy==='private'&&!g.approval)reject('Bu guruh yopiq.');
  if(g.approval){await mutate('study-group:'+c,x=>{if(!x.requests.some(r=>r.id===token))x.requests.push({id:token,name:user.name,at:now});return x});return Response.json({requested:true})}
  await mutate('study-group:'+c,x=>{if(!member(x,token))x.members.push({id:token,name:user.name||'O‘quvchi',animal:user.animal||'panda',role:'member',joinedAt:now});return x});
  await mutate('study-groups:user:'+token,x=>[...new Set([...(x||[]),c])]);return Response.json({group:await publicGroup(await read('study-group:'+c))});
 }
 if(path[1]==='directory'&&method==='GET'){
  const url=new URL(request.url),q=(url.searchParams.get('q')||'').trim().toLocaleLowerCase('uz');
  const all=(await directory()).filter(entry=>!entry.isMe&&(!q||entry.name.toLocaleLowerCase('uz').includes(q)));
  const pages=Math.max(1,Math.ceil(all.length/50)),page=Math.min(pages,Math.max(1,Number.parseInt(url.searchParams.get('page')||'1',10)||1));
  const groupCode=url.searchParams.get('group'),group=groupCode&&await read('study-group:'+groupCode);
  if(groupCode&&(!group||!member(group,token)))reject('Guruhga a’zo emassiz.',403);
  const entries=all.slice((page-1)*50,page*50).map(entry=>({...entry,alreadyMember:false}));
  if(group)for(const entry of entries){const learner=await read('directory:learner:'+entry.id);entry.alreadyMember=group.members.some(m=>m.id===learner)}
  return Response.json({entries,total:all.length,page,pages},{headers:{'Cache-Control':'no-store'}});
 }
 if(path[1]==='saved'&&method==='GET')return Response.json({messages:await read('study-saved:'+token)||[]},{headers:{'Cache-Control':'no-store'}});
 const dm=path[1]==='dm';
 let peer='',c='',g=null,key,action,subaction;
 if(dm){
  peer=String(body.peerId||path[2]||'');if(!/^[a-f0-9-]{36}$/.test(peer)||peer===token)reject('Suhbatdosh tanlanmadi.');
  key='study-dm:'+([token,peer].sort().join(':'));g=await read(key)||{members:[token,peer],messages:[],pinned:[]};
  action=path[3]||'messages';subaction=path[4];
  if(method==='GET')return Response.json({...g,messages:safeMessages(g.messages,token)},{headers:{'Cache-Control':'no-store'}});
 }else{
  c=path[1];key='study-group:'+c;g=await read(key);if(!g||g.archived)reject('Guruh topilmadi.',404);
  if(!member(g,token))reject('Bu guruhga a’zo emassiz.',403);
  action=path[2];subaction=path[3];
  if(path.length===2&&method==='GET')return Response.json(await publicGroup(g),{headers:{'Cache-Control':'no-store'}});
 }
 const isAdmin=()=>!dm&&['owner','admin'].includes(member(g,token)?.role);
 const change=fn=>mutate(key,x=>{x??={members:[token,peer],messages:[],pinned:[]};if(!dm&&!member(x,token))reject('Bu guruhga a’zo emassiz.',403);return fn(x)});
 if(!dm&&action==='photo'&&!subaction&&method==='POST'){
  if(!isAdmin())reject('Guruh rasmini faqat egasi yoki admin almashtira oladi.',403);
  const photo=validateGroupPhoto(body.photo);
  const updated=await change(x=>{
   if(!['owner','admin'].includes(member(x,token)?.role))reject('Guruh rasmini faqat egasi yoki admin almashtira oladi.',403);
   return {...x,photo,photoUpdatedAt:now};
  });
  return Response.json({group:await publicGroup(updated)},{headers:{'Cache-Control':'no-store'}});
 }
 const findMessage=()=>{const m=g.messages.find(m=>m.id===body.messageId&&!m.hiddenFor?.includes(token));if(!m)reject('Xabar topilmadi.',404);return m};
 const selectedMessages=()=>{
  const ids=body.messageIds||[body.messageId];if(!Array.isArray(ids)||!ids.length||ids.length>100||ids.some(id=>typeof id!=='string'))reject('Xabarlarni tanlang.');
  const found=g.messages.filter(m=>ids.includes(m.id)&&!m.hiddenFor?.includes(token));if(found.length!==new Set(ids).size)reject('Xabar topilmadi.',404);return found;
 };
 if(action==='messages'&&!subaction&&method==='POST'){
  await assertNotBlocked();const kind=['text','voice','video','image','file','formula'].includes(body.kind)?body.kind:'text';
  const text=clean(body.text||body.caption).slice(0,3000);let transcript='';
  if(['voice','video'].includes(kind)){
   if(!transcribe)reject('Ovoz/video xabarlar uchun server transkripsiyasi sozlanmagan.',503);
   if(typeof body.media!=='string'||body.media.length>1_250_000)reject('Media fayl juda katta (900 KB gacha).');
   const match=body.media.match(/^data:(audio\/(?:webm|mp4|mpeg|ogg|wav|x-wav|aac|x-m4a)|video\/(?:mp4|webm));base64,([A-Za-z0-9+/=]+)$/);if(!match)reject('Audio yoki video formati qo‘llanmaydi.');
   const result=await transcribe({audio:match[2],mimeType:match[1],language:'uz'});transcript=result.text||'';if(!transcript.trim()||result.lowConfidence)reject('Ovoz aniq tanilmadi. Qisqa va ravshan qilib qayta yozing.',422);await moderate(transcript,kind,c);
  }
  await moderate(text,kind,c);if(['text','formula'].includes(kind)&&!text)reject('Xabar yozing.');
  if(['image','file'].includes(kind)&&(!/^data:(?:image\/(?:png|jpeg|webp|gif)|application\/(?:pdf|vnd.openxmlformats-officedocument.wordprocessingml.document|msword)|text\/plain);base64,[A-Za-z0-9+/=]+$/.test(String(body.media||''))||String(body.media).length>650_000))reject('PNG/JPG/WebP, PDF yoki matn faylini tanlang (480 KB gacha).');
  if(body.replyTo&&!g.messages.some(m=>m.id===body.replyTo&&!m.hiddenFor?.includes(token)))reject('Javob berilayotgan xabar topilmadi.',404);
  const msg={id:crypto.randomUUID(),senderId:token,senderName:user.name||'O‘quvchi',animal:user.animal||'panda',cosmetic:user.cosmetic||'classic',kind,text,caption:clean(body.caption).slice(0,500),transcript:transcript.slice(0,1000),media:body.media||'',fileName:clean(body.fileName).slice(0,120),replyTo:clean(body.replyTo).slice(0,80),at:now,reactions:{}};
  await change(x=>({...x,messages:[...(x.messages||[]),msg].slice(-200)}));return Response.json({message:msg});
 }
 if(action==='messages'&&subaction==='edit'&&method==='POST'){
  await assertNotBlocked();const original=findMessage();if(original.senderId!==token)reject('Faqat o‘z xabaringizni tahrirlay olasiz.',403);
  const text=clean(body.text).slice(0,3000);if(!text)reject('Xabar bo‘sh bo‘lmasin.');await moderate(text,'text',c);
  await change(x=>({...x,messages:x.messages.map(m=>m.id===original.id?{...m,...(['text','formula'].includes(m.kind)?{text}:{caption:text.slice(0,500),text:text.slice(0,500)}),editedAt:now}:m)}));return Response.json({ok:true});
 }
 if(action==='messages'&&subaction==='delete'&&method==='POST'){
  const selected=selectedMessages(),ids=new Set(selected.map(m=>m.id));
  if(body.forEveryone&&selected.some(m=>m.senderId!==token&&!isAdmin()))reject('Boshqalarning xabarini hamma uchun faqat guruh admini o‘chiradi.',403);
  await change(x=>({...x,messages:body.forEveryone?x.messages.filter(m=>!ids.has(m.id)):x.messages.map(m=>ids.has(m.id)?{...m,hiddenFor:[...new Set([...(m.hiddenFor||[]),token])]}:m),pinned:(x.pinned||[]).filter(id=>!body.forEveryone||!ids.has(id))}));return Response.json({ok:true});
 }
 if(action==='react'&&method==='POST'){
  await assertNotBlocked();findMessage();const allowed=['👍','❤️','👏','🔥','😂','✅'];if(!allowed.includes(body.emoji))reject('Reaksiya tanlanmadi.');
  await change(x=>({...x,messages:x.messages.map(m=>{if(m.id!==body.messageId)return m;const remove=m.reactions?.[body.emoji]?.includes(token),reactions=Object.fromEntries(Object.entries(m.reactions||{}).map(([emoji,ids])=>[emoji,ids.filter(id=>id!==token)]));if(!remove)reactions[body.emoji]=[...(reactions[body.emoji]||[]),token];return {...m,reactions}})}));return Response.json({ok:true});
 }
 if(action==='pin'&&method==='POST'){
  if(!dm&&!isAdmin())reject('Xabarni guruh admini mahkamlaydi.',403);findMessage();
  await change(x=>({...x,pinned:body.remove?(x.pinned||[]).filter(id=>id!==body.messageId):[...(x.pinned||[]).filter(id=>id!==body.messageId),body.messageId].slice(-10)}));return Response.json({ok:true});
 }
 if(action==='save'&&method==='POST'){
  const selected=selectedMessages();await mutate('study-saved:'+token,x=>[...(x||[]).filter(m=>!selected.some(s=>s.id===m.id)),...selected.map(({hiddenFor,...m})=>m)].slice(-200));return Response.json({ok:true});
 }
 if(action==='forward'&&method==='POST'){
  await assertNotBlocked();const selected=selectedMessages(),targetCode=clean(body.targetCode),target=await read('study-group:'+targetCode);
  if(!target||!member(target,token))reject('Xabarni o‘zingiz a’zo bo‘lgan guruhga yuboring.',403);
  for(const m of selected)await moderate(m.text||m.caption||m.transcript,m.kind,targetCode);
  const forwarded=selected.map(({hiddenFor,editedAt,replyTo,...m})=>({...m,id:crypto.randomUUID(),senderId:token,senderName:user.name,forwardedFrom:m.forwardedFrom||m.senderName,at:now,reactions:{}}));
  await mutate('study-group:'+targetCode,x=>{if(!x||!member(x,token))reject('Guruhga a’zo emassiz.',403);return {...x,messages:[...x.messages,...forwarded].slice(-200)}});return Response.json({ok:true});
 }
 if(path[2]==='members'&&path[3]==='requests'&&method==='GET'){
  if(!['owner','admin'].includes(member(g,token).role))reject('Faqat guruh admini ko‘ra oladi.',403);return Response.json(g.requests||[]);
 }
 if(path[2]==='members'&&path[3]==='approve'&&method==='POST'){
  if(!['owner','admin'].includes(member(g,token).role))reject('Faqat guruh admini tasdiqlaydi.',403);
  const req=g.requests.find(r=>r.id===body.learnerId);if(!req)reject('So‘rov topilmadi.',404);
  await mutate('study-group:'+c,x=>{x.requests=x.requests.filter(r=>r.id!==req.id);x.members.push({id:req.id,name:req.name,role:'member',joinedAt:now});return x});await mutate('study-groups:user:'+req.id,x=>[...new Set([...(x||[]),c])]);return Response.json({ok:true});
 }
 if(path[2]==='members'&&path[3]==='add'&&method==='POST'){
  if(!isAdmin())reject('Guruhga ishtirokchilarni admin qo‘shadi.',403);
  const invited=await resolveMembers(body.memberIds);
  await change(x=>({...x,members:[...x.members,...invited.filter(m=>!member(x,m.id))]}));
  for(const m of invited)await mutate('study-groups:user:'+m.id,x=>[...new Set([...(x||[]),c])]);
  return Response.json({group:safeGroup(await read(key),token)});
 }
 if(path[2]==='leave'&&method==='POST'){
  await change(x=>{const members=x.members.filter(m=>m.id!==token);if(members.length&&!members.some(m=>m.role==='owner')){const next=members.find(m=>m.role==='admin')||members[0];next.role='owner'}return {...x,members,archived:members.length===0}});await mutate('study-groups:user:'+token,x=>(x||[]).filter(v=>v!==c));return Response.json({ok:true});
 }
 reject('Guruh amali topilmadi.',404);
}

export const groupModerationDuration=BLOCK_MS;
