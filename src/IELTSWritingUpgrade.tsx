import {useState} from 'react';
import {ArrowRight,Check,Copy,Sparkles} from 'lucide-react';
import './IELTSWritingUpgrade.css';

type DiffPart={text:string;changed:boolean};
function tokens(text:string){return text.match(/[A-Za-z0-9’'-]+|[.,!?;:]/g)||[]}
function diffTokens(original:string,advanced:string){
 const left=tokens(original),right=tokens(advanced),matrix=Array.from({length:left.length+1},()=>Array<number>(right.length+1).fill(0));
 for(let i=left.length-1;i>=0;i--)for(let j=right.length-1;j>=0;j--)matrix[i][j]=left[i].toLowerCase()===right[j].toLowerCase()?matrix[i+1][j+1]+1:Math.max(matrix[i+1][j],matrix[i][j+1]);
 const matchedLeft=new Set<number>(),matchedRight=new Set<number>();let i=0,j=0;
 while(i<left.length&&j<right.length){if(left[i].toLowerCase()===right[j].toLowerCase()){matchedLeft.add(i);matchedRight.add(j);i++;j++}else if(matrix[i+1][j]>=matrix[i][j+1])i++;else j++}
 return {original:left.map((text,index)=>({text,changed:!matchedLeft.has(index)})),advanced:right.map((text,index)=>({text,changed:!matchedRight.has(index)}))};
}
function joinDiff(parts:DiffPart[]){return parts.map((part,index)=>{const next=parts[index+1]?.text;const punctuation=!!next&&/^[.,!?;:]/.test(next);return <span key={`${part.text}-${index}`} className={part.changed?'ielts-word-change':''}>{part.text}{next&&!punctuation?' ':''}</span>})}

function upgradeSentence(value:string){
 const clean=value.trim().replace(/\s+/g,' ');
 const lower=clean.toLowerCase();
 if(lower==='i think city life is good because there are many jobs.')return 'I firmly believe that urban living is advantageous because it offers a wide range of employment opportunities.';
 if(lower==='many people live in cities because there are more jobs.')return 'A substantial proportion of individuals reside in urban areas owing to the broader range of employment opportunities available there.';
 if(lower==='technology is good for students.')return 'Technological advancement can be highly beneficial to students by broadening access to educational resources.';
 if(lower==='this is a big problem.')return 'This constitutes a pressing issue that requires a carefully considered response.';
 const replacements:[RegExp,string][]=[[/\bI think\b/gi,'I firmly believe'],[/\bpeople\b/gi,'individuals'],[/\bmany\b/gi,'a substantial number of'],[/\bgood\b/gi,'beneficial'],[/\bbad\b/gi,'detrimental'],[/\bimportant\b/gi,'essential'],[/\bhelp\b/gi,'facilitate'],[/\bget\b/gi,'obtain'],[/\bbig problem\b/gi,'pressing issue'],[/\bmore jobs\b/gi,'a broader range of employment opportunities']];
 let result=clean;for(const [pattern,replacement] of replacements)result=result.replace(pattern,replacement);
 return result||'Write one simple English sentence first.';
}

export default function SentenceUpgrade(){
 const [input,setInput]=useState('I think city life is good because there are many jobs.');
 const [output,setOutput]=useState('');
 const diff=output?diffTokens(input,output):null;
 return <section className="ielts-sentence-upgrade"><div className="ielts-upgrade-heading"><div><span className="ielts-section-label">IELTS 9 VOCABULARY BUILDER</span><h2>Sodda gapni kuchliroq yoz.</h2><p>Ma’noni saqlagan holda, aniqroq va yuqori darajadagi so‘zlar bilan qayta tuz. Bu avtomatik yordamchi — yakuniy gapni o‘zing tekshir.</p></div><span className="ielts-upgrade-badge"><Sparkles size={17}/> Band 9 style</span></div><div className="ielts-upgrade-grid"><label><span>Original sentence</span><div className="ielts-upgrade-output original-upgrade">{diff?joinDiff(diff.original):<em>Original gap shu yerda ko‘rinadi…</em>}</div><textarea value={input} onChange={e=>{setInput(e.target.value);setOutput('')}} placeholder="I think city life is good…"/></label><div className="ielts-upgrade-arrow"><ArrowRight size={20}/></div><label><span>Advanced rewrite</span><div className="ielts-upgrade-output corrected-upgrade">{diff?joinDiff(diff.advanced):<em>Rewrite shu yerda ko‘rinadi…</em>}</div></label></div><div className="ielts-upgrade-legend"><span><i className="red-word"/> Originaldagi o‘zgargan so‘z</span><span><i className="green-word"/> IELTS 9 qo‘shilgan so‘z</span></div><div className="ielts-upgrade-footer"><button onClick={()=>setOutput(upgradeSentence(input))}><Sparkles size={16}/> IELTS uslubida qayta tuzish</button>{output&&<button className="copy-upgrade" onClick={()=>navigator.clipboard?.writeText(output)}><Copy size={15}/> Nusxalash <Check size={14}/></button>}</div></section>
}
