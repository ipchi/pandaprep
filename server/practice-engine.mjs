import {exercises,subjects,modes,publicExercise} from './practice-catalog.mjs';
import {evaluateExercise} from './practice-evaluation.mjs';
import {createIdentity} from '../src/identity.mjs';
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const day=86400000;
const matchesTopic=(exercise,topic)=>topic?exercise.topic===topic:!exercise.explicitTopic;
export function practiceState(p){return p.interactivePractice??={sessions:{},skills:{},reviews:{},recent:[],mistakes:[],conversation:[]}}
export function chooseExercise(p,session,now=Date.now()){
 const state=practiceState(p),used=new Set(session.used),last=exercises.find(e=>e.id===session.used.at(-1));
 const slots={sat:['choice','graph','speak','detective','draw','teach'],ar:['speak','dictation','builder','listening','conversation','reading'],en:['speak','listening','story','reading','detective','memory']};
 const bossMode=session.boss?slots[session.subject][session.results.length]:null;
 const eligible=exercises.filter(e=>e.subject===session.subject&&(!session.interactiveOnly||(!e.options&&e.mode!=='choice'))&&(!bossMode||e.mode===bossMode)&&(!session.mode||e.mode===session.mode)&&matchesTopic(e,session.topic)&&(!session.difficulty||e.difficulty===session.difficulty)&&!used.has(e.id));
 const rank=e=>{const skill=state.skills[e.subject+':'+e.skills[0]],review=state.reviews[e.id],rate=skill?.assessed?(skill.correct+1)/(skill.assessed+2):.5;return (last?.mode===e.mode?-7:3)+(review?.due&&review.due<=now?5:0)+(state.mistakes.includes(e.id)?3:0)+(review?-1:2)+(1-rate)*4-Math.abs(e.difficulty-(skill?.assessed>=4&&rate>.75?3:skill?.assessed>=3&&rate<.4?1:2))*.6-state.recent.slice(-6).filter(x=>x===e.id).length};
 return eligible.sort((a,b)=>rank(b)-rank(a)||a.id.localeCompare(b.id))[0];
}
export function startPractice(p,b={},now=Date.now()){
 const subject=b.subject||p.preferences?.learningLanguage||'sat';if(!Object.hasOwn(subjects,subject))fail('Fanni tanlang.');
 const available=new Set(modes[subject].map(m=>m[0]));if(b.mode&&b.mode!=='boss'&&!available.has(b.mode))fail('Mashq rejimi topilmadi.');
 if(b.topic&&!exercises.some(e=>e.subject===subject&&e.topic===b.topic))fail('Mavzu topilmadi.');
 const mode=b.mode==='boss'?'':b.mode||'',difficulty=b.mode==='boss'?null:[1,2,3].includes(b.difficulty)?b.difficulty:null;
 const state=practiceState(p),previous=state.sessions[subject];
 if(b.resume&&previous&&!previous.complete)return p;
 const topic=b.mode==='boss'?'':b.topic||'';
 const eligibleCount=exercises.filter(e=>e.subject===subject&&(!b.interactiveOnly||(!e.options&&e.mode!=='choice'))&&(!mode||e.mode===mode)&&matchesTopic(e,topic)&&(!difficulty||e.difficulty===difficulty)).length;
 const requested=[8,10,15,20,30].includes(Number(b.count))?Number(b.count):10;
 const session={id:createIdentity(),subject,mode,interactiveOnly:b.interactiveOnly===true,topic,difficulty,boss:b.mode==='boss',index:0,total:b.mode==='boss'?6:Math.min(requested,eligibleCount),requestedTotal:requested,used:[],results:[],feedback:null,hint:null,hintUsed:false,draft:{},earned:0,startedAt:now,complete:false};
 const first=chooseExercise(p,session,now);if(!first)fail('Bu filtrda mashq yo‘q. Boshqa darajani tanlang.');session.current=first.id;state.sessions[subject]=session;return p;
}
export function getSession(p,subject){const session=practiceState(p).sessions[subject];if(!session)fail('Avval mashqni boshlang.',409);return session}
export function practiceView(p,subject,aiAvailable=false){const state=practiceState(p),session=state.sessions[subject]||null;return {profile:p,subjects,modes,topics:[...new Set(exercises.filter(e=>e.subject===subject).map(e=>e.topic))],session,exercise:session&&!session.complete?publicExercise(exercises.find(e=>e.id===session.current)):null,aiAvailable}}
export function practiceHint(p,b){const s=getSession(p,b.subject);if(s.id!==b.sessionId||s.current!==b.exerciseId||s.complete||s.feedback)fail('Mashq yangilangan. Sahifani qayta oching.',409);s.hint=exercises.find(e=>e.id===s.current).hint;s.hintUsed=true;return p}
export function practiceDraft(p,b){const s=getSession(p,b.subject);if(s.id!==b.sessionId||s.current!==b.exerciseId||s.complete||s.feedback)fail('Mashq yangilangan.',409);s.draft=cleanAnswer(b.answer);return p}
export function cleanAnswer(b={}){if(!b||typeof b!=='object'||Array.isArray(b))fail('Javob shakli noto‘g‘ri.');return {text:String(b.text||'').slice(0,2500),steps:String(b.steps||'').slice(0,1800),reason:String(b.reason||'').slice(0,600),step:Number.isInteger(b.step)?b.step:null,choice:Number.isInteger(b.choice)?b.choice:null,values:Array.isArray(b.values)?b.values.slice(0,3):null,pairs:b.pairs&&typeof b.pairs==='object'?Object.fromEntries(Object.entries(b.pairs).slice(0,12).map(([k,v])=>[k.slice(0,30),String(v).slice(0,30)])):{},transcribed:b.transcribed===true}}
export function answerPractice(p,b,assessment=null,now=Date.now()){
 const s=getSession(p,b.subject);if(s.id!==b.sessionId||s.current!==b.exerciseId||s.complete)fail('Bu mashq allaqachon yangilangan.',409);if(s.feedback)return p;
 const e=exercises.find(e=>e.id===s.current),answer=cleanAnswer(b.answer);if(!answer.text&&answer.choice===null&&!answer.values&&!Object.keys(answer.pairs).length)fail('Avval javob kiriting.');
 const evaluation=evaluateExercise(e,answer),feedback=evaluation.needsAI&&assessment?assessment:evaluation,state=practiceState(p),independent=!s.hintUsed;
 const key=e.subject+':'+e.skills[0],skill=state.skills[key]??={attempts:0,assessed:0,correct:0,independent:0,lastAt:0};skill.attempts++;skill.lastAt=now;
 // Open-ended local self-review and pronunciation never become invented numeric scores.
 if(typeof feedback.correct==='boolean'){skill.assessed++;if(feedback.correct){skill.correct++;if(independent)skill.independent++}}
 const review=state.reviews[e.id],eligible=!review||review.due<=now;let earned=0;
 if(feedback.correct===true&&independent&&eligible){earned=review?5:20;state.reviews[e.id]={due:now+day*[1,3,7,14,30][Math.min(review?.step||0,4)],step:Math.min((review?.step||0)+1,4),lastAt:now};p.xp+=earned;if(p.xp>=200&&!p.unlocked.includes('star'))p.unlocked.push('star');if(p.xp>=600&&!p.unlocked.includes('crown'))p.unlocked.push('crown')}
 if(feedback.correct===false)state.mistakes=[...new Set([...state.mistakes,e.id])];else if(feedback.correct===true)state.mistakes=state.mistakes.filter(id=>id!==e.id);
 state.recent=[...state.recent,e.id].slice(-60);s.used.push(e.id);s.earned+=earned;
 const record={exerciseId:e.id,skill:e.skills[0],correct:feedback.correct,source:feedback.source,independent,earned,at:now};s.results.push(record);
 s.feedback={...feedback,explanation:e.explanation,checklist:e.checklist||[],earned,independent,branch:e.branches?.[answer.choice]||null};delete s.feedback.needsAI;s.draft={};
 const streak=s.results.reduce((n,r)=>r.correct===true&&r.independent?n+1:0,0);p.bestStreak=Math.max(p.bestStreak,streak);
 return p;
}
export function nextPractice(p,b,now=Date.now()){
 const s=getSession(p,b.subject);if(s.id!==b.sessionId||s.current!==b.exerciseId)fail('Mashq yangilangan.',409);if(!s.feedback)fail('Avval javobni tekshiring.');
 const next=s.index+1<s.total?chooseExercise(p,s,now):null;
 if(next){s.current=next.id;s.index++;s.feedback=null;s.hint=null;s.hintUsed=false;s.draft={}}
 else{s.complete=true;s.completedAt=now;const assessed=s.results.filter(r=>typeof r.correct==='boolean'),correct=assessed.filter(r=>r.correct).length;p.history.unshift({id:'interactive:'+s.id,title:`${subjects[s.subject]} · ${s.boss?'Master Challenge':'Interaktiv mashq'}`,percent:assessed.length?Math.round(correct/assessed.length*100):0,correct,total:assessed.length,at:new Date(now).toISOString(),earned:s.earned});p.history=p.history.slice(0,200)}return p;
}
export function exerciseForSession(p,b){const s=getSession(p,b.subject);if(s.id!==b.sessionId||s.current!==b.exerciseId||s.complete)fail('Mashq yangilangan.',409);return exercises.find(e=>e.id===s.current)}
