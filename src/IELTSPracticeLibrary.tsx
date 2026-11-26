import {BookOpen,CalendarDays,CheckCircle2,ChevronRight,Headphones,Mic,PenLine,Play,Target} from 'lucide-react';
import './IELTSPracticeLibrary.css';

type Section='listening'|'reading'|'writing'|'speaking';
const cards=[
 {id:'full-1',title:'PandaPrep Full Mock 01',meta:'Academic · 4 sections · 2h 45m',tone:'blue',tag:'NEW',icon:Target},
 {id:'full-2',title:'PandaPrep Full Mock 02',meta:'Academic · 4 sections · Original set',tone:'violet',tag:'COMING NEXT',icon:Target},
 {id:'section-reading',title:'Reading Section Practice',meta:'3 passages · question-type review',tone:'orange',tag:'PRACTICE',icon:BookOpen},
 {id:'section-listening',title:'Listening Section Practice',meta:'4 parts · form and note completion',tone:'pink',tag:'PRACTICE',icon:Headphones},
];
const sections=[['listening','Listening','4 parts · 40-question format',Headphones,'blue'],['reading','Reading','3 passages · 40-question format',BookOpen,'violet'],['writing','Writing','Task 1 + Task 2 · 60 minutes',PenLine,'orange'],['speaking','Speaking','Part 1 + 2 + 3 · 11–14 minutes',Mic,'pink']] as const;

export default function IELTSPracticeLibrary({onStart,onSection}:{onStart:()=>void;onSection:(section:Section)=>void}){return <section className="ielts-library"><div className="ielts-library-head"><div><span className="ielts-section-label">TEST LIBRARY</span><h2>Mockni tanla va davom et.</h2><p>Original PandaPrep kontent banki. Har bir set keyinroq serverdagi to‘liq 40-question bank bilan kengayadi.</p></div><button><CalendarDays size={15}/> Recent & saved</button></div><div className="ielts-library-grid">{cards.map(({id,title,meta,tone,tag,icon:Icon})=><button key={id} className={`ielts-library-card ${tone}`} onClick={()=>id==='section-reading'?onSection('reading'):id==='section-listening'?onSection('listening'):onStart()}><span className="ielts-library-card-top"><span>{tag}</span><Icon size={21}/></span><b>{title}</b><small>{meta}</small><span className="ielts-library-card-bottom"><span>{id.startsWith('full')?<><Play size={13}/> Start mock</>:<><CheckCircle2 size={13}/> Open practice</>}</span><ChevronRight size={16}/></span></button>)}</div><div className="ielts-library-sections"><span className="ielts-section-label">SECTION PRACTICE</span><div>{sections.map(([id,title,meta,Icon,tone])=><button key={id} onClick={()=>onSection(id)}><span className={`ielts-library-section-icon ${tone}`}><Icon size={18}/></span><span><b>{title}</b><small>{meta}</small></span><ChevronRight size={16}/></button>)}</div></div></section>}
