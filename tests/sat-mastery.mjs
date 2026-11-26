import assert from 'node:assert/strict';
import {advanceRank} from '../server/mastery/rank.mjs';
import {makeApi} from '../server/core.mjs';
const cases=[[0,9,10,'win',3,3],[5,9,10,'win',3,8],[4,8,10,'draw',0,4],[4,8,10,'loss',1,5],[10,7,10,'win',-7,3],[18,7,10,'win',-7,11],[7,3,4,'draw',0,7],[3,6,10,'win',-7,0]];
for(const [p,c,t,o,delta,next] of cases){const r=advanceRank(0,p,c,t,o);assert.equal(r.delta,delta);assert.equal(r.points,next)}
assert.deepEqual([advanceRank(0,19,9,10,'win').division,advanceRank(0,19,9,10,'win').points],[1,1]);
assert.deepEqual([advanceRank(4,20,9,10,'win').division,advanceRank(4,20,9,10,'win').points],[5,2]);
assert.equal(advanceRank(29,20,9,10,'win').points,21);
assert.equal(advanceRank(0,0,70,100,'win','solo').delta,7);assert.equal(advanceRank(0,0,55,100,'loss','solo').delta,1);

const data=new Map();let queue=Promise.resolve();const db={get:async k=>structuredClone(data.get(k)||null),change(k,fn,initial){const p=queue.then(()=>{const v=fn(structuredClone(data.get(k)||initial));data.set(k,structuredClone(v));return structuredClone(v)});queue=p.catch(()=>{});return p}};
const api=makeApi(db),token='12345678-1234-4234-8234-123456789abc';async function call(path,body){const r=await api(new Request('http://localhost/api/sat-mastery'+path,{method:body?'POST':'GET',headers:{authorization:'Bearer '+token,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}));assert.equal(r.status,200);return r.json()}
const start=await call('/start',{mode:'ranked'});assert.equal(start.session.questions.length,8);assert.equal('answer' in start.session.questions[0],false);
const draft=await call('/draft',{id:start.session.id,index:0,answer:'1/2'});assert.equal(draft.session.draft[0],'1/2');assert.equal((await call('')).session.draft[0],'1/2');
const answers=start.session.questions.map(q=>{const m=q.prompt.match(/(-?\d+)x \+ (\d+) = (-?\d+)/);return String((Number(m[3])-Number(m[2]))/Number(m[1]))});
const results=await Promise.all([call('/finish',{id:start.session.id,answers}),call('/finish',{id:start.session.id,answers})]);assert.equal(results[0].rank.points,3);assert.equal(results[1].rank.points,3);assert.equal((await call('')).history.length,1);assert.equal((await call('')).rank.points,3);
const profileKey='learner:'+token;data.set(profileKey,{run:{id:'solo-run-one',mode:'solo',complete:true,ids:['a','b','c','d'],answers:[{correct:true},{correct:false},{correct:false},{correct:false}]}});
const before=(await call('')).rank.points;const solo=await Promise.all([call('/solo-result',{id:'solo-run-one'}),call('/solo-result',{id:'solo-run-one'})]);assert.equal(solo[0].rank.points,before);assert.equal(solo[1].rank.points,before);assert.equal((await call('')).history.filter(e=>e.id==='solo:solo-run-one').length,1);
console.log('SAT Mastery: rank rules, overflow, promotion, validated answers, persistence and concurrent duplicate submissions passed');
