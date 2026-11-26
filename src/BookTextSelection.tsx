import {useRef,useState} from 'react';
import type {PointerEvent} from 'react';
import {rectangleText} from './book-selection.mjs';
import type {BookWord,BookRectangle} from './book-selection.mjs';
import './BookTextSelection.css';
export default function BookTextSelection({words,onSelect}:{words:BookWord[];onSelect:(text:string)=>void}){
 const start=useRef<{x:number;y:number}|null>(null),[rect,setRect]=useState<BookRectangle|null>(null),[notice,setNotice]=useState('');
 const point=(e:PointerEvent<HTMLDivElement>)=>{const box=e.currentTarget.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-box.left)/box.width)),y:Math.max(0,Math.min(1,(e.clientY-box.top)/box.height))}};
 const region=(p:{x:number;y:number})=>({x:Math.min(start.current!.x,p.x),y:Math.min(start.current!.y,p.y),width:Math.abs(start.current!.x-p.x),height:Math.abs(start.current!.y-p.y)});
 return <div className="book-rectangle-layer" aria-label="Kitobdan to‘rtburchak bilan matn tanlash" onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();window.getSelection()?.removeAllRanges();e.currentTarget.setPointerCapture(e.pointerId);start.current=point(e);setRect(null);setNotice('')}} onPointerMove={e=>{if(start.current)setRect(region(point(e)))}} onPointerUp={e=>{if(!start.current)return;const selected=region(point(e));start.current=null;setRect(selected);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);const text=rectangleText(words,selected);if(text.length>3000)setNotice('Kichikroq hududni belgilang (3 000 belgigacha).');else if(text)onSelect(text);else setNotice(words.length?'Bu hududda matn topilmadi. So‘zlar ustidan belgilang.':'Matn hali yuklanmoqda. Bir oz kuting.')}} onPointerCancel={()=>{start.current=null;setRect(null)}}>{rect&&<span className="book-rectangle" style={{left:rect.x*100+'%',top:rect.y*100+'%',width:rect.width*100+'%',height:rect.height*100+'%'}}/>}{notice&&<span className="book-selection-notice" role="status">{notice}</span>}</div>
}
