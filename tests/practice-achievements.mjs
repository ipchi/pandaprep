import assert from 'node:assert/strict';
import {makePracticeApi} from '../server/interactive-api.mjs';
import {makePremiumApi} from '../server/premium.mjs';
import {exercises} from '../server/practice-catalog.mjs';
import {freshProfile} from '../server/core.mjs';
import {createIdentity} from '../src/identity.mjs';

const data=new Map(),learner=createIdentity();let queue=Promise.resolve();
const db={keys:async(prefix='')=>[...data.keys()].filter(key=>key.startsWith(prefix)),get:async key=>structuredClone(data.get(key)||null),change(key,fn,initial=null){const op=queue.then(async()=>{const next=await fn(structuredClone(data.get(key)||initial));if(next!==null)data.set(key,structuredClone(next));return structuredClone(next)});queue=op.catch(()=>{});return op}};
const practice=makePracticeApi(db),premium=makePremiumApi(db),context={learnerId:learner,account:null};
async function call(handler,path,body){const response=await handler(new Request('https://panda.test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+learner,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));assert.equal(response.status,200,await response.clone().text());return response.json()}
let view=await call(practice,'interactive/start',{subject:'sat',mode:'graph',count:8});
for(let i=0;i<3;i++){
 const exercise=exercises.find(e=>e.id===view.exercise.id);assert.equal(exercise.mode,'graph');
 view=await call(practice,'interactive/answer',{subject:'sat',sessionId:view.session.id,exerciseId:exercise.id,answer:{values:exercise.check.values}});
 assert.equal(view.session.feedback.correct,true);
 if(i<2)view=await call(practice,'interactive/next',{subject:'sat',sessionId:view.session.id,exerciseId:exercise.id});
}
const museum=await premium.handle(new Request('https://panda.test/api/experience'),context),result=await museum.json();
assert.equal(result.progress.correct,3,'verified interactive answers join existing mastery facts');
const graph=result.achievements.find(a=>a.id==='graph-master');assert.equal(graph.progress,3);assert.ok(graph.unlocked,'achievement unlock appears in the existing premium achievement museum');
assert.ok(result.wallet.earned>=10,'existing Stars achievement rewards apply through the existing wallet');
console.log('PASS three distinct graph challenges unlock the existing Premium Graph Master achievement and Stars reward; interactive verified answers count toward the shared mastery progress.');
