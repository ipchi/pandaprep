import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {makeAuthenticatedApi} from '../server/auth.mjs';
import {freshProfile} from '../server/core.mjs';
import {rectangleText} from '../src/book-selection.mjs';
import {translateBookText} from '../server/book-translation.mjs';
import {gradeBookWritten} from '../server/book-answer.mjs';
import {presenceLifetime} from '../server/presence.mjs';
import bank from '../src/book-exercises.json' with {type:'json'};

const values=new Map();let queue=Promise.resolve(),now=Date.now();
const db={get:async key=>structuredClone(values.get(key)||null),keys:async prefix=>[...values.keys()].filter(key=>key.startsWith(prefix)),change(key,fn,initial=null){const job=queue.then(async()=>{const next=await fn(structuredClone(values.get(key)??initial));values.set(key,structuredClone(next));return structuredClone(next)});queue=job.catch(()=>{});return job}};
let handler=makeAuthenticatedApi(db,{now:()=>now});
const a=crypto.randomUUID(),b=crypto.randomUUID(),c=crypto.randomUUID();let bookToken='';
async function call(token,path,body,status=200){const response=await handler(new Request('https://panda.test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+(bookToken&&token===c?bookToken:token),'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));const data=await response.json();assert.equal(response.status,status,JSON.stringify(data));return data}
for(const [id,name] of [[a,'Owner'],[b,'Member'],[c,'Third']]){
 await db.change('learner:'+id,()=>({...freshProfile(),xp:10}));
 await call(id,'profile',{name});
}
const publicId=id=>createHash('sha256').update(id).digest('hex');
const tab1=crypto.randomUUID(),tab2=crypto.randomUUID();
await call(b,'presence',{clientId:tab1,active:true});await call(b,'presence',{clientId:tab2,active:true});
assert.equal((await call(a,'rankings')).entries.find(e=>e.id===publicId(b)).isOnline,true);
await call(b,'presence',{clientId:tab1,active:false});assert.equal((await call(a,'rankings')).entries.find(e=>e.id===publicId(b)).isOnline,true,'closing one tab keeps another online');
now+=presenceLifetime+1;assert.equal((await call(a,'rankings')).entries.find(e=>e.id===publicId(b)).isOnline,false,'offline clients expire');
const directory=await call(a,'groups/directory');assert.equal(directory.total,2);assert.ok(directory.entries.every(e=>/^[a-f0-9]{64}$/.test(e.id)));assert.ok(!JSON.stringify(directory).includes(b),'directory exposes public IDs only');
assert.equal((await call(a,'groups/directory?q=Member')).entries.length,1);
const group=(await call(a,'groups/create',{name:'Original group',memberIds:[publicId(b)]})).group;
assert.equal((await call(b,'groups')).groups[0].code,group.code);
await call(c,`groups/${group.code}`,undefined,403);
await call(b,`groups/${group.code}/members/add`,{memberIds:[publicId(c)]},403);
await call(a,`groups/${group.code}/members/add`,{memberIds:[publicId(c)]});
assert.equal((await call(a,`groups/directory?group=${group.code}`)).entries.filter(e=>e.alreadyMember).length,2);
const path=`groups/${group.code}`;
const msg=(await call(a,path+'/messages',{text:'Let us solve the equation.'})).message;
await call(b,path+'/messages/edit',{messageId:msg.id,text:'Wrong author'},403);
await call(a,path+'/messages/edit',{messageId:msg.id,text:'Let us solve x + 2 = 5.'});
assert.ok((await call(b,path)).messages[0].editedAt);
await call(b,path+'/messages',{text:'The answer is 3.',replyTo:msg.id});
await call(b,path+'/react',{messageId:msg.id,emoji:'❤️'});await call(b,path+'/react',{messageId:msg.id,emoji:'❤️'});assert.equal((await call(a,path)).messages[0].reactions['❤️'].length,0,'reaction toggles');
await call(b,path+'/pin',{messageId:msg.id},403);await call(a,path+'/pin',{messageId:msg.id});await call(a,path+'/pin',{messageId:msg.id,remove:true});assert.equal((await call(a,path)).pinned.length,0);
await call(b,path+'/save',{messageId:msg.id});assert.equal((await call(b,'groups/saved')).messages.length,1);
const target=(await call(b,'groups/create',{name:'Forward group'})).group;
await call(b,path+'/forward',{messageId:msg.id,targetCode:target.code});assert.equal((await call(b,'groups/'+target.code)).messages[0].forwardedFrom,'Owner');
await call(b,path+'/messages/delete',{messageId:msg.id,forEveryone:true},403);
await call(b,path+'/messages/delete',{messageId:msg.id,forEveryone:false});assert.equal((await call(b,path)).messages.some(m=>m.id===msg.id),false);assert.equal((await call(a,path)).messages.some(m=>m.id===msg.id),true);
await call(a,path+'/messages/delete',{messageId:msg.id,forEveryone:true});assert.equal((await call(c,path)).messages.some(m=>m.id===msg.id),false);
await call(a,path+'/leave',{});assert.equal((await call(b,path)).members.find(m=>m.id===b).role,'owner');assert.equal((await call(a,'groups')).groups.length,0);await call(a,path,undefined,403);
const dm=(await call(b,'groups/dm/'+c+'/messages',{text:'Private message'})).message;
await call(c,'groups/dm/'+b+'/react',{messageId:dm.id,emoji:'👍'});assert.equal((await call(b,'groups/dm/'+c)).messages[0].reactions['👍'].length,1);
await call(b,'groups/dm/'+c+'/messages/edit',{messageId:dm.id,text:'Private edit'});await call(c,'groups/dm/'+b+'/messages/edit',{messageId:dm.id,text:'Forbidden'},403);

