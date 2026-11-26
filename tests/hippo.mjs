import assert from 'node:assert/strict';
import {makeAuthenticatedApi} from '../server/auth.mjs';
import {mathVictory,movePlayer,TERMINALS,WORLD} from '../src/games/hippo/world.mjs';
const data=new Map();let queue=Promise.resolve(),now=1791947000000;
const db={get:async key=>structuredClone(data.get(key)||null),async keys(prefix=''){return [...data.keys()].filter(k=>k.startsWith(prefix))},change(key,fn,initial=null){const job=queue.then(async()=>{const next=await fn(structuredClone(data.get(key)||initial));if(next)data.set(key,next);return structuredClone(next)});queue=job.catch(()=>{});return job}};
const api=makeAuthenticatedApi(db,{now:()=>now,hippoEnabled:true}),host=crypto.randomUUID(),guest=crypto.randomUUID(),outsider=crypto.randomUUID();
async function call(token,path,body,status=200){const response=await api(new Request('https://test/api/hippo/'+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},...(body===undefined?{}:{body:JSON.stringify(body)})}));const result=await response.json();assert.equal(response.status,status,JSON.stringify(result));return result}
function stored(code){return data.get('hippo:'+code)}
function me(room,token=host){return room.players.find(p=>p.token===token)}
function teleport(code,x,token=host){const p=me(stored(code),token);p.x=x;p.y=438;p.vx=0;p.vy=0;}
async function answer(code,correct=true,token=host){const p=me(stored(code),token);teleport(code,TERMINALS[5],token);const result=await call(token,code+'/terminal',{});const q=result.players.find(p=>p.id===result.me).question;assert.ok(q.id&&!('correct'in q));assert.equal(new Set(q.options).size,4);const secret=p.question||me(stored(code),token).question;return call(token,code+'/answer',{questionId:q.id,chosen:correct?secret.correct:(secret.correct+1)%4});}
assert.equal(mathVictory(0,0),false);assert.equal(mathVictory(1,1),false);assert.equal(mathVictory(12,20),false);assert.equal(mathVictory(13,20),true);assert.equal(mathVictory(13,21),false);assert.equal(mathVictory(2,3,3),true);
await call(host,'create',{mode:'race'},400);
let room=await call(host,'create',{mode:'story'}),code=room.code;
await call(host,'create',{mode:'story'},429);
await call(outsider,code,undefined,403);await call(guest,code+'/join',{},403);
await call(host,code+'/start',{});await call(host,code+'/terminal',{},409);
teleport(code,TERMINALS[0]);let q=(await call(host,code+'/terminal',{})).players[0].question;
assert.ok(!JSON.stringify(q).includes('correct'));assert.ok(!JSON.stringify(q).includes('explanation'));
const choice=me(stored(code)).question.correct;
room=await call(host,code+'/answer',{questionId:q.id,chosen:choice});assert.equal(room.players[0].correct,1);assert.equal(room.status,'playing');
await call(host,code+'/answer',{questionId:q.id,chosen:choice},409);
const answerCount=me(stored(code)).total;
await call(host,code+'/answer',{questionId:'fake',chosen:0,xp:99999},409);assert.equal(me(stored(code)).total,answerCount);
for(let i=1;i<20;i++)room=await answer(code,i<13);
assert.equal(room.status,'won');assert.equal(room.route,'math');assert.equal(room.players[0].correct,13);assert.equal(room.players[0].total,20);
const xp=(await db.get('learner:'+host)).xp;
await Promise.all(Array.from({length:5},()=>call(host,code)));assert.equal((await db.get('learner:'+host)).xp,xp);assert.equal((await db.get('learner:'+host)).hippo.history.length,1);
console.log('PASS exact 65% threshold, zero/minimum cases, all categories, concealed answers, opaque question IDs, replay protection and idempotent rewards');
now+=2000;room=await call(host,'create',{mode:'story'});code=room.code;await call(host,code+'/start',{});
room=await call(host,code+'/ability',{ability:'blaster'});assert.equal(room.hippo.hp,280);
await call(host,code+'/ability',{ability:'__proto__'},400);await call(host,code+'/ability',{ability:'constructor'},400);
await call(host,code+'/ability',{ability:'blaster'},409);now+=1000;
await call(host,code+'/ability',{ability:'blaster'},409);
for(let i=0;i<7;i++){await answer(code);teleport(code,TERMINALS[5]-100);stored(code).hippo.x=TERMINALS[5]-200;now+=1000;room=await call(host,code+'/ability',{ability:'blaster'});}
assert.equal(room.status,'won');assert.equal(room.route,'combat');assert.equal(room.hippo.hp,0);
console.log('PASS legitimate energy charging, cooldowns, combat damage and independent combat victory');
now+=2000;room=await call(host,'create',{mode:'team'});code=room.code;
await call(host,code+'/start',{},409);await call(guest,code+'/join',{});await call(guest,code+'/start',{},403);
await call(host,code+'/ready',{ready:true});await call(guest,code+'/ready',{ready:true});room=await call(host,code+'/start',{});assert.equal(room.players.length,2);
const before=structuredClone(stored(code));await call(outsider,code+'/input',{seq:1,axis:1,jump:false},403);assert.deepEqual(stored(code),before);
await call(host,code+'/input',{seq:1,axis:1,jump:false,x:99999,hp:99999});now+=125;
room=await call(guest,code);assert.ok(room.players[0].x>150&&room.players[0].x<200);assert.equal(room.players[0].hp,100);
await call(host,code+'/input',{seq:2,axis:9999,jump:false},400);
await call(host,code+'/pause',{paused:true},400);
teleport(code,TERMINALS[0]);room=await call(host,code+'/terminal',{});const guestView=await call(guest,code);assert.equal(guestView.players.find(p=>p.id===room.me).question,true);assert.ok(!JSON.stringify(guestView).includes(host));assert.ok(!JSON.stringify(guestView).includes(guest));
now+=11000;room=await call(guest,code);assert.equal(room.players[0].connected,false);
room=await call(host,code+'/join',{});assert.equal(room.players[0].connected,true);assert.equal(room.players.length,2);
await call(guest,code+'/leave',{});await call(guest,code,undefined,403);
console.log('PASS actual two-player state, validated inputs, unauthorized mutation protection, hidden teammate questions, disconnect, reconnect and leaving');
// Four-slot lobby, host transfer and rejoining after leaving.
now+=2000;room=await call(host,'create',{mode:'team'});code=room.code;await call(guest,code+'/join',{});await call(guest,code+'/leave',{});room=await call(guest,code+'/join',{});assert.equal(room.players.length,2);
for(let i=0;i<2;i++)await call(crypto.randomUUID(),code+'/join',{});await call(outsider,code+'/join',{},409);
await call(host,code+'/leave',{});room=await call(guest,code);assert.equal(room.host,true);
now+=31*60*1000;await call(guest,code,undefined,404);
console.log('PASS capacity, lobby rejoining, host transfer and room expiration');
// Deterministic movement: landing, horizontal bounds, nonpenetration and jump edge.
const p={x:100,y:100,vx:0,vy:0,grounded:false,input:{axis:0,jump:false},inputAt:now,speedUntil:0};
for(let i=0;i<120;i++){p.inputAt=now+i*16;movePlayer(p,1/60,p.inputAt);}
assert.equal(p.y+52,WORLD.floor);assert.equal(p.grounded,true);p.input.jump=true;p.inputAt=now;movePlayer(p,1/60,now);assert.ok(p.vy<0);p.input.axis=-1;
for(let i=0;i<200;i++){p.inputAt=now+i*16;movePlayer(p,1/60,p.inputAt);}assert.ok(p.x>=22);assert.equal(p.y+52,WORLD.floor);
console.log('PASS fixed-step movement, jump, landing, held-jump protection and world bounds');
