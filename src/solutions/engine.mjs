import catalog from './catalog.json' with {type:'json'};
import materials from './materials.json' with {type:'json'};

export const course=catalog;
export const bank=materials.questions;
export const stages=['Tanib olish','Tushunish','Qo‘llash','Xatoni tuzatish','Mustaqil nutq va yozuv','Aralash va kechiktirilgan eslash'];
export const reviewDays=[1,3,7,14,30];
const day=86400000;
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
export function normalize(text){return String(text??'').normalize('NFKC').toLowerCase().replace(/[‘’ʼ`]/g,"'").replace(/\b(can't)\b/g,'cannot').replace(/\b(don't)\b/g,'do not').replace(/\b(doesn't)\b/g,'does not').replace(/\b(didn't)\b/g,'did not').replace(/\b(wasn't)\b/g,'was not').replace(/\b(weren't)\b/g,'were not').replace(/\b(haven't)\b/g,'have not').replace(/\b(hasn't)\b/g,'has not').replace(/\b(won't)\b/g,'will not').replace(/[.,!?;:"()[\]]/g,'').replace(/\s+/g,' ').trim()}
export function initialProgress(){return {version:1,session:null,attempts:[],skills:{},drafts:{},submissions:[],completedSteps:{},rotation:{}}}
export function findLesson(id){return catalog.units.flatMap(unit=>unit.lessons).find(lesson=>lesson.id===id)||catalog.supplements.find(lesson=>lesson.id===id)}
export function lessonMaterial(id){return materials.lessons[id]||null}
function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const bytes=new Uint32Array(1);crypto.getRandomValues(bytes);const j=bytes[0]%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function questionsFor(id){const lesson=findLesson(id);if(!lesson)return [];return bank.filter(q=>lesson.objectiveIds.includes(q.objectiveId))}
export function validateBank(){
 const errors=[],ids=new Set(),objectives=new Set(catalog.objectives.map(o=>o.id));
 for(const q of bank){
  if(ids.has(q.id))errors.push(q.id+': duplicate id');ids.add(q.id);
  if(!objectives.has(q.objectiveId)||!q.source?.reference||q.original!==true)errors.push(q.id+': provenance');
  if(!q.explanation||!q.misconception||!q.feedback||!q.family||!q.accepted?.length||!q.accepted.every(a=>normalize(a)))errors.push(q.id+': incomplete evidence');
  if(!Number.isInteger(q.difficulty)||q.difficulty<1||q.difficulty>3)errors.push(q.id+': difficulty');
  if(q.options){if(q.options.length<3||new Set(q.options.map(normalize)).size!==q.options.length)errors.push(q.id+': duplicate options');if(q.options.filter(a=>q.accepted.some(v=>normalize(a)===normalize(v))).length!==1)errors.push(q.id+': ambiguous answer key')}
  if(q.type==='listening'&&(!q.audio?.text||q.audio.kind!=='original-device-tts'))errors.push(q.id+': missing original listening text');
 }
 return errors;
}
export function startSession(progress,{lessonId,count=20,mode='core'},now=Date.now()){
 const lesson=findLesson(lessonId);if(!lesson)fail('Dars topilmadi.',404);
 if(!['core','additional','review','retry','guided'].includes(mode))fail('Mashq rejimi noto‘g‘ri.');
 if(!Number.isInteger(count)||count<5||count>30)fail('5–30 savol tanlang.');
 if(progress.session&&!progress.session.complete)fail('Avval joriy mashqni davom ettiring yoki yakunlang.',409);
 let available=questionsFor(lessonId);if(!available.length)fail('Bu bo‘lim uchun tekshirilgan mashqlar hali tayyor emas.',409);
 const weak=new Set(Object.entries(progress.skills).filter(([,s])=>s.lastCorrect===false).map(([id])=>id));
 const previous=new Set(progress.rotation[lessonId]||[]),missed=new Set(progress.attempts.filter(a=>!a.correct).map(a=>a.family));
 available=shuffle(available).sort((a,b)=>Number(weak.has(b.objectiveId))-Number(weak.has(a.objectiveId))||(mode==='retry'?Number(missed.has(b.family))-Number(missed.has(a.family)):0)||Number(previous.has(a.id))-Number(previous.has(b.id)));
 const chosen=[],families=new Set();for(const q of available){if(families.has(q.family))continue;chosen.push(q.id);families.add(q.family);if(chosen.length>=count)break}
 progress.rotation[lessonId]=chosen;
 progress.session={id:crypto.randomUUID(),lessonId,mode,ids:chosen,index:0,answers:[],complete:false,startedAt:now,requestedCount:count,feedback:null};
 return progress;
}
export function publicQuestion(q){if(!q)return null;const {accepted,explanation,feedback,misconception,...view}=q;return {...view,audio:q.audio?{kind:q.audio.kind}:null}}
export function answerSession(progress,{sessionId,questionId,answer,assisted=false},now=Date.now()){
 const session=progress.session;if(!session||session.id!==sessionId)fail('Mashq eskirgan. Sahifani yangilang.',409);
 if(session.answers.some(a=>a.questionId===questionId))return progress;
 if(session.complete||session.ids[session.index]!==questionId)fail('Joriy savolga javob bering.',409);
 if(typeof answer!=='string'||!answer.trim()||answer.length>2000||typeof assisted!=='boolean')fail('Javob 1–2000 belgi bo‘lsin.');
 const q=bank.find(q=>q.id===questionId),correct=q.accepted.some(v=>normalize(v)===normalize(answer));
 const record={id:crypto.randomUUID(),sessionId,questionId,family:q.family,objectiveId:q.objectiveId,type:q.type,difficulty:q.difficulty,answer:answer.trim(),correct,assisted,at:now,delayed:session.mode==='review'};
 session.answers.push(record);progress.attempts.push(record);progress.attempts=progress.attempts.slice(-6000);
 const skill=progress.skills[q.objectiveId]||{attempts:0,independent:0,correct:0,types:[],families:[],misconceptions:{},reviewIndex:0,stage:0,recalls:0,lastRecallAt:null};
 const due=!!skill.dueAt&&now>=skill.dueAt;
 skill.attempts++;skill.lastCorrect=correct;skill.lastAt=now;
 if(correct&&!assisted){skill.correct++;if(q.type!=='mc'&&q.type!=='comprehension'&&q.type!=='listening')skill.independent++;skill.types=[...new Set([...skill.types,q.type])];skill.families=[...new Set([...skill.families,q.family])];
  if(session.mode==='review'&&due&&skill.lastRecallAt!==now){skill.recalls++;skill.lastRecallAt=now;skill.reviewIndex=Math.min(skill.reviewIndex+1,reviewDays.length-1)}
 }else{skill.misconceptions[q.misconception]=(skill.misconceptions[q.misconception]||0)+1;if(!correct)skill.reviewIndex=0}
 skill.stage=skill.correct>=12&&skill.independent>=5&&skill.types.length>=4?4:skill.correct>=7&&skill.types.includes('error')?3:skill.correct>=4&&skill.independent>=2?2:skill.correct>=2?1:0;
 const productions=progress.submissions.filter(s=>s.objectiveIds.includes(q.objectiveId)&&s.grade?.competent);
 skill.mastered=skill.stage>=4&&skill.recalls>=2&&productions.some(s=>s.kind==='writing')&&productions.some(s=>s.kind==='speaking');if(skill.mastered)skill.stage=5;
 // A scheduled date advances only once per due review day, never once per item.
 if(!skill.dueAt||!correct||due&&session.mode==='review')skill.dueAt=now+reviewDays[skill.reviewIndex]*day;
 progress.skills[q.objectiveId]=skill;
 session.feedback={correct,expected:q.accepted[0],explanation:q.explanation,misconception:q.misconception,hint:q.feedback,alternative:!correct&&skill.misconceptions[q.misconception]>=2?materials.remediation[q.objectiveId]||'Avval vaqt va vaziyatni ajrating. Gapni kichik qismlarga bo‘lib qayta tuzing.':null,assisted};
 return progress;
}
export function continueSession(progress,{sessionId},now=Date.now()){
 const s=progress.session;if(!s||s.id!==sessionId)fail('Mashq topilmadi.',409);if(s.complete)return progress;if(!s.feedback)fail('Avval javob bering.',409);
 s.index++;s.feedback=null;if(s.index>=s.ids.length){s.complete=true;s.completedAt=now}return progress;
}
export function updateProgress(progress,action,body,now=Date.now()){
 if(!body||typeof body!=='object'||Array.isArray(body))fail('So‘rov noto‘g‘ri.');
 if(action==='start')return startSession(progress,body,now);
 if(action==='answer')return answerSession(progress,body,now);
 if(action==='next')return continueSession(progress,body,now);
 const lesson=findLesson(body.lessonId);if(!lesson)fail('Dars topilmadi.',404);
 if(action==='draft'){
  if(typeof body.text!=='string'||body.text.length>6000)fail('Matn 6000 belgidan oshmasin.');
  if(!['writing','speaking','hook','discovery'].includes(body.kind))fail('Qoralama turi noto‘g‘ri.');
  progress.drafts[`${body.lessonId}:${body.kind}`]={text:body.text,at:now};
 }else if(action==='listening'){
  const activity=lessonMaterial(body.lessonId)?.listening,item=activity?.[body.part];
  if(!['gist','detail'].includes(body.part)||!item||!item.options.includes(body.answer)||typeof body.assisted!=='boolean')fail('Tinglash javobi noto‘g‘ri.');
  const id=lesson.id+':listening:'+body.part;
  progress.listening??={};
  const previous=progress.listening[id];
  progress.listening[id]={correct:body.answer===item.answer,assisted:body.assisted,answer:body.answer,at:now,attempts:(previous?.attempts||0)+1,strategy:activity.strategy};
 }else if(action==='step'){
  if(!Number.isInteger(body.step)||body.step<0||body.step>7)fail('Bosqich noto‘g‘ri.');
  progress.completedSteps[body.lessonId]=[...new Set([...(progress.completedSteps[body.lessonId]||[]),body.step])];
 }else if(action==='submit'){
  if(!['writing','speaking','speaking-script'].includes(body.kind)||typeof body.text!=='string'||body.text.trim().length<20||body.text.length>6000)fail('Kamida 20 belgili mustaqil javob yozing.');
  if(body.kind==='speaking'&&(typeof body.audioData!=='string'||body.audioData.length>700000||!/^data:audio\/(?:webm|ogg|mp4|mpeg|wav)(?:;codecs=[a-z0-9.,-]+)?;base64,[A-Za-z0-9+/=]+$/i.test(body.audioData)))fail('Nutq uchun 500 KB gacha haqiqiy audio yozuvi kerak.');
  if(typeof body.requestId!=='string'||!/^[a-f0-9-]{36}$/.test(body.requestId))fail('Topshirish identifikatori noto‘g‘ri.');
  if(progress.submissions.some(s=>s.requestId===body.requestId))return progress;
  progress.submissions.push({id:crypto.randomUUID(),requestId:body.requestId,lessonId:body.lessonId,objectiveIds:lesson.objectiveIds,kind:body.kind,text:body.text.trim(),...(body.kind==='speaking'?{audioData:body.audioData}:{}),at:now,status:'awaiting-teacher',grade:null});progress.submissions=progress.submissions.slice(-100);
 }else fail('Amal topilmadi.',404);
 return progress;
}
export function publicView(progress,now=Date.now()){
 const session=progress.session,q=session&&!session.complete?bank.find(q=>q.id===session.ids[session.index]):null;
 return {...progress,session:session?{...session,ids:undefined,total:session.ids.length,answers:session.answers.map(a=>({...a,answer:undefined}))}:null,question:publicQuestion(q),due:Object.entries(progress.skills).filter(([,s])=>s.dueAt<=now).map(([id])=>id),stages};
}
export function playbackText(progress,id){const session=progress.session;if(!session||session.complete||session.ids[session.index]!==id)fail('Audio faqat joriy savol uchun.',409);const q=bank.find(q=>q.id===id);if(q.type!=='listening')fail('Audio topilmadi.',404);return q.audio.text}
