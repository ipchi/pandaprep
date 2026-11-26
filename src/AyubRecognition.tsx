import {useEffect,useRef,useState} from 'react';
import type {RefObject} from 'react';
import './AyubRecognition.css';
export function useAyubRecognition(canvas:RefObject<HTMLCanvasElement|null>,resetKey:string){
 const [visible,setVisible]=useState(false),[checking,setChecking]=useState(false),timer=useRef<ReturnType<typeof setTimeout>|null>(null),version=useRef(0);
 function clear(){version.current++;if(timer.current)clearTimeout(timer.current);setVisible(false);setChecking(false)}
 useEffect(()=>{clear();return()=>{version.current++;if(timer.current)clearTimeout(timer.current)}},[resetKey]);
 async function recognize(id:number){const source=canvas.current,ctx=source?.getContext('2d');if(!source||!ctx||!source.width||!source.height)return;try{const {data}=ctx.getImageData(0,0,source.width,source.height);let minX=source.width,minY=source.height,maxX=-1,maxY=-1;for(let y=0;y<source.height;y++)for(let x=0;x<source.width;x++)if(data[(y*source.width+x)*4+3]>30){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}if(maxX<minX||maxY<minY)return;const pad=30,x=Math.max(0,minX-pad),y=Math.max(0,minY-pad),w=Math.min(source.width-x,maxX-minX+2*pad),h=Math.min(source.height-y,maxY-minY+2*pad),scale=Math.min(3,1400/Math.max(w,h));const copy=document.createElement('canvas');copy.width=Math.max(1,Math.round(w*scale));copy.height=Math.max(1,Math.round(h*scale));const dest=copy.getContext('2d');if(!dest)return;dest.fillStyle='#fff';dest.fillRect(0,0,copy.width,copy.height);dest.drawImage(source,x,y,w,h,0,0,copy.width,copy.height);setChecking(true);const response=await fetch('/api/board-handwriting',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:copy.toDataURL('image/png')})});if(response.ok){const data=await response.json();if(data.matched&&id===version.current)setVisible(true)}}catch{}finally{if(id===version.current)setChecking(false)}}
 function schedule(){const id=++version.current;if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>void recognize(id),1800)}
 return {visible,checking,schedule,clear,hide:()=>setVisible(false)};
}
export function AyubSticker({visible,onClose}:{visible:boolean;onClose:()=>void}){return visible?<div className="ayub-sticker"><button type="button" aria-label="Rasmni yopish" onClick={onClose}>×</button><img src="/ayub.jpg" alt="Ayub"/></div>:null}
