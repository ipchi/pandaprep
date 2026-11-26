import {t as tr} from './i18n';
import {RefreshCw,X} from 'lucide-react';
import {TeachingStage} from './PandaTeacher';
import type {TutorExample} from './tutor-examples.mjs';
export default function TutorExampleCard({example,disabled,onNext,onClose}:{example:TutorExample;disabled:boolean;onNext:()=>void;onClose:()=>void}){
 return <section className="tutor-inline-help tutor-context-example" data-example-kind={example.kind} data-example-id={example.id} data-scene-id={example.sceneId} aria-label={tr("Joriy ko‘nikmaga mos hayotiy misol")}>
  <div className="tutor-example-heading"><strong>{tr(example.title)}</strong><button onClick={onClose} aria-label={tr("Hayotiy misolni yopish")}><X size={15}/></button></div>
  <TeachingStage><div aria-live="polite"><p>{example.story}</p>{example.data&&<div className="tutor-example-data">{example.data.map(point=><span key={point.x}>{tr("x =")} {point.x}<b>{tr("y =")} {point.y}</b></span>)}</div>}<div className="tutor-example-calculation"><i className="tutor-pointer-anchor" data-tutor-pointer-target aria-hidden="true"/><ol>{example.steps.map(step=><li key={step}>{step}</li>)}</ol></div><p className="tutor-example-focus">{example.focus}</p></div></TeachingStage>
  <button className="tutor-next-example" disabled={disabled} onClick={onNext}><RefreshCw size={14}/> {tr("Yana boshqa misol")}</button>
 </section>;
}
