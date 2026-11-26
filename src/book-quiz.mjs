import {bookExercises} from './book.mjs';
import {numericAnswer} from './tutor-engine.mjs';

export function normalizeBookQuiz(book,value){
 const numbers=bookExercises(book);let size=0;
 if(!Array.isArray(value)||value.length!==numbers.length)throw new Error('Har bir tanlangan misol uchun test variantlarini tayyorlang.');
 return numbers.map(number=>{
  const entries=value.filter(q=>q?.number===number),q=entries[0];
  if(entries.length!==1||!Array.isArray(q.options)||q.options.length!==4)throw new Error(`${number}-misol uchun A, B, C, D variantlarini kiriting.`);
  const options=q.options.map(option=>{
   if(typeof option!=='string'||!option.trim()||option.length>160)throw new Error(`${number}-misol variantlari 1–160 belgidan iborat bo‘lsin.`);
   return option.trim();
  });
  const normalized=options.map(s=>s.replace(/\s+/g,' ')),numeric=options.map(numericAnswer);
  if(new Set(normalized).size!==4||numeric.some((n,i)=>n!==null&&numeric.some((other,j)=>j<i&&other!==null&&Math.abs(n-other)<1e-9)))throw new Error(`${number}-misol variantlari bir-biridan farq qilsin.`);
  if(!Number.isInteger(q._bookAnswer)||q._bookAnswer<0||q._bookAnswer>3)throw new Error(`${number}-misolning to‘g‘ri javobini belgilang.`);
  for(const field of ['prompt','explanation'])if(q[field]!==undefined&&(typeof q[field]!=='string'||q[field].length>500))throw new Error(`${number}-misol matni 500 belgidan oshmasin.`);
  const prompt=(q.prompt||'').trim(),explanation=(q.explanation||'').trim();size+=prompt.length+explanation.length+options.join('').length;
  if(size>30000)throw new Error('Test matni juda uzun. Jami 30 000 belgigacha kiriting.');
  return {number,prompt,options,_bookAnswer:q._bookAnswer,explanation};
 });
}
export const publicBookQuiz=quiz=>quiz.map(({number,prompt,options})=>({number,prompt,options}));
export function scoreBookQuiz(quiz,choices){
 if(!choices||typeof choices!=='object'||Array.isArray(choices))throw new Error('Barcha savollarga javob tanlang.');
 const selected={},questionResults=quiz.map(q=>{
  const chosen=choices[q.number];if(!Number.isInteger(chosen)||chosen<0||chosen>3)throw new Error(`${q.number}-misol uchun variant tanlang.`);
  selected[q.number]=chosen;
  return {number:q.number,chosen,correct:q._bookAnswer,isCorrect:chosen===q._bookAnswer,explanation:q.explanation};
 });
 const correctCount=questionResults.filter(q=>q.isCorrect).length,total=quiz.length;
 return {choices:selected,questionResults,correctCount,total,percent:Math.round(correctCount/total*100)};
}
