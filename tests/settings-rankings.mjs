import assert from 'node:assert/strict';
import {makeAuthenticatedApi} from '../server/auth.mjs';
import {makeApi,freshProfile} from '../server/core.mjs';
import content from '../src/content.json' with {type:'json'};
import {clientId,keys,credential,memoryDb,call} from './auth.mjs';
const db=memoryDb(),api=makeAuthenticatedApi(db,{clientId,keys});
async function login(sub,name){const guest=crypto.randomUUID(),{nonce}=(await call(api,guest,'auth/challenge',{})).body;const result=await call(api,guest,'auth/google',{credential:await credential(nonce,{sub,name}),nonce});assert.equal(result.status,200);return result.body}
const alice=await login('100','Alice'),bob=await login('200','Bob'),carol=await login('300','Carol');
assert.equal(alice.profile.name,'Alice');
for(const [account,xp,correct] of [[alice,100,2],[bob,100,3],[carol,500,1]]){await db.change('learner:'+account.profileId,p=>({...p,xp,attempts:Array.from({length:correct},()=>({correct:true}))}));await call(api,account.token,'profile')}
await call(api,bob.token,'profile',{name:'Bobby',animal:'fox',preferences:{theme:'dark',language:'en'}});
const result=(await call(api,alice.token,'rankings')).body;
assert.deepEqual(result.entries.map(e=>e.name),['Carol','Bobby','Alice']);assert.deepEqual(result.entries.map(e=>e.rank),[1,2,3]);assert.equal(result.me.rank,3);assert.equal(result.entries[1].animal,'fox');assert.equal(result.total,3);
assert.ok(!JSON.stringify(result).includes('@'));for(const account of [alice,bob,carol]){assert.ok(!JSON.stringify(result).includes(account.profileId));assert.ok(!JSON.stringify(result).includes(account.token))}
const guest=crypto.randomUUID();let guestRanks=await call(api,guest,'rankings');
assert.equal(guestRanks.status,200);assert.equal(guestRanks.body.total,4,'new zero-XP learners remain visible');assert.equal(guestRanks.body.me.xp,0);
await db.change('learner:'+guest,p=>({...p,xp:10}));
guestRanks=await call(api,guest,'rankings');
assert.equal(guestRanks.body.total,4,'guests with earned XP participate without Google sign-in');assert.equal(guestRanks.body.me.name,'O‘quvchi');assert.equal(guestRanks.body.me.xp,10);assert.ok(guestRanks.body.me.isMe);
assert.equal((await call(api,bob.token,'profile',{preferences:{theme:'invalid'}})).status,400);assert.equal((await call(api,bob.token,'profile',{preferences:{language:'xx'}})).status,400);
assert.equal((await call(api,bob.token,'profile',{name:'A'})).status,400);
const reloaded=await login('200','Changed Google name');assert.equal(reloaded.profile.name,'Bobby');assert.deepEqual(reloaded.profile.preferences,{theme:'dark',language:'en'});
// Profiles saved before guest rankings existed are included without revisiting the app.
const legacyDb=memoryDb(),legacyCore=makeApi(legacyDb),legacyApi=makeAuthenticatedApi(legacyDb,{clientId,keys});
const legacy=crypto.randomUUID(),returning=crypto.randomUUID();
await call(legacyCore,legacy,'profile',{name:'Old guest',animal:'fox'});
await legacyDb.change('learner:'+legacy,p=>({...p,xp:900,attempts:[{correct:true},{correct:false}]}));
await legacyDb.change('learner:'+returning,()=>({...freshProfile(),name:'Returning guest',xp:250}));
const firstVisit=crypto.randomUUID();
assert.equal((await call(legacyApi,firstVisit,'profile')).status,200);
assert.ok(await legacyDb.get('learner:'+firstVisit),'default guest is persisted on opening the app');
let ranking=(await call(legacyApi,firstVisit,'rankings')).body;
assert.equal(ranking.total,3);assert.deepEqual(ranking.entries.map(e=>e.xp),[900,250,0]);assert.equal(ranking.me.xp,0);assert.equal(ranking.entries[0].correct,1);assert.equal(ranking.entries[0].total,2);
assert.ok((await legacyDb.get('leaderboard:guests:v1')).complete);
assert.ok(!JSON.stringify(ranking).includes(legacy));
await call(legacyApi,returning,'profile',{name:'Renamed guest',animal:'wolf'});
ranking=(await call(legacyApi,firstVisit,'rankings')).body;
assert.equal(ranking.entries[1].name,'Renamed guest');assert.equal(ranking.entries[1].animal,'wolf');
const beforeLink=ranking.entries[0].id,{nonce:linkNonce}=(await call(legacyApi,legacy,'auth/challenge',{})).body;
const linked=(await call(legacyApi,legacy,'auth/google',{credential:await credential(linkNonce,{sub:'400',name:'Linked guest'}),nonce:linkNonce})).body;
ranking=(await call(legacyApi,linked.token,'rankings')).body;
assert.equal(ranking.total,3,'guest-to-Google linking does not duplicate a user');assert.equal(ranking.me.id,beforeLink);assert.equal(ranking.me.xp,900);

