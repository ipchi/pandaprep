import assert from 'node:assert/strict';
import {handleStudyGroups,groupModerationDuration} from '../server/study-groups.mjs';
const data=new Map(),db={get:key=>data.get(key)||null,async change(key,fn){const next=await fn(data.get(key)||null);if(next===null)data.delete(key);else data.set(key,next);return next}};
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const token='11111111-1111-4111-8111-111111111111',profile=async()=>({name:'Learner',animal:'panda'}),read=db.get,mutate=db.change;
async function call(path,body={},method='POST',who=token,admin=false,transcribe){return handleStudyGroups({path:path.split('/'),request:new Request('http://localhost/api/'+path,{method}),body,token:who,read,mutate,profile,fail,admin,transcribe})}
const created=await call('groups/create',{name:'SAT Circle',subject:'sat-math',privacy:'invite'}),group=(await created.json()).group;
assert.equal(group.members[0].id,token);
const sent=await call('groups/'+group.code+'/messages',{kind:'text',text:'Let us solve x + 2 = 9'});assert.equal((await sent.json()).message.text,'Let us solve x + 2 = 9');
await assert.rejects(call('groups/'+group.code+'/messages',{kind:'text',text:'fuck you'}),e=>e.status===403);
const blocked=await call('groups/moderation',{},'GET');const block=await blocked.json();assert.equal(block.blockedUntil-block.createdAt,groupModerationDuration);
await assert.rejects(call('groups/'+group.code+'/messages',{kind:'text',text:'hello'}),e=>e.status===403);
const adminResponse=await call('groups/admin/moderation',{learnerId:token},'POST','22222222-2222-4222-8222-222222222222',true);assert.equal(adminResponse.status,200);
await call('groups/'+group.code+'/messages',{kind:'text',text:'Thanks, let us study'});
assert.equal(await read('group-moderation:'+token),null);
console.log('Study group creation, messaging, 48-hour moderation, blocked sends, and admin release passed.');
