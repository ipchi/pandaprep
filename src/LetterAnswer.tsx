import {useEffect,useRef} from 'react';
import {ArrowRight} from 'lucide-react';
import CharacterReaction from './CharacterReaction';
import {characterConfig} from './characterConfig';
import type {CharacterId} from './characterConfig';

export function LetterAnswer({value,expected,result,onChange,onSubmit,onNext,locked=false,characterId,showReaction=true,slots}:{value:string;expected:string;result:'correct'|'wrong'|null;onChange:(value:string)=>void;onSubmit:(value?:string)=>void;onNext:()=>void;locked?:boolean;characterId?:CharacterId;showReaction?:boolean;slots?:{length:number;spaces:number[]}}){
  const inputRef=useRef<HTMLInputElement>(null);
  const activeCharacterId=characterId||(()=>{const ids=Object.keys(characterConfig) as CharacterId[];const value=expected.split('').reduce((sum,char)=>sum+char.charCodeAt(0),0);return ids[value%ids.length]})();
  const submittedValue=useRef('');
  const length=Math.max(slots?.length??expected.length,1);
  useEffect(()=>{const targetLength=slots?.length??expected.length;if(value.length<targetLength)submittedValue.current='';if(!locked&&value.length===targetLength&&submittedValue.current!==value){submittedValue.current=value;inputRef.current?.blur();onSubmit(value)}},[value,expected.length,slots?.length,locked,onSubmit]);
  return <>{showReaction&&!result&&<CharacterReaction event="thinking" characterId={activeCharacterId}/>} {showReaction&&result&&<CharacterReaction event={result==='correct'?'correct_answer':'wrong_answer'} won={result==='correct'} characterId={activeCharacterId}/>}<form className={`dv-letter-answer ${result?`is-${result}`:''}`} onSubmit={event=>{event.preventDefault();if(result)onNext();else if(value.trim()&&value.length===length){inputRef.current?.blur();onSubmit()}}} onKeyDown={event=>{if(event.key==='Enter'&&result){event.preventDefault();onNext()}}} onClick={()=>{if(!locked)inputRef.current?.focus()}}>
    <div className="dv-letter-boxes" aria-label="Javob harflari">{Array.from({length},(_,index)=>{const character=value[index]||'',space=character===' ';return <span className={`dv-letter-box ${character===' '?'is-space':''} ${space?'is-expected-space':''}`} aria-label={space?'So‘zlar orasidagi bo‘sh joy':`${index+1}-harf`} key={`${index}-${character}`}>{character===' '?'·':character}</span>})}</div>
    <input ref={inputRef} className="dv-letter-input" maxLength={slots?.length??expected.length} aria-label={slots?'Javobni yozing':'O‘zbekcha javob'} value={value} onChange={event=>onChange(event.target.value.slice(0,slots?.length??expected.length))} placeholder="Barcha kataklarni to‘ldiring..." autoComplete="off" autoCapitalize="none" spellCheck={false} autoFocus disabled={locked}/>
    {result&&<button className="dv-check-answer" type="submit">Keyingi <ArrowRight size={16}/></button>}
    {result&&<p className={result==='correct'?'is-correct':'is-wrong'}>{result==='correct'?'✓ To‘g‘ri':'✗ Xato'} · javob: <strong>{expected}</strong></p>}
  </form></>
}