// Real solo answers and finished-room GET requests update the shared XP immediately.
const player=crypto.randomUUID(),host=crypto.randomUUID();
let run=(await call(legacyApi,player,'run/start',{topics:['m02'],count:1})).body;
let q=content.questions.find(q=>q.id===run.run.ids[0]);
const solo=(await call(legacyApi,player,'run/answer',{qid:q.id,chosen:q.correct})).body.profile;
assert.ok(solo.xp>0);assert.equal(Object.values(await legacyDb.get('leaderboard:global')).find(e=>e.name===solo.name&&e.xp===solo.xp)?.xp,solo.xp);
const room=(await call(legacyApi,host,'rooms/create',{topics:['m02'],count:1})).body;
await call(legacyApi,player,`rooms/${room.code}/join`,{name:'Room guest',animal:'panda'});
await call(legacyApi,returning,`rooms/${room.code}/join`,{name:'Second room guest',animal:'fox'});
const started=(await call(legacyApi,host,`rooms/${room.code}/start`,{})).body;
q=content.questions.find(q=>q.id===started.question.id);
await call(legacyApi,player,`rooms/${room.code}/answer`,{round:0,chosen:q.correct});
await call(legacyApi,returning,`rooms/${room.code}/answer`,{round:0,chosen:q.correct});
// Another participant closes the room; this player's reward is first granted by GET.
assert.equal((await call(legacyApi,host,`rooms/${room.code}`)).body.status,'finished');
assert.equal((await legacyDb.get('learner:'+player)).xp,solo.xp);
assert.equal(Object.values(await legacyDb.get('leaderboard:global')).find(e=>e.name==='Room guest').xp,solo.xp);
await call(legacyApi,player,`rooms/${room.code}`);
const roomProfile=await legacyDb.get('learner:'+player),published=Object.values(await legacyDb.get('leaderboard:global')).find(e=>e.name==='Room guest');
assert.ok(roomProfile.xp>solo.xp);assert.equal(published.xp,roomProfile.xp,'GET completion publishes earned XP');
await call(legacyApi,player,`rooms/${room.code}`);
assert.equal((await legacyDb.get('learner:'+player)).xp,roomProfile.xp,'repeat finished-room reads never double XP');

const pagedDb=memoryDb(),pagedApi=makeAuthenticatedApi(pagedDb),last=crypto.randomUUID();
for(let i=0;i<55;i++)await pagedDb.change('learner:'+crypto.randomUUID(),()=>({...freshProfile(),name:'Guest '+i,xp:100+i}));
await pagedDb.change('learner:'+last,()=>({...freshProfile(),name:'Last guest',xp:1}));
const pageOne=(await call(pagedApi,last,'rankings')).body,pageTwo=(await call(pagedApi,last,'rankings?page=2')).body;
assert.equal(pageOne.total,56);assert.equal(pageOne.pages,2);assert.equal(pageOne.entries.length,50);assert.equal(pageOne.me.rank,56);assert.ok(!pageOne.entries.some(e=>e.isMe));assert.equal(pageTwo.entries.length,6);assert.ok(pageTwo.entries.at(-1).isMe);
assert.equal((await call(pagedApi,last,'rankings?page=999')).body.page,2);

// Hold an older publisher before its CAS operation while a newer profile is saved.
const raceDb=memoryDb(),racer=crypto.randomUUID();let delayNext=false,release,entered;
const barrier=new Promise(resolve=>entered=resolve),pause=new Promise(resolve=>release=resolve);
const delayedDb={...raceDb,async change(key,...args){if(key==='leaderboard:global'&&delayNext){delayNext=false;entered();await pause}return raceDb.change(key,...args)}},raceApi=makeAuthenticatedApi(delayedDb);
await raceDb.change('learner:'+racer,()=>({...freshProfile(),name:'Slow guest',xp:150}));
delayNext=true;const older=call(raceApi,racer,'profile');await barrier;
await raceDb.change('learner:'+racer,p=>({...p,xp:450}));await call(raceApi,racer,'profile',{name:'Latest guest'});release();await older;
const newest=Object.values(await raceDb.get('leaderboard:global'))[0];assert.equal(newest.xp,450);assert.equal(newest.name,'Latest guest');
console.log('PASS global guest/account rankings: legacy migration, default profiles, real solo/live XP, own rank, pagination, private IDs, linking without duplicates, settings persistence and stale-publisher protection');
