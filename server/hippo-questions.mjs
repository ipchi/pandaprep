// Original parameterized exercises; topic coverage follows open educational prealgebra curricula.
// No publisher's exercise text or answer key is copied.
const generators=[
 ['Addition',(a,b)=>[`${a} + ${b} = ?`,a+b]],
 ['Subtraction',(a,b)=>[`${a+b} − ${b} = ?`,a]],
 ['Multiplication',(a,b)=>[`${a} × ${b} = ?`,a*b]],
 ['Division',(a,b)=>[`${a*b} ÷ ${b} = ?`,a]],
 ['Fractions',(a,b)=>[`1/${b} × ${a*b} = ?`,a]],
 ['Percentages',(a,b)=>[`${b*5}% × 100 = ?`,b*5]],
 ['Equations',(a,b)=>[`${b}x + ${a} = ${b*(a+1)+a}. x = ?`,a+1]],
 ['Order of operations',(a,b)=>[`(${a} + ${b}) × 2 = ?`,(a+b)*2]],
 ['Powers',(a,b)=>[`${a}² + ${b} = ?`,a*a+b]],
 ['Square roots',(a,b)=>[`√${a*a} + ${b} = ?`,a+b]],
 ['Perimeter',(a,b)=>[`Rectangle: sides ${a} and ${b}. Perimeter = ?`,2*(a+b)]],
 ['Area',(a,b)=>[`Rectangle: ${a} × ${b}. Area = ?`,a*b]],
 ['Triangles',(a,b)=>[`Triangle: base ${a*2}, height ${b}. Area = ?`,a*b]],
 ['Linear functions',(a,b)=>[`f(x) = ${a}x + ${b}. f(2) = ?`,a*2+b]],
 ['Ratios',(a,b)=>[`Red : blue = 1 : ${b}. Red = ${a}. Blue = ?`,a*b]],
 ['Proportions',(a,b)=>[`x/${a} = ${b}. x = ?`,a*b]],
 ['Mean',(a,b)=>[`Mean of ${a}, ${a+b}, ${a+2*b} = ?`,a+b]],
 ['Probability',(a,b)=>[`${a*b} of ${a*100} balls are red. P(red) = ?%`,b]],
 ['Negative numbers',(a,b)=>[`−${a} + ${a+b} = ?`,b]],
 ['Exponents',(a,b)=>[`2² × ${a} + ${b} = ?`,4*a+b]],
 ['Time',(a,b)=>[`${a} minutes + ${b} minutes = ? minutes`,a+b]],
 ['Distance',(a,b)=>[`Speed ${a} km/h for ${b} hours. Distance = ? km`,a*b]],
 ['Discounts',(a,b)=>[`${a*10} points minus 10% = ? points`,a*9]],
 ['Absolute value',(a,b)=>[`|−${a}| + ${b} = ?`,a+b]],
 ['Angles',(a,b)=>[`A straight angle is 180°. One part is ${a+b}°. Other part = ?°`,180-a-b]],
 ['Triangle angles',(a,b)=>[`Triangle angles: ${a}°, ${b}°, x°. x = ?°`,180-a-b]],
 ['Slope',(a,b)=>[`Line through (0, ${b}) and (2, ${2*a+b}). Slope = ?`,a]],
 ['Median',(a,b)=>[`Median of ${a}, ${a+b}, ${a+2*b} = ?`,a+b]],
 ['Decimals',(a,b)=>[`${a}.5 + ${b}.5 = ?`,a+b+1]],
 ['Multiples',(a,b)=>[`The ${b}th positive multiple of ${a} = ?`,a*b]],
 ['Number sequences',(a,b)=>[`${a}, ${a+b}, ${a+2*b}, ?`,a+3*b]],
 ['Unit conversion',(a,b)=>[`${a} metres + ${b} centimetres = ? centimetres`,100*a+b]]
];
export const hippoQuestionTopics=generators.map(g=>g[0]);
export function makeHippoQuestion(p,terminal,difficulty){
 const level=Math.min(3,(difficulty==='easy'?0:difficulty==='hard'?2:1)+Math.floor(p.correct/12));
 p.questionBag??=[];p.recentQuestions??=[];
 let prompt,answer,topic;
 for(let attempt=0;attempt<100;attempt++){
  if(!p.questionBag.length)p.questionBag=generators.map((_,i)=>i).sort(()=>Math.random()-.5);
  const index=p.questionBag.pop(),generator=generators[index],n=()=>2+Math.floor(Math.random()*(12+level*12)),a=n(),b=n();
  topic=generator[0];[prompt,answer]=generator[1](a,b);
  if(!p.recentQuestions.includes(prompt))break;
 }
 p.recentQuestions.push(prompt);p.recentQuestions=p.recentQuestions.slice(-500);
 const values=new Set([answer]),range=Math.max(5,Math.round(Math.abs(answer)*.2));
 while(values.size<4){const offset=Math.floor(Math.random()*(range*2+1))-range;values.add(answer+(offset||1));}
 const options=[...values].sort(()=>Math.random()-.5);
 return {id:crypto.randomUUID(),terminal,prompt,topic,difficulty:level,options:options.map(String),correct:options.indexOf(answer),explanation:`${prompt.replace(/\?/,String(answer))}`};
}
