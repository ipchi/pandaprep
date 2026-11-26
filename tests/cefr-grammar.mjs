import assert from 'node:assert/strict';
import {cefrLevels,cefrQuestions,cefrQuestionsByTopic,cefrTopics} from '../src/cefr-grammar/index.mjs';
import {makeApi} from '../server/core.mjs';
import {makePracticeApi} from '../server/interactive-api.mjs';
import {exercises} from '../server/practice-catalog.mjs';
import {findJeopardyGame} from '../server/jeopardy-content.mjs';
import {memoryDb} from './auth.mjs';

assert.deepEqual(cefrLevels.map(({id})=>[id,cefrTopics.filter(topic=>topic.level===id).length]),[['A1',38],['A2',46],['B1',45]]);
assert.equal(new Set(cefrTopics.map(topic=>topic.id)).size,129);
assert.equal(cefrQuestions.length,2064);
assert.equal(new Set(cefrQuestions.map(q=>q.id)).size,2064);
for(const topic of cefrTopics){
 assert.ok(topic.pattern&&topic.examples[0].target&&topic.examples[0].meaning&&topic.rule);
 const questions=cefrQuestionsByTopic.get(topic.id);
 assert.equal(questions.length,16,topic.id);
 assert.equal(new Set(questions.map(q=>q.passage)).size,16,topic.id);
 assert.equal(findJeopardyGame(topic.id).categories.flatMap(category=>category.questions).length,16);
 for(const q of questions){
  assert.equal(q.topic,topic.id);
  assert.equal(q.curriculum,'en');
  assert.equal(q.passage.match(/___/g)?.length,1,q.id);
  assert.doesNotMatch(q.passage,/undefined|[{}]/,q.id);
  assert.equal(q.options.length,4,q.id);
  assert.equal(new Set(q.options).size,4,q.id);
  assert.ok(q.options.every(option=>option&&!option.includes('undefined')),q.id);
  assert.ok(q.options[q.correct]&&q.explanation.includes(q.options[q.correct]),q.id);
 }
}

const db=memoryDb(),api=makeApi(db),practice=makePracticeApi(db),host=crypto.randomUUID(),guest=crypto.randomUUID(),second=crypto.randomUUID();
async function call(path,body,token=host,status=200){
 const handle=path.startsWith('interactive')?practice:api;
 const response=await handle(new Request('https://panda.test/api/'+path,{
  method:body===undefined?'GET':'POST',
  headers:{authorization:'Bearer '+token,'content-type':'application/json'},
  body:body===undefined?undefined:JSON.stringify(body),
 }));
 const result=await response.json();
 assert.equal(response.status,status,path+' '+JSON.stringify(result.error||''));
 return result;
}

const a1='en-cefr-a1-be-positive',a2='en-cefr-a2-first-conditional',b1='en-cefr-b1-present-perfect-unfinished';
const questionById=new Map(cefrQuestions.map(q=>[q.id,q]));
const inTopic=(ids,topic,count)=>{
 assert.equal(ids.length,count);
 assert.equal(new Set(ids).size,count);
 assert.ok(ids.every(id=>questionById.get(id)?.topic===topic));
};

