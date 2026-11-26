import {polynomial,normalizeEnglish,normalizeArabic} from './practice-evaluation.mjs';
import {validCard} from '../src/panda-teaching-protocol.mjs';
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
export function compareAnswer(answer,key){
 if(key.kind==='number'||key.kind==='expression'){
  const a=polynomial(answer),b=polynomial(key.answer);if(!a||!b)return null;
  return a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<=1e-9*Math.max(1,Math.abs(x),Math.abs(b[i])));
 }
 const norm=key.kind==='arabic'?x=>normalizeArabic(x,!!key.diacritics):key.kind==='english'?normalizeEnglish:x=>String(x).normalize('NFC').trim();
 return key.accepted.some(x=>norm(x)===norm(answer));
}
export async function createTeachingExercise(db,learnerId,message,now=Date.now){
 const state=await db.get('panda-learning:'+learnerId)||{topics:{}},text=message.toLowerCase();
 let topic=/arab|izofa|mubtad/.test(text)?'arabic':/ingliz|english|grammar/.test(text)?'english':/mantiq|logic|topishmoq/.test(text)?'logic':/foiz|chegirma/.test(text)?'percent':/kasr/.test(text)?'fraction':'equation';
 const stats=state.topics[topic]||{},level=Math.min(4,Math.floor((stats.independent||0)/3)),n=2+Math.floor(Math.random()*7),id=crypto.randomUUID();let question,key,steps,hints,intro;
 if(topic==='equation'){const a=level?level+2:2,b=n+1,x=n,total=a*x+b;question=`${a}x + ${b} = ${total}. x ni top.`;key={kind:'number',answer:String(x)};steps=[`Ikki tomondan ${b} ayiramiz: ${a}x = ${total-b}.`,`Ikki tomonni ${a} ga bo‘lamiz: x = ${x}.`,`Tekshiruv: ${a} × ${x} + ${b} = ${total}.`];hints=[`Tenglikni saqlash uchun ikki tomondan ham ${b} ayir.`,`Tarozi kabi: avval qo‘shimcha ${b} ni olib tashla, keyin ${a} teng guruhga bo‘l.`];intro='Tenglamaning ikki tomoniga bir xil amal qilsak, tenglik saqlanadi.';}
 else if(topic==='percent'){const price=n*1000,p=level?25:10,result=price*(100-p)/100;question=`${price} so‘mlik buyumga ${p}% chegirma. Yangi narx qancha?`;key={kind:'number',answer:String(result)};steps=[`Chegirma: ${price} × ${p}/100 = ${price-result}.`,`Yangi narx: ${price} − ${price-result} = ${result}.`];hints=['Avval chegirma miqdorini top.','Chegirma narxdan ayiriladi, unga qo‘shilmaydi.'];intro='Foiz har yuzdan nechta ulush olinishini bildiradi.';}
 else if(topic==='fraction'){question=`${n}/${2*n} kasrini qisqartir. Kasr yoki o‘nlik son yoz.`;key={kind:'number',answer:'1/2'};steps=[`Surat va maxrajni ${n} ga bo‘lamiz.`,`Natija 1/2 yoki 0.5.`];hints=['Surat va maxrajning umumiy bo‘luvchisini top.','Ikkala sonni bir xil songa bo‘lsak, kasr qiymati o‘zgarmaydi.'];intro='Kasrning surati olingan bo‘laklarni, maxraji jami teng bo‘laklarni bildiradi.';}
 else if(topic==='logic'){const gap=level+2;question=`Qoida: har qadamda bir xil son qo‘shiladi. ${n}, ${n+gap}, ${n+2*gap}, ... Keyingi son?`;key={kind:'number',answer:String(n+3*gap)};steps=[`Qo‘shni sonlar farqi: ${gap}.`,`Shuning uchun ${n+2*gap} + ${gap} = ${n+3*gap}.`];hints=['Ikkinchi sondan birinchi sonni ayir.','Topilgan farqni oxirgi songa qo‘sh.'];intro='Ketma-ketlikdagi shartni tekshir. Bu misolda qoida aniq berilgan.';}
 else if(topic==='english'){question='Gapni to‘g‘rila: She go to school every day.';key={kind:'english',accepted:['She goes to school every day.']};steps=['Present Simple zamonida she bilan fe’lga -s qo‘shiladi.','She goes to school every day.'];hints=['Ega she: fe’l shakliga e’tibor ber.','He/she/it bilan go → goes.'];intro='Har kuni takrorlanadigan ish uchun Present Simple ishlatiladi.';}
 else{question='“Kitob yangi” gapini arabcha yoz. So‘zlar: الكتاب، جديد';key={kind:'arabic',accepted:['الكتاب جديد','الْكِتَابُ جَدِيدٌ'],diacritics:false};steps=['Ismiy gapda avval mubtado, keyin xabar keladi.','الكتاب جديد'];hints=['Avval الكتاب so‘zini yoz.','Yangi — جديد. Bu mashqda harakatlar majburiy emas.'];intro='Ismiy gap ot bilan boshlanadi: mubtado haqida xabar beriladi.';}
 const record={id,owner:learnerId,topic,key,question,steps,hints,attempts:[],hintsUsed:0,revealed:false,solved:false,createdAt:now()};
 await db.change('panda-exercise:'+learnerId+':'+id,()=>record);
 const cards=[{version:1,type:'explanation',id:id+'-intro',title:'Avval tushunchani bilib olamiz',text:intro},{version:1,type:topic==='logic'?'logic':'exercise',id,exerciseId:id,title:'Endi mustaqil urinib ko‘r',question,difficulty:level?'medium':'easy'}];
 if(stats.attempts)cards.push({version:1,type:'progress',id:id+'-progress',title:'Mustaqil yechimlar',text:`${stats.independent||0} ta turli mashq yordamsiz yechilgan. Mustahkamlash uchun kamida 3 ta kerak.`,value:Math.min(100,(stats.independent||0)/3*100)});
 if(!cards.every(validCard))throw Error('Invalid teaching card');return cards;
}
export async function exerciseAction({db,learnerId,body,now=Date.now}){
 if(!['exercise_check','exercise_hint','exercise_reveal','exercise_state'].includes(body.action)||typeof body.exerciseId!=='string'||! /^[a-zA-Z0-9-]{1,100}$/.test(body.exerciseId))fail('Mashq so‘rovi noto‘g‘ri.');
 if(body.action==='exercise_check'&&(typeof body.answer!=='string'||!body.answer.trim()||body.answer.length>240))fail('Javobni kiriting (240 belgigacha).');
 await db.change('panda-exercise-rate:'+learnerId,r=>{const at=now();if(!r||at-r.at>=60000)return {at,count:1};if(r.count>=45)fail('Biroz kutib qayta urining.',429);return {...r,count:r.count+1}});
 let result,award=null;
 await db.change('panda-exercise:'+learnerId+':'+body.exerciseId,e=>{
  award=null;
  if(!e||e.owner!==learnerId)fail('Mashq topilmadi.',404);
  if(now()-e.createdAt>7*86400000)fail('Mashq muddati tugadi. Yangi mashq oching.',410);
  const recent=e.attempts.filter(a=>now()-a.at<60000);if(recent.length>=15)fail('Biroz kutib qayta urining.',429);
  if(body.action==='exercise_state'){result=e.feedback||{feedback:'Javobingizni yozing.',attemptNumber:0};return e;}
  if(body.action==='exercise_hint'){e.hintsUsed=Math.min(e.hintsUsed+1,e.hints.length);result={feedback:e.hints[e.hintsUsed-1],attemptNumber:e.attempts.length};}
  else if(body.action==='exercise_reveal'){e.revealed=true;result={feedback:'Yechimni qadamma-qadam solishtir.',solution:e.steps,attemptNumber:e.attempts.length};}
  else{
   const correct=compareAnswer(body.answer,e.key);if(correct===null){result={correct:null,feedback:'Bu ifodani xavfsiz tekshira olmadim. Son, kasr yoki x qatnashgan ko‘phad shaklida yoz.',attemptNumber:e.attempts.length};return e;}
   if(e.solved){result={correct:true,feedback:'Bu mashq yechilgan.',solution:e.steps,attemptNumber:e.attempts.length};return e;}
   const independent=correct&&e.attempts.length===0&&!e.hintsUsed&&!e.revealed;
   e.attempts.push({answer:body.answer,correct,at:now()});e.attempts=e.attempts.slice(-30);
   result={correct,feedback:correct?'To‘g‘ri! Javob shartga mos.':`Javob hali mos kelmadi. ${e.hints[Math.min(e.attempts.length-1,e.hints.length-1)]} Qaysi amalni bajarganingni tekshir.`,attemptNumber:e.attempts.length,category:correct?null:'needs_review',...(correct?{solution:e.steps}:{})};
   if(correct)e.solved=true;award={id:e.id,question:e.question,topic:e.topic,independent,correct,attempts:e.attempts.length};
  }
  e.feedback=result;return e;
 });
 if(award)await db.change('panda-learning:'+learnerId,s=>{s??={topics:{},events:[]};s.events??=[];const event=award.id+':'+award.attempts;if(s.events.includes(event))return s;s.events=[...s.events,event].slice(-500);const t=s.topics[award.topic]??={attempts:0,correct:0,independent:0,wrong:0};t.attempts++;if(award.correct)t.correct++;else t.wrong++;t.seen??=[];if(award.independent&&!t.seen.includes(award.question)){t.independent++;t.seen.push(award.question);}t.mastered=t.independent>=3;t.review=t.wrong>t.correct;return s;});
 return Response.json(result,{headers:{'Cache-Control':'no-store'}});
}
