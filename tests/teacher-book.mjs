import {installTestAccount} from './ui-account.mjs';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {stat} from 'node:fs/promises';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {makeApi} from '../server/core.mjs';
import {assetResponse} from '../server/serve.mjs';
import {bookLabel,bookExercises,normalizeBookSelection,pandaBook} from '../src/book.mjs';

assert.equal(pandaBook.pages.length,315);assert.equal(pandaBook.pdfPageCount,317);
for(const page of pandaBook.pages){assert.equal(page.pdfPage,page.number+2);assert.ok((await stat('private/content'+page.image)).size>0);assert.ok(page.footerVerified||page.blank);}
const selection=normalizeBookSelection({id:pandaBook.id,page:9,from:20,to:24});
assert.equal(bookLabel(selection),'9-bet · 20–24-misollar');assert.deepEqual(bookExercises(selection),[20,21,22,23,24]);
assert.equal(bookLabel({...selection,from:24}),'9-bet · 24-misol');
for(const invalid of [{page:0},{page:316},{page:44},{page:1.5},{from:0},{to:19},{to:101},{from:1,to:51},{id:'unknown'}])assert.throws(()=>normalizeBookSelection({...selection,...invalid}));

for(const [extension,mime] of [['.webp','image/webp'],['.png','image/png'],['.svg','image/svg+xml']]){const headers={};assetResponse({method:'GET',headers:{}},{setHeader:(k,v)=>headers[k]=v,end:()=>{}},Buffer.from('image'),extension);assert.equal(headers['Content-Type'],mime);assert.ok(headers['Cache-Control'].includes('86400'));}

