import {useMemo,useState} from 'react';
import {annotationSegments,RULES} from './core.mjs';
import type {Annotation} from './core.mjs';
type Props={text:string;annotations:Annotation[];silent?:boolean;colors?:boolean;filter?:string;onPractice?:(text:string)=>void;onTutor?:(annotation:Annotation,text:string)=>void};
export default function PronunciationText({text,annotations,silent=true,colors=true,filter='',onPractice,onTutor}:Props){
 const [selected,setSelected]=useState<Annotation|null>(null);
 const segments=useMemo(()=>annotationSegments(text,annotations.filter(a=>(silent||a.ruleId!=='silent')&&(!filter||a.ruleId===filter))),[text,annotations,silent,filter]);
 const rule=RULES.find(r=>r.id===selected?.ruleId);
 return <div className="pss-pronunciation"><div className="pss-annotated" aria-label="Talaffuz belgilari bor original matn">{segments.map(s=>{
  const a=[...s.annotations].sort((x,y)=>Number(y.ruleId==='silent')-Number(x.ruleId==='silent'))[0],r=RULES.find(x=>x.id===a?.ruleId);
  return a&&r?<button type="button" key={s.start} className={'pss-sound pss-sound-'+a.ruleId} style={{color:colors?r.color:'inherit',textDecorationColor:colors?r.color:'currentColor'}} onClick={()=>setSelected(a)} title={`${r.short} · ${r.name}: ${a.explanation}`} aria-label={`${s.text}: ${r.name}. ${a.ipa?'IPA /'+a.ipa+'/':''}`}>{s.text}</button>:<span key={s.start}>{s.text}</span>;
 })}</div>{selected&&rule&&<aside className="pss-explanation" role="region" aria-label={rule.name+' izohi'}><button className="pss-close" aria-label="Izohni yopish" onClick={()=>setSelected(null)}>×</button><small style={{color:rule.color}}>{rule.short} · {rule.name}</small><h3>{text.slice(selected.start,selected.end)} {selected.ipa&&<span>/{selected.ipa}/</span>}</h3><p>{selected.explanation}</p><p className="pss-muted">{rule.exceptions}</p><small>{selected.source==='dictionary'?'Lug‘atda tasdiqlangan':selected.source==='user'?'Siz kiritgan belgi':selected.source==='audio-confirmed'?'Foydalanuvchi audio bilan tasdiqlagan':'Kontekstga asoslangan ehtimol'} · {selected.confidence==='high'?'yuqori':selected.confidence==='medium'?'o‘rta':'past'} ishonch</small><div className="pss-actions"><button onClick={()=>onPractice?.(text)}>TTS bilan mashq</button>{onTutor&&<button onClick={()=>onTutor(selected,text)}>Panda AI’dan so‘rash</button>}</div></aside>}</div>
}
