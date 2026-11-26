import content from '../src/content.json' with {type:'json'};
import {cefrLevels,cefrQuestions,cefrQuestionsByTopic,cefrTopics} from '../src/cefr-grammar/index.mjs';
import {rankView} from './mastery/rank.mjs';
const questions=content.questions.filter(q=>q.section==='math'&&!content.topics.find(t=>t.id===q.topic)?.legacy);
const byId=new Map([...questions,...cefrQuestions].map(q=>[q.id,q]));
const topicTitles=new Map([...content.topics,...cefrTopics].map(topic=>[topic.id,topic.title]));
const levelPools=new Map(cefrLevels.map(({id})=>[id,cefrTopics.filter(topic=>topic.level===id).flatMap(topic=>cefrQuestionsByTopic.get(topic.id))]));
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const shuffle=items=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const empty=()=>({waiting:[],matches:[]});
function snapshot(profile,rank,token,poolKey){const byTopic=new Map();for(const a of profile.attempts||[]){const q=byId.get(a.qid);if(!q||(q.curriculum==='en')!==(poolKey!=='sat'))continue;const item=byTopic.get(q.topic)||{id:q.topic,title:topicTitles.get(q.topic)||q.topic,total:0,correct:0};item.total++;if(a.correct)item.correct++;byTopic.set(q.topic,item)}return {token,name:String(profile.name||'O‘quvchi').slice(0,24),animal:profile.animal||'panda',rank:rankView(rank?.division||0,rank?.points||0),topics:[...byTopic.values()].sort((a,b)=>b.total-a.total)}}
function settle(match,now){if(match.status==='finished')return;if(now>=match.deadline||match.players.every(p=>p.answers.length===match.ids.length)){match.status='finished';match.finishedAt=now;for(const p of match.players){p.correct=p.answers.filter(a=>a.correct).length;p.duration=p.answers.length===match.ids.length?p.answers.at(-1).at-match.startsAt:match.deadline-match.startsAt}const [a,b]=match.players;match.winner=a.correct===b.correct?(a.duration===b.duration?null:a.duration<b.duration?a.token:b.token):a.correct>b.correct?a.token:b.token}}
function view(state,token,now){const waiting=state.waiting.find(p=>p.token===token),match=[...state.matches].reverse().find(m=>m.players.some(p=>p.token===token&&!p.dismissed));if(waiting&&!match)return {status:'waiting',poolKey:waiting.poolKey||'sat'};if(!match)return {status:'idle'};settle(match,now);const me=match.players.find(p=>p.token===token);const done=match.status==='finished';const i=me.answers.length,q=byId.get(match.ids[i]);return {status:done?'finished':now<match.startsAt?'preview':i>=match.ids.length?'waiting-opponent':'playing',id:match.id,poolKey:match.poolKey||'sat',serverNow:now,startsAt:match.startsAt,deadline:match.deadline,players:match.players.map(p=>({name:p.name,animal:p.animal,rank:p.rank,topics:p.topics,isMe:p.token===token,...(done?{correct:p.correct,duration:p.duration,winner:match.winner===p.token}: {})})),index:i,total:match.ids.length,...(!done&&now>=match.startsAt&&q?{question:{id:q.id,prompt:q.prompt,passage:q.passage,options:q.options}}:{}),...(done?{draw:match.winner===null,review:match.ids.map((id,index)=>{const x=byId.get(id),answer=me.answers[index];return {prompt:x.prompt,passage:x.passage,options:x.options,correct:x.correct,chosen:answer?.chosen??null,explanation:x.explanation}})}:{})}}
export async function handleDuel({path,request,body,token,read,mutate,id}){
 if(request.method!=='POST')fail('POST kerak.',405);const action=path[1];if(!['join','state','answer','leave','dismiss'].includes(action))fail('Amal topilmadi.',404);
 const now=Date.now(),key='duel:matchmaking:v1',profile=await read('learner:'+token),rank=await read('sat-mastery:'+token);
 if(!profile)fail('Profil topilmadi.',404);
 const poolKey=body.poolKey??'sat';
 const grammarPool=levelPools.get(poolKey)||cefrQuestionsByTopic.get(poolKey);
 if(action==='join'&&poolKey!=='sat'&&!grammarPool)fail('Grammatika darajasi yoki mavzusi topilmadi.');
 const candidate=action==='join'?snapshot(profile,rank,token,poolKey):null,matchId=id();
 const state=await mutate(key,s=>{s??=empty();s.waiting=(s.waiting||[]).filter(w=>w.expires>now);s.matches=(s.matches||[]).filter(m=>m.createdAt>now-24*3600000);for(const m of s.matches)settle(m,now);let m=[...s.matches].reverse().find(x=>x.players.some(p=>p.token===token&&!p.dismissed));
  if(action==='join'){
   if(m&&m.status!=='finished')return s;
   if(m&&m.status==='finished')m.players.find(p=>p.token===token).dismissed=true;
   s.waiting=s.waiting.filter(x=>x.token!==token);const opponent=s.waiting.find(x=>(x.poolKey||'sat')===poolKey&&(grammarPool||Math.floor(x.rank.division/5)===Math.floor(candidate.rank.division/5)));
   if(opponent){s.waiting=s.waiting.filter(x=>x.token!==opponent.token);const tier=Math.floor(candidate.rank.division/5),difficulty=tier<2?'easy':tier<4?'medium':'hard',pool=questions.filter(q=>q.difficulty===difficulty),ids=shuffle(grammarPool||(pool.length>=10?pool:questions)).slice(0,10).map(q=>q.id);s.matches.push({id:matchId,createdAt:now,startsAt:now+5000,deadline:now+245000,status:'active',ids,poolKey,players:[{...opponent,answers:[]},{...candidate,answers:[]}]})}else s.waiting.push({...candidate,poolKey,expires:now+20000});
  }
  if(action==='state'){const w=s.waiting.find(x=>x.token===token);if(w)w.expires=now+20000}
  if(action==='answer'){
   if(!m||m.id!==body.id||m.status==='finished')fail('Bellashuv tugagan yoki topilmadi.',409);if(now<m.startsAt)fail('Bellashuv hali boshlanmadi.',409);const p=m.players.find(x=>x.token===token),qid=m.ids[p.answers.length];if(!qid||body.qid!==qid)fail('Savol allaqachon yuborilgan.',409);if(!Number.isInteger(body.chosen)||body.chosen<0||body.chosen>=byId.get(qid).options.length)fail('Javobni tanlang.');p.answers.push({qid,chosen:body.chosen,correct:byId.get(qid).correct===body.chosen,at:now});settle(m,now);
  }
  if(action==='leave'){s.waiting=s.waiting.filter(x=>x.token!==token);if(m&&m.status!=='finished'){m.status='finished';m.finishedAt=now;for(const p of m.players){p.correct=p.answers.filter(a=>a.correct).length;p.duration=now-m.startsAt}m.winner=m.players.find(p=>p.token!==token)?.token||null;m.forfeit=token}}
  if(action==='dismiss'&&m?.status==='finished'){m.players.find(p=>p.token===token).dismissed=true;if(m.players.every(p=>p.dismissed))s.matches=s.matches.filter(x=>x.id!==m.id)}
  return s;
 },empty());
 const result=view(state,token,now);if(action==='dismiss')return Response.json({status:'idle'});return Response.json(result,{headers:{'Cache-Control':'no-store'}});
}
