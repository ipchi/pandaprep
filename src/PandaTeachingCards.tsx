import {useEffect,useState} from 'react';
import Markdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import {api} from './store';
import {validCard,type TeachingCard} from './panda-teaching-protocol.mjs';
import './PandaTeachingCards.css';
type Feedback={correct?:boolean|null;feedback:string;solution?:string[];attemptNumber?:number};
function Rich({text}:{text:string}){return <Markdown remarkPlugins={[remarkMath]} rehypePlugins={[[rehypeKatex,{trust:false,strict:'ignore',throwOnError:false}]]} skipHtml components={{img:()=>null,a:({children})=><span>{children}</span>}}>{text}</Markdown>}
function Exercise({card}:{card:TeachingCard}){
 const [answer,setAnswer]=useState(''),[busy,setBusy]=useState(false),[result,setResult]=useState<Feedback|null>(null),[error,setError]=useState('');
 useEffect(()=>{let active=true;void api<Feedback>('panda-ai/chat',{action:'exercise_state',exerciseId:card.exerciseId}).then(r=>{if(active)setResult(r)}).catch(()=>{});return()=>{active=false}},[card.exerciseId]);
 async function act(action:string){if(busy)return;setBusy(true);setError('');try{setResult(await api<Feedback>('panda-ai/chat',{action,exerciseId:card.exerciseId,answer}))}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 return <><Rich text={card.question||''}/><div className="pt-answer">{card.options?<select aria-label="Javobni tanlang" value={answer} onChange={e=>setAnswer(e.target.value)}><option value="">Tanlang</option>{card.options.map(x=><option key={x}>{x}</option>)}</select>:<input aria-label="Mashq javobi" value={answer} maxLength={240} onChange={e=>setAnswer(e.target.value)} onKeyDown={e=>{e.stopPropagation();if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();if(answer.trim())void act('exercise_check')}}} placeholder="Javobingiz"/>}<button type="button" disabled={busy||!answer.trim()||result?.correct===true} onClick={()=>void act('exercise_check')}>{busy?'Kutilmoqda…':'Tekshirish'}</button></div><div className="pt-tools"><button type="button" disabled={busy} onClick={()=>void act('exercise_hint')}>Kichik yordam</button><button type="button" disabled={busy} onClick={()=>void act('exercise_reveal')}>Yechimni ochish</button></div><div aria-live="polite">{result&&<div className={'pt-feedback '+(result.correct===true?'correct':result.correct===false?'incorrect':'')}><Rich text={result.feedback}/>{!!result.attemptNumber&&<small>Urinishlar: {result.attemptNumber}</small>}{result.solution&&<ol>{result.solution.map((x,i)=><li key={i}><Rich text={x}/></li>)}</ol>}</div>}{error&&<p role="alert">{error}</p>}</div></>;
}
const exerciseTypes=new Set(['exercise','choice','knowledge','logic']);
function Content({card}:{card:TeachingCard}){
 if(exerciseTypes.has(card.type))return <Exercise card={card}/>;
 return <>{card.text&&<Rich text={card.text}/>} {card.formula&&<Rich text={'$$'+card.formula+'$$'}/>} {card.steps&&<ol>{card.steps.map((x,i)=><li key={i}><Rich text={x}/></li>)}</ol>} {card.rows&&<div className="pt-table"><table><tbody>{card.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>} {card.type==='progress'&&<progress max={100} value={card.value||0} aria-label={card.title}/>}</>;
}
export default function PandaTeachingCards({cards}:{cards:TeachingCard[]}){return <div className="pt-cards">{cards.filter(validCard).map(card=><section className={'pt-card pt-'+card.type} key={card.id} aria-label={card.title}><header><h3>{card.title}</h3>{card.difficulty&&<small>{({easy:'Oson',medium:'O‘rtacha',hard:'Qiyin',expert:'Murakkab'} as Record<string,string>)[card.difficulty]}</small>}</header><Content card={card}/></section>)}</div>}