const records=new Map();let queue=Promise.resolve();
const handler=makeApi({get:async k=>structuredClone(records.get(k)||null),change(k,fn,initial=null){const op=queue.then(()=>{const next=fn(structuredClone(records.get(k)||initial));if(next)records.set(k,structuredClone(next));return structuredClone(next)});queue=op.catch(()=>{});return op}});
const teacher=randomUUID(),student=randomUUID(),outsider=randomUUID(),otherStudent=randomUUID();
async function call(token,path,body,status=200){const response=await handler(new Request('https://test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));const json=await response.json();assert.equal(response.status,status,JSON.stringify(json));return json;}
await call(student,'profile',{name:'Student One'});await call(otherStudent,'profile',{name:'Student Two'});
const classroom=await call(teacher,'classes/create',{name:'Book QA'});await call(student,'classes/join',{code:classroom.code});await call(otherStudent,'classes/join',{code:classroom.code});
await call(student,`classes/${classroom.code}/assignment`,{kind:'book',title:'Blocked',book:selection},403);
await call(teacher,`classes/${classroom.code}/assignment`,{kind:'book',title:'Invalid',book:{...selection,to:19}},400);
await call(teacher,`classes/${classroom.code}/assignment`,{kind:'book',title:'20–24-misollar',book:selection,count:999,topics:['m02']});
const assignment=(await call(student,'classes'))[0].assignments[0];assert.equal(assignment.count,5);assert.deepEqual(assignment.topics,[]);assert.deepEqual(assignment.book,selection);
await call(student,'run/start',{assignmentId:assignment.id},400);assert.equal((await call(student,'profile')).run,null);
const path=`classes/${classroom.code}/assignment/${assignment.id}/book-submit`,answers=Object.fromEntries(bookExercises(selection).map(n=>[n,'Solution '+n]));
await call(outsider,path,{answers},403);await call(teacher,path,{answers},403);await call(student,path,{answers:{20:'only one'}},400);
await call(student,path,{answers});await call(student,path,{answers:{...answers,20:'Updated solution 20'}});
let tclass=(await call(teacher,'classes'))[0];assert.equal(tclass.assignments[0].results.length,1);assert.equal(tclass.assignments[0].results[0].answers[20],'Updated solution 20');assert.equal(tclass.assignments[0].results[0].percent,null);assert.equal((await call(student,'profile')).xp,0);assert.equal((await call(otherStudent,'classes'))[0].assignments[0].results.length,0);

// Actual React teacher form: select a printed page, preview the matching source,
// save a range, then submit/review written solutions through two learner sessions.
const bundle=await build({entryPoints:['src/main.tsx'],bundle:true,write:false,format:'iife',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}}),errors=[];
const tick=()=>new Promise(r=>setTimeout(r,40));
function environment(token){const dom=new JSDOM('<div id="root"></div>',{url:'https://panda.test/#teacher',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;w.localStorage.setItem('pandaprep-key',token);w.scrollTo=()=>{};w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};w.HTMLCanvasElement.prototype.getContext=()=>null;installTestAccount(w,handler,w.localStorage.getItem('pandaprep-key')||undefined);w.addEventListener('error',e=>errors.push(e.message));w.eval(bundle.outputFiles[0].text);return dom;}
async function waitFor(selector,dom){for(let n=0;n<40&&!dom.window.document.querySelector(selector);n++)await tick();assert.ok(dom.window.document.querySelector(selector),selector);}
async function click(label,dom){const button=[...dom.window.document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===label||b.textContent.trim()===label||b.textContent.trim().startsWith(label));assert.ok(button,'Missing '+label);assert.equal(button.disabled,false,label);button.click();await tick();}
async function input(selector,value,dom){const el=dom.window.document.querySelector(selector),w=dom.window;assert.ok(el,selector);const proto=el.tagName==='TEXTAREA'?w.HTMLTextAreaElement.prototype:w.HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,String(value));el.dispatchEvent(new w.Event('input',{bubbles:true}));await tick();}
const td=environment(teacher);await waitFor('.class-toolbar',td);await click('Vazifa berish',td);await waitFor('.book-assignment-form',td);
assert.equal(td.window.document.querySelector('.assignment-topic-picker'),null);
assert.ok(td.window.document.querySelector('.book-range-summary').textContent.includes('20-misoldan 24-misolgacha'));
await waitFor('.book-page-preview img',td);assert.ok(td.window.document.querySelector('.book-page-preview img').getAttribute('src').includes('/011.webp?grant='));
await click('Keyingi bet',td);assert.ok(td.window.document.querySelector('.book-page-preview img').getAttribute('src').includes('/012.webp?grant='));
await input('[aria-label="Kitobdagi bet"]',9,td);await input('[aria-label="Oxirgi misol"]',19,td);assert.ok(td.window.document.querySelector('.book-validation'));assert.equal([...td.window.document.querySelectorAll('button')].find(b=>b.textContent.startsWith('Vazifani berish')).disabled,true);await input('[aria-label="Oxirgi misol"]',24,td);
await click('Vazifani berish',td);assert.equal(td.window.document.querySelector('dialog'),null);assert.ok(td.window.document.querySelector('.book-assignment-row').textContent.includes('20–24-misollar'));td.window.close();
const sd=environment(student);await waitFor('.book-assignment-row',sd);await click('Kitobni ochish',sd);await waitFor('.book-page-preview img',sd);assert.equal(sd.window.document.querySelector('.book-test-question'),null);assert.equal(sd.window.document.querySelector('.book-written-answers'),null);await click('Yopish',sd);await click('Testni ochish',sd);await waitFor('.book-test-question',sd);
assert.equal(sd.window.document.querySelectorAll('textarea').length,0);assert.equal(sd.window.document.querySelectorAll('.book-test-answers button').length,4);
sd.window.document.querySelector('.book-test-answers button').click();await tick();await click('Yopish',sd);await click('Testni ochish',sd);assert.equal(sd.window.document.querySelector('.book-test-answers button').getAttribute('aria-pressed'),'true');
const indices=[0,1,2,3,0];
for(let i=0;i<5;i++){sd.window.document.querySelectorAll('.book-test-answers button')[indices[i]].click();await tick();if(i<4)await click('Keyingi',sd);}
assert.equal(sd.window.document.querySelector('.book-test-explanation'),null);await click('Testni topshirish',sd);await waitFor('.book-test-result',sd);assert.ok(sd.window.document.querySelector('.book-test-result').textContent.includes('100%'));assert.ok(sd.window.document.querySelector('.book-test-result').textContent.includes('5/5'));
await click('Yopish',sd);await click('Testni ochish',sd);assert.ok(sd.window.document.querySelector('.book-test-result'));assert.ok([...sd.window.document.querySelectorAll('.book-test-answers button')].every(b=>b.disabled));sd.window.close();
const review=environment(teacher);await waitFor('.book-assignment-row',review);await click('Student One · yechimlar',review);await waitFor('.teacher-grade-form',review);assert.ok(review.window.document.querySelector('.book-test-result').textContent.includes('100%'));assert.equal(review.window.document.querySelector('.book-written-answers'),null);review.window.close();
assert.deepEqual(errors,[]);
console.log('PASS book assignments: all 315 source pages, footer mapping/range validation, exact 20–24 selection, teacher/student authorization, source preview, verified default test, choice draft recovery, five-question automatic 100% result, saved locked results, teacher review and legacy work preservation');
