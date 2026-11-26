import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeApi} from '../server/core.mjs';
import {beginGoldQuest,chooseChest,chooseTarget,finishGoldQuest} from '../server/gold-quest.mjs';

const content=JSON.parse(await readFile(new URL('../src/content.json',import.meta.url)));
const question=id=>content.questions.find(q=>q.id===id),data=new Map();let queue=Promise.resolve();
const db={get:async key=>structuredClone(data.get(key)||null),change(key,fn,initial=null){const task=queue.then(()=>{const value=fn(structuredClone(data.get(key)||initial));if(value)data.set(key,value);return structuredClone(value)});queue=task.catch(()=>{});return task}};
const handler=makeApi(db),host=crypto.randomUUID(),outsider=crypto.randomUUID(),tokens=Array.from({length:3},()=>crypto.randomUUID());
async function response(token,path,body){return handler(new Request('https://test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}))}
async function call(token,path,body,status=200){const result=await response(token,path,body),json=await result.json();assert.equal(result.status,status,JSON.stringify(json));return json}
async function create(body){const {code}=await call(host,'rooms/create',body);for(let i=0;i<tokens.length;i++)await call(tokens[i],`rooms/${code}/join`,{name:'Player '+i,animal:['panda','fox','frog'][i]});return {code,path:`rooms/${code}`,stored:()=>data.get('room:'+code)}}
const originalNow=Date.now,originalRandom=Math.random;let now=originalNow();Date.now=()=>now;
try{
  await call(host,'rooms/create',{gameMode:'unknown'},400);
  const kahoot=await create({count:2,seconds:45});kahoot.stored().seconds=45;let state=await call(host,kahoot.path+'/start',{});
  assert.equal(state.seconds,20);assert.equal(state.gameMode,'kahoot');assert.equal(state.changesLeft,2);
  const correct=question(state.question.id).correct,wrong=(correct+1)%4;
  await call(tokens[0],kahoot.path+'/answer',{round:0,chosen:correct,change:true},409);
  now+=1000;await call(tokens[0],kahoot.path+'/answer',{round:0,chosen:correct});
  await call(tokens[0],kahoot.path+'/answer',{round:0,chosen:correct},409);
  now+=1000;state=await call(tokens[0],kahoot.path+'/answer',{round:0,chosen:wrong,change:true});assert.equal(state.changesLeft,1);
  const changedAt=kahoot.stored().players[0].answers[0].at;
  state=await call(tokens[0],kahoot.path+'/answer',{round:0,chosen:wrong,change:true});assert.equal(state.changesLeft,1);assert.equal(kahoot.stored().players[0].answers[0].at,changedAt);
  now+=1000;await Promise.all([call(tokens[0],kahoot.path+'/answer',{round:0,chosen:correct,change:true}),call(tokens[0],kahoot.path+'/answer',{round:0,chosen:correct,change:true})]);
  assert.equal(kahoot.stored().players[0].answerChanges,2);
  await call(tokens[0],kahoot.path+'/answer',{round:0,chosen:wrong,change:true},409);
  await call(tokens[0],kahoot.path+'/skip',{round:0},403);
  const skips=await Promise.all([response(host,kahoot.path+'/skip',{round:0}),response(host,kahoot.path+'/skip',{round:0})]);assert.deepEqual(skips.map(x=>x.status).sort(),[200,409]);
  state=await call(tokens[0],kahoot.path);assert.equal(state.round,0);assert.equal(state.status,'reveal');assert.equal(state.changesLeft,0);
  const maximum=question(kahoot.stored().ids[0]).difficulty==='hard'?2000:1000;
  assert.equal(state.players[0].score,Math.round(maximum*.925));
  await call(host,kahoot.path+'/skip',{round:0},409);
  state=await call(host,kahoot.path+'/next',{round:0});assert.equal(state.round,1);assert.equal(state.seconds,20);assert.equal(state.deadline-now,20_000);
  await call(tokens[0],kahoot.path+'/answer',{round:1,chosen:0});
  await call(tokens[0],kahoot.path+'/answer',{round:1,chosen:1,change:true},409);
  const finished=await call(host,kahoot.path+'/skip',{round:1});assert.equal(finished.status,'finished');
  const stable=finished.players.map(p=>p.score);await Promise.all(tokens.map(token=>call(token,kahoot.path)));assert.deepEqual((await call(host,kahoot.path)).players.map(p=>p.score),stable);
  const denied=await create({count:1});await call(host,denied.path+'/start',{});now+=20_001;
  const before=structuredClone(denied.stored());await call(outsider,denied.path+'/answer',{round:0,chosen:0},403);await call(outsider,denied.path,undefined,403);assert.deepEqual(denied.stored(),before);
  assert.equal((await call(host,denied.path)).status,'finished');
  console.log('PASS 20s default, explicit answer replacement, two whole-game uses, duplicate/racing replacement, updated speed score, atomic skip/final, stale requests and authorization before timeout scoring');

  const gold=await create({count:3,gameMode:'gold-quest'});
  gold.stored().players.forEach((p,i)=>p.score=[100,1000,300][i]);state=await call(host,gold.path+'/start',{});
  async function answerRound(round,wrongPlayer=-1){const q=question(gold.stored().ids[round]);for(let i=0;i<tokens.length;i++)state=await call(tokens[i],gold.path+'/answer',{round,chosen:i===wrongPlayer?(q.correct+1)%4:q.correct})}
  await answerRound(0,1);assert.equal(state.status,'chests');assert.equal(state.goldQuest.eligible,true);assert.equal(state.goldQuest.deadline,now+12_000);
  gold.stored().players[0].goldQuest.chests=[{kind:'steal25'},{kind:'triple'},{kind:'dragon'}];gold.stored().players[2].goldQuest.chests=Array.from({length:3},()=>({kind:'gold',amount:150}));
  const hidden=await call(tokens[0],gold.path);assert.equal(hidden.goldQuest.event,null);assert.equal(hidden.goldQuest.selected,null);assert.ok(!JSON.stringify(hidden).includes('steal25'));assert.ok(!JSON.stringify(hidden).includes(tokens[1]));
  await call(tokens[1],gold.path+'/chest',{round:0,index:0},403);await call(tokens[0],gold.path+'/chest',{round:0,index:3},400);await call(outsider,gold.path+'/chest',{round:0,index:0},403);
  state=await call(tokens[0],gold.path+'/chest',{round:0,index:0});assert.equal(state.goldQuest.pendingTarget,true);assert.equal(state.goldQuest.event.kind,'steal25');assert.equal(state.players[0].score,100);
  const ids=state.players.map(p=>p.id);
  await call(tokens[0],gold.path+'/target',{round:0,targetId:ids[0]},400);await call(tokens[0],gold.path+'/target',{round:0,targetId:tokens[1]},400);
  await Promise.all([call(tokens[0],gold.path+'/target',{round:0,targetId:ids[1]}),call(tokens[0],gold.path+'/target',{round:0,targetId:ids[1]})]);
  state=await call(tokens[0],gold.path+'/chest',{round:0,index:0});assert.equal(state.players[0].score,350);assert.equal(state.goldEvents.length,1);assert.equal(state.goldQuest.event.amount,250);
  await call(tokens[0],gold.path+'/chest',{round:0,index:1},409);await call(tokens[0],gold.path+'/target',{round:0,targetId:ids[2]},409);
  state=await call(tokens[2],gold.path+'/chest',{round:0,index:0});assert.equal(state.status,'reveal');assert.equal(state.goldQuest.event.kind,'gold');assert.deepEqual(state.players.map(p=>p.score),[350,750,450]);
  assert.equal(state.roundResult.standings.find(p=>p.id===ids[1]).roundPoints,-250);assert.equal((await call(tokens[1],gold.path)).roundResult.me.points,-250);
  assert.deepEqual(state.roundResult.previousStandings.map(p=>p.score),[1000,300,100]);assert.equal(state.goldEvents.length,2);
  await call(tokens[0],gold.path+'/target',{round:0,targetId:ids[1]},409);
  await call(host,gold.path+'/next',{round:0});await answerRound(1);
  gold.stored().players.forEach((p,i)=>p.goldQuest.chests=Array.from({length:3},()=>[{kind:'double'},{kind:'gold',amount:100},{kind:'steal10'}][i]));
  Math.random=()=>0;now+=12_001;state=await call(host,gold.path);Math.random=originalRandom;
  assert.equal(state.status,'reveal');assert.deepEqual(state.players.map(p=>p.score),[630,850,520]);assert.equal(state.goldEvents.length,3);
  await call(tokens[0],gold.path+'/chest',{round:1,index:0},409);
  await call(host,gold.path+'/next',{round:1});await answerRound(2);
  gold.stored().players.forEach((p,i)=>p.goldQuest.chests=Array.from({length:3},()=>[{kind:'triple'},{kind:'nothing'},{kind:'dragon'}][i]));
  Math.random=()=>0;state=await call(host,gold.path+'/skip',{round:2});Math.random=originalRandom;
  assert.equal(state.status,'finished');assert.deepEqual(state.players.map(p=>p.score),[1701,765,794]);assert.equal(state.goldEvents.length,3);
  for(const token of tokens){const final=await call(token,gold.path);assert.ok(final.goldQuest.event);assert.deepEqual(final.players.map(p=>p.score),[1701,765,794])}
  console.log('PASS concealed chests, correct-only eligibility, public targets, theft and victim deltas, reward/target double clicks, live ranks, 12s automatic claims and final skip settlement');

  // Reward calculations protect all participants and preserve safe whole gold values.
  for(const [kind,expected] of [['gold',250],['bonus',600],['lose10',90],['lose25',75],['double',200],['triple',300],['nothing',100],['dragon',200],['swap',1000],['steal10',200],['steal25',350]]){
    const room={gameMode:'gold-quest',round:0,players:[{id:'a',name:'A',score:100,answers:[{correct:true}]},{id:'b',name:'B',score:1000,answers:[]}],standingsBeforeRound:{players:[{id:'a',score:100},{id:'b',score:1000}]}};
    beginGoldQuest(room,now);room.players[0].goldQuest.chests[0]={kind,amount:kind==='bonus'?500:150};chooseChest(room,room.players[0],0);if(room.players[0].goldQuest.pendingTarget)chooseTarget(room,room.players[0],'b');finishGoldQuest(room);assert.equal(room.players[0].score,expected,kind);assert.ok(room.players.every(p=>Number.isSafeInteger(p.score)&&p.score>=0));
  }
  const capped={round:0,players:[{id:'a',name:'A',score:1e12,answers:[{correct:true}]},{id:'b',name:'B',score:100,answers:[]}],standingsBeforeRound:{players:[{id:'a',score:1e12},{id:'b',score:100}]}};beginGoldQuest(capped,now);capped.players[0].goldQuest.chests[0]={kind:'triple'};chooseChest(capped,capped.players[0],0);finishGoldQuest(capped);assert.equal(capped.players[0].score,1e12);assert.equal(capped.goldRoundDeltas.players.a,0);
  console.log('PASS every gold reward, swap/steal targets, losses, dragon transfers and finite nonnegative integer cap');
}finally{Date.now=originalNow;Math.random=originalRandom}
