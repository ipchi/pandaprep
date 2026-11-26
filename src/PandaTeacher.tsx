import {t as tr} from './i18n';
import {useEffect,useId,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {pointerGeometry} from './panda-pointer.mjs';
import type {PointerGeometry} from './panda-pointer.mjs';
import './PandaTeacher.css';

export function PandaTeacher({className='',teaching=false}:{className?:string;teaching?:boolean}){
 return <div className={`panda-teacher ${teaching?'is-teaching':''} ${className}`} role="img" aria-label={tr("Tayoqchali panda ustoz")}>
  <img className="panda-teacher-art" src="/tutor/panda-teacher.png" alt="" aria-hidden="true" width="1122" height="1402" decoding="async" draggable={false}/>
  <span className="panda-teacher-stick-tip" data-panda-hand aria-hidden="true"/>
 </div>;
}

export function TeachingStage({children,active=true,className=''}:{children:ReactNode;active?:boolean;className?:string}){
 const ref=useRef<HTMLDivElement>(null),[geometry,setGeometry]=useState<PointerGeometry|null>(null),gradient=useId();
 useEffect(()=>{
  if(!active){setGeometry(null);return;}
  const stage=ref.current;if(!stage)return;let stopped=false;
  const measure=()=>{
   if(stopped)return;
   const hand=stage.querySelector('[data-panda-hand]'),target=stage.querySelector('[data-tutor-pointer-target]');
   const next=hand&&target?pointerGeometry(stage.getBoundingClientRect(),hand.getBoundingClientRect(),target.getBoundingClientRect()):null;
   setGeometry(old=>JSON.stringify(old)===JSON.stringify(next)?old:next);
  };
  measure();
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;
  observer?.observe(stage);for(const child of stage.querySelectorAll('[data-panda-hand],[data-tutor-pointer-target]'))observer?.observe(child);
  const changes=typeof MutationObserver!=='undefined'?new MutationObserver(measure):null;
  const content=stage.querySelector('.teaching-stage-content');if(content)changes?.observe(content,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['cx','cy','style']});
  window.addEventListener('resize',measure);document.fonts?.ready.then(measure).catch(()=>{});
  return()=>{stopped=true;observer?.disconnect();changes?.disconnect();window.removeEventListener('resize',measure)};
 },[active]);
 return <div className={`teaching-stage ${active?'with-teacher':''} ${className}`} ref={ref} data-teaching-stage>
  {active&&<div className="teaching-stage-guide"><PandaTeacher teaching/><span><i/> {tr("Panda tushuntiryapti")}</span></div>}
  <div className="teaching-stage-content">{children}</div>
  {active&&geometry&&<svg className="panda-pointer" viewBox={`0 0 ${geometry.width} ${geometry.height}`} aria-hidden="true" data-panda-pointer><defs><linearGradient id={gradient}><stop stopColor="#6b4e3c"/><stop offset=".7" stopColor="#bd9466"/><stop offset="1" stopColor="#f1cf8d"/></linearGradient></defs><line x1={geometry.from.x} y1={geometry.from.y} x2={geometry.to.x} y2={geometry.to.y} stroke="#b5a0d4" strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round"/><circle className="panda-pointer-tip" cx={geometry.to.x} cy={geometry.to.y} r="7" fill="#a78bdb" stroke="white" strokeWidth="2"/><circle cx={geometry.from.x} cy={geometry.from.y} r="3" fill="#89542d"/></svg>}
 </div>;
}
