// Small bounded polynomial parser: no eval, Function, execution, or sampling-based equivalence.
const trim=p=>{while(p.length>1&&Math.abs(p.at(-1))<1e-10)p.pop();return p};
const sum=(a,b,s=1)=>trim(Array.from({length:Math.max(a.length,b.length)},(_,i)=>(a[i]||0)+s*(b[i]||0)));
const mul=(a,b)=>{if(a.length+b.length>10)throw Error('degree');const p=Array(a.length+b.length-1).fill(0);a.forEach((v,i)=>b.forEach((w,j)=>p[i+j]+=v*w));return trim(p)};
export function polynomial(input){
 try{let text=String(input).normalize('NFKC').replace(/²/g,'^2').replace(/³/g,'^3').replace(/[−–]/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/\s/g,'').toLowerCase();
 // NFKC maps superscript digits; preserve them before normalizing.
 text=String(input).replace(/²/g,'^2').replace(/³/g,'^3').normalize('NFKC').replace(/[−–]/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/\s/g,'').toLowerCase();
 if(!text||text.length>240)return null;
 const tokens=text.match(/(?:\d+(?:\.\d*)?|\.\d+)|[x()+*/^\-]/g);if(!tokens||tokens.join('')!==text||tokens.length>140)return null;
 let i=0,depth=0;
 function atom(){if(++depth>20)throw Error('depth');let result,t=tokens[i++];if(t==='('){result=expr();if(tokens[i++]!==')')throw Error('parenthesis')}else if(t==='x')result=[0,1];else if(t&&/^(\d|\.)/.test(t))result=[Number(t)];else throw Error('token');depth--;return result}
 function power(){let p=atom();if(tokens[i]==='^'){i++;const n=Number(tokens[i++]);if(!Number.isInteger(n)||n<0||n>6)throw Error('power');const base=p;p=[1];for(let k=0;k<n;k++)p=mul(p,base)}return p}
 function unary(){if(tokens[i]==='-'){i++;return unary().map(x=>-x)}if(tokens[i]==='+'){i++;return unary()}return power()}
 function term(){let p=unary();while(i<tokens.length){const t=tokens[i];if(t==='*'||t==='/'){i++;const q=unary();if(t==='/'){if(q.length!==1||Math.abs(q[0])<1e-12)throw Error('division');p=p.map(x=>x/q[0])}else p=mul(p,q)}else if(t==='('||t==='x'||/^(\d|\.)/.test(t||''))p=mul(p,unary());else break}return p}
 function expr(){let p=term();while(tokens[i]==='+'||tokens[i]==='-'){const s=tokens[i++]==='+'?1:-1;p=sum(p,term(),s)}return p}
 const p=expr();return i===tokens.length&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<1e12)?trim(p):null;
 }catch{return null}
}
function numericExpression(input){
 try{
  let text=String(input).normalize('NFKC').replace(/[−–]/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/\bsqrt\s*/gi,'√').replace(/π/g,'pi');
  if((text.match(/,/g)||[]).length>1)return null;text=text.replace(/,(?=\d)/g,'.').replace(/\s/g,'');
  const tokens=text.match(/(?:\d+(?:\.\d*)?|\.\d+)|√|pi|[()+*/^\-]/g);if(!tokens||tokens.join('')!==text||tokens.length>100)return null;let i=0;
  const primary=()=>{const t=tokens[i++];if(t==='+')return primary();if(t==='-')return -primary();if(t==='√'){const n=primary();if(n<0)throw Error('negative root');return Math.sqrt(n)}if(t==='('){const n=expression();if(tokens[i++]!==')')throw Error('parentheses');return n}if(t==='pi')return Math.PI;if(t&&/^\d|^\./.test(t))return Number(t);throw Error('token')};
  const power=()=>{const n=primary();return tokens[i]==='^'?(i++,n**power()):n};
  const product=()=>{let n=power();while(i<tokens.length){const t=tokens[i];if(t==='*'||t==='/'){i++;const r=power();n=t==='*'?n*r:n/r}else if(t==='('||t==='√'||t==='pi'||/^\d|^\./.test(t||'')){n*=power()}else break}return n};
  const expression=()=>{let n=product();while(tokens[i]==='+'||tokens[i]==='-'){const op=tokens[i++],r=product();n=op==='+'?n+r:n-r}return n};
  const result=expression();return i===tokens.length&&Number.isFinite(result)?result:null;
 }catch{return null}
}
export const equivalent=(a,b)=>{const p=polynomial(a),q=polynomial(b);if(p&&q)return sum(p,q,-1).every(n=>Math.abs(n)<1e-8);const x=numberAnswer(a),y=numberAnswer(b);return x!==null&&y!==null&&Math.abs(x-y)<1e-8*Math.max(1,Math.abs(x),Math.abs(y))};
export function numberAnswer(value){const p=polynomial(value);return p?.length===1?p[0]:numericExpression(value)}
export function normalizeArabic(s,marks=false){let v=String(s).normalize('NFKC').replace(/ـ/g,'').replace(/[،,.!?؟؛:]/g,' ').replace(/\s+/g,' ').trim();if(!marks)v=v.replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]/g,'');return v}
export const normalizeEnglish=s=>String(s).normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/\bdon't\b/g,'do not').replace(/\bdoesn't\b/g,'does not').replace(/\bdidn't\b/g,'did not').replace(/\bcan't\b/g,'cannot').replace(/[.,!?;:"()]/g,'').replace(/\s+/g,' ').trim();
export function spokenSet(input){
 let s=String(input).toLowerCase().replace(/[−–]/g,'-').replace(/\b(?:positive|plus|musbat)\s*/g,'').replace(/\b(?:negative|minus|manfiy)\s*/g,'-');
 const words=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];for(let i=0;i<words.length;i++)s=s.replace(new RegExp('\\b'+words[i]+'\\b','g'),String(i));
 s=s.replace(/\b(?:x|is|equals|equal|to|are|solutions|solution|and|or|va|yoki)\b|[={}]/g,' ').trim();
 if(/±/.test(s)){const n=numberAnswer(s.replace('±',''));return n===null?null:[-Math.abs(n),Math.abs(n)]}
 const parts=s.split(/[,;\s]+/).filter(Boolean),values=parts.map(numberAnswer);return values.length&&values.every(n=>n!==null)?[...new Set(values)].sort((a,b)=>a-b):null;
}
function linearRoot(s){const sides=String(s).split('=');if(sides.length!==2)return null;const a=polynomial(sides[0]),b=polynomial(sides[1]);if(!a||!b)return null;const p=sum(a,b,-1);return p.length===2&&Math.abs(p[1])>1e-10?-p[0]/p[1]:null}
export function evaluateExercise(exercise,answer={}){
 const c=exercise.check,text=typeof answer.text==='string'?answer.text.trim().slice(0,2500):'',fail=(feedback)=>({correct:false,feedback,source:'deterministic'}),result=correct=>({correct,feedback:correct?'To‘g‘ri! Shartni bajarding.':'Hali mos kelmadi. Izohni ko‘rib, yana mustahkamlaymiz.',source:'deterministic'});
 if(c.type==='open')return {correct:null,source:'self-review',feedback:'Bu erkin javob. AI xizmati ulanmaganida avtomatik baho berilmaydi. Mezonlar bilan javobingni solishtir.',needsAI:true};
 if(c.type==='pronunciation')return {correct:null,source:'self-review',feedback:answer.transcribed?(normalizeArabic(text)===normalizeArabic(c.values[0])?'Nutqdan tanilgan matn mos keldi. Bu fonetik aniqlik bahosi emas.':'Tanilgan matn namunadan farq qildi. Bu talaffuz xatosini isbotlamaydi; tingla, yozuvni tuzat yoki qayta ayt.'):'Namuna va o‘z ovozingni solishtir. Matn kiritish talaffuzni baholamaydi.'};
 if(c.type==='number'){const n=numberAnswer(text);if(n===null)return fail('Son, kasr yoki sonli ifoda yoz. Masalan: 1/3.');return result(Math.abs(n-c.value)<1e-7)}
 if(c.type==='set'){const values=spokenSet(text);if(!values)return fail('Javob tanilmadi. Sonlarni matnda tekshirib yoz: masalan, −3 va 3.');const correct=values.length===c.values.length&&values.every((v,i)=>Math.abs(v-[...c.values].sort((a,b)=>a-b)[i])<1e-7);return correct?result(true):fail(values.length<c.values.length?'Yechimlar to‘plami to‘liq emas. Barcha ildizlarni kiriting.':'Ildizlarning har birini dastlabki tenglamada tekshir.')}
 if(c.type==='expression'){if(exercise.requireProduct&&!/[*(]/.test(text))return fail('Bu safar ifodani ko‘paytuvchilar shaklida yoz.');return result(equivalent(text,c.value))}
 if(c.type==='steps'){const root=linearRoot(c.equation),steps=String(answer.steps||'').split('\n').map(s=>s.trim()).filter(Boolean);if(!steps.length)return fail('Doskadagi kamida bitta tenglamani matnga ko‘chir. Qo‘l yozuvi avtomatik o‘qilmaydi.');const bad=steps.findIndex(s=>{const n=linearRoot(s);return n===null||Math.abs(n-root)>1e-7});if(bad>=0)return fail(`${bad+1}-satr dastlabki tenglamaga teng kuchli emas yoki o‘qilmadi. Masalan, 3*x=15 ko‘rinishida yoz.`);return result(numberAnswer(text)!==null&&Math.abs(numberAnswer(text)-c.value)<1e-7)}
 if(c.type==='error'){if(answer.step!==c.step)return fail('Xato birinchi paydo bo‘lgan qadamni qayta tekshir.');if(!equivalent(text,c.expression))return fail('Qadam topildi. Endi to‘g‘ri ifodani yoz.');if(String(answer.reason||'').trim().length<8)return fail('Nega bu qadam noto‘g‘ri ekanini ham bir gap bilan tushuntir.');return {...result(true),note:'Qadam va ifoda tekshirildi. Izohni namunaviy sabab bilan solishtir.'}}
 if(c.type==='graph'){const v=answer.values;return result(Array.isArray(v)&&v.length===3&&v.every((n,i)=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n-c.values[i])<.01))}
 if(c.type==='choice')return result(answer.choice===c.value);
 if(c.type==='match')return result(answer.pairs&&Object.entries(c.pairs).every(([k,v])=>answer.pairs[k]===v));
 const normalize=c.type==='arabic'?s=>normalizeArabic(s,c.requireDiacritics):normalizeEnglish;
 if(exercise.needsReason&&String(answer.reason||'').trim().length<8)return fail('Tuzatish sababini ham bir gap bilan yoz.');
 return result(c.values.some(v=>normalize(v)===normalize(text)));
}
