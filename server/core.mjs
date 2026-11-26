import {handleDestinationParty} from './destination-party.mjs';
import {handleDestinationGames} from './destination-games.mjs';
import {saveClassGrades} from './class-grading.mjs';
import {assignmentSubject,latestResult,gradingSubjects} from '../src/grading-model.mjs';
import {isSatExam,examModules,practiceScore} from '../src/sat-exam.mjs';
import {createIdentity} from '../src/identity.mjs';
import {applyNameAnimal,isHippoName,profileAnimal} from '../src/profile-animal.mjs';
import {normalizeBookSelection,bookExercises} from '../src/book.mjs';
import {normalizeBookQuiz,publicBookQuiz,scoreBookQuiz} from '../src/book-quiz.mjs';
import {startLesson,answerLesson,lessonAction,publicTutorValue} from '../src/tutor-engine.mjs';
import {buildStandings} from './standings.mjs';
import {beginGoldQuest,goldQuestReady,chooseChest,chooseTarget,settleGoldQuest,finishGoldQuest,publicGoldQuest} from './gold-quest.mjs';
import {handleJeopardy} from './jeopardy.mjs';
import {handleGalaxy} from './galaxy.mjs';
import {handleDuel} from './duel.mjs';
import {numberAnswer,equivalent} from './practice-evaluation.mjs';
import {isWrittenQuestion} from '../src/solo-answer.mjs';
import {handleMastery} from './mastery/api.mjs';
import {handleMysteryGrid} from './mystery-grid.mjs';
import {recordSoloResult} from './mastery/progress.mjs';
import {gradeBookWritten} from './book-answer.mjs';
import bookContent from '../src/book-exercises.json' with {type:'json'};
import content from '../src/content.json' with { type: 'json' };
import languageContent from '../src/language-content.json' with {type:'json'};
import {cefrQuestions,cefrQuestionsByTopic,cefrTopics} from '../src/cefr-grammar/index.mjs';
import legacyLanguageContent from '../src/legacy-language-content.json' with {type:'json'};
import nameBadges from '../src/name-badges.json' with {type:'json'};
import {calculateStreak} from './streak.mjs';
const nameBadgeIds=new Set(nameBadges.map(badge=>badge.id));
import animalAssets from '../src/animal-assets.json' with { type: 'json' };
const activeQuestions=[...content.questions,...languageContent.questions,...cefrQuestions],questions=[...bookContent.questions,...activeQuestions,...legacyLanguageContent.questions],topics=[...content.topics,...languageContent.topics,...cefrTopics,...legacyLanguageContent.topics];
const reactionKinds=['reaction0','reaction1','reaction2','reaction3','reaction4','reaction5'];
const animalList=Object.keys(animalAssets.skins);
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const id=createIdentity;
const equalText=(a,b)=>{const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);let diff=x.length^y.length;for(let i=0;i<Math.max(x.length,y.length);i++)diff|=(x[i]||0)^(y[i]||0);return diff===0};
const pct=(a,b)=>b?Math.round(a/b*100):0;
const publicQ=q=>q&&({id:q.id,topic:q.topic,section:q.section,...(q.curriculum?{curriculum:q.curriculum}:{}),prompt:q.prompt,passage:q.passage,options:q.options,difficulty:q.difficulty,...(q.book?{book:{id:q.book.id,page:q.book.page,exercise:q.book.exercise,image:q.book.image,kind:q.book.kind,...(q.book.contextImage?{contextImage:q.book.contextImage}:{})}}:{}),...(q.interaction?{interaction:q.interaction}:{})});
const shuffle=a=>{const result=[...a];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}return result};
const code=()=>String(Math.floor(100000+Math.random()*900000));
const normalizeClassImage=value=>{
 if(value===undefined||value===null||value==='')return null;
 if(typeof value!=='string'||value.length>2_000_000||!/^data:image\/(?:png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(value))fail('Sinf rasmi PNG, JPG yoki WEBP formatida va 1.5 MB dan kichik bo‘lsin.');
 return value;
};
const normalizeManualGrade=(value,existing=null)=>{
 if(!value||typeof value!=='object')fail('Oddiy baho formati noto‘g‘ri.');
 const subjectId=String(value.subjectId||'other');
 if(!gradingSubjects.some(subject=>subject.id===subjectId))fail('Fanni tanlang.');
 const title=typeof value.title==='string'?value.title.trim().slice(0,100):'';
 if(title.length<2)fail('Baho mavzusini kiriting.');
 if(!Number.isInteger(value.score)||value.score<1||value.score>5)fail('1 dan 5 gacha butun baho tanlang.');
 const feedback=value.feedback===undefined?(existing?.feedback||''):value.feedback;
 if(typeof feedback!=='string'||feedback.length>1000)fail('Izoh 1000 belgidan oshmasin.');
 return {id:existing?.id||id(),studentToken:String(value.studentToken||''),subjectId,title,score:value.score,feedback:feedback.trim(),at:new Date().toISOString()};
};
export const freshProfile=()=>({role:'student',name:'O‘quvchi',animal:'panda',profileImage:null,xp:0,bestStreak:0,daily:null,attempts:[],mistakes:[],history:[],run:null,classCodes:[],ownedClasses:[],roomCode:null,cosmetic:'classic',unlocked:['classic'],questionRotation:{}});
const questionTopics=new Map(questions.map(q=>[q.id,q.topic]));
const topicStats=(p,t)=>{const a=p.attempts.filter(a=>questionTopics.get(a.qid)===t);return {total:a.length,correct:a.filter(x=>x.correct).length}};
// Each topic has its own shuffle cycle, saved with the learner profile.
// Refill an exhausted cycle without repeating a question inside the current quiz.
function takeQuestions(p,list,count,preferInteractive=false){
  const family=q=>q.solutions?.family||q.id;
  const amount=Math.min(new Set(list.map(family)).size,count),selected=[],picked=new Set(),previous=new Set(p.run?.ids||[]);
  const topicIds=[...new Set(list.map(q=>q.topic))];
  p.questionRotation??={};
  for(const topic of topicIds){
    if(!Array.isArray(p.questionRotation[topic])){
      const past=new Set([...(p.attempts||[]).map(a=>a.qid),...previous]);
      p.questionRotation[topic]=questions.filter(q=>q.topic===topic&&past.has(q.id)).map(q=>q.id);
    }
  }
  if(preferInteractive){
    const roots=list.filter(q=>q.concept==='radicals');
    if(roots.length&&amount>=4){
      const target=Math.min(roots.length,Math.ceil(amount*.4));
      let fresh=shuffle(roots.filter(q=>!p.questionRotation[q.topic].includes(q.id)));
      if(fresh.length<target){for(const q of roots)p.questionRotation[q.topic]=p.questionRotation[q.topic].filter(id=>id!==q.id);fresh=shuffle(roots)}
      for(const q of fresh.slice(0,target)){selected.push(q);picked.add(q.id);p.questionRotation[q.topic].push(q.id)}
    }
    const interactive=shuffle(list.filter(q=>q.interaction&&!p.questionRotation[q.topic].includes(q.id)));
    for(const q of interactive.slice(0,Math.min(2,amount))){selected.push(q);picked.add(q.id);p.questionRotation[q.topic].push(q.id)}
  }
  while(selected.length<amount){
    const usedFamilies=new Set(selected.map(family));
    let available=list.filter(q=>!picked.has(q.id)&&!usedFamilies.has(family(q))&&!p.questionRotation[q.topic].includes(q.id));
    if(!available.length){
      for(const topic of topicIds)if(list.some(q=>q.topic===topic&&!picked.has(q.id))){
        p.questionRotation[topic]=selected.filter(q=>q.topic===topic).map(q=>q.id);
      }
      available=list.filter(q=>!picked.has(q.id)&&!usedFamilies.has(family(q))&&!p.questionRotation[q.topic].includes(q.id));
    }
    const candidates=[...shuffle(available.filter(q=>!previous.has(q.id))),...shuffle(available.filter(q=>previous.has(q.id)))];
    const signature=q=>q.prompt.toLowerCase().replace(/\d+(?:\.\d+)?/g,'#').replace(/\s+/g,' ');
    const seen=new Set(selected.map(signature)),diverse=[],repeated=[];for(const q of candidates){const sig=signature(q);if(seen.has(sig))repeated.push(q);else{seen.add(sig);diverse.push(q)}}
    const batch=[],batchFamilies=new Set();for(const q of [...diverse,...repeated]){if(batchFamilies.has(family(q)))continue;batchFamilies.add(family(q));batch.push(q);if(batch.length>=amount-selected.length)break}
    for(const q of batch){selected.push(q);picked.add(q.id);p.questionRotation[q.topic].push(q.id)}
  }
  const result=[],remaining=shuffle(selected),signature=q=>q.prompt.toLowerCase().replace(/\d+(?:\.\d+)?/g,'#').replace(/\s+/g,' ');
  while(remaining.length){const last=result.at(-1),index=last?remaining.findIndex(q=>signature(q)!==signature(last)):0;result.push(remaining.splice(index<0?0:index,1)[0])}
  if(result.length>1&&result[0].id===p.run?.ids[0])[result[0],result[1]]=[result[1],result[0]];
  return result;
}
function pool(p,b){
  if(b.source==='book'){
    if(b.mode&&b.mode!=='solo')fail('Kitob mashqlarini yakka mashq rejimida oching.');
    if(!Array.isArray(b.topics)||!b.topics.length)fail('Kitob mavzusini tanlang.');
    const selected=new Set(b.topics),list=bookContent.questions.filter(q=>selected.has(q.topic));
    if(!list.length||b.topics.some(t=>!bookContent.questions.some(q=>q.topic===t)))fail('Kitob mavzusi topilmadi.');
    return list;
  }

  const count=Math.min(50,Math.max(1,Math.floor(Number(b.count)||10)));
  if(isSatExam(b.mode))return [
    ...(b.mode!=='exam-math'?takeQuestions(p,content.questions.filter(q=>q.section==='rw'),54):[]),
    ...(b.mode!=='exam-rw'?takeQuestions(p,content.questions.filter(q=>q.section==='math'&&!topics.find(t=>t.id===q.topic)?.legacy),44):[])
  ];
  const selected=b.topics?.length?new Set(b.topics):null,learning=p.preferences?.learningLanguage||'sat';
  if(b.difficulty!==undefined&&!['easy','medium','hard'].includes(b.difficulty))fail('Darajani tanlang.');
  const base=(selected?questions:activeQuestions).filter(q=>(!q.book||b.mode==='mistakes')&&(selected?selected.has(q.topic):(q.curriculum||'sat')===learning));
  let difficulty=b.difficulty;
  const previous=p.run,overlap=previous?.ids?.some(qid=>base.some(q=>q.id===qid));
  if(!difficulty&&b.mode==='solo'&&previous?.mode==='solo'&&previous.complete&&overlap&&previous.ids.length&&previous.answers.filter(a=>a.correct).length*100>previous.ids.length*55){
    const levels=['easy','medium','hard'],prior=previous.difficulty||'easy',next=levels[Math.min(2,Math.max(0,levels.indexOf(prior))+1)];
    if(base.some(q=>q.difficulty===next)&&(!base.some(q=>cefrQuestionsByTopic.has(q.topic))||base.filter(q=>q.difficulty===next).length>=count))difficulty=next;
  }
  const eligible=base.filter(q=>!difficulty||q.difficulty===difficulty);
  b.resolvedDifficulty=difficulty||null;
  if(b.mode==='practice'){
    const ranks=topics.filter(t=>!t.legacy&&eligible.some(q=>q.topic===t.id)).map(t=>({id:t.id,...topicStats(p,t.id)})).sort((a,b)=>(a.total?(a.correct+1)/(a.total+2):0.65)-(b.total?(b.correct+1)/(b.total+2):0.65));
    const weak=new Set(ranks.slice(0,4).map(t=>t.id));
    const weakPool=eligible.filter(q=>weak.has(q.topic)),otherPool=eligible.filter(q=>!weak.has(q.topic));
    const weakCount=Math.min(weakPool.length,Math.ceil(count*.7)),otherCount=Math.min(otherPool.length,count-weakCount);
    return shuffle([...takeQuestions(p,weakPool,Math.min(weakPool.length,count-otherCount)),...takeQuestions(p,otherPool,otherCount)]);
  }
  const list=b.mode==='mistakes'?eligible.filter(q=>p.mistakes.includes(q.id)):eligible;
  if(!list.length)fail('Bu mavzuda savol topilmadi.');
  return b.mode==='mistakes'?shuffle(list).slice(0,count):takeQuestions(p,list,count,b.mode==='solo');
}

function finish(p){
  const r=p.run;if(!r||r.complete)return p;
  let streak=0,best=0;for(const a of r.answers){streak=a.correct?streak+1:0;best=Math.max(best,streak)}
  const correct=r.answers.filter(a=>a.correct).length;r.complete=true;r.earned=correct*20+best*5;r.satScore=practiceScore(r,questions);
  if(r.mode==='daily'&&p.daily===new Date().toISOString().slice(0,10))r.earned=0;
  if(r.mode==='daily')p.daily=new Date().toISOString().slice(0,10);
  p.xp+=r.earned;p.bestStreak=Math.max(p.bestStreak,best);p.attempts.push(...r.answers);
  for(const a of r.answers){p.mistakes=p.mistakes.filter(q=>q!==a.qid);if(!a.correct)p.mistakes.push(a.qid)}
  p.history.unshift({id:r.id,mode:r.mode,title:r.title,percent:pct(correct,r.ids.length),correct,total:r.ids.length,at:new Date().toISOString(),earned:r.earned,...(r.satScore?{satScore:r.satScore}:{})});p.history=p.history.slice(0,200);
  if(p.xp>=200&&!p.unlocked.includes('star'))p.unlocked.push('star');if(p.xp>=600&&!p.unlocked.includes('crown'))p.unlocked.push('crown');return p;
}
const answer=(qid,chosen)=>({qid,chosen,correct:questions.find(q=>q.id===qid)?.correct===chosen,at:new Date().toISOString()});
export function makeApi(db,{resolveMembers=null}={}) {
return async function api(request){
  const u=new URL(request.url), path=u.pathname.replace(/^\/api\/?/,'').split('/').filter(Boolean);
  if(request.method==='OPTIONS')return new Response(null,{status:204});
  const token=request.headers.get('authorization')?.replace(/^Bearer /,'');
  if(!token||!/^[a-f0-9-]{36}$/.test(token))return Response.json({error:'Profil kaliti topilmadi.'},{status:401});
  let b={};try{
    if(request.method!=='GET'){const raw=await request.text();if(raw.length>40000)fail('So‘rov juda katta.');b=raw?JSON.parse(raw):{}}
    const key='learner:'+token,read=async k=>await db.get(k),mutate=async(k,fn,initial)=>db.change(k,value=>{
      const before=JSON.stringify(value),revision=value?.revision||0;
      if(k.startsWith('room:'))for(const player of value?.players||[])applyNameAnimal(player);
      const next=fn(value);
      if(k.startsWith('room:'))for(const player of next?.players||[])applyNameAnimal(player);
      if(k.startsWith('room:')&&next&&JSON.stringify(next)!==before)next.revision=revision+1;
      return next;
    },initial),profile=async()=>applyNameAnimal(await read(key)||freshProfile());
    const reply=v=>Response.json(publicTutorValue(v),{headers:{'Cache-Control':'no-store'}}),updateProfile=fn=>mutate(key,p=>applyNameAnimal(fn(applyNameAnimal(p))),freshProfile());
    if(path[0]==='streak'&&request.method==='GET')return reply(calculateStreak(await profile()));
    if(path[0]==='mystery-rooms')return await handleMysteryGrid({path,request,body:b,token,read,mutate,id,fail});
    if(path[0]==='destination-party')return await handleDestinationParty({path,request,body:b,token,read,mutate,id,fail});
    if(path[0]==='destination-games')return await handleDestinationGames({path,request,body:b,token,read,mutate,id,fail});
    if(path[0]==='duel')return await handleDuel({path,request,body:b,token,read,mutate,id});
    if(path[0]==='sat-mastery')return await handleMastery({path,request,body:b,token,read,mutate,id,fail});
    if(path[0]==='galaxy')return await handleGalaxy({path,request,body:b,token,read,mutate,id});
    if(path[0]==='jeopardy'){
      const result=await handleJeopardy({path,request,body:b,token,read,mutate,id,fail});
      if(result)return result;
    }
    const publishClassResult=async p=>{const r=p.run;if(!r?.complete)return;await recordSoloResult({token,mutate},r);for(const c of p.classCodes){await mutate('class:'+c,cl=>{if(!cl)return cl;const member=cl.members.find(m=>m.token===token);if(member){member.name=p.name;member.animal=p.animal;member.stats=Object.fromEntries(topics.map(t=>[t.id,topicStats(p,t.id)]))}const a=cl.assignments.find(a=>a.id===r.assignmentId);if(a&&!a.results.some(x=>x.run===r.id))a.results.push({token,run:r.id,percent:pct(r.answers.filter(x=>x.correct).length,r.ids.length),at:new Date().toISOString()});return cl})}};
    if(path[0]==='lessons'){
      if(request.method!=='POST')fail('Dars amali uchun POST kerak.',405);
      const actions={start:startLesson,answer:answerLesson,action:lessonAction},action=actions[path[2]];
      if(!Object.hasOwn(actions,path[2]))fail('Dars amali topilmadi.',404);
      return reply(await updateProfile(p=>action(p,path[1],b)));
    }
    if(path[0]==='profile'){
      if(path[1]==='badges'&&path[2]==='purchase')return reply(await updateProfile(p=>{
        p.nameBadgeOwned=Array.isArray(p.nameBadgeOwned)?p.nameBadgeOwned:(p.nameBadge?[p.nameBadge]:[]);const badge=b.id;
        if(!nameBadgeIds.has(badge))fail('Nishon topilmadi.');if(p.nameBadgeOwned.includes(badge))fail('Bu nishon allaqachon sizniki.',409);
        const available=Math.max(0,(Number(p.xp)||0)-(Number(p.nameBadgeSpent)||0));if(available<5000)fail('Nishon uchun 5 000 sarflanmagan XP kerak.',409);
        p.nameBadgeOwned.push(badge);p.nameBadgeSpent=(Number(p.nameBadgeSpent)||0)+5000;return p;
      }));
      if(path[1]==='badges'&&path[2]==='redeem')return reply(await updateProfile(p=>{
        p.nameBadgeOwned=Array.isArray(p.nameBadgeOwned)?p.nameBadgeOwned:(p.nameBadge?[p.nameBadge]:[]);
        if(typeof b.code!=='string'||!equalText(b.code,'Ali aka2012'))fail('Promo kod noto‘g‘ri.');
        p.nameBadgeOwned=[...nameBadgeIds];p.nameBadgePromoRedeemedAt??=Date.now();return p;
      }));
      if(request.method==='GET')return reply(await updateProfile(p=>{p.nameBadgeOwned=Array.isArray(p.nameBadgeOwned)?p.nameBadgeOwned:(p.nameBadge?[p.nameBadge]:[]);p.nameBadgeSpent=Number.isSafeInteger(p.nameBadgeSpent)&&p.nameBadgeSpent>=0?p.nameBadgeSpent:0;return p}));
      return reply(await updateProfile(p=>{
        if(b.name!==undefined){if(typeof b.name!=='string'||b.name.trim().length<2||b.name.length>24)fail('Ism 2–24 ta belgidan iborat bo‘lsin.');p.name=b.name.trim()}
        applyNameAnimal(p);
        if(b.preferences!==undefined){if(!b.preferences||typeof b.preferences!=='object'||Array.isArray(b.preferences))fail('Sozlamalar noto‘g‘ri.');const {theme,language,learningLanguage}=b.preferences;if(theme!==undefined&&!['light','dark'].includes(theme))fail('Ko‘rinishni tanlang.');if(language!==undefined&&!['uz','ru','en'].includes(language))fail('Tilni tanlang.');if(learningLanguage!==undefined&&!['sat','en','ar'].includes(learningLanguage))fail('O‘rganish yo‘nalishini tanlang.');if(learningLanguage&&(p.preferences?.learningLanguage||'sat')!==learningLanguage){const previous=p.preferences?.learningLanguage||'sat';p.curriculumRuns??={};if(p.run&&!p.run.complete)p.curriculumRuns[previous]=p.run;p.run=p.curriculumRuns[learningLanguage]||null;delete p.curriculumRuns[learningLanguage]}p.preferences={...(p.preferences?.learningLanguage?{learningLanguage:p.preferences.learningLanguage}:{}),...(learningLanguage?{learningLanguage}:{}),theme:p.preferences?.theme||'light',language:p.preferences?.language||'uz',...(theme?{theme}:{}),...(language?{language}:{})}}
        p.nameBadgeOwned=Array.isArray(p.nameBadgeOwned)?p.nameBadgeOwned:(p.nameBadge?[p.nameBadge]:[]);
        if(b.nameBadge!==undefined){if(b.nameBadge!==null&&!nameBadgeIds.has(b.nameBadge))fail('Nishonni tanlang.');if(b.nameBadge!==null&&!p.nameBadgeOwned.includes(b.nameBadge))fail('Nishonni avval oling yoki promo koddan foydalaning.',403);p.nameBadge=b.nameBadge}
        if(b.animal!==undefined){if(!animalList.includes(b.animal))fail('Hayvonni tanlang.');if(!isHippoName(p.name))p.animal=b.animal}
        if(b.cosmetic!==undefined){if(!p.unlocked.includes(b.cosmetic))fail('Bu bezak hali ochilmagan.');p.cosmetic=b.cosmetic}
        if(b.profileImage!==undefined)p.profileImage=normalizeClassImage(b.profileImage);
        return p;
      }));
    }
    if(path[0]==='run'){
      if(path[1]==='start'){
        if(b.assignmentId){const p=await profile();let assignment;for(const c of p.classCodes){const cl=await read('class:'+c);assignment=cl?.assignments.find(a=>a.id===b.assignmentId);if(assignment)break}if(!assignment)fail('Bu vazifa sizning sinfingizda topilmadi.',403);if(assignment.kind==='book')fail('Bu kitob vazifasi. Betni ochib, tanlangan misollar yechimini topshiring.');b={...b,topics:assignment.topics,count:assignment.count,title:assignment.title,mode:'assignment'}}
        return reply(await updateProfile(p=>{if(p.run&&!p.run.complete&&!(b.restart===true&&!p.run.modules?.length&&!isSatExam(b.mode)&&b.mode!=='sprint'))fail('Avval boshlangan mashqni yakunlang.',409);const list=pool(p,b),modules=examModules(b.mode,list.length);
        p.run={id:id(),mode:b.mode||'solo',difficulty:b.resolvedDifficulty||null,source:b.source==='book'?'book':null,title:String(b.title||'SAT mashq').slice(0,100),ids:list.map(q=>q.id),answers:[],index:0,complete:false,startedAt:Date.now(),deadline:modules.length?Date.now()+modules[0].seconds*1000:null,drafts:{},flags:[],stage:0,modules,breakUntil:null,earned:0,assignmentId:b.assignmentId};return p}));}
      if(path[1]==='draft')return reply(await updateProfile(p=>{const r=p.run;if(!r||r.complete||!r.modules.length)fail('Faol sinov yo‘q.');const m=r.modules[r.stage];if(!r.ids.slice(m.start,m.end).includes(b.qid))fail('Faqat shu moduldagi savolni o‘zgartirish mumkin.');if(r.breakUntil||Date.now()>r.deadline)fail('Modul vaqti tugadi.');if(b.chosen!==undefined){if(!Number.isInteger(b.chosen)||b.chosen<0||b.chosen>3)fail('Javobni tanlang.');r.drafts[b.qid]=b.chosen}if(b.flag!==undefined)r.flags=b.flag?[...new Set([...r.flags,b.qid])]:r.flags.filter(x=>x!==b.qid);r.index=r.ids.indexOf(b.qid);return p}));
      if(path[1]==='module'){const p=await updateProfile(p=>{const r=p.run;if(!r||r.complete||!r.modules.length)fail('Faol modul yo‘q.');if(b.stage!==r.stage)fail('Bu modul allaqachon yakunlangan.',409);if(r.breakUntil){if(!b.skipBreak&&Date.now()<r.breakUntil)fail('Tanaffus hali tugamadi.');r.breakUntil=null;r.deadline=Date.now()+r.modules[r.stage].seconds*1000;return p}const m=r.modules[r.stage];r.answers.push(...r.ids.slice(m.start,m.end).map(q=>answer(q,r.drafts[q]??-1)));r.stage++;if(r.stage===r.modules.length)finish(p);else{r.index=r.modules[r.stage].start;r.deadline=Date.now()+r.modules[r.stage].seconds*1000;if(r.stage===2){r.breakUntil=Date.now()+600000;r.deadline=null}}return p});await publishClassResult(p);return reply(p)}
      if(path[1]==='answer'){let feedback;const p=await updateProfile(p=>{const r=p.run;if(!r||r.complete||r.modules.length)fail('Faol mashq yo‘q.');const q=questions.find(q=>q.id===r.ids[r.index]);if(b.qid!==q.id)fail('Bu savolga javob allaqachon yuborilgan.',409);let choice=b.chosen,written=null;
        if(r.mode==='solo'&&q.interaction&&b.interaction&&typeof b.interaction==='object'){
         const c=q.interaction,a=b.interaction;let valid=false;
         if(c.kind==='formula')valid=typeof a.text==='string'&&a.text.length<=100&&equivalent(a.text,c.expected);
         else if(c.kind==='repair')valid=a.step===c.step&&typeof a.text==='string'&&a.text.length<=100&&equivalent(a.text,c.expected);
         else if(c.kind==='missing')valid=Array.isArray(a.steps)&&a.steps.length===c.values.length&&a.steps.every((value,i)=>typeof value==='string'&&value.length<=100&&numberAnswer(value)!==null&&Math.abs(numberAnswer(value)-c.values[i])<1e-8);
         else if(c.kind==='graph')valid=Array.isArray(a.values)&&a.values.length===3&&a.values.every((value,i)=>typeof value==='number'&&Number.isFinite(value)&&Math.abs(value-c.values[i])<.01);
         choice=valid?q.correct:-1;
        }
        else if(typeof b.text==='string'&&isWrittenQuestion(q,r.index,r.mode)){if(b.text.length>100)fail('Javob juda uzun.');const given=numberAnswer(b.text),expected=numberAnswer(q.options[q.correct]);written=b.text.trim();choice=q.book?(gradeBookWritten(q,b.text)?q.correct:-1):given!==null&&expected!==null?Math.abs(given-expected)<1e-8?q.correct: -1:equivalent(b.text,q.options[q.correct])?q.correct:-1}
        else if(!Number.isInteger(choice)||choice<0||choice>3)fail('Javobni tanlang.');
        if(r.deadline&&Date.now()>r.deadline)fail('Vaqt tugadi. Sinovni yakunlang.');const a={...answer(q.id,choice),...(written!==null?{text:written}:{})};r.answers.push(a);r.index++;feedback={...q,chosen:choice,isCorrect:a.correct,...(written!==null?{written}: {})};if(r.index===r.ids.length)finish(p);return p});await publishClassResult(p);return reply({profile:p,feedback})}
      if(path[1]==='finish'){const p=await updateProfile(p=>{const r=p.run;if(r&&!r.complete){const done=new Set(r.answers.map(a=>a.qid));r.answers.push(...r.ids.filter(q=>!done.has(q)).map(q=>answer(q,r.drafts[q]??-1)));finish(p)}return p});await publishClassResult(p);return reply(p)}
    }
    if(path[0]==='board'){
      const bk='board:'+token;
      if(path[1]==='start'){
        if(!Array.isArray(b.teams)||b.teams.length<2||b.teams.length>4||b.teams.some(t=>typeof t.name!=='string'||!t.name.trim()||!animalList.includes(t.animal)))fail('2–4 ta jamoa nomini va hayvonini tanlang.');
        let list;await updateProfile(p=>{list=pool(p,{...b,count:16});return p});
        const eventKinds=b.powerups?['gift','baam',...shuffle(['gold','boom','swap','double','steal','give','reset','resetAll','rocket','banana','shark','magnet','heart','trap']).slice(0,2)]:[];const amount=16-eventKinds.length;const deck=Array.from({length:amount},(_,i)=>({qid:list[i%list.length].id,kind:'question',points:[100,150,200,250][i%4],used:false}));deck.push(...eventKinds.map(kind=>({kind,used:false})));
        return reply(await mutate(bk,()=>({id:id(),title:String(b.title||'SAT jamoaviy doska'),teams:b.teams.map(t=>({name:t.name.trim().slice(0,24),animal:t.animal,score:0,answers:[]})),deck:shuffle(deck),turn:0,selected:null,feedback:null,event:null,complete:false})))
      }
      if(request.method==='GET'){const board=await read(bk);if(!board)fail('Doska o‘yini topilmadi.',404);return reply(board)}
      return reply(await mutate(bk,board=>{if(!board||board.complete)fail('Faol doska o‘yini yo‘q.');const team=board.teams[board.turn];
        if(path[1]==='pick'){if(board.selected!==null)fail('Avval ochilgan katakni yakunlang.');if(!Number.isInteger(b.index)||!board.deck[b.index]||board.deck[b.index].used)fail('Boshqa katakni tanlang.');board.selected=b.index;board.feedback=null;board.event=null;const cell=board.deck[b.index];if(cell.kind!=='question'){
          const other=board.teams.filter(t=>t!==team).sort((a,b)=>b.score-a.score)[0],amount=[50,100,150][Math.floor(Math.random()*3)];let event;
          const set=(title,text,icon,positive=true)=>event={title,text,icon,positive};
          switch(cell.kind){
            case 'bonus':case 'gift':team.score+=amount;set('Sovg‘a!',`${team.name} +${amount} ball oldi.`,'🎁');break;
            case 'baam':team.score-=amount;set('Baam!',`${team.name} −${amount} ball yo‘qotdi.`,'💣',false);break;
            case 'gold':team.score+=250;set('Oltin topildi!',`${team.name} +250 ball oldi.`,'🪙');break;
            case 'boom':team.score-=150;set('Boom! −150',`${team.name} ballaridan 150 ayirildi.`,'💥',false);break;
            case 'swap':[team.score,other.score]=[other.score,team.score];set('Ballar almashdi!',`${team.name} va ${other.name} ballari almashdi.`,'🔄');break;
            case 'double':team.score*=2;set('Yulduz: ×2!',`${team.name} ballari ikki baravar bo‘ldi.`,'⭐');break;
            case 'steal':{const taken=Math.max(0,other.score);team.score+=taken;other.score-=taken;set('Barcha ballarni olish!',`${other.name}dan ${taken} ball ${team.name}ga o‘tdi.`,'🦊');break}
            case 'magnet':{const taken=Math.min(amount,Math.max(0,other.score));team.score+=taken;other.score-=taken;set('Magnit!',`${other.name}dan ${taken} ball olindi.`,'🧲');break}
            case 'give':{const given=Math.min(amount,Math.max(0,team.score));team.score-=given;other.score+=given;set('Ball sovg‘a qilish',`${other.name}ga ${given} ball berdingiz.`,'🛟',false);break}
            case 'heart':other.score+=100;set('Raqibga sovg‘a',`${other.name} +100 ball oldi.`,'💜',false);break;
            case 'shark':for(const t of board.teams)if(t!==team)t.score-=amount;set('Akula hujumi!',`Boshqa jamoalar −${amount} ball yo‘qotdi.`,'🦈');break;
            case 'reset':team.score=0;set('O‘chirg‘ich!',`${team.name}ning ballari nolga qaytdi.`,'🧽',false);break;
            case 'resetAll':for(const t of board.teams)t.score=0;set('Hamma noldan!',`Barcha jamoalarning ballari nolga qaytdi.`,'🌀',false);break;
            case 'rocket':team.score=Math.max(...board.teams.map(t=>t.score))+50;set('Raketa!',`${team.name} birinchi o‘ringa chiqdi!`,'🚀');break;
            case 'banana':team.score=Math.min(...board.teams.map(t=>t.score))-50;set('Banan!',`${team.name} oxirgi o‘ringa tushdi.`,'🍌',false);break;
            default:set('Qopqon!',`Bu navbatda savol ham, ball ham yo‘q.`,'🕳️',false);
          }cell.used=true;board.event=event;
        }}
        else if(path[1]==='answer'){const cell=board.deck[board.selected];if(!cell||cell.used||cell.kind!=='question')fail('Avval savol katagini oching.');if(!Number.isInteger(b.chosen)||b.chosen<0||b.chosen>3)fail('Javob tanlang.');const a=answer(cell.qid,b.chosen),q=questions.find(q=>q.id===cell.qid);team.answers.push(a);if(a.correct)team.score+=cell.points||100;cell.used=true;board.feedback={...q,chosen:b.chosen,isCorrect:a.correct,points:cell.points||100}}
        else if(path[1]==='next'){if(board.selected===null||!board.deck[board.selected]?.used)fail('Avval katakni yakunlang.');board.selected=null;board.feedback=null;board.event=null;board.turn=(board.turn+1)%board.teams.length;board.complete=board.deck.every(c=>c.used)}
        else fail('Doska amali topilmadi.',404);return board;
      }))
    }
    if(path[0]==='rooms'){
      if(path[1]==='create'){if(request.method!=='POST')fail('Xona yaratish uchun POST kerak.',405);if(b.gameMode!==undefined&&!['kahoot','gold-quest'].includes(b.gameMode))fail('O‘yin rejimini tanlang.');if(b.controllerMode!==undefined&&typeof b.controllerMode!=='boolean')fail('Controller Mode holati noto‘g‘ri.');let list;await updateProfile(p=>{list=pool(p,b);return p});let c;do{c=code()}while(await read('room:'+c));await mutate('room:'+c,()=>({code:c,host:token,gameMode:b.gameMode||'kahoot',controllerMode:b.gameMode!=='gold-quest'&&b.controllerMode===true,ids:list.map(q=>q.id),players:[],status:'lobby',round:0,seconds:b.gameMode==='gold-quest'?Math.min(120,Math.max(15,Number(b.seconds)||20)):20,deadline:null,createdAt:Date.now(),reactions:[],auto:false,nextAt:null,topicTitle:String(b.title||'SAT Quiz')}));await updateProfile(p=>({...p,roomCode:c}));return reply({code:c})}
      const c=path[1];if(!/^\d{6}$/.test(c||''))fail('6 xonali xona kodini kiriting.');let r=await read('room:'+c);if(!r)fail('Bu kodli xona topilmadi.',404);if(Date.now()-r.createdAt>86400000)fail('Xona muddati tugagan.',410);
      const roomMember=room=>room.host===token||room.players.some(p=>p.token===token);
      const requireHost=room=>{if(room.host!==token)fail('Faqat boshlovchi boshqaradi.',403)};
      const requirePlayer=room=>{const player=room.players.find(p=>p.token===token);if(!player)fail('Avval xonaga ulaning.',403);return player};
      // Check membership before time-driven mutations, including rejected outsider requests.
      if(!['join','skins'].includes(path[2])&&!roomMember(r))fail('Avval xonaga qo‘shiling.',403);
      if(path[2]&&path[2]!=='skins'&&request.method!=='POST')fail('O‘yin amali uchun POST kerak.',405);
      const revealDelay=room=>Math.max(5000,3100+room.players.length*750);
      const startRound=(room,now)=>{if((room.gameMode||'kahoot')==='kahoot')room.seconds=20;room.status='question';room.deadline=now+room.seconds*1000;room.nextAt=null;room.goldEvents=[];room.standingsBeforeRound={round:room.round,players:buildStandings(room,room.round,false).standings};return room};
      const closeRound=(room,now)=>{room.status=room.round===room.ids.length-1?'finished':'reveal';room.nextAt=room.status==='reveal'&&room.auto?now+revealDelay(room):null};
      const reveal=(room,force=false)=>{
        for(const player of room.players)player.id||=id();
        const now=Date.now();
        if(room.status==='question'&&(force||now>=room.deadline||room.players.every(p=>p.answers[room.round]))){
          if(room.standingsBeforeRound?.round!==room.round)room.standingsBeforeRound={round:room.round,players:buildStandings(room,room.round,false).standings};
          const q=questions.find(q=>q.id===room.ids[room.round]);
          for(const p of room.players){const a=p.answers[room.round];if(a&&!a.scored){a.correct=a.chosen===q.correct;a.scored=true;const maximum=q.difficulty==='hard'?2000:1000,elapsed=Math.max(0,a.at-(room.deadline-room.seconds*1000));a.points=room.gameMode==='gold-quest'?0:a.correct?(elapsed<500?maximum:Math.round(maximum*(1-Math.min(1,elapsed/(room.seconds*1000))/2))):0;p.score+=a.points}}
          if(room.gameMode==='gold-quest')beginGoldQuest(room,now);else closeRound(room,now);
        }
        if(room.status==='chests'){
          if(force||now>=room.goldQuestDeadline)settleGoldQuest(room);
          if(goldQuestReady(room)){finishGoldQuest(room);closeRound(room,now)}
        }
        if(!force&&room.status==='reveal'&&room.auto&&room.nextAt&&now>=room.nextAt){room.round++;startRound(room,now)}
        return room;
      };
      if(path[2]==='auto')r=await mutate('room:'+c,r=>{requireHost(r);if(typeof b.enabled!=='boolean')fail('Auto rejim holatini tanlang.');if(r.auto===b.enabled)return reveal(r);r.auto=b.enabled;r.nextAt=r.status==='reveal'&&b.enabled?Date.now()+revealDelay(r):null;return reveal(r)});
      if(path[2]==='skins'){
        if(request.method!=='GET')fail('Skinlarni ko‘rish uchun GET so‘rovi kerak.',405);
        r=await mutate('room:'+c,room=>room);
        return reply({status:r.status,host:r.host===token,taken:[...new Set(r.players.filter(p=>p.token!==token).map(p=>p.animal))],mine:r.players.find(p=>p.token===token)?.animal??null});
      }
      let joinedProfile;
      if(path[2]==='join'){
        const p=await profile(),name=b.name??p.name;
        if(typeof name!=='string'||name.trim().length<2||name.length>24)fail('Ism 2–24 ta belgidan iborat bo‘lsin.');
        if(b.animal!==undefined&&!animalList.includes(b.animal))fail('Hayvonni tanlang.');
        const joining=applyNameAnimal({...p,name:name.trim()}),locked=isHippoName(joining.name);
        if(b.animal!==undefined&&!locked)joining.animal=b.animal;
        const animal=joining.animal;
        r=await mutate('room:'+c,r=>{
          if(r.status!=='lobby')fail('O‘yin boshlangan; yangi xonaga qo‘shiling.');
          if(r.host===token)fail('Siz bu xonaning boshlovchisisiz. O‘yinchi boshqa telefon yoki brauzer profilidan ulansin. Oddiy boshqa oyna ham shu profilni ishlatadi.');
          if(!r.players.some(x=>x.token===token)){
            if(!locked&&r.players.some(x=>x.animal===animal))fail('Bu skinni boshqa o‘yinchi olib bo‘lgan. Boshqa skin tanlang.',409);
            if(r.players.length>=Math.min(40,animalList.length))fail('Xonadagi barcha skinlar band.',409);
            r.players.push({id:id(),token,name:joining.name,animal,...(locked?{preferredAnimal:joining.preferredAnimal}:{}),score:0,answers:[],answerChanges:0});
          }
          return r;
        });
        const player=r.players.find(p=>p.token===token);
        joinedProfile=await updateProfile(p=>{p.name=player.name;applyNameAnimal(p);if(!isHippoName(p.name))p.animal=player.animal;p.roomCode=c;return p});
      }
      if(['start','next','skip'].includes(path[2]))r=await mutate('room:'+c,r=>{
        requireHost(r);
        if(path[2]!=='start'&&(path[2]==='skip'||b.round!==undefined)&&b.round!==r.round)fail('Bu savol allaqachon almashgan.',409);
        if(path[2]==='start'){
          if(r.status!=='lobby')fail('O‘yin allaqachon boshlangan.');
          if(!r.players.length)fail('Kamida bitta haqiqiy o‘yinchi ulansin.');
        }else if(path[2]==='skip'){
          if((r.gameMode||'kahoot')==='kahoot'){if(r.status!=='question')fail('Faol savol yo‘q.',409);return reveal(r,true);}
          if(!['question','chests','reveal'].includes(r.status))fail('Faol savol yo‘q.',409);
          reveal(r,true);
          if(r.status==='finished')return r;
          r.round++;
        }else{
          reveal(r);
          if(b.round!==undefined&&b.round!==r.round)fail('Bu savol allaqachon almashgan.',409);
          if(r.status!=='reveal')fail('Joriy savol yakunlanishini kuting.');
          r.round++;
        }
        if(r.round>=r.ids.length){r.status='finished';r.nextAt=null;return r}
        return startRound(r,Date.now());
      });
      if(path[2]==='answer')r=await mutate('room:'+c,r=>{
        const p=requirePlayer(r);
        if(b.round!==r.round||r.status!=='question'||Date.now()>=r.deadline)fail('Bu savol vaqti tugagan.');
        if(!Number.isInteger(b.chosen)||b.chosen<0||b.chosen>3)fail('Javobni tanlang.');
        const existing=p.answers[r.round];
        if(existing){
          if(b.change!==true)fail('Javob allaqachon yuborilgan.',409);
          if(existing.chosen===b.chosen)return r;
          if((p.answerChanges||0)>=2)fail('Javobni qayta belgilash limiti tugadi.',409);
          p.answerChanges=(p.answerChanges||0)+1;
        }else if(b.change===true)fail('Avval javob belgilang.',409);
        p.answers[r.round]={chosen:b.chosen,at:Date.now()};
        return reveal(r);
      });
      if(path[2]==='chest'||path[2]==='target')r=await mutate('room:'+c,r=>{
        const player=requirePlayer(r);
        if(r.gameMode!=='gold-quest')fail('Bu xona Gold Quest rejimida emas.');
        if(b.round!==r.round)fail('Bu sandiq vaqti tugagan.',409);
        if(r.status!=='chests'||Date.now()>=r.goldQuestDeadline)fail('Sandiq tanlash vaqti tugagan.',409);
        if(path[2]==='chest')chooseChest(r,player,b.index);else chooseTarget(r,player,b.targetId);
        return reveal(r);
      });
      if(path[2]==='react'){const learner=await profile();r=await mutate('room:'+c,r=>{const player=r.players.find(p=>p.token===token);if(r.host!==token&&!player)fail('Avval xonaga ulaning.',403);if(!reactionKinds.includes(b.kind))fail('Reaksiyani tanlang.');const now=Date.now();r.reactions=(r.reactions||[]).filter(e=>now-e.at<6000);if(r.reactions.some(e=>e.sender===token&&now-e.at<600))fail('Bir oz kutib, yana reaksiya yuboring.',429);if(b.eventId&&(!/^[a-f0-9-]{36}$/.test(b.eventId)))fail('Reaksiya kalitini tekshiring.');r.reactions.push({id:b.eventId||id(),sender:token,name:player?.name||learner.name,kind:b.kind,at:now});r.reactions=r.reactions.slice(-24);return r})}
      if(!roomMember(r))fail('Avval xonaga qo‘shiling.',403);r=await mutate('room:'+c,room=>{if(!roomMember(room))fail('Avval xonaga qo‘shiling.',403);for(const player of room.players)player.id||=id();return reveal(room)});
      if(r.status==='finished'&&r.players.some(p=>p.token===token)){const p=await updateProfile(p=>{const rid='room:'+c;if(p.history.some(h=>h.id===rid))return p;const player=r.players.find(x=>x.token===token),active=p.run&&!p.run.complete?p.run:null;p.run={id:rid,mode:'live',title:r.topicTitle,ids:r.ids,answers:r.ids.map((q,i)=>answer(q,player.answers[i]?.chosen??-1)),complete:false,earned:0,startedAt:r.createdAt};finish(p);if(active)p.run=active;return p});await publishClassResult(p)}
      const resultRound=Math.min(r.round,r.ids.length-1),q=questions.find(q=>q.id===r.ids[resultRound]),me=r.players.find(p=>p.token===token);
      const closed=r.status==='reveal'||r.status==='finished',rankings=buildStandings(r,resultRound,closed);
      let roundResult=null;
      if(closed&&q){
        const counts=q.options.map((_,i)=>r.players.filter(p=>p.answers[resultRound]?.chosen===i).length),answered=r.players.filter(p=>p.answers[resultRound]).length,mine=me?.answers[resultRound],maximum=q.difficulty==='hard'?2000:1000;
        const myStanding=me?rankings.standings.find(p=>p.id===me.id):null;
        let wrongStreak=0;for(let i=resultRound;i>=0;i--){const a=me?.answers[i];if(!a||a.correct)break;wrongStreak++}
        roundResult={round:resultRound,options:q.options,correctAnswer:q.correct,explanation:q.explanation,counts,correct:counts[q.correct],wrong:answered-counts[q.correct],unanswered:r.players.length-answered,total:r.players.length,percent:pct(counts[q.correct],r.players.length),allAnswered:answered===r.players.length,...rankings,
          me:me?{chosen:mine?.chosen??null,correct:!!mine?.correct,wrongStreak,points:r.gameMode==='gold-quest'?(r.goldRoundDeltas?.players[me.id]||0):(mine?.points||0),rank:myStanding.rank,previousRank:myStanding.previousRank,maximum:r.gameMode==='gold-quest'?0:maximum,basePoints:r.gameMode==='gold-quest'?0:mine?.correct?maximum:0,timeAdjustment:r.gameMode==='gold-quest'?0:mine?.correct?maximum-(mine.points||0):0}:null};
      }
      let learning=null;
      if(r.status==='finished'&&me){
        const results=r.ids.map((qid,i)=>({topic:questions.find(q=>q.id===qid)?.topic,correct:!!me.answers[i]?.correct}));
        const weakTopics=[...new Set(results.map(a=>a.topic))].map(topic=>({id:topic,title:topics.find(t=>t.id===topic)?.title||topic,correct:results.filter(a=>a.topic===topic&&a.correct).length,total:results.filter(a=>a.topic===topic).length})).filter(t=>t.correct<t.total).sort((a,b)=>a.correct/a.total-b.correct/b.total);
        learning={weakTopics,strongFinish:r.ids.length>=3&&r.ids.slice(-3).every((_,i)=>me.answers[r.ids.length-3+i]?.correct)};
      }
      const hostView=r.host===token,controllerPlayer=!!r.controllerMode&&!hostView;
      const controllerResult=controllerPlayer&&closed&&me?{chosen:me.answers[resultRound]?.chosen??null,correct:!!me.answers[resultRound]?.correct,points:me.answers[resultRound]?.points||0,rank:rankings.standings.find(p=>p.id===me.id)?.rank??null}:null;
      return reply({...(joinedProfile?{profile:joinedProfile}:{}),revision:r.revision||0,gameMode:r.gameMode||'kahoot',controllerMode:!!r.controllerMode,answerSlots:controllerPlayer&&r.status==='question'&&q?Array.from({length:q.options.length},(_,i)=>i):undefined,controllerResult,changesLeft:Math.max(0,2-(me?.answerChanges||0)),goldQuest:controllerPlayer?null:publicGoldQuest(r,me),goldEvents:controllerPlayer?[]:r.goldEvents||[],meId:me?.id??null,learning:controllerPlayer?null:learning,auto:!!r.auto,nextAt:r.nextAt??null,roundResult:controllerPlayer?null:roundResult,reactions:(r.reactions||[]).filter(e=>Date.now()-e.at<6000).map(({sender,...e})=>e),code:r.code,host:hostView,status:r.status,round:r.round,total:r.ids.length,title:controllerPlayer?'Jonli quiz':r.topicTitle,deadline:r.deadline,seconds:r.seconds,
        players:controllerPlayer?[]:r.players.map(p=>({id:p.id,isMe:p.token===token,name:p.name,animal:p.animal,score:p.score,rank:rankings.standings.find(s=>s.id===p.id)?.rank,correct:p.answers.filter(a=>a?.correct).length,answered:!!p.answers[r.round],roundCorrect:r.status==='reveal'?!!p.answers[r.round]?.correct:false,percent:pct(p.answers.filter(a=>a?.correct).length,r.ids.length)})),
        question:controllerPlayer?null:r.status==='question'?publicQ(q):r.status==='reveal'?q:null,selected:me?.answers[r.round]?.chosen??null,serverNow:Date.now()});
    }
    if(path[0]==='classes'){
      if(path[1]==='grades'&&path.length===2){
        if(request.method!=='GET')fail('Baholarni GET orqali oling.',405);
        const p=await profile(),grades=[];
        for(const c of new Set(p.classCodes)){
          const cl=await read('class:'+c);
          if(!cl?.members.some(m=>m.token===token))continue;
          const teacher=await read('learner:'+cl.owner);
          for(const a of cl.assignments){
            const result=latestResult(a.results,token);
            if(result?.grade)grades.push({classCode:cl.code,className:cl.name,assignmentId:a.id,title:a.title,book:a.book,grade:result.grade,awaitingReview:result.grade.submissionId!==result.run,teacherName:teacher?.name||'Sinf ustozi',subject:assignmentSubject(a,topics),courseTitle:a.courseTitle||'',submittedAt:result.at,scorePercentage:result.percent,kind:a.quiz||a.kind!=='book'?'test':'assignment',answers:result.answers,questionResults:result.questionResults});
          }
          for(const manual of cl.manualGrades||[]){
            if(manual.studentToken!==token)continue;
            const subject=gradingSubjects.find(item=>item.id===manual.subjectId)||gradingSubjects.find(item=>item.id==='other');
            grades.push({classCode:cl.code,className:cl.name,assignmentId:'manual:'+manual.id,title:manual.title,grade:{score:manual.score,maxScore:5,feedback:manual.feedback,at:manual.at,submissionId:manual.id},awaitingReview:false,teacherName:teacher?.name||'Sinf ustozi',subject,submittedAt:manual.at,kind:'manual'});
          }
        }
        return reply(grades.sort((a,b)=>b.grade.at.localeCompare(a.grade.at)));
      }
      if(path[1]==='create'){
       if(typeof b.name!=='string'||b.name.trim().length<2)fail('Sinf nomini kiriting.');
       const image=normalizeClassImage(b.image),selected=resolveMembers&&Array.isArray(b.memberIds)&&b.memberIds.length?await resolveMembers(b.memberIds):[];
       let c;do{c=code()}while(await read('class:'+c));
       const members=selected.map(member=>({token:member.id,name:member.name,animal:member.animal,stats:Object.fromEntries(topics.map(t=>[t.id,{correct:0,total:0}]))}));
       await mutate('class:'+c,()=>({code:c,name:b.name.trim().slice(0,60),...(image?{image}:{}),owner:token,members,assignments:[]}));
       await updateProfile(p=>({...p,role:p.role==='teacher'?'teacher':p.role,ownedClasses:[...new Set([...p.ownedClasses,c])]}));
       await Promise.all(selected.map(member=>mutate('learner:'+member.id,p=>p?{...p,classCodes:[...new Set([...(p.classCodes||[]),c])]}:p,freshProfile())));
       return reply({code:c,members:members.length});
      }
      if(path[1]==='join'){const c=String(b.code),cl=await read('class:'+c);if(!cl)fail('Sinf kodi topilmadi.',404);const p=await profile();if(cl.owner===token)fail('Bu sinf o‘zingizniki.');await mutate('class:'+c,cl=>{if(!cl.members.some(m=>m.token===token))cl.members.push({token,name:p.name,animal:p.animal,stats:Object.fromEntries(topics.map(t=>[t.id,topicStats(p,t.id)]))});return cl});return reply(await updateProfile(p=>({...p,classCodes:[...new Set([...p.classCodes,c])]})))}
      if(path[2]==='manual-grades'&&path.length===3){
        if(request.method!=='POST')fail('Oddiy bahoni POST orqali saqlang.',405);
        let saved;
        await mutate('class:'+path[1],cl=>{
          if(!cl)fail('Sinf topilmadi.',404);if(cl.owner!==token)fail('O‘qituvchi ruxsati kerak.',403);
          const member=cl.members.find(item=>item.token===String(b.studentToken||''));if(!member)fail('O‘quvchi bu sinfda topilmadi.',404);
          const existing=b.id?((cl.manualGrades||[]).find(item=>item.id===b.id)||null):null;
          if(existing&&existing.studentToken!==member.token)fail('Oddiy baho egasi noto‘g‘ri.',403);
          const next=normalizeManualGrade(b,existing);next.studentToken=member.token;
          cl.manualGrades??=[];
          if(existing){Object.assign(existing,next);saved=existing}else{cl.manualGrades.unshift(next);saved=next}
          return cl;
        });
        return reply({ok:true,grade:saved});
      }
      if(path[2]==='assignment'&&path[4]==='quiz'&&path.length===5){
        if(request.method!=='POST')fail('Test tayyorlash uchun POST kerak.',405);
        await mutate('class:'+path[1],cl=>{
          if(!cl)fail('Sinf topilmadi.',404);if(cl.owner!==token)fail('O‘qituvchi ruxsati kerak.',403);
          const a=cl.assignments.find(a=>a.id===path[3]);if(!a||a.kind!=='book')fail('Kitob vazifasi topilmadi.',404);
          if(a.quiz)fail('Test allaqachon tayyor. Yangi test uchun alohida vazifa bering.',409);
          try{a.quiz=normalizeBookQuiz(a.book,b.quiz)}catch(e){fail(e.message)}
          return cl;
        });return reply({ok:true});
      }
      if(path[2]==='assignment'&&path[4]==='test-submit'&&path.length===5){
        if(request.method!=='POST')fail('Test javoblarini POST orqali yuboring.',405);
        let result;
        await mutate('class:'+path[1],cl=>{
          if(!cl)fail('Sinf topilmadi.',404);if(!cl.members.some(m=>m.token===token))fail('Avval sinfga o‘quvchi sifatida ulaning.',403);
          const a=cl.assignments.find(a=>a.id===path[3]);if(!a||a.kind!=='book'||!a.quiz)fail('Bu vazifa uchun test hali tayyorlanmagan.',409);
          let score;try{score=scoreBookQuiz(a.quiz,b.choices)}catch(e){fail(e.message)}
          const index=a.results.findIndex(r=>r.token===token),previous=a.results[index];
          if(previous?.choices){if(JSON.stringify(previous.choices)!==JSON.stringify(score.choices))fail('Test topshirilgan. Natija va ustoz bahosini ko‘rishingiz mumkin.',409);result=previous;return cl;}
          result={token,run:id(),kind:'book',...score,at:new Date().toISOString(),...(previous?.grade?{grade:previous.grade}:{}),...(previous?.answers?{previousWork:{answers:previous.answers,run:previous.run,at:previous.at,...(previous.grade?{grade:previous.grade}:{})}}:{})};
          if(index>=0)a.results[index]=result;else a.results.push(result);
          return cl;
        });return reply({ok:true,result});
      }
      if(path[2]==='assignment'&&path[4]==='book-submit'&&path.length===5){
        if(request.method!=='POST')fail('Yechimlarni POST orqali yuboring.',405);
        await mutate('class:'+path[1],cl=>{
          if(!cl)fail('Sinf topilmadi.',404);
          if(!cl.members.some(m=>m.token===token))fail('Bu sinfga o‘quvchi sifatida ulanishingiz kerak.',403);
          const assignment=cl.assignments.find(a=>a.id===path[3]);
          if(!assignment||assignment.kind!=='book')fail('Kitob vazifasi topilmadi.',404);
          if(assignment.quiz)fail('Bu vazifa test shaklida. Variantlarni tanlab topshiring.',409);
          const numbers=bookExercises(assignment.book),answers={};let size=0;
          for(const n of numbers){const value=b.answers?.[n];if(typeof value!=='string'||!value.trim()||value.length>4000)fail('Har bir tanlangan misol uchun yechim yozing (4000 belgigacha).');answers[n]=value.trim();size+=value.length;}
          if(size>30000)fail('Yechimlar juda uzun. Jami 30 000 belgigacha yozing.');
          const existing=assignment.results.findIndex(r=>r.token===token),previous=assignment.results[existing];
          if(previous&&JSON.stringify(previous.answers)===JSON.stringify(answers))return cl;
          const result={token,run:id(),kind:'book',percent:null,answers,at:new Date().toISOString(),...(previous?.grade?{grade:previous.grade}:{})};
          if(existing>=0)assignment.results[existing]=result;else assignment.results.push(result);
          return cl;
        });return reply({ok:true});
      }
      if(path[2]==='grades'&&path.length===3){
        if(request.method!=='POST')fail('Baholarni saqlash uchun POST kerak.',405);
        let saved;
        await mutate('class:'+path[1],cl=>{saved=saveClassGrades(cl,token,b.changes);return cl});
        return reply({ok:true,saved});
      }
      if(path[2]==='assignment'&&path[4]==='grade'&&path.length===5){
        if(request.method!=='POST')fail('Baho qo‘yish uchun POST kerak.',405);
        let saved;
        await mutate('class:'+path[1],cl=>{saved=saveClassGrades(cl,token,[{...b,assignmentId:path[3]}],{legacy:true});return cl});
        return reply({ok:true,grade:saved[0].grade});
      }
      if(path[2]==='assignment'&&path.length===3){
        if(request.method!=='POST')fail('Vazifa yaratish uchun POST kerak.',405);
        await mutate('class:'+path[1],cl=>{
          if(!cl)fail('Sinf topilmadi.',404);if(cl.owner!==token)fail('O‘qituvchi ruxsati kerak.',403);
          if(typeof b.title!=='string'||!b.title.trim())fail('Vazifa nomini kiriting.');
          const subjectId=b.subjectId===undefined?undefined:String(b.subjectId);
          if(subjectId&&!gradingSubjects.some(s=>s.id===subjectId))fail('Fan noto‘g‘ri tanlangan.');
          const metadata={...(subjectId?{subjectId}:{}),...(typeof b.courseTitle==='string'&&b.courseTitle.trim()?{courseTitle:b.courseTitle.trim().slice(0,80)}:{})};
          if(b.kind==='book'){
            let book;try{book=normalizeBookSelection(b.book)}catch(e){fail(e.message)}
            let quiz;if(b.quiz!==undefined)try{quiz=normalizeBookQuiz(book,b.quiz)}catch(e){fail(e.message)}
            cl.assignments.unshift({...metadata,id:id(),title:b.title.trim().slice(0,100),kind:'book',book,...(quiz?{quiz}:{}),topics:[],count:bookExercises(book).length,due:String(b.due||''),results:[]});
          }else{
            if(!Array.isArray(b.topics)||!b.topics.length||b.topics.some(t=>!topics.some(x=>x.id===t)))fail('Vazifa mavzularini kiriting.');
            cl.assignments.unshift({...metadata,id:id(),title:b.title.slice(0,100),topics:b.topics,count:Math.min(30,Math.max(1,Number(b.count)||10)),due:String(b.due||''),results:[]});
          }return cl;
        });return reply({ok:true});
      }
      const p=await profile(),cls=await Promise.all([...new Set([...p.ownedClasses,...p.classCodes])].map(c=>read('class:'+c)));return reply(cls.filter(cl=>cl&&(cl.owner===token||cl.members.some(m=>m.token===token))).map(cl=>({code:cl.code,name:cl.name,image:cl.image||null,teacher:cl.owner===token,members:cl.owner===token?cl.members.map(m=>({...m,animal:profileAnimal(m.name,m.animal)})):cl.members.map(m=>({name:m.name,animal:profileAnimal(m.name,m.animal),token:m.token===token?token:'',stats:{}})),assignments:cl.assignments.map(a=>({...a,...(a.quiz&&cl.owner!==token?{quiz:publicBookQuiz(a.quiz)}:{}),results:cl.owner===token?a.results:a.results.filter(r=>r.token===token)})),manualGrades:(cl.manualGrades||[]).filter(g=>cl.owner===token||g.studentToken===token)})));
    }
    fail('So‘rov topilmadi.',404);
  }catch(e){if(!e.status)console.error('PandaPrep API:',e);return Response.json({error:e.status?e.message:e instanceof SyntaxError?'So‘rov formati noto‘g‘ri.':'Saqlashda muammo bo‘ldi. Qayta urinib ko‘ring.'},{status:e.status||(e instanceof SyntaxError?400:500)})}
};}