const realNow=Date.now;
let now=realNow();
Date.now=()=>now;
try{
 await call('profile',{preferences:{learningLanguage:'en'}});
 const {run}=await call('run/start',{topics:[a1],mode:'solo',count:16});
 inTopic(run.ids,a1,16);
 for(const qid of run.ids){await call('run/answer',{qid,chosen:questionById.get(qid).correct})}
 const replay=await call('run/start',{topics:[a1],mode:'solo',count:16});
 inTopic(replay.run.ids,a1,16);
 await call('run/finish',{});
 const daily=await call('run/start',{mode:'daily',count:10});
 assert.equal(daily.run.ids.length,10);
 assert.ok(daily.run.ids.every(id=>questionById.has(id)||id.startsWith('solutions-')));

 const teams=[{name:'One',animal:'panda'},{name:'Two',animal:'fox'}];
 const board=await call('board/start',{topics:[a2],teams});
 inTopic(board.deck.map(cell=>cell.qid),a2,16);
 const boardQ=questionById.get(board.deck[0].qid);
 await call('board/pick',{index:0});
 const boardResult=await call('board/answer',{chosen:boardQ.correct});
 assert.equal(boardResult.feedback.isCorrect,true);

 for(const gameMode of ['kahoot','gold-quest']){
  const room=await call('rooms/create',{topics:[b1],count:16,gameMode});
  await call(`rooms/${room.code}/join`,{name:'Grammar Guest'},guest);
  const started=await call(`rooms/${room.code}/start`,{});
  assert.equal(started.question.topic,b1);
  assert.equal(started.question.correct,undefined);
  const shared=await call(`rooms/${room.code}`,undefined,guest);
  assert.equal(shared.question.id,started.question.id);
  await call(`rooms/${room.code}/answer`,{round:0,chosen:questionById.get(started.question.id).correct},guest);
 }

 const {session:jeopardy}=await call('jeopardy/start',{gameId:b1,teams});
 inTopic(jeopardy.cells.map(cell=>cell.id),b1,16);
 const cellId=jeopardy.cells[0].id;
 const pick=await call('jeopardy/action',{type:'pick',cellId});
 assert.equal(pick.session.selectedQuestion.answer,undefined);
 const reveal=await call('jeopardy/action',{type:'reveal'});
 const selected=questionById.get(cellId);
 assert.equal(reveal.session.selectedQuestion.answer,selected.options[selected.correct]);

 await call('profile',{},guest);
 await call('profile',{},second);
 assert.equal((await call('duel/join',{poolKey:b1})).status,'waiting');
 assert.equal((await call('duel/join',{poolKey:a2},second)).status,'waiting');
 assert.equal((await call('duel/join',{poolKey:b1},guest)).status,'preview');
 now+=5000;
 const duel=await call('duel/state',{},guest);
 assert.equal(duel.question.correct,undefined);
 assert.equal(questionById.get(duel.question.id).topic,b1);

 const arena=await call('destination-party/create',{grammarTopic:a1,count:4,seconds:30,name:'Grammar Host'});
 await call(`destination-party/${arena.code}/join`,{name:'Grammar Guest'},guest);
 await call(`destination-party/${arena.code}/ready`,{});
 await call(`destination-party/${arena.code}/ready`,{},guest);
 await call(`destination-party/${arena.code}/start`,{});
 now+=3000;
 const playing=await call(`destination-party/${arena.code}`,undefined,guest);
 assert.equal(playing.question.unit,'A1');
 assert.equal(playing.question.answer,undefined);
 const arenaQ=questionById.get(playing.question.id);
 assert.equal(arenaQ.topic,a1);
 assert.deepEqual(playing.question.options,arenaQ.options);
 const answer={roomId:playing.id,questionId:arenaQ.id,index:0,text:arenaQ.options[arenaQ.correct]};
 await call(`destination-party/${arena.code}/answer`,answer);
 const arenaReveal=await call(`destination-party/${arena.code}/answer`,answer,guest);
 assert.equal(arenaReveal.submission.correct,true);

 for(const mode of ['detective','builder']){
  const lab=await call('interactive/start',{subject:'en',topic:a2,mode,count:8});
  assert.equal(lab.exercise.topic,a2);
  assert.equal(lab.exercise.mode,mode);
  assert.ok(mode==='builder'?lab.exercise.tokens.length:lab.exercise.options.length);
  assert.equal(lab.exercise.check,undefined);
  const expected=exercises.find(e=>e.id===lab.exercise.id).check;
  const answer=mode==='builder'?{text:expected.values[0]}:{choice:expected.value};
  const graded=await call('interactive/answer',{subject:'en',sessionId:lab.session.id,exerciseId:lab.exercise.id,answer});
  assert.equal(graded.session.feedback.correct,true);
 }
 console.log('PASS 129 CEFR topics and 2,064 exercises in solo, daily, boards, live rooms, Jeopardy, Duel, Destination Live Arena and Panda Lab');
}finally{Date.now=realNow}
