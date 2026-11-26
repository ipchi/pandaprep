// Authored, answer-checked lessons. Shared by the server and IndexedDB API;
// this is not a generative AI service. Internal answers never cross the API.
import {createIdentity} from './identity.mjs';
export const TUTOR_TOPIC='m13';
export const thresholds=Object.freeze({mastery:80,focused:60,maxRetries:3});
export const reviewDays=Object.freeze([1,3,7,14,30]);
export const skillNames=Object.freeze({slope:'O‘zgarish tezligi (m)',intercept:'Boshlang‘ich qiymat (b)',evaluate:'Modeldan qiymat topish',model:'Jadvaldan model tuzish'});
export const methods=['story','visual','steps'];
const error=(text,status=400)=>{throw Object.assign(new Error(text),{status})};
const pick=(values,rng)=>values[Math.floor(rng()*values.length)];
const shuffle=(values,rng)=>{const out=[...values];for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out};
export function numericAnswer(value){
 if(typeof value!=='string'&&typeof value!=='number')return null;
 const s=String(value).trim().replace(/−/g,'-').replace(',','.');
 if(s.length>32||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:\s*\/\s*[-+]?(?:\d+(?:\.\d*)?|\.\d+))?$/.test(s))return null;
 const [a,b]=s.split('/').map(Number),n=b===undefined?a:a/b;
 return Number.isFinite(n)?n:null;
}
export const linearValue=(m,b,x)=>m*x+b;
function question(kind,rng,id,context='workshop'){
 const m=pick([2,3,4,5,6,7],rng),b=pick([6,8,10,12,14,16],rng),x=pick([3,4,5,6,7,8],rng);
 let prompt,answer,explanation,hint,options,skill;
 const unit=context==='taxi'?1000:1,M=m*unit,B=b*unit;
 if(kind==='slope'){
  skill='slope';prompt=`A delivery service charges C = ${M}d + ${B}, where d is the distance in kilometers and C is the cost ${unit===1000?'in UZS':'in dollars'}. What does ${M} represent?`;
  options=[`Cost for each additional kilometer`,`Cost before traveling any distance`,`Total cost of a ${m}-kilometer trip`,`Maximum possible distance`];answer=options[0];hint='d bir birlikka oshganda C qanchaga oshishini o‘yla.';explanation=`d oldidagi ${M} — har qo‘shimcha kilometr narxi. ${B} esa masofa 0 bo‘lgandagi boshlang‘ich narx.`;
 }else if(kind==='intercept'){
  skill='intercept';prompt=`A bicycle rental costs R = ${m}h + ${b} dollars for h hours. What is the initial fee, in dollars?`;
  answer=b;hint='Boshlang‘ich qiymat uchun h = 0 qo‘y.';explanation=`h = 0 bo‘lsa, R = ${m} × 0 + ${b} = ${b}. Demak, boshlang‘ich to‘lov ${b} dollar.`;
 }else if(kind==='evaluate'){
  skill='evaluate';prompt=`A taxi has a ${B} UZS starting fee and charges ${M} UZS per kilometer. How much does a ${x}-kilometer trip cost, in UZS?`;
  answer=M*x+B;hint='Masofa uchun to‘lovga boshlang‘ich to‘lovni bir marta qo‘sh.';explanation=`C = ${M} × ${x} + ${B} = ${answer} UZS. Boshlang‘ich narx har kilometrga ko‘paytirilmaydi.`;
 }else if(kind==='table'){
  skill='model';prompt=`A linear function has the values f(1) = ${m+b} and f(4) = ${4*m+b}. Which equation defines f?`;
  answer=`f(x) = ${m}x + ${b}`;options=[answer,`f(x) = ${m+1}x + ${b}`,`f(x) = ${m}x + ${m+b}`,`f(x) = ${m*3}x + ${b}`];hint='m = qiymatlar farqi / x lar farqi. So‘ng b ni top.';explanation=`m = (${4*m+b} − ${m+b}) / (4 − 1) = ${m}. b = ${m+b} − ${m} × 1 = ${b}; f(x) = ${m}x + ${b}.`;
 }else if(kind==='rate'){
  skill='slope';prompt=`A linear model gives y = ${m+b} when x = 1 and y = ${m*5+b} when x = 5. What is the rate of change of y with respect to x?`;
  answer=m;hint='y dagi o‘zgarishni x dagi o‘zgarishga bo‘l.';explanation=`Δy / Δx = (${m*5+b} − ${m+b}) / (5 − 1) = ${m*4} / 4 = ${m}.`;
 }else if(kind==='reverse'){
  skill='evaluate';prompt=`A print shop charges ${b} dollars to prepare an order and ${m} dollars per poster. The total is ${m*x+b} dollars. How many posters were printed?`;
  answer=x;hint='Avval bir martalik to‘lovni ayir, so‘ng bir dona narxiga bo‘l.';explanation=`${m}x + ${b} = ${m*x+b}. ${m}x = ${m*x}; x = ${x} ta plakat.`;
 }else if(kind==='transfer'){
  skill='model';const start=pick([60,72,84,96],rng),rate=pick([3,4,5,6],rng),t=pick([2,3,4,5],rng);
  prompt=`A tank contains ${start} liters of water. Water drains at a constant rate. After 2 minutes, ${start-rate*2} liters remain. How many liters remain after ${t+2} minutes in total?`;
  answer=start-rate*(t+2);hint='Kamayish ham chiziqli: tezlik manfiy. 2 daqiqadagi kamayishdan bir daqiqadagini top.';explanation=`Tezlik (${start-rate*2} − ${start}) / 2 = −${rate} litr/daq. Model: V = ${start} − ${rate}t. t = ${t+2} daqiqada ${answer} litr qoladi.`;
 }
 const choices=options?shuffle(options,rng):undefined;
 return {id,skill,conceptType:kind,kind:choices?'choice':'numeric',prompt,language:'en',...(choices?{options:choices}:{}),_tutorAnswer:answer,_tutorExplanation:explanation,_tutorHint:hint};
}
export function createQuestions(stage,sessionId,sequence=0,rng=Math.random,weak=[]){
 const kinds=stage==='discovery'?['slope','intercept','rate']:stage==='guided'?['intercept','evaluate','table']:stage==='transfer'?['transfer']:['intercept','slope','evaluate','rate','table','reverse'];
 const focused=stage==='focused'?Array.from({length:3},(_,i)=>({slope:'rate',intercept:'intercept',evaluate:'reverse',model:'table'})[weak[i%weak.length]]||'evaluate'):kinds;
 return focused.map((k,i)=>question(k,rng,`${sessionId}:${sequence}:${i}`,k==='evaluate'?'taxi':'workshop'));
}
function freshQuestions(s,which,weak=[]){
 s._tutorSeen??=[];const qs=createQuestions(which,s.id,s.sequence,Math.random,weak);
 for(let i=0;i<qs.length;i++){let tries=0;while(s._tutorSeen.includes(qs[i].prompt)&&tries++<100)qs[i]=createQuestions(which,s.id,s.sequence,Math.random,weak)[i];s._tutorSeen.push(qs[i].prompt);}
 s._tutorSeen=s._tutorSeen.slice(-200);return qs;
}
function stage(s,which,weak=[]){s.stage=which;s.sequence++;s.questions=freshQuestions(s,which,weak);s.index=0;s.answers=[];s.feedback=null;s.hint=null;s.hintUsed=false;}
function nextMethod(s){const i=methods.indexOf(s.method);s.method=methods[(i+1)%methods.length];s.methodHistory.push(s.method);s.methodHistory=s.methodHistory.slice(-30);s.concept=s.weakSkills[0]||'slope';}
function lesson(p,topic){if(topic!==TUTOR_TOPIC)error('Bu mavzu uchun interaktiv dars hali tayyor emas.',404);p.lessons??={};p.learningErrors??=[];p.learningAchievements??=[];return p.lessons[topic]??={topicId:topic,masteredAt:null,reviewDue:null,reviewStep:0,awarded:false,history:[],current:null};}
function current(p,topic,b){const l=lesson(p,topic),s=l.current;if(!s||s.id!==b.sessionId)error('Dars yangilangan. Sahifani yangilang.',409);return [l,s];}
export function startLesson(p,topic,{restart=false}={}){
 const l=lesson(p,topic);if(l.current&&l.current.stage!=='complete'&&!restart)return p;
 const now=Date.now(),seen=l.current?._tutorSeen||[];l.current={id:createIdentity(),stage:'discovery',method:'story',methodHistory:['story'],concept:'slope',sequence:0,index:0,questions:[],answers:[],feedback:null,hint:null,hintUsed:false,weakSkills:[],retries:0,checks:0,assessment:null,assessmentHistory:[],paused:false,startedAt:now,reviewEligible:!!l.masteredAt&&!!l.reviewDue&&now>=l.reviewDue,earned:0,_tutorSeen:seen};
 l.current.questions=freshQuestions(l.current,'discovery');return p;
}
export function answerLesson(p,topic,b){
 const [l,s]=current(p,topic,b);if(s.paused)error('Avval darsni davom ettiring.',409);
 const q=s.questions[s.index];if(!q||q.id!==b.questionId||s.feedback)error('Bu javob allaqachon tekshirilgan yoki savol yangilangan.',409);
 const supplied=q.kind==='choice'&&Number.isInteger(b.answer)&&q.options[b.answer]!==undefined?q.options[b.answer]:q.kind==='numeric'?numericAnswer(b.answer):null;
 if(supplied===null)error('Javobni to‘g‘ri shaklda kiriting. Son, o‘nlik yoki kasr mumkin.');
 const correct=typeof q._tutorAnswer==='number'?Math.abs(supplied-q._tutorAnswer)<1e-9:supplied===q._tutorAnswer;
 const at=new Date().toISOString(),independent=correct&&!s.hintUsed;
 s.answers.push({questionId:q.id,skill:q.skill,correct,independent,at});
 s.feedback={correct,independent,studentAnswer:String(supplied),correctAnswer:String(q._tutorAnswer),explanation:q._tutorExplanation,skill:q.skill};
 if(!correct){p.learningErrors.push({topicId:topic,subskillId:q.skill,questionId:q.id,prompt:q.prompt,studentAnswer:String(supplied),correctAnswer:String(q._tutorAnswer),explanation:q._tutorExplanation,attemptNumber:s.retries+1,method:s.method,hintUsed:s.hintUsed,potentialMisconception:`${skillNames[q.skill]}ni yana tekshirish foydali. Bitta javob sababni aniq ko‘rsatmaydi.`,outcome:s.stage,at,resolved:false});p.learningErrors=p.learningErrors.slice(-200);}
 if(s.stage==='transfer'&&independent){
  const first=!l.awarded,now=Date.now();l.masteredAt??=now;
  s.earned=first?100:s.reviewEligible?20:0;l.awarded=true;p.xp+=s.earned;
  if(s.reviewEligible)l.reviewStep=Math.min(l.reviewStep+1,reviewDays.length-1);
  // Early revisits do not postpone a due review or produce rewards.
  if(first||s.reviewEligible)l.reviewDue=now+reviewDays[l.reviewStep]*86400000;
  l.history.unshift({at,percent:s.assessment?.percent??100,independent:true,earned:s.earned,sessionId:s.id});l.history=l.history.slice(0,30);
  for(const e of p.learningErrors)if(e.topicId===topic)e.resolved=true;
  for(const badge of ['Birinchi mavzu','Mustaqil yechim',...(s.retries?['Xatolardan o‘rgandim']:[])])if(!p.learningAchievements.includes(badge))p.learningAchievements.push(badge);
  if(p.xp>=200&&!p.unlocked.includes('star'))p.unlocked.push('star');if(p.xp>=600&&!p.unlocked.includes('crown'))p.unlocked.push('crown');
  s.stage='complete';s.paused=false;
 }
 return p;
}
export function lessonAction(p,topic,b){
 const [,s]=current(p,topic,b),a=b.action;
 if(a==='pause'){s.paused=true;return p;}if(a==='resume'){s.paused=false;return p;}if(s.paused)error('Dars pauzada.',409);
 if(a==='explore'){if(s.stage!=='discovery'||s.feedback)error('Boshlang‘ich savol allaqachon boshlangan.');s.stage='learn';return p;}
 if(a==='hint'){
  const q=s.questions[s.index];if(!q||s.feedback||!['discovery','guided','mastery','focused','transfer'].includes(s.stage))error('Hozir savol yo‘q.');s.hintUsed=true;s.hint=q._tutorHint;return p;
 }
 if(a==='different'){
  if(!['learn','reteach'].includes(s.stage))error('Avval joriy savolni yakunlang.');nextMethod(s);return p;
 }
 if(a==='check'){
  if(!['learn','reteach'].includes(s.stage))error('Avval joriy bosqichni yakunlang.');
  const which=s.stage==='reteach'?(s.assessment?.percent>=thresholds.focused?'focused':'guided'):s.checks?'mastery':'guided';stage(s,which,s.weakSkills);s.checks++;return p;
 }
 if(a!=='next')error('Noma’lum dars amali.');
 if(!s.feedback)error('Avval savolga javob bering.');
 if(s.stage==='transfer'){s.retries++;s.weakSkills=['model'];nextMethod(s);s.stage='reteach';s.feedback=null;return p;}
 if(s.index<s.questions.length-1){s.index++;s.feedback=null;s.hint=null;s.hintUsed=false;return p;}
 const pct=Math.round(s.answers.filter(x=>x.independent).length/s.questions.length*100);
 s.weakSkills=[...new Set(s.answers.filter(x=>!x.independent).map(x=>x.skill))];
 if(s.stage==='discovery'){s.stage='learn';s.concept=s.weakSkills[0]||'slope';}
 else if(s.stage==='guided'){stage(s,'mastery');return p;}
 else{
  s.assessment={percent:pct,correct:s.answers.filter(x=>x.correct).length,independent:s.answers.filter(x=>x.independent).length,total:s.questions.length};s.assessmentHistory.push(s.assessment);s.assessmentHistory=s.assessmentHistory.slice(-30);
  if(pct>=thresholds.mastery){stage(s,'transfer');return p;}
  s.retries++;nextMethod(s);s.stage='reteach';
 }
 s.feedback=null;s.hint=null;s.hintUsed=false;return p;
}
export function publicTutorValue(value){return JSON.parse(JSON.stringify(value,(key,v)=>key.startsWith('_tutor')||['mastery','masteryKnowledge','masteryMatches'].includes(key)?undefined:v));}
