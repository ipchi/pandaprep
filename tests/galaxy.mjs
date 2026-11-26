import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {handleGalaxy,tickGalaxy,guards,walkable} from '../server/galaxy.mjs';
const data=new Map();let queue=Promise.resolve(),now=100000;
const read=async k=>structuredClone(data.get(k));
const mutate=(k,fn)=>{const promise=queue.then(()=>{const next=fn(structuredClone(data.get(k)||null));data.set(k,structuredClone(next));return structuredClone(next)});queue=promise.catch(()=>{});return promise};
const host=randomUUID(),players=Array.from({length:41},randomUUID);
async function api(token,code,action,body={}){const result=await handleGalaxy({path:['galaxy',code,...(action?[action]:[])],request:new Request('http://local/api',{method:'POST'}),body,token,read,mutate,id:randomUUID,now});return result.json()}
const room=await api(host,'create');const code=room.code,key='galaxy:'+code;
await assert.rejects(api(host,code,'start'),/Kamida/);
for(let i=0;i<40;i++)await api(players[i],code,'join',{name:'Explorer '+i});
assert.deepEqual(data.get(key).players.reduce((a,p)=>(a[p.team]++,a),[0,0,0,0]),[10,10,10,10]);
await assert.rejects(api(players[40],code,'join',{name:'Overflow'}),/to‘ldi/);
await api(players[0],code,'join',{name:'Reconnect'});assert.equal(data.get(key).players.length,40);
await assert.rejects(api(players[0],code,'start'),/boshlovchi/);
await api(host,code,'start');
await assert.rejects(api(players[0],code,'move',{x:999,z:999,seq:1}),/Yo‘l/);
await api(players[0],code,'move',{x:-13,z:0,seq:1,bank:9999});assert.equal(data.get(key).players[0].bank,0);
await assert.rejects(api(players[0],code,'move',{x:0,z:0,seq:1}),/Takroriy/);
// Client destination cannot teleport; only server elapsed time moves it.
now+=500;await api(players[0],code,'state');assert.ok(Math.hypot(data.get(key).players[0].x,data.get(key).players[0].z-2)<=2.01);
await assert.rejects(api(players[0],code,'open',{chest:0,choice:'safe',seq:2}),/yaqinroq/);
// Controlled setup to exercise concurrent claims under the storage transaction.
await mutate(key,r=>{for(const p of r.players.slice(0,2)){p.x=-15;p.z=-2;p.target={x:-15,z:-2};p.waypoints=[];p.invincibleUntil=now+100000}return r});
const race=await Promise.allSettled(players.slice(0,2).map(p=>api(p,code,'open',{chest:0,choice:'safe',seq:3})));
assert.equal(race.filter(r=>r.status==='fulfilled').length,1);assert.equal(data.get(key).players.reduce((n,p)=>n+p.bag,0),40);
const winner=data.get(key).players.find(p=>p.bag===40);
await assert.rejects(api(winner.token,code,'bank',{seq:4}),/portalga/);
await mutate(key,r=>{const p=r.players.find(p=>p.id===winner.id);p.x=0;p.z=0;p.target={x:0,z:0};return r});
await api(winner.token,code,'bank',{seq:4});assert.equal(data.get(key).players.find(p=>p.id===winner.id).bank,40);
await assert.rejects(api(winner.token,code,'bank',{seq:5}),/bo‘sh/);
const paused=await api(host,code,'pause');now+=60000;assert.equal((await api(players[0],code,'state')).remaining,paused.remaining);
await assert.rejects(api(players[0],code,'power',{seq:10}),/faol emas/);
await api(host,code,'resume');await api(players[0],code,'power',{seq:10});await assert.rejects(api(players[0],code,'power',{seq:11}),/mavjud emas/);
const visible=await api(players[0],code,'state');assert.ok(!JSON.stringify(visible).includes(players[0]));assert.ok(!JSON.stringify(visible).includes(host));
// Server wall clock ends the match even when no client polls for minutes.
now+=181000;assert.equal((await api(host,code,'state')).status,'finished');
const prizes=await api(winner.token,code,'claim');assert.equal(prizes.prizes.gold,40);assert.equal((await api(winner.token,code,'claim')).prizes.gold,40);
await assert.rejects(api(host,code,'claim'),/Mukofot/);
await api(host,code,'rematch');assert.equal(data.get(key).players[0].bank,0);assert.equal(data.get(key).players[0].boosts,2);
// Guard shield absorbs once, then knocks the player to the portal.
const r=data.get(key);r.status='playing';r.tick=now;r.remaining=180;const p=r.players[0];Object.assign(p,guards(0)[0],{seen:now,shield:true,invincibleUntil:0,bag:80,waypoints:[]});p.target={x:p.x,z:p.z};tickGalaxy(r,now+20);assert.equal(p.shield,false);assert.equal(p.bag,80);
Object.assign(p,guards(4)[0],{seen:now+4000,invincibleUntil:0});p.target={x:p.x,z:p.z};r.tick=now+3980;r.remaining=176;tickGalaxy(r,now+4000);assert.equal(p.bag,40);assert.equal(p.x,0);
assert.equal(walkable(0,-8),true);assert.equal(walkable(8,8),false);
console.log('PASS: 40-player teams, authorization, reconnect, movement, chest race, banking, pause, timer, power, patrols, idempotent prizes, rematch.');
