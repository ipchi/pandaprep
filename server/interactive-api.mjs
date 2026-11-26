import {freshProfile} from './core.mjs';
import {publicTutorValue} from '../src/tutor-engine.mjs';
import {practiceState,startPractice,practiceView,practiceHint,practiceDraft,answerPractice,nextPractice,exerciseForSession,cleanAnswer} from './practice-engine.mjs';
import {assessWithPanda,aiEnabled} from './practice-ai.mjs';
import {makeSpeakingClubApi} from './speaking-club.mjs';
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
export function makePracticeApi(db,{aiOptions={},now=Date.now}={}){const speakingClub=makeSpeakingClubApi(db,{now});return async request=>{
 try{
  const u=new URL(request.url),path=u.pathname.replace(/^\/api\/?/,'').split('/').filter(Boolean),token=request.headers.get('authorization')?.replace(/^Bearer /,'');
  if(!token||!/^[a-f0-9-]{36}$/.test(token))fail('Profil kaliti topilmadi.',401);
  if(path[0]==='interactive'&&path[1]==='club')return speakingClub(request);
  let b={};if(request.method!=='GET'){const raw=await request.text();if(raw.length>18000)fail('Javob juda uzun.');b=raw?JSON.parse(raw):{};if(!b||typeof b!=='object'||Array.isArray(b))fail('So‘rov noto‘g‘ri.');}
  const key='learner:'+token,profile=async()=>await db.get(key)||freshProfile(),updateProfile=fn=>db.change(key,fn,freshProfile()),reply=value=>Response.json(publicTutorValue(value),{headers:{'Cache-Control':'no-store'}});
    if(path[0]==='interactive'){
      const subject=request.method==='GET'?u.searchParams.get('subject')||'sat':b.subject;
      if(!['sat','en','ar'].includes(subject))fail('Fanni tanlang.');
      if(request.method==='GET')return reply(practiceView(await profile(),subject,aiEnabled(aiOptions)));
      if(request.method!=='POST')fail('POST kerak.',405);
      let assessment=null;
      if(['answer','tutor'].includes(path[1])){
        let current=await profile(),exercise=exerciseForSession(current,b);
        if(path[1]==='tutor'&&b.clear){const p=await updateProfile(p=>{practiceState(p).conversation=[];return p});return reply({...practiceView(p,subject,aiEnabled(aiOptions)),message:'Suhbat tozalandi.'})}
        const shouldCall=aiEnabled(aiOptions)&&((path[1]==='answer'&&exercise.check.type==='open'&&!practiceState(current).sessions[subject].feedback)||path[1]==='tutor');
        if(shouldCall){
          current=await updateProfile(p=>{exerciseForSession(p,b);const state=practiceState(p),now=Date.now(),usage=state._tutorAIUsage||{day:'',count:0,last:0},today=new Date(now).toISOString().slice(0,10);if(usage.day!==today){usage.day=today;usage.count=0}if(usage.count>=25||now-usage.last<1500)fail('AI uchun qisqa tanaffus. Matnli mashqlarni davom ettirish mumkin.',429);usage.count++;usage.last=now;state._tutorAIUsage=usage;return p});
          const state=practiceState(current);assessment=await assessWithPanda({options:aiOptions,exercise,answer:cleanAnswer(b.answer),context:state.conversation.filter(m=>m.subject===subject),mistakes:state.mistakes,assess:path[1]==='answer',question:String(b.question||'')});
        }
        if(path[1]==='tutor'){
          const message=assessment?[assessment.feedback,assessment.correction,assessment.nextQuestion].filter(Boolean).join('\n'):exercise.hint+' '+(exercise.checklist?.join(' · ')||'Shartni o‘z so‘zlaring bilan tushuntirib ko‘r.');
          const p=await updateProfile(p=>{exerciseForSession(p,b);const state=practiceState(p);state.conversation=[...state.conversation,{subject,role:'student',text:String(b.question||'').slice(0,700)},{subject,role:'panda',text:message.slice(0,2000)}].slice(-12);return p});
          return reply({...practiceView(p,subject,aiEnabled(aiOptions)),message,source:assessment?'ai-review':'guided-local'});
        }
      }
      const actions={start:startPractice,hint:practiceHint,draft:practiceDraft,answer:(p,b)=>answerPractice(p,b,assessment),next:nextPractice};if(!Object.hasOwn(actions,path[1]))fail('Mashq amali topilmadi.',404);
      return reply(practiceView(await updateProfile(p=>actions[path[1]](p,{...b,subject})),subject,aiEnabled(aiOptions)));
    }

  fail('Mashq topilmadi.',404);
 }catch(e){return Response.json({error:e.status?e.message:'Mashq serveriga ulanishda xato. Qayta urinib ko‘ring.'},{status:e.status||500,headers:{'Cache-Control':'no-store'}})}
}}
