import {arenaUnits,arenaCategories,arenaDefaults,eligibleEntries,scheduleArena,shuffleArena,matchesPartyAnswer} from '../src/destination-arena.mjs';
import {cefrQuestionsByTopic,cefrTopics} from '../src/cefr-grammar/index.mjs';
import skins from '../src/animal-assets.json' with {type:'json'};
import {profileAnimal} from '../src/profile-animal.mjs';
export {normalizePartyAnswer,matchesPartyAnswer} from '../src/destination-arena.mjs';
const prefix='destination-party:v2:';
const cleanName=(name,fallback)=>String(name||fallback).normalize('NFKC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069<>]/g,'').trim().slice(0,24)||fallback;
export function validateArenaConfig(body,fail){
 const config={...arenaDefaults,...Object.fromEntries(Object.keys(arenaDefaults).filter(k=>k in body).map(k=>[k,body[k]]))};
 config.units=[...new Set(Array.isArray(body.units)?body.units:[])].filter(u=>arenaUnits.some(x=>x.id===u));
 config.categories=[...new Set(Array.isArray(body.categories)?body.categories:[])].filter(c=>arenaCategories.includes(c));
 const grammarTopic=body.grammarTopic;
 const grammar=grammarTopic===undefined?null:cefrQuestionsByTopic.get(grammarTopic);
 if(grammarTopic!==undefined&&!grammar)fail('Grammatika mavzusi topilmadi.');
 if(grammar){
  Object.assign(config,{grammarTopic,mode:'flashcards',direction:'uz-en',sequence:'random',units:[],categories:[]});
 }else if(!config.units.length||!config.categories.length)fail('Unit va so‘z bo‘limini tanlang.');
 for(const [key,values] of Object.entries({sequence:['random','units','cycle','sections'],direction:['en-uz','uz-en','mixed'],mode:['flashcards','audio'],battle:['individual','teams'],venue:['classroom','remote'],scoring:['speed','accuracy']}))if(!values.includes(config[key]))fail('O‘yin sozlamalarini tekshiring.');
 if(![10,15,20,30,45,60].includes(config.seconds))fail('Vaqtni ro‘yxatdan tanlang.');
 const available=grammar?.length??eligibleEntries(config).length;
 if(!available)fail('Tanlangan unit va bo‘limlarda so‘z topilmadi.');
 if(!Number.isInteger(config.count)||config.count<1||config.count>100||config.count>available)fail(`Bu tanlovda ${available} ta ${grammar?'savol':'so‘z'} bor. Sonini kamaytiring.`);
 config.categories=config.categories.filter(c=>eligibleEntries({...config,categories:[c]}).length);
 for(const key of ['music','sound','explanations','leaderboard','lateJoin','auto'])config[key]=config[key]===true;
 return config;
}
function arenaQuestions(config){
 if(config.grammarTopic){
  const topic=cefrTopics.find(item=>item.id===config.grammarTopic);
  return shuffleArena(cefrQuestionsByTopic.get(topic.id)).slice(0,config.count).map(q=>({
   id:q.id,unit:topic.level,category:topic.title,prompt:q.passage,options:q.options,
   answer:q.options[q.correct],answerLanguage:'en',english:q.passage.replace('___',()=>q.options[q.correct]),uzbek:q.explanation,
  }));
 }
 return scheduleArena(config).map((entry,index)=>{
  const reverse=config.direction==='uz-en'||config.direction==='mixed'&&index%2===0;
  return {...entry,prompt:reverse?entry.uzbek:entry.english,answer:config.mode==='audio'||reverse?entry.english:entry.uzbek,answerLanguage:config.mode==='audio'||reverse?'en':'uz'};
 });
}
function standings(r,index=r.index){
 const list=r.players.filter(p=>!p.spectator&&!p.removed).map(p=>{const answers=Object.entries(p.answers).filter(([i])=>Number(i)<=index).map(([,a])=>a),score=answers.reduce((n,a)=>n+a.points,0),correct=answers.filter(a=>a.correct).length;let streak=0,bestStreak=0;for(const a of answers){streak=a.correct?streak+1:0;bestStreak=Math.max(bestStreak,streak)}return {id:p.id,name:p.name,animal:p.animal,joinOrder:p.joinOrder,score,correct,percent:answers.length?Math.round(correct/answers.length*100):0,bestStreak,roundPoints:p.answers[index]?.points||0}}).sort((a,b)=>b.score-a.score||a.joinOrder-b.joinOrder);
 return list.map((p,i)=>({...p,position:i+1,rank:list.findIndex(x=>x.score===p.score)+1,tied:list.filter(x=>x.score===p.score).length>1}));
}
export async function handleDestinationParty({path,request,body:b,token,read,mutate,id,fail}){
 const now=Date.now(),action=path[2]||'state',method=request.method;
 if(!['GET','POST'].includes(method))fail('Usul qo‘llanmaydi.',405);
 async function limit(kind,max,window=60000){await mutate('destination-arena-limit:'+kind+':'+token,old=>{const fresh=!old||old.at+window<=now,next={at:fresh?now:old.at,count:fresh?1:old.count+1};if(next.count>max)fail('Juda ko‘p urinish. Bir daqiqadan keyin qayta urinib ko‘ring.',429);return next})}
 const profile=await read('learner:'+token)||{};
 function player(name,r,spectator=false){const used=r?.players.filter(p=>!p.removed&&!p.spectator)||[],team=r?.config.battle==='teams'?(used.filter(p=>p.team==='A').length<=used.filter(p=>p.team==='B').length?'A':'B'):null;const animal=profile.preferredAnimal||profile.animal||'panda';return {id:id(),token,name:cleanName(name,profile.name||'Do‘st'),animal:profileAnimal(name,skins.skins[animal]?animal:'panda'),profileImage:profile.profileImage||null,joinOrder:r?.players.length||0,team,spectator,removed:false,ready:spectator,lastSeen:now,answers:{}}}
 function settle(r){if(r.status==='reveal'&&r.config.auto&&r.nextAt&&now>=r.nextAt){if(r.index+1>=r.questions.length)r.status='finished';else{r.index++;begin(r)}}if(r.status==='countdown'&&now>=r.startsAt)r.status='question';if(r.status!=='question')return;const active=r.players.filter(p=>!p.spectator&&!p.removed);if(now>=r.deadline||(active.length&&active.every(p=>p.answers[r.index]))){for(const p of active)if(!p.answers[r.index])p.answers[r.index]={text:'',correct:false,timeout:true,flipped:false,points:0,at:now};r.status='reveal';r.nextAt=r.config.auto?now+7000:0}}
 function begin(r){r.nextAt=0;r.status='countdown';r.startsAt=now+3000;r.deadline=r.startsAt+r.config.seconds*1000}
 const respond=r=>{
 const me=r.players.find(p=>p.token===token),q=r.questions[r.index],mine=me?.answers[r.index],revealed=r.status==='reveal'||r.status==='finished',ranks=standings(r,revealed?r.index:r.index-1),previous=standings(r,r.index-1),weak=new Map();
 for(const [i,a] of Object.entries(me?.answers||{})){if(!revealed&&Number(i)>=r.index)continue;const e=r.questions[Number(i)],key=e.unit+':'+e.category,value=weak.get(key)||{id:key,unit:e.unit,title:`${r.config.grammarTopic?e.unit:'Unit '+e.unit} · ${e.category}`,correct:0,total:0};value.total++;value.correct+=Number(a.correct);weak.set(key,value)}
 const publicQ=!q||r.status==='lobby'||r.status==='countdown'?null:{id:q.id,prompt:r.config.mode==='audio'?'Eshiting va inglizcha yozing':q.prompt,category:q.category,unit:q.unit,answerLanguage:q.answerLanguage,answerLength:q.options?0:q.answer.split(/[,;\/]/)[0].trim().length,answerSpaces:[],...(q.options?{options:q.options}:{}),...(r.config.mode==='audio'?{audio:q.english}:{}),...(revealed||mine?.flipped?{answer:q.answer,english:q.english,uzbek:q.uzbek}:{})};
 const teams=['A','B'].map(team=>({id:team,name:team==='A'?'Jamoa A':'Jamoa B',score:ranks.filter(p=>r.players.find(x=>x.id===p.id)?.team===team).reduce((n,p)=>n+p.score,0)})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 return Response.json({id:r.id,revision:r.revision,code:r.code,status:r.status,config:r.config,host:r.owner===token,locked:r.locked,me:me?.id,spectator:me?.spectator,index:r.index,total:r.questions.length,startsAt:r.startsAt,deadline:r.deadline,serverTime:Date.now(),expiresAt:r.expires,nextAt:r.nextAt||0,reactions:(r.reactions||[]).filter(e=>now-e.at<6000).map(({sender,...e})=>e),players:r.players.filter(p=>!p.removed).map(p=>{const rank=ranks.find(x=>x.id===p.id),a=p.answers[r.index];return {id:p.id,name:p.name,animal:p.animal,profileImage:p.profileImage||null,team:p.team,ready:p.ready,spectator:p.spectator,connected:now-p.lastSeen<20000,score:rank?.score||0,correct:rank?.correct||0,wrong:Object.entries(p.answers).filter(([i,x])=>!x.correct&&(revealed||Number(i)<r.index)).length,answered:!!a,result:revealed&&a?(a.flipped?'flipped':a.timeout?'timeout':a.correct?'correct':'wrong'):null}}),question:publicQ,submission:revealed?mine||null:mine?{text:mine.text,flipped:mine.flipped,locked:true}:null,standings:ranks.map(p=>({...p,previousRank:previous.find(x=>x.id===p.id)?.rank||p.rank})),previousStandings:previous,teams,learning:{weakTopics:[...weak.values()].sort((a,b)=>a.correct/a.total-b.correct/b.total),strongFinish:false},review:r.status==='finished'?r.questions.map((q,i)=>({...q,submission:me?.answers[i]||null})):[]},{headers:{'Cache-Control':'no-store'}});
 };
 if(path[1]==='create'&&method==='POST'){
 await limit('create',5);const config=validateArenaConfig(b,fail),questions=arenaQuestions(config);
 for(let attempt=0;attempt<80;attempt++){const bytes=new Uint32Array(1);crypto.getRandomValues(bytes);const code=String(bytes[0]%10000).padStart(4,'0'),roomId=id(),r=await mutate(prefix+code,old=>old&&old.expires>now&&!['closed','finished'].includes(old.status)?old:{id:roomId,revision:1,code,owner:token,config,status:'lobby',locked:false,index:0,startsAt:0,deadline:0,nextAt:0,reactions:[],questions,expires:now+7200000,players:[player(b.name,{config,players:[]},config.venue==='classroom')]});if(r.id===roomId)return respond(r)}fail('Bo‘sh PIN topilmadi. Birozdan keyin qayta urinib ko‘ring.',503);
 }
 const code=path[1];if(!/^\d{4}$/.test(code||''))fail('To‘liq 4 xonali kod kiriting.');
 if(action==='join'&&method==='POST')await limit('join',15);
 if(method==='POST'&&action!=='join')await limit('actions',120);
 const r=await mutate(prefix+code,r=>{
 if(!r||r.expires<=now||r.status==='closed')fail('Xona topilmadi yoki yopilgan. Kodni tekshiring.',404);
 const before=JSON.stringify(r);let me=r.players.find(p=>p.token===token);
 if(me?.removed)fail('Mezbon sizni xonadan chiqargan.',403);
 settle(r);
 if(action==='join'&&method==='POST'&&!me){if(r.locked||r.status==='finished'||r.status!=='lobby'&&!r.config.lateJoin)fail('Xonaga kirish yopilgan.',409);if(r.players.filter(p=>!p.removed).length>=40)fail('Xona to‘lgan.');me=player(b.name,r);if(r.status!=='lobby'){for(let i=0;i<r.index;i++)me.answers[i]={text:'',correct:false,timeout:true,points:0,at:now};me.ready=true}r.players.push(me)}
 if(!me)fail('Avval kod orqali xonaga qo‘shiling.',403);
 if(now-me.lastSeen>=10000)me.lastSeen=now;
 if(method==='POST'){
 if(['start','next','lock','kick','close','settings','rematch','auto'].includes(action)&&r.owner!==token)fail('Faqat mezbon boshqaradi.',403);
 if(action==='auto'){r.config.auto=!r.config.auto;r.nextAt=r.status==='reveal'&&r.config.auto?now+7000:0}
 else if(action==='react'){if(!['reaction0','reaction1','reaction2','reaction3','reaction4','reaction5'].includes(b.kind))fail('Reaksiyani tanlang.');if(b.eventId&&!/^[a-f0-9-]{36}$/.test(b.eventId))fail('Reaksiya kalitini tekshiring.');r.reactions=(r.reactions||[]).filter(e=>now-e.at<6000);if(!r.reactions.some(e=>e.id===b.eventId)){if(r.reactions.some(e=>e.sender===token&&now-e.at<600))fail('Biroz kutib reaksiya yuboring.',429);r.reactions.push({id:b.eventId||id(),sender:token,name:me.name,kind:b.kind,at:now});r.reactions=r.reactions.slice(-24)}}
 else if(action==='ready'){if(r.status!=='lobby')fail('O‘yin boshlangan.',409);me.ready=!me.ready}
 else if(action==='lock')r.locked=!r.locked;
 else if(action==='kick'){const target=r.players.find(p=>p.id===b.playerId&&p.token!==r.owner);if(!target)fail('Ishtirokchi topilmadi.');target.removed=true;settle(r)}
 else if(action==='settings'){if(r.status!=='lobby')fail('O‘yin boshlangan.',409);r.config=validateArenaConfig(b,fail);r.questions=arenaQuestions(r.config)}
 else if(action==='start'){const active=r.players.filter(p=>!p.removed&&!p.spectator);if(r.status!=='lobby'||active.length<(r.config.venue==='classroom'?1:2))fail('O‘yin uchun ishtirokchilar yetarli emas.');if(active.some(p=>!p.ready))fail('Barcha ishtirokchilar “Tayyorman” tugmasini bossin.');begin(r)}
 else if(action==='next'){if(r.status!=='reveal')fail('Hamma javob berishini yoki vaqt tugashini kuting.',409);if(r.index+1>=r.questions.length)r.status='finished';else{r.index++;begin(r)}}
 else if(action==='close')r.status='closed';
 else if(action==='leave'){me.removed=true;if(r.owner===token)r.status='closed';settle(r)}
 else if(action==='rematch'){if(r.status!=='finished')fail('Avval o‘yinni yakunlang.');r.id=id();r.index=0;r.status='lobby';if(r.config.grammarTopic)r.questions=arenaQuestions(r.config);r.locked=false;r.expires=now+7200000;for(const p of r.players){p.answers={};p.ready=p.spectator}}
 else if(['answer','flip'].includes(action)){
 if(me.spectator)fail('Mezbon doskadan boshqaradi.',403);
 if(b.roomId!==r.id||b.questionId!==r.questions[r.index].id||b.index!==r.index)fail('Bu so‘z tugagan. Yangilangan holatni kuting.',409);
 if(!me.answers[r.index]){if(r.status!=='question')fail('Yozish vaqti tugagan yoki hali boshlanmagan.',409);const flipped=action==='flip',text=String(b.text||'').trim().slice(0,300);if(!flipped&&!text)fail('Javobni yozing.');const q=r.questions[r.index],correct=!flipped&&(q.options?text===q.answer:matchesPartyAnswer(text,q.answer)),points=correct?700+(r.config.scoring==='speed'?Math.round(300*Math.min(1,Math.max(0,r.deadline-now)/(r.config.seconds*1000))):0):0;me.answers[r.index]={text,correct,flipped,points,at:now};if(!flipped)settle(r)}
 }else if(!['join','state'].includes(action))fail('Amal topilmadi.',404);
 }
 if(JSON.stringify(r)!==before)r.revision++;
 return r});return respond(r);
}
