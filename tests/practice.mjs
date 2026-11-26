import assert from 'node:assert/strict';
import {createIdentity} from '../src/identity.mjs';
import {makePracticeApi} from '../server/interactive-api.mjs';
import {exercises} from '../server/practice-catalog.mjs';
import {equivalent,numberAnswer,normalizeArabic,spokenSet} from '../server/practice-evaluation.mjs';
import {startPractice} from '../server/practice-engine.mjs';
import {freshProfile} from '../server/core.mjs';

assert.equal(equivalent('2(x+3)','2x+6'),true);
assert.equal(equivalent('(x-3)(x+3)','x^2-9'),true);
assert.equal(equivalent('(x+2)^2','x^2+4x+4'),true);
assert.equal(equivalent('(x+2)^2','x^2+4'),false);
assert.equal(equivalent('globalThis.process.exit()','0'),false);
assert.equal(numberAnswer('1/3'),1/3);
assert.equal(numberAnswer('√64'),8);
assert.equal(numberAnswer('sqrt(81)'),9);
assert.equal(numberAnswer('2√9'),6);
assert.equal(numberAnswer('√(16+9)'),5);
assert.equal(equivalent('√50','5√2'),true);
assert.equal(numberAnswer('√(-4)'),null);
assert.deepEqual(spokenSet('positive three and negative three'),[-3,3]);
assert.equal(normalizeArabic('كِتَابٌ'),normalizeArabic('كتاب'));

for(const subject of ['sat','ar','en'])for(const count of [8,10,15,20,30]){
 const p=freshProfile();startPractice(p,{subject,count});assert.equal(p.interactivePractice.sessions[subject].total,count,subject+' supports a full independent-practice length');
}
const filtered=freshProfile();startPractice(filtered,{subject:'sat',mode:'teach',count:30});assert.equal(filtered.interactivePractice.sessions.sat.total,1,'single-mode session caps at its available authored exercises');
const boss=freshProfile();startPractice(boss,{subject:'en',mode:'boss'});assert.equal(boss.interactivePractice.sessions.en.total,6);assert.equal(exercises.find(e=>e.id===boss.interactivePractice.sessions.en.current).mode,'speak','boss starts with communication practice');

const records=new Map(),queue={value:Promise.resolve()},db={get:async key=>structuredClone(records.get(key)||null),change(key,fn,initial=null){const result=queue.value.then(async()=>{const next=await fn(structuredClone(records.get(key)||initial));if(next!==null)records.set(key,structuredClone(next));return structuredClone(next)});queue.value=result.catch(()=>{});return result}};
const handler=makePracticeApi(db),learner=createIdentity(),other=createIdentity();
async function call(path,body,who=learner,status=200){const response=await handler(new Request('https://panda.test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+who,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));assert.equal(response.status,status,path);return response.json()}
let view=await call('interactive?subject=sat');assert.equal(view.exercise,null);assert.equal(view.aiAvailable,false);
view=await call('interactive/start',{subject:'sat',mode:'speak',count:8});assert.equal(view.session.total,8);assert.equal(view.session.requestedTotal,8);assert.equal('check'in view.exercise,false);assert.equal('explanation'in view.exercise,false);
const privateExercise=exercises.find(e=>e.id===view.exercise.id);let answer={text:privateExercise.check.values.join(', ')};
view=await call('interactive/answer',{subject:'sat',sessionId:view.session.id,exerciseId:view.exercise.id,answer});assert.equal(view.session.feedback.correct,true);assert.equal(view.session.feedback.earned,20);assert.equal(view.profile.xp,20);
const repeat=await call('interactive/answer',{subject:'sat',sessionId:view.session.id,exerciseId:view.exercise.id,answer});assert.equal(repeat.profile.xp,20,'repeated POST cannot award XP twice');
const isolated=await call('interactive?subject=sat',undefined,other);assert.equal(isolated.profile.xp,0);assert.equal(isolated.session,null,'practice state belongs to the authenticated learner');
view=await call('interactive/start',{subject:'ar',count:30});assert.equal(view.session.total,30);
console.log('PASS safe math equivalence, spoken roots, Arabic normalization, requested 8/10/15/20/30 lengths, filtered and boss session caps, hidden server answer keys, no-AI honest mode, one-time XP and per-learner isolation.');
