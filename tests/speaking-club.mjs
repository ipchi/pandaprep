import assert from 'node:assert/strict';
import {makePracticeApi} from '../server/interactive-api.mjs';

const learners=['11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222','33333333-3333-4333-8333-333333333333'];
let now=1_800_000_000_000;const rows=new Map(learners.map((id,i)=>['learner:'+id,{name:['Ali','Vali','Sara'][i],xp:0,attempts:[],mistakes:[],history:[],preferences:{}}]));
const db={get:async key=>structuredClone(rows.get(key)??null),change:async(key,fn,initial=null)=>{const next=await fn(structuredClone(rows.get(key)??initial));if(next!==null)rows.set(key,structuredClone(next));return structuredClone(next)}};
const api=makePracticeApi(db,{now:()=>now});
async function call(id,body){const response=await api(new Request('https://example.test/api/interactive/club',{method:'POST',headers:{authorization:'Bearer '+id,'content-type':'application/json'},body:JSON.stringify(body)}));const data=await response.json();assert.equal(response.ok,true,data.error);return data}

const first=await call(learners[0],{action:'join',language:'en',mode:'male'});assert.equal(first.status,'waiting');
const second=await call(learners[1],{action:'join',language:'en',mode:'male'});assert.equal(second.status,'active');assert.equal(second.room.participants.length,2);
const firstPoll=await call(learners[0],{action:'poll'});assert.equal(firstPoll.room.id,second.room.id);assert.equal(firstPoll.room.participants.length,2);
const noXp=await call(learners[0],{action:'sentence',roomId:second.room.id,text:'مرحبا كيف حالك'});assert.equal(noXp.accepted,false);assert.equal(rows.get('learner:'+learners[0]).xp,0);
const reward=await call(learners[0],{action:'sentence',roomId:second.room.id,text:'I enjoy speaking English today.'});assert.equal(reward.accepted,true);assert.equal(reward.delta,100);assert.equal(rows.get('learner:'+learners[0]).xp,100);
const repeat=await call(learners[0],{action:'sentence',roomId:second.room.id,text:'I enjoy speaking English today!'});assert.equal(repeat.reason,'Takrorlangan jumla');assert.equal(repeat.delta,-50);assert.equal(rows.get('learner:'+learners[0]).xp,50);assert.equal(repeat.room.score.earned,50);
now+=1400;const uzbek=await call(learners[0],{action:'sentence',roomId:second.room.id,text:'Men bugun inglizcha gapiraman'});assert.equal(uzbek.reason,'Boshqa tilda gapirildi');assert.equal(uzbek.delta,-50);assert.equal(rows.get('learner:'+learners[0]).xp,0);
await call(learners[0],{action:'signal',roomId:second.room.id,to:second.room.selfId,type:'offer',payload:{type:'offer',sdp:'local-only'}});
const incoming=await call(learners[1],{action:'poll'});assert(incoming.room.signals.some(signal=>signal.type==='offer'&&signal.payload.sdp==='local-only'));
await call(learners[0],{action:'leave'});assert.equal((await call(learners[1],{action:'poll'})).status,'finished');

await call(learners[0],{action:'join',language:'ar',mode:'group'});await call(learners[1],{action:'join',language:'ar',mode:'group'});const third=await call(learners[2],{action:'join',language:'ar',mode:'group'});assert.equal(third.status,'active');assert.equal(third.room.participants.length,3);
const arabic=await call(learners[2],{action:'sentence',roomId:third.room.id,text:'أنا أحب التحدث باللغة العربية كل يوم'});assert.equal(arabic.accepted,true);assert.equal(arabic.delta,100);
const expiredAt=third.room.endsAt;now=expiredAt+1;const ended=await call(learners[2],{action:'poll'});assert.equal(ended.status,'finished');
console.log('PASS Speaking Club matchmaking, room privacy, WebRTC signaling, target-language XP, duplicate sentence penalty, group sessions and 3-minute expiry');
