import assert from 'node:assert/strict';
import {makeAuthenticatedApi} from '../server/auth.mjs';
import {freshProfile} from '../server/core.mjs';
import {memoryDb,call} from './auth.mjs';
import {rankingRemovals,resolveRankingRemovals} from '../server/ranking-policy.mjs';

const db=memoryDb(),api=makeAuthenticatedApi(db),target=crypto.randomUUID(),other=crypto.randomUUID();
await db.change('learner:'+target,()=>({...freshProfile(),name:'Umar prime Muymun',animal:'monkey',xp:285,attempts:Array.from({length:20},(_,i)=>({correct:i<12}))}));
await db.change('learner:'+other,()=>({...freshProfile(),name:'Next learner',xp:250}));
let ranking=(await call(api,other,'rankings')).body;
assert.equal(ranking.total,1);assert.equal(ranking.entries[0].name,'Next learner');assert.equal(ranking.entries[0].rank,1);assert.equal(ranking.me.rank,1);
const stored=await db.get('leaderboard:exclusions'),excludedId=stored[rankingRemovals[0].key];
assert.match(excludedId,/^[a-f0-9]{64}$/);
assert.equal((await db.get('learner:'+target)).xp,285,'ranking removal preserves all progress');
await call(api,target,'profile',{name:'New nickname',animal:'fox'});
ranking=(await call(api,target,'rankings')).body;
assert.equal(ranking.total,1);assert.equal(ranking.me,null);assert.ok(!ranking.entries.some(entry=>entry.id===excludedId),'rename cannot restore the excluded profile');
assert.ok(!Object.values(await db.get('leaderboard:global')).some(entry=>entry.id===excludedId),'ordinary profile publication cannot restore the row');
// A later learner with the same name has a different ID and remains unaffected.
const namesake=crypto.randomUUID();
await db.change('learner:'+namesake,()=>({...freshProfile(),xp:10}));
await call(api,namesake,'profile',{name:'Umar prime Muymun',animal:'monkey'});
ranking=(await call(api,namesake,'rankings')).body;
assert.equal(ranking.total,2);assert.equal(ranking.me.name,'Umar prime Muymun');assert.notEqual(ranking.me.id,excludedId);
assert.deepEqual(await db.get('leaderboard:exclusions'),stored);
const duplicate=[{id:'a',name:'Umar prime Muymun',animal:'monkey'},{id:'b',name:'Umar prime Muymun',animal:'monkey'}];
assert.deepEqual(resolveRankingRemovals(null,duplicate),{},'ambiguous names exclude nobody');
assert.deepEqual(resolveRankingRemovals(null,[]),{},'missing names exclude nobody');

const migrated=crypto.randomUUID();
await db.change('learner:'+migrated,()=>({...freshProfile(),name:'MADINA Karimova',animal:'wolf',xp:350}));
await call(api,migrated,'profile');
ranking=(await call(api,other,'rankings')).body;
assert.equal(ranking.entries.find(entry=>entry.name==='MADINA Karimova').animal,'hippo');
assert.equal((await call(api,migrated,'profile',{animal:'monkey'})).body.animal,'hippo');
assert.equal((await call(api,migrated,'profile',{name:'Karimova'})).body.animal,'wolf');
console.log('PASS owner-requested ranking removal: unique ID resolution, re-numbered positions/totals, preserved XP, persistent exclusion after rename, namesake/ambiguous safety and locked hippo ranking');
