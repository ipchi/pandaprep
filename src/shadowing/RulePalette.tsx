import {ArrowRight} from 'lucide-react';
import {RULES} from './core.mjs';
import './RulePalette.css';

export default function RulePalette({active,onSelect}:{active:string;onSelect:(id:string)=>void}){
  return <section className="pss-rules-top" aria-label="Pronunciation rules"><div className="pss-rules-top-heading"><div><span className="pss-kicker">ALL SOUNDS · ALWAYS VISIBLE</span><h2>Pronunciation Rules</h2><p>Matningizdagi qoida topilgan tovushlar shu ranglarda ko‘rsatiladi.</p></div><button onClick={()=>onSelect('')}>Barcha qoidalar <ArrowRight size={15}/></button></div><div className="pss-rule-palette">{RULES.map(rule=><button type="button" key={rule.id} className={active===rule.id?'is-active':''} style={{'--rule-color':rule.color} as React.CSSProperties} onClick={()=>onSelect(active===rule.id?'':rule.id)}><span>{rule.short}</span><strong>{rule.name}</strong></button>)}</div></section>
}
