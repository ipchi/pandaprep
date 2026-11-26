import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {makeApi} from '../server/core.mjs';
import {practiceScore} from '../src/sat-exam.mjs';
import content from '../src/content.json' with {type:'json'};
const records=new Map(),handler=makeApi({get:async key=>structuredClone(records.get(key)??null),change:async(key,fn,initial)=>{const next=fn(structuredClone(records.get(key)??initial));records.set(key,structuredClone(next));return next}});
async function call(token,path,body,status=200){const res=await handler(new Request('http://sat.test/api/'+path,{method:'POST',headers:{authorization:'Bearer '+token},body:JSON.stringify(body)}));const data=await res.json();assert.equal(res.status,status,data.error);return data}
const find=id=>content.questions.find(q=>q.id===id);
for(const [mode,counts,times,sections] of [['exam',[27,27,22,22],[1920,1920,2100,2100],['rw','rw','math','math']],['exam-rw',[27,27],[1920,1920],['rw','rw']],['exam-math',[22,22],[2100,2100],['math','math']],['sprint',[10],[720],null]]){
 const token=randomUUID();let p=await call(token,'run/start',{mode,count:10});
 assert.deepEqual(p.run.modules.map(m=>m.end-m.start),counts);assert.deepEqual(p.run.modules.map(m=>m.seconds),times);assert.equal(p.run.ids.length,counts.reduce((a,b)=>a+b));assert.equal(new Set(p.run.ids).size,p.run.ids.length);assert.equal(p.run.deadline-p.run.startedAt,times[0]*1000);
 await call(token,'run/answer',{qid:p.run.ids[0],chosen:find(p.run.ids[0]).correct},400);
 await call(token,'run/start',{mode:'solo',restart:true},409);
 for(let stage=0;stage<counts.length;stage++){
  const m=p.run.modules[stage];if(sections)assert.ok(p.run.ids.slice(m.start,m.end).every(q=>find(q).section===sections[stage]));
  for(const [i,qid] of p.run.ids.slice(m.start,m.end).entries())p=await call(token,'run/draft',{qid,chosen:i%2===0?find(qid).correct:(find(qid).correct+1)%4});
  p=await call(token,'run/module',{stage});
  if(stage+1<counts.length){assert.equal(p.run.complete,false);assert.equal(p.run.satScore,undefined);await call(token,'run/draft',{qid:p.run.ids[m.start],chosen:0},400);await call(token,'run/module',{stage},409)}
  if(mode==='exam'&&stage===1){assert.ok(p.run.breakUntil);assert.equal(p.run.deadline,null);await call(token,'run/module',{stage:2},400);p=await call(token,'run/module',{stage:2,skipBreak:true})}
 }
 assert.equal(p.run.complete,true);assert.equal(p.run.answers.length,p.run.ids.length);assert.equal(p.history.length,1);const xp=p.xp;
 const again=await call(token,'run/finish',{});assert.equal(again.xp,xp);assert.equal(again.history.length,1);
 if(mode==='sprint'){assert.equal(p.run.satScore,null);continue}
 assert.deepEqual(p.history[0].satScore,p.run.satScore);assert.deepEqual(practiceScore(p.run,content.questions),p.run.satScore);
 if(mode==='exam'){assert.equal(p.run.satScore.rw.score,510);assert.equal(p.run.satScore.math.score,500);assert.equal(p.run.satScore.total,1010)}
 if(mode==='exam-rw'){assert.equal(p.run.satScore.rw.score,510);assert.equal(p.run.satScore.math,null);assert.equal(p.run.satScore.total,null)}
 if(mode==='exam-math'){assert.equal(p.run.satScore.math.score,500);assert.equal(p.run.satScore.rw,null);assert.equal(p.run.satScore.total,null)}
}
// Empty answers, all correct, and an expired final module respect the scoring bounds.
for(const perfect of [false,true]){
 const token=randomUUID();let p=await call(token,'run/start',{mode:'exam'});
 if(perfect)for(const qid of p.run.ids){const saved=records.get('learner:'+token);saved.run.drafts[qid]=find(qid).correct}
 p=await call(token,'run/finish',{});assert.equal(p.run.satScore.total,perfect?1600:400);assert.equal(p.run.satScore.rw.score,perfect?800:200);assert.equal(p.run.satScore.math.score,perfect?800:200);
 assert.equal(practiceScore({...p.run,complete:false},content.questions),null);assert.equal(practiceScore({...p.run,mode:'solo'},content.questions),null);
}
const token=randomUUID();let p=await call(token,'run/start',{mode:'exam-math'});records.get('learner:'+token).run.deadline=Date.now()-1000;await call(token,'run/draft',{qid:p.run.ids[0],chosen:0},400);p=await call(token,'run/module',{stage:0});assert.equal(p.run.stage,1);records.get('learner:'+token).run.deadline=Date.now()-1000;p=await call(token,'run/module',{stage:1});assert.equal(p.run.complete,true);assert.equal(p.run.satScore.math.score,200);
console.log('PASS SAT modules and scoring: correct module sizes/timers, no immediate answer endpoint, section boundaries, 10-minute break, mixed/empty/perfect scores, persistence, no duplicate rewards, no projected Quick Drill score and timer expiry');
