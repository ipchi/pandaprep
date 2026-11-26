import assert from 'node:assert/strict';
import {createTutorExample,exampleKind,exampleKinds,TutorExamplePicker} from '../src/tutor-examples.mjs';

const skills={slope:'slope',rate:'slope',intercept:'intercept',evaluate:'evaluate',table:'model',reverse:'evaluate',transfer:'model'};
const allScenes=new Set();let checked=0;
for(const kind of exampleKinds){
 const scenes=new Set(),parameters=new Set();
 for(let variant=0;variant<6;variant++)for(let question=0;question<60;question++){
  const e=createTutorExample({skill:skills[kind],conceptType:kind,questionId:'question-'+question},variant);
  assert.equal(e.kind,kind);assert.ok(e.story.length>60);assert.ok(e.steps.length>=2);assert.ok(e.focus.length>30);
  assert.ok(!e.story.includes('Internet tarifi'));assert.ok(e.steps.every(v=>!v.includes('NaN')&&!v.includes('undefined')));
  const {m,b,x,unit}=e.model;assert.ok(unit);assert.ok(Number.isFinite(m)&&Number.isFinite(b)&&Number.isFinite(x));
  const expected=kind==='intercept'||kind==='table'?b:kind==='slope'||kind==='rate'?m:kind==='reverse'?x:m*x+b;
  assert.equal(e.result,expected);
  if(e.data){assert.equal(e.data.length,2);for(const point of e.data)assert.equal(point.y,m*point.x+b);const [a,z]=e.data;assert.equal((z.y-a.y)/(z.x-a.x),m);}
  if(kind==='transfer'){assert.ok(m<0);assert.ok(e.result>=0);if(e.sceneId==='battery')assert.ok(b<=100);}
  else assert.ok(m>0);
  scenes.add(e.sceneId);allScenes.add(e.sceneId);parameters.add(JSON.stringify(e.model));checked++;
 }
 assert.equal(scenes.size,6,kind+' scene coverage');assert.ok(parameters.size>30,kind+' fresh values');
}
assert.equal(allScenes.size,30);
assert.equal(exampleKind({skill:'model',stage:'transfer'}),'transfer');
assert.equal(exampleKind({skill:'model'}),'table');
assert.equal(exampleKind({skill:'evaluate',prompt:'A print shop charges 8 dollars to prepare an order and 3 dollars per poster.'}),'reverse');
assert.equal(exampleKind({skill:'slope',prompt:'A linear model. What is the rate of change of y with respect to x?'}),'rate');
assert.equal(exampleKind({skill:'slope'}),'slope');
assert.equal(exampleKind({skill:'evaluate',conceptType:'intercept'}),'intercept');
assert.equal(exampleKind({skill:'model',conceptType:'table',stage:'transfer'}),'transfer');
const values=new Map(),storage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};
const picker=new TutorExamplePicker(storage),context={skill:'slope',conceptType:'rate',questionId:'same-question'};
const first=Array.from({length:6},()=>picker.next(context));assert.equal(new Set(first.map(e=>e.sceneId)).size,6);
const second=Array.from({length:6},()=>picker.next(context));assert.equal(new Set(second.map(e=>e.sceneId)).size,6);
assert.ok(second.every((e,i)=>JSON.stringify(e.model)!==JSON.stringify(first[i].model)));
assert.ok(!values.values().next().value.includes('same-question'),'storage contains only rotation state');
const before=picker.next(context),resumed=new TutorExamplePicker(storage).next(context);assert.notEqual(resumed.sceneId,before.sceneId);
// Adjacent question types that share scenarios still must not immediately repeat a scene.
const alternating=new TutorExamplePicker();let previous;
for(let i=0;i<60;i++){const e=alternating.next({skill:i%2?'evaluate':'intercept',conceptType:i%2?'reverse':'intercept',questionId:'q'+i});assert.notEqual(e.sceneId,previous);previous=e.sceneId;}
for(const saved of ['broken','null','{"counts":{"slope":-4,"rate":1e99}}']){
 const unsafe={getItem:()=>saved,setItem:()=>{throw new Error('blocked')}};assert.equal(new TutorExamplePicker(unsafe).next(context).kind,'rate');
}
const blocked={getItem(){throw new Error('blocked')},setItem(){throw new Error('blocked')}};
const fallback=new TutorExamplePicker(blocked);assert.notEqual(fallback.next(context).sceneId,fallback.next(context).sceneId);
console.log(`PASS tutor examples: ${checked} computed models/results, 30 scenarios across seven question types, legacy context, fresh values, persistent rotation, safe storage fallback`);
