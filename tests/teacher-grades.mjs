import {installTestAccount} from './ui-account.mjs';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {makeApi} from '../server/core.mjs';
import {pandaBook} from '../src/book.mjs';

const records=new Map();let queue=Promise.resolve();
const db={get:async key=>structuredClone(records.get(key)||null),change(key,fn,initial=null){const op=queue.then(()=>{const next=fn(structuredClone(records.get(key)||initial));if(next)records.set(key,structuredClone(next));return structuredClone(next)});queue=op.catch(()=>{});return op}};
let handler=makeApi(db);
const teacher=randomUUID(),student=randomUUID(),other=randomUUID(),outsider=randomUUID(),otherTeacher=randomUUID();
async function call(token,path,body,status=200){const response=await handler(new Request('https://test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));const json=await response.json();assert.equal(response.status,status,JSON.stringify(json));return json;}
const classroom=await call(teacher,'classes/create',{name:'Umida · SAT'}),code=classroom.code,book={id:pandaBook.id,page:9,from:20,to:21};
await call(student,'profile',{name:'Ali'});await call(other,'profile',{name:'Malika'});
await call(student,'classes/join',{code});await call(other,'classes/join',{code});
await call(teacher,`classes/${code}/assignment`,{kind:'book',title:'Darajalar · uy vazifasi',book});
const assignment=(await call(teacher,'classes'))[0].assignments[0],base=`classes/${code}/assignment/${assignment.id}`;
const submission={answers:{20:'2³ = 8',21:'3² = 9'}};
assert.deepEqual(await call(student,'classes/grades'),[]);
await call(student,'classes/grades',{},405);
await call(student,base+'/book-submit',submission);
let result=(await call(teacher,'classes'))[0].assignments[0].results[0];
const grade={studentToken:student,submissionId:result.run,score:5,feedback:'  Yechimlar aniq. Juda yaxshi!  '};
for(const token of [student,other,outsider,otherTeacher])await call(token,base+'/grade',grade,403);
for(const score of [0,6,2.5,'5',null])await call(teacher,base+'/grade',{...grade,score},400);
await call(teacher,base+'/grade',{...grade,feedback:'x'.repeat(1001)},400);
await call(teacher,base+'/grade',{...grade,feedback:42},400);
await call(teacher,base+'/grade',{...grade,studentToken:other},409);
await call(teacher,base+'/grade',{...grade,studentToken:outsider},404);
await call(teacher,base+'/grade',{...grade,submissionId:'outdated'},409);
const gradeRead=await handler(new Request('https://test/api/'+base+'/grade',{headers:{Authorization:'Bearer '+teacher}}));assert.equal(gradeRead.status,405);
await call(teacher,base+'/grade',grade);
let grades=await call(student,'classes/grades');
assert.equal(grades.length,1);assert.equal(grades[0].grade.score,5);assert.equal(grades[0].grade.maxScore,5);assert.equal(grades[0].grade.feedback,grade.feedback.trim());assert.equal(grades[0].awaitingReview,false);
assert.deepEqual(await call(other,'classes/grades'),[]);assert.deepEqual(await call(outsider,'classes/grades'),[]);assert.deepEqual(await call(teacher,'classes/grades'),[]);
assert.equal((await call(student,'profile')).xp,0);assert.equal((await call(student,'profile')).history.length,0);
assert.equal((await call(student,'classes'))[0].assignments[0].results[0].percent,null);
await call(student,base+'/book-submit',submission); // Identical retry keeps the reviewed submission.
assert.equal((await call(student,'classes/grades'))[0].awaitingReview,false);
assert.equal((await call(student,'classes'))[0].assignments[0].results[0].run,result.run);
handler=makeApi(db);assert.equal((await call(student,'classes/grades'))[0].grade.score,5); // No transient client-only state.
await call(student,base+'/book-submit',{answers:{20:'New independent solution',21:'New second solution'}});
grades=await call(student,'classes/grades');assert.equal(grades[0].awaitingReview,true);assert.equal(grades[0].grade.score,5);
await call(teacher,base+'/grade',grade,409); // Never grade work the teacher has not seen.
result=(await call(teacher,'classes'))[0].assignments[0].results[0];
await call(teacher,base+'/grade',{...grade,submissionId:result.run,score:4,feedback:'Ikkinchi misoldagi qadamni qayta ko‘rib chiq.'});
grades=await call(student,'classes/grades');assert.equal(grades[0].grade.score,4);assert.equal(grades[0].awaitingReview,false);
assert.equal((await call(teacher,'classes'))[0].assignments[0].results.length,1);

// Another class/learner's grade stays private, including in the dashboard feed.
const privateClass=await call(otherTeacher,'classes/create',{name:'Private class'});
await call(other,'classes/join',{code:privateClass.code});
await call(otherTeacher,`classes/${privateClass.code}/assignment`,{kind:'book',title:'Private work',book});
const privateAssignment=(await call(otherTeacher,'classes'))[0].assignments[0],privateBase=`classes/${privateClass.code}/assignment/${privateAssignment.id}`;
await call(other,privateBase+'/book-submit',submission);
const privateRun=(await call(otherTeacher,'classes'))[0].assignments[0].results[0].run;
await call(otherTeacher,privateBase+'/grade',{studentToken:other,submissionId:privateRun,score:2,feedback:'Private feedback'});
assert.equal((await call(student,'classes/grades')).length,1);assert.ok(!JSON.stringify(await call(student,'classes/grades')).includes('Private'));
await call(teacher,privateBase+'/grade',{studentToken:other,submissionId:privateRun,score:5},403);

// Two live React clients: teacher saves, learner's dashboard updates automatically.
const bundle=await build({entryPoints:['src/main.tsx'],bundle:true,write:false,format:'iife',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}}),errors=[];
const tick=()=>new Promise(resolve=>setTimeout(resolve,40));
function environment(token,route){
 const dom=new JSDOM('<div id="root"></div>',{url:'https://panda.test/#'+route,runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 w.localStorage.setItem('pandaprep-key',token);w.scrollTo=()=>{};w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};w.HTMLCanvasElement.prototype.getContext=()=>null;
 const interval=w.setInterval.bind(w);w.setInterval=(callback,ms,...args)=>interval(callback,ms===5000?80:ms,...args);
 installTestAccount(w,handler,w.localStorage.getItem('pandaprep-key')||undefined);w.addEventListener('error',event=>errors.push(event.message));w.eval(bundle.outputFiles[0].text);return dom;
}
async function waitUntil(predicate,label){for(let n=0;n<100;n++){if(predicate())return;await tick()}assert.fail(label);}
async function click(dom,label){const button=[...dom.window.document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===label||b.textContent.trim().startsWith(label));assert.ok(button,label);assert.equal(button.disabled,false,label);button.click();await tick();}
const sd=environment(student,'home'),td=environment(teacher,'teacher');
await waitUntil(()=>sd.window.document.querySelector('.student-grade-item'),'grade card');
await waitUntil(()=>td.window.document.querySelector('.book-submission-item'),'teacher submission');
assert.ok(sd.window.document.querySelector('.teacher-grade-badge').textContent.includes('4'));
await click(td,'Ali · yechimlar');await waitUntil(()=>td.window.document.querySelector('.teacher-grade-form'),'grade form');
assert.equal(td.window.document.querySelector('.book-written-answers textarea').readOnly,true);
await click(td,'5 baho');
const feedback=td.window.document.querySelector('.teacher-grade-form textarea');
Object.getOwnPropertyDescriptor(td.window.HTMLTextAreaElement.prototype,'value').set.call(feedback,'Mustaqil yechim. Zo‘r ishlading!');feedback.dispatchEvent(new td.window.Event('input',{bubbles:true}));await tick();
await click(td,'Bahoni yangilash');await waitUntil(()=>!td.window.document.querySelector('dialog'),'saved grade closes review');
await waitUntil(()=>sd.window.document.querySelector('.student-grade-item')?.textContent.includes('Mustaqil yechim. Zo‘r ishlading!'),'automatic dashboard synchronization');
assert.ok(sd.window.document.querySelector('.teacher-grade-badge').textContent.includes('5'));assert.equal(sd.window.document.querySelector('.teacher-grade-form'),null);

// Refresh recovery and mobile Profile destination use the same authoritative feed.
sd.window.close();const reopened=environment(student,'avatar');
await waitUntil(()=>reopened.window.document.querySelector('.student-grade-item'),'profile grade after refresh');
assert.ok(reopened.window.document.querySelector('.student-grade-item').textContent.includes('Mustaqil yechim. Zo‘r ishlading!'));
await click(reopened,'Vazifalarni ochish');await waitUntil(()=>reopened.window.document.querySelector('.book-assignment-row'),'student assignment navigation');
assert.ok(reopened.window.document.querySelector('.grade-student-status').textContent.includes('Ustoz baholadi'));
await click(reopened,'Kitobni ochish');await waitUntil(()=>reopened.window.document.querySelector('.teacher-grade-details'),'student feedback reader');
assert.equal(reopened.window.document.querySelector('.teacher-grade-form'),null);assert.ok(reopened.window.document.querySelector('.teacher-grade-details').textContent.includes('Mustaqil yechim'));
td.window.close();reopened.window.close();assert.deepEqual(errors,[]);
console.log('PASS teacher grades: 1–5 validation, owner-only grading, private per-student feed, durable edits, version conflict protection, identical retry, prior grade retained on changed resubmission, no XP/SAT score changes, live two-client synchronization, refresh/profile recovery, assignment feedback and zero DOM runtime errors');
