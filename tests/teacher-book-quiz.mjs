import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {makeApi} from '../server/core.mjs';
import {pandaBook} from '../src/book.mjs';
import {bookQuizSeeds} from '../src/book-quiz-seeds.mjs';
import {normalizeBookQuiz,scoreBookQuiz} from '../src/book-quiz.mjs';

const book={id:pandaBook.id,page:9,from:20,to:24},quiz=normalizeBookQuiz(book,Object.values(bookQuizSeeds[9]));
assert.deepEqual(quiz.map(q=>q.number),[20,21,22,23,24]);
assert.equal(scoreBookQuiz(quiz,{20:0,21:1,22:2,23:3,24:0}).percent,100);
assert.equal(scoreBookQuiz(quiz,{20:0,21:0,22:0,23:0,24:0}).percent,40);
for(const value of [null,quiz.slice(1),[quiz[0],quiz[0],...quiz.slice(2)],quiz.map(q=>({...q,_bookAnswer:4})),quiz.map(q=>({...q,options:['2','2.0','3','4']})),quiz.map(q=>({...q,options:['A','A','B','C']}))])assert.throws(()=>normalizeBookQuiz(book,value));
assert.throws(()=>scoreBookQuiz(quiz,{20:0}));assert.throws(()=>scoreBookQuiz(quiz,{20:4,21:1,22:2,23:3,24:0}));
// Algebra verified from the original scan's five expressions for varied nonzero inputs.
for(let i=2;i<30;i++){
 const a=i,b=i+1,m=i/3,n=i+2,x=i/2;
 const originals=[(a**-1*a**-2)**2,(b**-2)**-3*(b**3)**2,(m**2*n)**3/(m*n**2)**2,1/(x**-2),m*n/(m**2*n**3)];
 const correct=[1/a**6,b**12,m**4/n,x**2,1/(m*n**2)];
 originals.forEach((value,j)=>assert.ok(Math.abs(value-correct[j])<=Math.max(1,Math.abs(correct[j]))*1e-12));
}
const records=new Map();let queue=Promise.resolve();
const handler=makeApi({get:async key=>structuredClone(records.get(key)||null),change(key,fn,initial=null){const op=queue.then(()=>{const next=fn(structuredClone(records.get(key)||initial));if(next)records.set(key,structuredClone(next));return structuredClone(next)});queue=op.catch(()=>{});return op}});
const teacher=randomUUID(),student=randomUUID(),other=randomUUID(),outsider=randomUUID();
async function call(token,path,body,status=200){const response=await handler(new Request('https://test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));const json=await response.json();assert.equal(response.status,status,JSON.stringify(json));return json;}
const {code}=await call(teacher,'classes/create',{name:'Book quiz QA'});await call(student,'classes/join',{code});await call(other,'classes/join',{code});
await call(teacher,`classes/${code}/assignment`,{kind:'book',book,title:'Actual book questions',quiz});
const assignment=(await call(student,'classes'))[0].assignments[0],base=`classes/${code}/assignment/${assignment.id}`;
assert.equal(assignment.quiz.length,5);assert.ok(!JSON.stringify(assignment.quiz).includes('_bookAnswer'));assert.ok(!JSON.stringify(assignment.quiz).includes('explanation'));assert.equal((await call(teacher,'classes'))[0].assignments[0].quiz[0]._bookAnswer,0);
await call(student,base+'/book-submit',{answers:{}},409);
const choices={20:0,21:1,22:2,23:3,24:1};
await call(outsider,base+'/test-submit',{choices},403);await call(teacher,base+'/test-submit',{choices},403);await call(student,base+'/test-submit',{choices:{20:0}},400);
const requests=await Promise.all([call(student,base+'/test-submit',{choices,percent:100,correctCount:999}),call(student,base+'/test-submit',{choices})]);
assert.equal(requests[0].result.run,requests[1].result.run);assert.equal(requests[0].result.percent,80);assert.equal(requests[0].result.correctCount,4);assert.equal(requests[0].result.total,5);
await call(student,base+'/test-submit',{choices:{...choices,24:0}},409);
const stored=(await call(student,'classes'))[0].assignments[0].results[0];assert.equal(stored.questionResults.at(-1).correct,0);assert.equal(stored.questionResults.at(-1).isCorrect,false);assert.equal((await call(student,'profile')).xp,0);
assert.equal((await call(other,'classes'))[0].assignments[0].results.length,0);
await call(teacher,base+'/grade',{studentToken:student,submissionId:stored.run,score:4,feedback:'4 ta to‘g‘ri. 24-misolni takrorla.'});
assert.equal((await call(student,'classes/grades'))[0].grade.score,4);
await call(teacher,base+'/quiz',{quiz},409);

// Convert an already assigned page without deleting its previous written work or grade.
await call(teacher,`classes/${code}/assignment`,{kind:'book',book,title:'Previous written assignment'});
const legacy=(await call(teacher,'classes'))[0].assignments[0],legacyBase=`classes/${code}/assignment/${legacy.id}`,answers=Object.fromEntries(quiz.map(q=>[q.number,'Previous written work']));
await call(student,legacyBase+'/book-submit',{answers});
const old=(await call(teacher,'classes'))[0].assignments[0].results[0];await call(teacher,legacyBase+'/grade',{studentToken:student,submissionId:old.run,score:3});
await call(student,legacyBase+'/quiz',{quiz},403);await call(teacher,legacyBase+'/quiz',{quiz:quiz.slice(1)},400);await call(teacher,legacyBase+'/quiz',{quiz});
assert.deepEqual((await call(student,'classes'))[0].assignments[0].results[0].answers,answers);
await call(student,legacyBase+'/test-submit',{choices});
const converted=(await call(student,'classes'))[0].assignments[0].results[0];assert.deepEqual(converted.previousWork.answers,answers);assert.equal(converted.previousWork.grade.score,3);
assert.equal((await call(student,'classes/grades')).find(g=>g.assignmentId===legacy.id).awaitingReview,true);
console.log('PASS book tests: scanned exercise algebra, distinct validated options, hidden answer keys, server-only scoring, exact question count, authorization, atomic replay protection, no score/XP spoofing, own-result privacy, teacher grading and legacy conversion');
