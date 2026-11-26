import {t as tr} from './i18n';
import {useEffect,useRef,useState} from 'react';
import {Eraser,Pencil,Trash2,X,Undo2,Redo2} from 'lucide-react';
import type {PointerEvent} from 'react';
import type {Question} from './data';
import {getProfileId} from './store';
import './ScratchBoard.css';
import {useAyubRecognition,AyubSticker} from './AyubRecognition';

type Point={x:number;y:number};
type Stroke={points:Point[];color:string;erase:boolean};
export default function ScratchBoard({open,onClose,problemKey,question,id,persist=false}:{open:boolean;onClose:()=>void;problemKey:string;question?:Question;id?:string;persist?:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),strokes=useRef<Stroke[]>([]),drawing=useRef(false),pointer=useRef<number|null>(null);
 const ayub=useAyubRecognition(canvas,problemKey);
 const redo=useRef<Stroke[]>([]),[redoCount,setRedoCount]=useState(0);
 const [erase,setErase]=useState(false),[color,setColor]=useState('#433057'),[count,setCount]=useState(0);
 const savedBoards=useRef(new Map<string,Stroke[]>());
 const storageKey=(question||persist)?`pandaprep-scratch:${getProfileId()}:${problemKey}`:'';
 function saveBoard(){
  if(!storageKey)return;
  savedBoards.current.set(storageKey,strokes.current.map(stroke=>({...stroke,points:stroke.points.map(point=>({...point}))})));
  try{localStorage.setItem(storageKey,JSON.stringify(strokes.current))}catch{}
 }
 function paint(){const el=canvas.current,ctx=el?.getContext('2d');if(!el||!ctx)return;const rect=el.getBoundingClientRect();if(!rect.width||!rect.height)return;const ratio=Math.min(window.devicePixelRatio||1,3);el.width=Math.round(rect.width*ratio);el.height=Math.round(rect.height*ratio);ctx.scale(ratio,ratio);ctx.clearRect(0,0,rect.width,rect.height);
  for(const stroke of strokes.current){ctx.globalCompositeOperation=stroke.erase?'destination-out':'source-over';ctx.strokeStyle=stroke.color;ctx.fillStyle=stroke.color;ctx.lineWidth=stroke.erase?24:3;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();stroke.points.forEach((p,i)=>{if(i===0)ctx.moveTo(p.x*rect.width,p.y*rect.height);else ctx.lineTo(p.x*rect.width,p.y*rect.height)});if(stroke.points.length===1){const p=stroke.points[0];ctx.arc(p.x*rect.width,p.y*rect.height,stroke.erase?12:1.5,0,Math.PI*2);ctx.fill()}else ctx.stroke();}
 }
 useEffect(()=>{
  let saved=savedBoards.current.get(storageKey)||[];
  if(storageKey&&!savedBoards.current.has(storageKey))try{
   const data=JSON.parse(localStorage.getItem(storageKey)||'[]') as Stroke[];
   if(Array.isArray(data))saved=data.filter(s=>s&&Array.isArray(s.points)&&typeof s.color==='string'&&typeof s.erase==='boolean'&&s.points.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)));
  }catch{}
  strokes.current=saved;redo.current=[];setRedoCount(0);drawing.current=false;pointer.current=null;setCount(saved.length);paint();
  window.addEventListener('beforeunload',saveBoard);
  return()=>{saveBoard();window.removeEventListener('beforeunload',saveBoard)};
 },[problemKey,storageKey]);
 useEffect(()=>{if(!open)return;const frame=requestAnimationFrame(paint),escape=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',escape);const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(paint);if(canvas.current)observer?.observe(canvas.current);return()=>{cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener('keydown',escape)}},[open]);
 function point(e:PointerEvent<HTMLCanvasElement>):Point{const rect=e.currentTarget.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width)),y:Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height))}}
 function start(e:PointerEvent<HTMLCanvasElement>){if(pointer.current!==null||e.button>0)return;e.preventDefault();e.currentTarget.setPointerCapture?.(e.pointerId);pointer.current=e.pointerId;drawing.current=true;redo.current=[];setRedoCount(0);strokes.current.push({points:[point(e)],color,erase});setCount(strokes.current.length);paint()}
 function move(e:PointerEvent<HTMLCanvasElement>){if(!drawing.current||pointer.current!==e.pointerId)return;e.preventDefault();strokes.current.at(-1)?.points.push(point(e));paint()}
 function end(e:PointerEvent<HTMLCanvasElement>){if(pointer.current!==e.pointerId)return;drawing.current=false;pointer.current=null;if(e.currentTarget.hasPointerCapture?.(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);saveBoard();if(!erase&&!ayub.visible)ayub.schedule()}
 return <aside id={id} className={`scratch-panel ${question?'scratch-with-question':''}`} hidden={!open} aria-label={tr("Misol yechish doskasi")}><header><div><Pencil size={20}/><strong>{question?tr('Xatolar doskasi'):tr('Misol uchun doska')}</strong></div><button className="icon-button" aria-label={tr("Doskani yopish")} onClick={onClose}><X size={22}/></button></header>{question&&<section className="scratch-question" aria-label={tr("Doskadagi misol")}><span className="eyebrow">{question.curriculum==='ar'?'ARAB TILI':question.curriculum==='en'?'INGLIZ TILI':question.section==='math'?tr('MATH'):tr('READING & WRITING')} {tr("· MISOL")}</span>{question.passage&&<p className="passage" lang={question.curriculum||'en'} dir={question.curriculum==='ar'?'rtl':'ltr'}>{question.passage}</p>}<h3>{tr(question.prompt)}</h3><div className="scratch-question-options">{question.options.map((option,i)=><span key={i}><b>{['A','B','C','D'][i]}.</b><span>{option.trim()?(question.section==='rw'?option:tr(option)):tr('(hech qanday belgi)')}</span></span>)}</div></section>}<div className="scratch-toolbar"><button className={!erase?'active':''} aria-label={tr("Qalam")} aria-pressed={!erase} onClick={()=>setErase(false)}><Pencil size={18}/></button><button className={erase?'active':''} aria-label={tr("O‘chirg‘ich")} aria-pressed={erase} onClick={()=>setErase(true)}><Eraser size={19}/></button><span className="scratch-colors">{['#433057','#7c3aed','#dc3152','#247bd0'].map(c=><button key={c} aria-label={`Qalam rangi ${c}`} aria-pressed={color===c&&!erase} className={color===c&&!erase?'chosen':''} style={{background:c}} onClick={()=>{setColor(c);setErase(false)}}/>)}</span><button disabled={!count} aria-label={tr("Oxirgi chiziqni qaytarish")} onClick={()=>{const last=strokes.current.pop();if(last)redo.current.push(last);setRedoCount(redo.current.length);setCount(strokes.current.length);saveBoard();paint()}}><Undo2 size={19}/></button><button disabled={!redoCount} aria-label="Chiziqni qayta tiklash" onClick={()=>{const next=redo.current.pop();if(next)strokes.current.push(next);setRedoCount(redo.current.length);setCount(strokes.current.length);saveBoard();paint()}}><Redo2 size={19}/></button><button disabled={!count} aria-label={tr("Doskani tozalash")} onClick={()=>{ayub.clear();strokes.current=[];redo.current=[];setRedoCount(0);setCount(0);saveBoard();paint()}}><Trash2 size={19}/></button></div><div className="scratch-paper"><AyubSticker visible={ayub.visible} onClose={ayub.hide}/><canvas ref={canvas} aria-label={tr("Barmoq, stilus yoki sichqoncha bilan misol yeching")} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}/>{!count&&<div className="scratch-hint"><Pencil size={38}/><strong>{tr("Shu yerda misolni yech ✍️")}</strong><span>{tr("Barmoq, stilus yoki sichqoncha bilan yoz.")}</span></div>}</div><p className="scratch-note">{question?tr('Har bir misolning yozuvi alohida saqlanadi. Avvalgi misolga qaytsang, yozganlaring joyida turadi.'):tr('Yozuv shu savol uchun saqlanadi. Yangi savolda doska tozalanadi.')}</p></aside>
}
