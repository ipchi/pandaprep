import {numberAnswer} from '../practice-evaluation.mjs';
import {advanceRank,rankView} from './rank.mjs';
import {freshMastery as fresh,recordSoloResult,reconcileSoloResults} from './progress.mjs';
function makeQuestions(){return Array.from({length:8},(_,i)=>{const a=2+Math.floor(Math.random()*7),x=-5+Math.floor(Math.random()*16),b=1+Math.floor(Math.random()*12);return {id:i,a,b,c:a*x+b,answer:x}})}
const publicState=s=>({rank:rankView(s.division,s.points),session:s.session&&{id:s.session.id,mode:s.session.mode,questions:s.session.questions.map(({id,a,b,c})=>({id,prompt:`Solve for x: ${a}x + ${b} = ${c}`})),complete:s.session.complete,result:s.session.result,draft:s.session.draft||Array(8).fill('')},history:s.history.slice(-20).reverse()});
export async function handleMastery({path,request,body,token,read,mutate,id,fail}){
 const key='sat-mastery:'+token;
 if(request.method==='GET'){
  await reconcileSoloResults({token,mutate,read},await read('learner:'+token));
  return Response.json(publicState(await read(key)||fresh()));
 }
 if(request.method!=='POST')fail('Amal mavjud emas.',405);
 const action=path[1];
 if(action==='solo-result'){
  if(typeof body.id!=='string')fail('Mashq topilmadi.');
  const profile=await read('learner:'+token),run=profile?.run;
  if(!run||run.id!==body.id||run.mode!=='solo'||!run.complete||!run.ids.length)fail('Yakunlangan yakka mashq topilmadi.',404);
  const state=await recordSoloResult({token,mutate},run);
  return Response.json(publicState(state));
 }
 if(action==='start'){
  if(!['learn','ranked'].includes(body.mode))fail('Mashq turini tanlang.');
  const sessionId=id(),questions=makeQuestions();
  const state=await mutate(key,s=>{if(s.session&&!s.session.complete)return s;s.session={id:sessionId,mode:body.mode,questions,complete:false};return s},fresh());
  return Response.json(publicState(state));
 }
 if(action==='draft'){
  if(typeof body.id!=='string'||!Number.isInteger(body.index)||body.index<0||body.index>=8||typeof body.answer!=='string'||body.answer.length>100)fail('Javob noto‘g‘ri.');
  const state=await mutate(key,s=>{const session=s.session;if(!session||session.id!==body.id||session.complete)fail('Mashq topilmadi.',404);session.draft??=Array(8).fill('');session.draft[body.index]=body.answer;return s},fresh());
  return Response.json(publicState(state));
 }
 if(action==='check'){
  if(typeof body.id!=='string'||!Number.isInteger(body.index)||body.index<0||body.index>=8||typeof body.answer!=='string'||body.answer.length>100)fail('Javob noto‘g‘ri.');
  const s=await read(key),session=s?.session;if(!session||session.id!==body.id||session.complete||session.mode!=='learn')fail('Mashq topilmadi.',404);
  const q=session.questions[body.index],value=numberAnswer(body.answer),correct=value!==null&&Math.abs(value-q.answer)<1e-8;
  return Response.json({correct,answer:q.answer,steps:`${q.a}x = ${q.c} − ${q.b} = ${q.c-q.b}; x = ${q.answer}`,explanation:'Avval qo‘shilgan sonni ayiring, keyin x oldidagi songa bo‘ling.'});
 }
 if(action==='finish'){
  if(typeof body.id!=='string'||!Array.isArray(body.answers)||body.answers.length!==8||body.answers.some(a=>typeof a!=='string'||a.length>100))fail('Javoblar noto‘g‘ri.');
  const state=await mutate(key,s=>{const session=s.session;if(!session||session.id!==body.id)fail('Mashq topilmadi.',404);if(session.complete)return s;
   const corrections=session.questions.map((q,i)=>{const n=numberAnswer(body.answers[i]);return {correct:n!==null&&Math.abs(n-q.answer)<1e-8,answer:q.answer,steps:`${q.a}x = ${q.c} − ${q.b} = ${q.c-q.b}; x = ${q.answer}`}});
   const correct=corrections.filter(a=>a.correct).length;let ranking=null;
   if(session.mode==='ranked'){const outcome=correct>=7?'win':correct===6?'draw':'loss';ranking={outcome,...advanceRank(s.division,s.points,correct,8,outcome)};s.division=ranking.division;s.points=ranking.points;s.history.push({id:session.id,correct,total:8,...ranking,at:new Date().toISOString()})}
   session.complete=true;session.result={correct,total:8,corrections,ranking};return s;
  },fresh());return Response.json(publicState(state));
 }
 if(action==='reset'){const state=await mutate(key,s=>{s.session=null;return s},fresh());return Response.json(publicState(state))}
 fail('Amal topilmadi.',404);
}
