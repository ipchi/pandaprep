import {useRef} from 'react';
import type {PointerEvent} from 'react';
import './PatternPassword.css';
export default function PatternPassword({id,label,value,onChange}:{id:string;label:string;value:string;onChange:(value:string)=>void}){
 const drawing=useRef(false),dragged=useRef(false),pathRef=useRef(value.startsWith('pattern:')?value.slice(8):'');
 const digits=value.startsWith('pattern:')?value.slice(8):'';
 function addTo(path:string,dot:number){if(path.includes(String(dot)))return path;if(path.length){const from=Number(path.at(-1)),ax=from%3,ay=Math.floor(from/3),bx=dot%3,by=Math.floor(dot/3),mx=(ax+bx)/2,my=(ay+by)/2;if(Number.isInteger(mx)&&Number.isInteger(my)){const mid=String(my*3+mx);if(!path.includes(mid)&&mid!==String(dot))path+=mid}}return path+dot}
 function pick(x:number,y:number){const el=document.elementFromPoint(x,y)?.closest<HTMLElement>('[data-pattern-dot]');if(el)pathRef.current=addTo(pathRef.current,Number(el.dataset.patternDot))}
 function down(e:PointerEvent<HTMLDivElement>){const el=(e.target as HTMLElement).closest<HTMLElement>('[data-pattern-dot]');if(!el)return;e.preventDefault();drawing.current=true;dragged.current=false;pathRef.current=addTo(pathRef.current,Number(el.dataset.patternDot))}
 function move(e:PointerEvent<HTMLDivElement>){if(drawing.current){dragged.current=true;pick(e.clientX,e.clientY)}}
 function up(){if(drawing.current&&dragged.current)onChange('pattern:'+pathRef.current);drawing.current=false}
 function keyboardAdd(dot:number){if(drawing.current)return;pathRef.current=addTo(pathRef.current,dot);onChange('pattern:'+pathRef.current)}
 return <div className="pattern-field"><span id={id+'-label'}>{label}</span><div className="pattern-grid" role="group" aria-labelledby={id+'-label'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><svg viewBox="0 0 300 300" aria-hidden="true"><polyline points={[...digits].map(v=>{const n=Number(v);return `${50+(n%3)*100},${50+Math.floor(n/3)*100}`}).join(' ')} /></svg>{Array.from({length:9},(_,i)=><button key={i} type="button" data-pattern-dot={i} aria-label={`${i+1}-nuqta`} aria-pressed={digits.includes(String(i))} onClick={e=>{if(e.detail===0||!dragged.current)keyboardAdd(i);dragged.current=false}}><span/></button>)}</div><div className="pattern-actions"><small>{digits.length} ta nuqta · kamida 4 ta</small><button type="button" onClick={()=>{pathRef.current='';onChange('')}}>Tozalash</button></div></div>
}
