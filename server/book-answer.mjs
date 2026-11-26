import {numberAnswer} from './practice-evaluation.mjs';
export function gradeBookWritten(question,text){
 let input=String(text).trim().replace(/^\$/,'').replace(/°$/,'').replace(/\b(\d{1,3}(?:,\d{3})+)\b/g,value=>value.replaceAll(',',''));
 const percent=input.endsWith('%');if(percent)input=input.slice(0,-1).trim();
 let value=numberAnswer(input);if(value===null)return false;
 if(percent&&question.book.unit!=='percent')value/=100;
 if(question.book.range)return value>question.book.range[0]&&value<question.book.range[1];
 const expected=(question.book.accepted||[question.options[question.correct]]).map(numberAnswer);
 return expected.some(answer=>answer!==null&&Math.abs(value-answer)<1e-8*Math.max(1,Math.abs(answer)));
}
