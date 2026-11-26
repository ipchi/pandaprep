import {WORLD,TERMINALS,HAZARDS,COINS,clamp,movePlayer,mathVictory} from '../src/games/hippo/world.mjs';
import {freshProfile} from './core.mjs';
import {makeHippoQuestion as question} from './hippo-questions.mjs';
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const uid=()=>crypto.randomUUID();
const modes=['story','team'];
const abilities={blaster:{cost:20,cooldown:700},freeze:{cost:25,cooldown:12000},speed:{cost:15,cooldown:10000},shield:{cost:20,cooldown:15000}};
const publicId=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),n=>n.toString(16).padStart(2,'0')).join('').slice(0,20);
function player(token,id,profile,now){return {token,id,name:profile.name,color:0,x:150,y:438,vx:0,vy:0,facing:1,grounded:true,hp:100,lives:3,checkpoint:150,energy:35,correct:0,total:0,coins:[],terminalUses:{},recentQuestions:profile.hippo?.recentQuestions||[],question:null,feedback:null,ready:false,left:false,lastSeen:now,inputAt:now,seq:-1,input:{axis:0,jump:false},jumpHeld:false,invulnerableUntil:0,speedUntil:0,shieldUntil:0,cooldowns:{},earned:0};}
function damage(p,amount,now){if(p.hp<=0||p.invulnerableUntil>now)return;if(p.shieldUntil>now){p.shieldUntil=0;p.invulnerableUntil=now+1000;return;}p.hp=Math.max(0,p.hp-amount);p.invulnerableUntil=now+1800;p.vx=-180;p.feedback={id:uid(),kind:'hurt',text:'Watch your step!',at:now};if(p.hp===0){p.lives--;if(p.lives>0){p.hp=100;p.x=p.checkpoint;p.y=438;p.vx=0;p.vy=0;p.invulnerableUntil=now+3000;}else{p.input={axis:0,jump:false};p.question=null;}}}
function end(room,status,route,now){if(room.status!=='playing')return;room.status=status;room.route=route;room.finishedAt=now;room.hippo.state=status==='won'?(route==='math'?'ESCAPE':'DEFEATED'):'VICTORY';for(const p of room.players){p.input={axis:0,jump:false};p.question=null;p.earned=(status==='won'?100:0)+p.correct*10+p.coins.length*2;}}
function tick(room,now){
 if(room.status!=='playing'){room.lastTick=now;return;}
 // A sleeping tab cannot fast-forward an unobserved match. Inputs expire independently.
 let elapsed=Math.min(2000,Math.max(0,now-room.lastTick));if(now-room.lastTick>15000)elapsed=0;
 let time=now-elapsed;
 while(elapsed>0&&room.status==='playing'){
  const milliseconds=Math.min(1000/60,elapsed),dt=milliseconds/1000;time+=milliseconds;elapsed-=milliseconds;
  const alive=room.players.filter(p=>!p.left&&p.lives>0),active=alive.filter(p=>time-p.lastSeen<10000);
  for(const p of active){
   if(p.question){p.input.axis=0;p.vx=0;}movePlayer(p,dt,time);
   if(p.y>WORLD.height+80){damage(p,25,time);p.x=p.checkpoint;p.y=438;p.vy=0;}
   if(HAZARDS.some(h=>p.x+32>h.x&&p.x<h.x+h.w&&p.y+52>477))damage(p,20,time);
   for(let i=0;i<COINS.length;i++)if(!p.coins.includes(i)&&Math.abs(p.x-COINS[i])<35){p.coins.push(i);p.energy=clamp(p.energy+8,0,100);}
   if(p.x>5390){p.x=5390;}
  }
  const h=room.hippo;
  if(h.hp<=0){end(room,'won','combat',time);break;}
  if(!alive.length){end(room,'lost','health',time);break;}
  const totals=room.players.reduce((a,p)=>({correct:a.correct+p.correct,total:a.total+p.total}),{correct:0,total:0});
  if(mathVictory(totals.correct,totals.total,room.minimum)){end(room,'won','math',time);break;}
  const target=active.slice().sort((a,b)=>Math.abs(a.x-h.x)-Math.abs(b.x-h.x))[0];
  if(target){
   const safe=!!target.question||TERMINALS.some(x=>Math.abs(target.x-x)<95),distance=Math.abs(target.x-h.x);
   if(time<h.stunnedUntil)h.state='STUNNED';
   else if(h.state==='ATTACK_PREPARE'&&time>=h.until){h.state='ATTACK';h.until=time+220;if(distance<155&&!safe)for(const p of active)if(Math.abs(p.x-h.x)<155)damage(p,30,time);}
   else if(h.state==='ATTACK'&&time>=h.until){h.state='RECOVER';h.until=time+950;}
   else if(h.state==='RECOVER'&&time>=h.until)h.state='CHASE';
   else if(!['ATTACK_PREPARE','ATTACK','RECOVER'].includes(h.state)){
    if(distance<135&&!safe){h.state='ATTACK_PREPARE';h.until=time+850;}
    else{h.state=safe&&distance<250?'CONFUSED':'CHASE';if(h.state==='CHASE'){const speed=room.difficulty==='hard'?214:room.difficulty==='easy'?155:185;h.x+=Math.sign(target.x-h.x)*speed*dt;h.x=clamp(h.x,30,5350);}h.facing=Math.sign(target.x-h.x)||1;}
   }
  }else h.state='IDLE';
 }
 room.lastTick=now;
 if(now-room.startedAt>15*60*1000)end(room,'lost','time',now);
}
export function makeHippoApi(db,{now=Date.now}={}){
 async function reward(room){
  if(!['won','lost'].includes(room.status))return;
  for(const p of room.players){if(p.left)continue;await db.change('learner:'+p.token,profile=>{
   const next=profile||freshProfile();next.hippo??={history:[],wins:0,losses:0};
   next.hippo.claims=Object.fromEntries(Object.entries(next.hippo.claims||{}).filter(([,at])=>now()-at<2*60*60*1000));
   if(next.hippo.claims[room.id]||next.hippo.history.some(h=>h.id===room.id))return next;
   next.hippo.claims[room.id]=now();next.hippo.recentQuestions=p.recentQuestions||[];
   next.xp+=p.earned;next.hippo[room.status==='won'?'wins':'losses']++;
   next.hippo.history.unshift({id:room.id,status:room.status,route:room.route,correct:p.correct,total:p.total,earned:p.earned,at:new Date(room.finishedAt).toISOString(),duration:room.finishedAt-room.startedAt});next.hippo.history=next.hippo.history.slice(0,100);
   return next;
  });}
 }
 function view(room,token){
  const me=room.players.find(p=>p.token===token),time=now();
  return {id:room.id,revision:room.revision||0,code:room.code,mode:room.mode,difficulty:room.difficulty,status:room.status,route:room.route,host:room.owner===token,me:me?.id,minimum:room.minimum,serverTime:time,startedAt:room.startedAt,finishedAt:room.finishedAt,hippo:room.hippo,
   players:room.players.filter(p=>!p.left).map(p=>{const {token:secret,input,inputAt,seq,terminalUses,questionBag,recentQuestions,actionWindow,lastInputRequest,question:q,...visible}=p;return {...visible,connected:time-p.lastSeen<10000,...(p.id===me?.id?{question:q?{id:q.id,prompt:q.prompt,topic:q.topic,difficulty:q.difficulty,options:q.options}:null}:{question:!!q})};})};
 }
 return async function handle(request,context){
  const path=new URL(request.url).pathname.replace(/^\/api\/hippo\/?/,'').split('/').filter(Boolean),token=context.learnerId,time=now();
  let body={};if(request.method!=='GET'){if(request.method!=='POST')fail('POST required.',405);const raw=await request.text();if(raw.length>3000)fail('Request too large.',413);try{body=JSON.parse(raw)}catch{fail('Invalid request.');}if(!body||typeof body!=='object'||Array.isArray(body))fail('Invalid request.');}
  if(path[0]==='create'&&request.method==='POST'){
   if(!modes.includes(body.mode||'story')||!['easy','normal','hard'].includes(body.difficulty||'normal'))fail('Choose a valid mode.');
   await db.change('hippo-limit:'+token,value=>{if(value&&time-value.at<1000)fail('Please wait a moment.',429);return {at:time};});
   const profile=await db.get('learner:'+token)||freshProfile(),pid=await publicId(token);let room;
   for(let i=0;i<8;i++){
    const code=String(100000+Math.floor(Math.random()*900000)),id=uid();
    const created={id,code,owner:token,mode:body.mode||'story',difficulty:body.difficulty||'normal',minimum:20,status:'lobby',createdAt:time,expiresAt:time+30*60*1000,lastTick:time,players:[player(token,pid,profile,time)],hippo:{x:20,hp:320,maxHp:320,state:'PATROL',stunnedUntil:0,until:0,facing:1}};
    room=await db.change('hippo:'+code,value=>value&&value.expiresAt>time?value:created);if(room.id===id)break;room=null;
   }
   if(!room)fail('Try creating the room again.',503);
   return Response.json(view(room,token),{headers:{'Cache-Control':'no-store'}});
  }
  const code=path[0],action=path[1]||'state';if(!/^\d{6}$/.test(code||''))fail('Enter a six-digit room code.');
  const snapshot=await db.get('hippo:'+code);if(!snapshot||snapshot.expiresAt<=time)fail('Room expired. Create a new game.',404);
  // Membership is checked before time advancement or any state mutation.
  if(action!=='join'&&!snapshot.players.some(p=>p.token===token&&!p.left))fail('Join this room first.',403);
  const joiningProfile=action==='join'?(await db.get('learner:'+token)||freshProfile()):null,joiningId=action==='join'?await publicId(token):null;
  const room=await db.change('hippo:'+code,r=>{
   if(!r||r.expiresAt<=time)fail('Room expired.',404);
   r.revision=(r.revision||0)+1;
   let p=r.players.find(p=>p.token===token);
   if(action==='join'){
    if(request.method!=='POST')fail('POST required.',405);
    if(p&&!p.left){p.lastSeen=time;return r;}
    if(r.status!=='lobby')fail('The match has already started.',409);
    if(r.mode==='story')fail('Story Survival is a solo mode.',403);
    if(r.players.filter(p=>!p.left).length>=4)fail('Room is full (4 players).',409);
    r.players=r.players.filter(member=>member.token!==token);p=player(token,joiningId,joiningProfile,time);p.color=r.players.length%4;r.players.push(p);return r;
   }
   if(!p||p.left)fail('Join this room first.',403);
   if(action!=='state'&&request.method!=='POST')fail('POST required.',405);
   if(!['state','ready','start','leave','input','terminal','answer','ability','pause'].includes(action))fail('Action not found.',404);
   if(!['state','input'].includes(action)){
    p.actionWindow??={at:time,count:0};if(time-p.actionWindow.at>=1000)p.actionWindow={at:time,count:0};
    if(++p.actionWindow.count>50)fail('Too many actions. Please wait a moment.',429);
   }
   if(action==='input'){
    if(!Number.isSafeInteger(body.seq)||body.seq<0||![-1,0,1].includes(body.axis)||typeof body.jump!=='boolean')fail('Invalid controls.');
    if(time-(p.lastInputRequest||0)<45)fail('Input rate exceeded.',429);
    if(body.seq<=p.seq)return r;
    p.lastInputRequest=time;
   }
   tick(r,time);p.lastSeen=time;
   if(action==='leave'){p.left=true;p.input={axis:0,jump:false};if(r.owner===token&&r.status==='lobby')r.owner=r.players.find(p=>!p.left)?.token||token;return r;}
   if(action==='ready'){if(r.status!=='lobby')fail('The match has started.',409);p.ready=!!body.ready;}
   if(action==='start'){
    if(r.owner!==token)fail('Only the host can start.',403);
    if(r.status!=='lobby')fail('The match has started.',409);
    const members=r.players.filter(p=>!p.left);
    if(r.mode!=='story'&&(members.length<2||members.some(p=>!p.ready||time-p.lastSeen>10000)))fail('At least two connected, ready players are required.',409);
    r.status='playing';r.startedAt=time;r.lastTick=time;for(const m of members){m.lastSeen=time;m.invulnerableUntil=time+3000;}
   }
   if(action==='pause'){if(r.mode!=='story')fail('Online matches cannot be paused.');if(!['playing','paused'].includes(r.status))fail('Match is not active.',409);if(body.paused&&r.status==='playing')r.pausedAt=time;if(!body.paused&&r.status==='paused')r.startedAt+=time-(r.pausedAt||time);r.status=body.paused?'paused':'playing';r.lastTick=time;p.input={axis:0,jump:false};}
   if(['input','terminal','answer','ability'].includes(action)&&r.status!=='playing')return r;
   if(p.lives<=0&&['terminal','answer','ability'].includes(action))fail('You are spectating.',409);
   if(action==='input'){p.seq=body.seq;p.input={axis:body.axis,jump:body.jump};p.inputAt=time;}
   if(action==='terminal'){
    const index=TERMINALS.findIndex(x=>Math.abs(x-p.x)<110);
    if(index<0)fail('Move closer to a glowing terminal.',409);
    if(!p.question){if((p.terminalUses[index]||0)>=4&&index<5)fail('Terminal completed. Follow the next beacon.',409);p.question=question(p,index,r.difficulty);p.vx=0;p.input={axis:0,jump:false};}
   }
   if(action==='answer'){
    if(!p.question||body.questionId!==p.question.id)fail('This question was already answered or has expired.',409);
    if(!Number.isInteger(body.chosen)||body.chosen<0||body.chosen>3)fail('Choose an answer.');
    const q=p.question,correct=q.correct===body.chosen;p.total++;p.correct+=Number(correct);p.terminalUses[q.terminal]=(p.terminalUses[q.terminal]||0)+1;
    p.question=null;p.feedback={id:q.id,kind:correct?'correct':'wrong',text:(correct?'Correct! +35 energy. ':'Try the next question. ')+q.explanation,at:time};
    if(correct){p.energy=clamp(p.energy+35,0,100);p.checkpoint=TERMINALS[q.terminal];p.hp=clamp(p.hp+10,0,100);r.hippo.stunnedUntil=Math.max(r.hippo.stunnedUntil,time+1500);}else r.hippo.stunnedUntil=time+500;
    const totals=r.players.reduce((a,p)=>({correct:a.correct+p.correct,total:a.total+p.total}),{correct:0,total:0});if(mathVictory(totals.correct,totals.total,r.minimum))end(r,'won','math',time);
   }
   if(action==='ability'){
    if(typeof body.ability!=='string'||!Object.hasOwn(abilities,body.ability))fail('Unknown ability.');const spec=abilities[body.ability];
    if((p.cooldowns[body.ability]||0)>time)fail('Ability is cooling down.',409);if(p.energy<spec.cost)fail('Solve a question to recharge energy.',409);
    if(body.ability==='blaster'&&Math.abs(p.x-r.hippo.x)>700)fail('Hippo is out of range (700 m).',409);
    p.energy-=spec.cost;p.cooldowns[body.ability]=time+spec.cooldown;
    if(body.ability==='blaster'){r.hippo.hp=Math.max(0,r.hippo.hp-40);r.hippo.stunnedUntil=time+650;if(r.hippo.hp===0)end(r,'won','combat',time);}
    if(body.ability==='freeze')r.hippo.stunnedUntil=time+4500;
    if(body.ability==='speed')p.speedUntil=time+5000;
    if(body.ability==='shield')p.shieldUntil=time+10000;
    p.feedback={id:uid(),kind:body.ability,text:body.ability.toUpperCase(),at:time};
   }
   return r;
  });
  await reward(room);
  return Response.json(view(room,token),{headers:{'Cache-Control':'no-store'}});
 };
}
