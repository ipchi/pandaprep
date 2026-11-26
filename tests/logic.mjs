import assert from 'node:assert/strict';
import {build} from 'esbuild';
const code=await build({entryPoints:['src/sat-content.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {logicSamples}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].text).toString('base64'));
const data=new Map();globalThis.localStorage={getItem:key=>data.get(key)||null,setItem:(key,value)=>data.set(key,value)};
const load=suffix=>import('../src/logic-session.mjs?test='+suffix);
let {nextLogicSession}=await load('first');const all=new Set();
for(const level of ['easy','hard','impossible']){
 const bank=logicSamples[level];assert.equal(bank.length,16);
 for(const item of bank){assert.ok(!all.has(item.id));all.add(item.id);assert.ok(item.title&&item.prompt&&item.explanation);assert.ok(item.options.length>=3&&item.options.length<=4);assert.ok(Number.isInteger(item.correct)&&item.correct>=0&&item.correct<item.options.length);assert.ok(!/fuck|shit|bitch|blyat|сука|блят/i.test(item.prompt+' '+item.explanation))}
 const first=nextLogicSession(level,bank);assert.equal(first.length,8);assert.equal(new Set(first.map(q=>q.id)).size,8);assert.ok(data.get('pandaprep-logic-cycle-v1:'+level));
 // A fresh module instance simulates reloading the browser without losing rotation.
 ({nextLogicSession}=await load(level));const second=nextLogicSession(level,bank);assert.equal(second.length,8);assert.ok(second.every(q=>!first.some(previous=>previous.id===q.id)));
 const third=nextLogicSession(level,bank);assert.ok(third.every(q=>!second.some(previous=>previous.id===q.id)));assert.notEqual(third[0].id,second[0].id);
}
assert.equal(all.size,48);
// Corrupt storage and a failed storage implementation still produce valid sessions.
data.set('pandaprep-logic-cycle-v1:easy','invalid json');({nextLogicSession}=await load('corrupt'));assert.equal(nextLogicSession('easy',logicSamples.easy).length,8);
globalThis.localStorage={getItem(){throw new Error('blocked')},setItem(){throw new Error('blocked')}};({nextLogicSession}=await load('blocked'));const first=nextLogicSession('hard',logicSamples.hard),second=nextLogicSession('hard',logicSamples.hard);assert.ok(second.every(q=>!first.some(p=>p.id===q.id)));
console.log('PASS 48 original clean logic questions, eight unique questions/session, full bank coverage, no immediate repeats, reload persistence, invalid storage recovery and storage-unavailable fallback');
