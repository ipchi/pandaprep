import {course,findLesson,lessonMaterial,initialProgress,updateProgress,publicView,playbackText} from '../src/solutions/engine.mjs';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
const reply=data=>Response.json(data,{headers:{'Cache-Control':'no-store'}});
export async function handleSolutions({request,db,learnerId,now=Date.now,offline=false}){
 const url=new URL(request.url),action=url.pathname.replace(/^\/api\/solutions\/?/,''),key='solutions:v1:'+learnerId;
 if(request.method==='GET'){
  if(action==='catalog')return reply(course);
  if(action==='lesson'){const id=url.searchParams.get('id'),lesson=findLesson(id),material=lessonMaterial(id);if(!lesson||!material)fail('Dars hali tayyor emas.',404);return reply({lesson,material})}
  if(action==='progress')return reply({...publicView(await db.get(key)||initialProgress(),now()),storage:offline?'device':'server'});
  if(action==='audio')return reply({text:playbackText(await db.get(key)||initialProgress(),url.searchParams.get('id')),kind:'original-device-tts'});
  if(action==='analytics'){
   if(offline)fail('Sinf hisoboti uchun server kerak.',503);
   const cl=await db.get('class:'+url.searchParams.get('classCode'));if(!cl||cl.owner!==learnerId)fail('Faqat sinf egasi ko‘ra oladi.',403);
   return reply({className:cl.name,students:await Promise.all(cl.members.map(async member=>{const p=await db.get('solutions:v1:'+member.token)||initialProgress();return {id:member.token,name:member.name,skills:p.skills,submissions:p.submissions,attemptCount:p.attempts.length,due:publicView(p,now()).due}}))});
  }
  fail('Manzil topilmadi.',404);
 }
 if(request.method!=='POST')fail('GET yoki POST kerak.',405);
 const raw=await request.text();if(raw.length>(action==='submit'?720000:15000))fail('So‘rov juda katta.',413);
 let body;try{body=JSON.parse(raw)}catch{fail('JSON noto‘g‘ri.')}
 if(action==='grade'){
  if(offline)fail('Baholash uchun server kerak.',503);
  if(!body||typeof body!=='object')fail('Baho noto‘g‘ri.');
  const cl=await db.get('class:'+String(body.classCode));if(!cl||cl.owner!==learnerId)fail('Faqat sinf egasi baholaydi.',403);
  if(!cl.members.some(m=>m.token===body.studentId))fail('O‘quvchi sinfda yo‘q.',403);
  if(typeof body.competent!=='boolean'||typeof body.feedback!=='string'||body.feedback.trim().length<5||body.feedback.length>1000)fail('Aniq izoh va natija kerak.');
  await db.change('solutions:v1:'+body.studentId,p=>{if(!p)fail('Javob topilmadi.',404);const s=p.submissions.find(s=>s.id===body.submissionId);if(!s)fail('Javob topilmadi.',404);if(s.kind==='speaking-script'&&body.competent)fail('Nutq matni ovozli nutq dalili emas.');s.grade={competent:body.competent,feedback:body.feedback.trim(),at:now(),teacherId:learnerId};s.status='reviewed';return p});return reply({saved:true});
 }
 const next=await db.change(key,p=>updateProgress(p||initialProgress(),action,body,now()));return reply({...publicView(next,now()),storage:offline?'device':'server'});
}
