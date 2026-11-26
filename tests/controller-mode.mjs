import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeApi} from '../server/core.mjs';

const content=JSON.parse(await readFile(new URL('../src/content.json',import.meta.url)));
const data=new Map();let queue=Promise.resolve();
const db={get:async key=>structuredClone(data.get(key)||null),change(key,fn,initial=null){const operation=queue.then(()=>{const next=fn(structuredClone(data.get(key)||initial));if(next)data.set(key,next);return structuredClone(next)});queue=operation.catch(()=>{});return operation}};
const handler=makeApi(db),host=crypto.randomUUID(),student=crypto.randomUUID(),student2=crypto.randomUUID();
async function call(token,path,body,expected=200){const response=await handler(new Request('https://panda.test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));const json=await response.json();assert.equal(response.status,expected,JSON.stringify(json));return json}
const topic=content.topics[0].id,created=await call(host,'rooms/create',{topics:[topic],count:4,controllerMode:true});
await call(student,`rooms/${created.code}/join`,{name:'Student Pad'});
await call(student2,`rooms/${created.code}/join`,{name:'Second Pad',animal:'fox'});
const teacher=await call(host,`rooms/${created.code}/start`,{}),phone=await call(student,`rooms/${created.code}`);
const fullQuestion=content.questions.find(question=>question.id===teacher.question.id);
assert.equal(teacher.controllerMode,true);assert.ok(teacher.question?.prompt);assert.ok(teacher.question?.options?.length>=2);
assert.equal(phone.controllerMode,true);assert.equal(phone.question,null);assert.equal(phone.roundResult,null);assert.equal(phone.learning,null);assert.deepEqual(phone.answerSlots,teacher.question.options.map((_,i)=>i));
assert.equal(phone.players.length,0);assert.equal(phone.title,'Jonli quiz');assert.equal(phone.changesLeft,2);assert.equal(JSON.stringify(phone).includes(teacher.question.prompt),false);assert.equal(Object.hasOwn(phone,'options'),false);assert.equal(Object.hasOwn(phone,'explanation'),false);
const wrong=(fullQuestion.correct+1)%teacher.question.options.length,lessWrong=(fullQuestion.correct+2)%teacher.question.options.length;
await call(student,`rooms/${created.code}/answer`,{round:phone.round,chosen:wrong});
const reactionId=crypto.randomUUID();await call(student,`rooms/${created.code}/react`,{kind:'reaction0',eventId:reactionId});assert.ok((await call(student,`rooms/${created.code}`)).reactions.some(reaction=>reaction.id===reactionId),'a submitted Controller Mode answer can send and receive reactions');
await call(student,`rooms/${created.code}/answer`,{round:phone.round,chosen:lessWrong,change:true});
await call(student,`rooms/${created.code}/answer`,{round:phone.round,chosen:fullQuestion.correct,change:true});
assert.equal((await call(student,`rooms/${created.code}`)).changesLeft,0);
const second=await call(student2,`rooms/${created.code}`);await call(student2,`rooms/${created.code}/answer`,{round:second.round,chosen:0});
const waiting=await call(student,`rooms/${created.code}`);assert.equal(waiting.question,null);assert.equal(waiting.roundResult,null);assert.equal(waiting.controllerResult.correct,true);assert.ok(waiting.controllerResult.points>0);assert.equal(waiting.controllerResult.chosen,fullQuestion.correct);assert.equal(waiting.changesLeft,0);
const ordinary=await call(host,'rooms/create',{topics:[topic],count:4});await call(student,`rooms/${ordinary.code}/join`,{name:'Standard'});const standard=await call(host,`rooms/${ordinary.code}/start`,{});const standardPhone=await call(student,`rooms/${ordinary.code}`);assert.equal(standard.controllerMode,false);assert.equal(standardPhone.question.prompt,standard.question.prompt);assert.deepEqual(standardPhone.question.options,standard.question.options);
console.log('PASS Controller Mode: host gets full quiz, player gets only slots/status, private correctness/points, two answer changes, no question leaks, Standard Mode unchanged');