assert.equal(bank.questions.filter(q=>q.book.kind==='number').length,90);
assert.equal(gradeBookWritten(bank.questions.find(q=>q.id==='book-m24-10'),'37.5%'),true);
assert.equal(gradeBookWritten(bank.questions.find(q=>q.id==='book-m04-06'),'20%'),true);
assert.equal(gradeBookWritten(bank.questions.find(q=>q.id==='book-m19-02'),'30'),true);
assert.equal(bank.questions.length,435);assert.equal(new Set(bank.questions.map(q=>q.id)).size,435);
for(const topic of new Set(bank.questions.map(q=>q.topic))){const list=bank.questions.filter(q=>q.topic===topic);assert.deepEqual(list.map(q=>q.book.exercise),Array.from({length:list.length},(_,i)=>i+1));for(const q of list){assert.ok((await readFile(new URL('../private/content'+q.book.image,import.meta.url))).length>100);assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4)}}
bookToken='pp_'+'c'.repeat(64);await db.change('identity:'+c,()=>({sub:'123',email:'book@example.test',name:'Book learner'}));await db.change('session:'+createHash('sha256').update(bookToken).digest('hex'),()=>({learnerId:c,expiresAt:now+3600000,revoked:false}));
const run=await call(c,'run/start',{source:'book',topics:['m05'],mode:'solo',count:4});assert.equal(run.run.ids.length,30,'all book exercises are included regardless of the old count limit');
assert.equal(bank.questions.find(q=>q.id===run.run.ids[9]).book.page,37);assert.equal(bank.questions.find(q=>q.id===run.run.ids[9]).book.exercise,10);
let completed;
for(const id of run.run.ids){const q=bank.questions.find(q=>q.id===id);completed=(await call(c,'run/answer',{qid:id,...(q.book.kind==='number'?{text:q.options[q.correct]}:{chosen:q.correct})})).profile}
assert.equal(completed.run.complete,true);assert.equal(completed.run.answers.filter(a=>a.correct).length,30);
assert.equal(values.get('sat-mastery:'+c).points,7,'rank is saved before Results is opened');
handler=makeAuthenticatedApi(db,{now:()=>now});assert.equal((await call(c,'sat-mastery')).rank.points,7,'rank survives a fresh API instance');
await call(c,'sat-mastery/solo-result',{id:run.run.id});assert.equal((await call(c,'sat-mastery')).rank.points,7,'retries do not award again');
await call(c,'run/start',{source:'book',topics:['m10'],mode:'solo'});
const profile=values.get('learner:'+c);profile.run.index=13;values.set('learner:'+c,profile);
assert.equal((await call(c,'run/answer',{qid:'book-m10-14',text:'3'})).feedback.isCorrect,true,'any valid value in an open interval is accepted');

assert.equal(rectangleText([{text:'A',x:.1,y:.1,width:.1,height:.05},{text:'full',x:.2,y:.1,width:.1,height:.05},{text:'sentence.',x:.1,y:.2,width:.2,height:.05},{text:'Other column',x:.7,y:.1,width:.2,height:.1}],{x:0,y:0,width:.4,height:.4}),'A full sentence.');
const translated=await translateBookText('For every 3 hours, the pool gains 900 gallons.',{fetcher:async url=>{assert.equal(new URL(url).searchParams.get('langpair'),'en|uz');assert.ok(new URL(url).searchParams.get('q').includes('900 gallons'));return Response.json({responseStatus:200,responseData:{translatedText:'Har 3 soatda hovuzga 900 gallon suv qo‘shiladi.'}})}});assert.ok(translated.translation.includes('900'));
for(const name of ['asos','marom','ravon','aniq','teran','ufq'])assert.ok((await readFile(new URL('../public/ranks/'+name+'.png',import.meta.url))).length>10000);
console.log('PASS requested updates: presence across tabs/expiry, complete ranking directory, member invitations, leave/ownership transfer, group + DM actions/authorization, 435 exact book exercises, full Rates coverage/scoring, interval answers, durable immediate ranks, rectangle text order, Uzbek translation and six supplied rank images.');
