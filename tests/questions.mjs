import assert from 'node:assert/strict';
import {makeApi, freshProfile} from '../server/core.mjs';
import content from '../src/content.json' with {type:'json'};

const records=new Map();
let queue=Promise.resolve();
const db={
  async get(key){return structuredClone(records.get(key)??null)},
  change(key,fn,initial=null){
    const operation=queue.then(()=>{
      const next=fn(structuredClone(records.get(key)??initial));
      if(next!=null)records.set(key,structuredClone(next));
      return structuredClone(next);
    });
    queue=operation.catch(()=>{});
    return operation;
  }
};
async function call(token,path,body,expected=200){
  // Recreate the handler on every request, as after a server restart or reload.
  const response=await makeApi(db)(new Request('http://test/api/'+path,{
    method:body===undefined?'GET':'POST',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    ...(body===undefined?{}:{body:JSON.stringify(body)})
  }));
  const value=await response.json();
  assert.equal(response.status,expected,JSON.stringify(value));
  return value;
}
const topicIds=topic=>content.questions.filter(q=>q.topic===topic).map(q=>q.id);
const question=id=>content.questions.find(q=>q.id===id);
const originalRandom=Math.random;

try{
  // Prove the rotation, rather than relying on a lucky random seed.
  Math.random=()=>0;
  const token=crypto.randomUUID(),all=topicIds('m02');
  let previous=[],cycle=[];
  for(let game=0;game<12;game++){
    const profile=await call(token,'run/start',{mode:'solo',topics:['m02'],count:4});
    const ids=profile.run.ids;
    assert.equal(ids.length,4);
    assert.equal(new Set(ids).size,4);
    assert.ok(ids.every(id=>question(id).topic==='m02'));
    assert.ok(ids.every(id=>!previous.includes(id)),'Consecutive short quizzes must use different questions');
    const rotation=structuredClone(profile.questionRotation);
    await call(token,'run/start',{mode:'solo',topics:['m02'],count:4},409);
    assert.deepEqual((await call(token,'profile')).questionRotation,rotation,'A rejected start must not consume questions');
    cycle.push(...ids);
    if(game===3)assert.equal(new Set(cycle).size,16);
    previous=ids;
    await call(token,'run/finish',{});
  }

  const single=crypto.randomUUID(),singleCycle=[];
  let previousFirst;
  for(let game=0;game<all.length*2;game++){
    const profile=await call(single,'run/start',{mode:'solo',topics:['m02'],count:1});
    const first=profile.run.ids[0];
    assert.notEqual(first,previousFirst);
    singleCycle.push(first);
    if(game%all.length===all.length-1){assert.equal(new Set(singleCycle).size,all.length);singleCycle.length=0}
    previousFirst=first;
    await call(single,'run/finish',{});
  }

  // Explicitly starting another solo game replaces an unfinished ordinary run,
  // while merely reading the profile keeps it available for continuation.
  const restarting=crypto.randomUUID();
  const unfinished=await call(restarting,'run/start',{mode:'solo',topics:['m02'],count:4});
  assert.equal((await call(restarting,'profile')).run.id,unfinished.run.id);
  const replacement=await call(restarting,'run/start',{mode:'solo',topics:['m02'],count:4,restart:true});
  assert.notEqual(replacement.run.id,unfinished.run.id);
  assert.ok(replacement.run.ids.every(id=>!unfinished.run.ids.includes(id)));
  assert.equal(replacement.xp,0);assert.equal(replacement.history.length,0);assert.equal(replacement.attempts.length,0);
  await call(restarting,'run/start',{mode:'exam',restart:true},409);
  await call(restarting,'run/finish',{});
  const exam=await call(restarting,'run/start',{mode:'exam'});
  await call(restarting,'run/start',{mode:'solo',restart:true},409);
  assert.equal((await call(restarting,'profile')).run.id,exam.run.id);

  // A long quiz crossing the cycle boundary still has no duplicate IDs.
  const long=crypto.randomUUID();
  const firstLong=(await call(long,'run/start',{topics:['m02'],count:10})).run.ids;
  await call(long,'run/finish',{});
  const nextLong=(await call(long,'run/start',{topics:['m02'],count:10})).run.ids;
  assert.equal(new Set(nextLong).size,10);
  assert.equal(nextLong.filter(id=>!firstLong.includes(id)).length,Math.min(10,all.length-10));
  assert.notEqual(nextLong[0],firstLong[0]);
  await call(long,'run/finish',{});
  const full=(await call(long,'run/start',{topics:['m02'],count:50})).run.ids;
  assert.equal(new Set(full).size,all.length);
  assert.notEqual(full[0],nextLong[0]);

  // Changing topics must not lose the unfinished rotation in another topic.
  const changing=crypto.randomUUID(),seen=[];
  for(const topic of ['m02','m03','m02']){
    const profile=await call(changing,'run/start',{topics:[topic],count:4});
    if(topic==='m02'){assert.ok(profile.run.ids.every(id=>!seen.includes(id)));seen.push(...profile.run.ids)}
    await call(changing,'run/finish',{});
  }

  // Existing profiles start with their unanswered questions, without losing XP.
  const migrated=crypto.randomUUID(),old=freshProfile();
  delete old.questionRotation;
  old.xp=125;
  old.attempts=all.slice(0,12).map(qid=>({qid,chosen:0,correct:false,at:new Date().toISOString()}));
  records.set('learner:'+migrated,old);
  const migratedProfile=await call(migrated,'run/start',{topics:['m02'],count:4});
  assert.equal(migratedProfile.xp,125);
  assert.ok(migratedProfile.run.ids.every(id=>all.slice(12).includes(id)));

  // Adaptive quizzes keep the 7/3 split while rotating both question groups.
  const adaptive=crypto.randomUUID();
  const practice=(await call(adaptive,'run/start',{mode:'practice',count:10})).run.ids;
  const weak=content.topics.filter(t=>!t.legacy).slice(0,4).map(t=>t.id);
  assert.equal(practice.filter(id=>weak.includes(question(id).topic)).length,7);
  await call(adaptive,'run/finish',{});
  const practiceAgain=(await call(adaptive,'run/start',{mode:'practice',count:10})).run.ids;
  assert.equal(practiceAgain.length,10);
  assert.ok(practiceAgain.every(id=>!practice.includes(id)));

  // Incorrect answers remain available for deliberate mistake review.
  const mistake=crypto.randomUUID();
  const mistakeRun=(await call(mistake,'run/start',{topics:['m02'],count:4})).run.ids;
  await call(mistake,'run/finish',{});
  const review=(await call(mistake,'run/start',{mode:'mistakes',count:30})).run.ids;
  assert.deepEqual([...review].sort(),[...mistakeRun].sort());

  // Board and room selection save their rotation, including across handlers.
  const boardToken=crypto.randomUUID(),teams=[{name:'A',animal:'panda'},{name:'B',animal:'fox'}];
  const board=await call(boardToken,'board/start',{topics:['m02'],teams,powerups:false});
  assert.equal(new Set(board.deck.map(cell=>cell.qid)).size,16);
  assert.equal((await call(boardToken,'profile')).questionRotation.m02.length,16);
  const roomToken=crypto.randomUUID();
  const room=(await call(roomToken,'rooms/create',{topics:['m02'],count:4})).code;
  const firstRoom=records.get('room:'+room).ids;
  Math.random=()=>.5; // Give the second room a distinct room code.
  const nextRoom=(await call(roomToken,'rooms/create',{topics:['m02'],count:4})).code;
  const secondRoom=records.get('room:'+nextRoom).ids;
  assert.ok(secondRoom.every(id=>!firstRoom.includes(id)));
}finally{
  Math.random=originalRandom;
}
console.log('PASS saved question rotation: no repeats before exhaustion, different next quizzes/first questions, cycle rollover, long/full quizzes, topic switching, old profiles, adaptive proportions, mistake review and shared board/room selection');
