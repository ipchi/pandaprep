import {protectedAssetUrl,useContentGrant} from './content-assets';
import {useEffect,useRef,useState} from 'react';
import './PandaOcrPage.css';
import BookTextSelection from './BookTextSelection';
type Word={text:string;x:number;y:number;width:number;height:number};
export default function PandaOcrPage({page,onSelect,rectangle=false}:{page:number;onSelect:(text:string)=>void;rectangle?:boolean}){
 const grant=useContentGrant();
 const root=useRef<HTMLDivElement>(null),image=useRef<HTMLImageElement>(null),layer=useRef<HTMLDivElement>(null),[words,setWords]=useState<Word[]>([]),[height,setHeight]=useState(800),[state,setState]=useState<'loading'|'ready'|'error'>('loading');
 useEffect(()=>{if(root.current)root.current.scrollTop=0},[page]);
 useEffect(()=>{let active=true;const controller=new AbortController();setWords([]);setState('loading');fetch(protectedAssetUrl(`/books/panda-math/text/${String(page).padStart(3,'0')}.json`),{signal:controller.signal}).then(async response=>{if(!response.ok)throw Error();return response.json()}).then(data=>{if(active){setWords(data.words||[]);setState('ready')}}).catch(()=>{if(active)setState('error')});return()=>{active=false;controller.abort()}},[page,grant]);
 useEffect(()=>{const el=image.current;if(!el)return;const observer=new ResizeObserver(()=>setHeight(el.clientHeight));observer.observe(el);return()=>observer.disconnect()},[page]);
 function selected(){if(rectangle)return;const selection=window.getSelection(),text=selection?.toString().replace(/\s+/g,' ').trim()||'';if(selection?.anchorNode&&layer.current?.contains(selection.anchorNode)&&text&&text.length<=3000)onSelect(text)}
 return <div ref={root} className="panda-page-image"><div className="panda-ocr-page"><img ref={image} src={protectedAssetUrl(`/books/panda-math/${String(page+2).padStart(3,'0')}.webp`)} alt={`SAT Panda Math ${page}-sahifa`}/><div ref={layer} data-protection-selection className="panda-ocr-layer" onMouseUp={selected} onKeyUp={selected} onTouchEnd={()=>setTimeout(selected,250)}>{words.map((word,i)=><span key={i} style={{left:`${word.x*100}%`,top:`${word.y*100}%`,width:`${word.width*100}%`,height:`${word.height*100}%`,fontSize:`${Math.max(7,word.height*height)}px`}}>{word.text} </span>)}</div>{rectangle&&<BookTextSelection key={page} words={words} onSelect={onSelect}/>}</div>{state==='loading'&&<span className="panda-ocr-status">Matn tanilmoqda…</span>}{state==='error'&&<span className="panda-ocr-status">Matnni tanib bo‘lmadi. Sahifani qayta oching.</span>}</div>
}
