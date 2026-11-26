import {protectedAssetUrl,useContentGrant} from './content-assets';
import {useEffect,useRef,useState} from 'react';
import * as pdfjs from 'pdfjs-dist';
import 'pdfjs-dist/web/pdf_viewer.css';
import './SelectablePdf.css';
import BookTextSelection from './BookTextSelection';
import type {BookWord} from './book-selection.mjs';
pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
export default function SelectablePdf({url,page,onSelect,rectangle=false}:{url:string;page:number;onSelect:(text:string)=>void;rectangle?:boolean}){
 const grant=useContentGrant();
 const [words,setWords]=useState<BookWord[]>([]);
 const root=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),layer=useRef<HTMLDivElement>(null),[width,setWidth]=useState(600),[status,setStatus]=useState(''),[empty,setEmpty]=useState(false),[fallback,setFallback]=useState(false),[pdfDocument,setPdfDocument]=useState<pdfjs.PDFDocumentProxy|null>(null);
 useEffect(()=>{const el=root.current;if(!el)return;let timer=0;const observer=new ResizeObserver(()=>{window.clearTimeout(timer);timer=window.setTimeout(()=>setWidth(Math.max(200,el.clientWidth-20)),160)});observer.observe(el);return()=>{window.clearTimeout(timer);observer.disconnect()}},[]);
 useEffect(()=>{
  let cancelled=false,task:pdfjs.PDFDocumentLoadingTask|null=null;
  const controller=new AbortController();
  setPdfDocument(null);setFallback(false);setStatus('Kitob yuklanmoqda…');
  void (async()=>{try{
   const signedUrl=protectedAssetUrl(url),head=await fetch(signedUrl,{method:'HEAD',cache:'no-store',signal:controller.signal});
   const length=Number(head.headers.get('content-length'));if(!head.ok||!Number.isSafeInteger(length)||length<=0)throw Error('unavailable');
   class PrivatePdfRange extends pdfjs.PDFDataRangeTransport{
    requestDataRange(begin:number,end:number){const stop=Math.min(end,length);void fetch(signedUrl,{headers:{Range:`bytes=${begin}-${stop-1}`},cache:'no-store',signal:controller.signal}).then(async response=>{
     if(response.status!==206)throw Error('range unavailable');
     const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length!==stop-begin)throw Error('incomplete range');
     if(!cancelled)this.onDataRange(begin,bytes);
    }).catch(()=>{if(!cancelled){setFallback(true);void task?.destroy()}})}
    abort(){controller.abort()}
   }
   if(cancelled)return;
   task=pdfjs.getDocument({range:new PrivatePdfRange(length,new Uint8Array()),rangeChunkSize:262144,disableAutoFetch:true,disableStream:true});
   const doc=await task.promise;if(!cancelled)setPdfDocument(doc);
  }catch{if(!cancelled){setStatus('Kitobni yuklab bo‘lmadi.');setFallback(true)}}})();
  return()=>{cancelled=true;controller.abort();void task?.destroy()};
 },[url,grant]);
 useEffect(()=>{if(!pdfDocument)return;let cancelled=false;let renderTask:ReturnType<pdfjs.PDFPageProxy['render']>|null=null;let textLayer:InstanceType<typeof pdfjs.TextLayer>|null=null;setStatus('Kitob yuklanmoqda…');setEmpty(false);setWords([]);
 (async()=>{try{const doc=pdfDocument;if(page>doc.numPages){if(!cancelled)setStatus(`Kitobda ${doc.numPages} sahifa bor.`);return}const pdfPage=await doc.getPage(page),base=pdfPage.getViewport({scale:1}),viewport=pdfPage.getViewport({scale:width/base.width});if(cancelled||!canvas.current||!layer.current)return;const context=canvas.current.getContext('2d');if(!context)return;const ratio=Math.min(window.devicePixelRatio||1,2);canvas.current.width=Math.floor(viewport.width*ratio);canvas.current.height=Math.floor(viewport.height*ratio);canvas.current.style.width=`${viewport.width}px`;canvas.current.style.height=`${viewport.height}px`;const layerElement=layer.current;layerElement.replaceChildren();layerElement.style.width=`${viewport.width}px`;layerElement.style.height=`${viewport.height}px`;layerElement.style.setProperty('--scale-factor',String(viewport.scale));renderTask=pdfPage.render({canvas:canvas.current,canvasContext:context,viewport,transform:ratio===1?undefined:[ratio,0,0,ratio,0,0]});await renderTask.promise;const content=await pdfPage.getTextContent();if(cancelled)return;setEmpty(!content.items.some(item=>'str' in item&&item.str.trim()));textLayer=new pdfjs.TextLayer({textContentSource:content,container:layerElement,viewport});await textLayer.render();if(!cancelled){const box=layerElement.getBoundingClientRect();setWords(Array.from(layerElement.querySelectorAll<HTMLElement>('span')).filter(el=>el.textContent?.trim()).flatMap(el=>{const content=el.textContent||'',node=el.firstChild;if(!node||node.nodeType!==Node.TEXT_NODE)return [];return Array.from(content.matchAll(/\S+/g)).map(match=>{const range=document.createRange();range.setStart(node,match.index!);range.setEnd(node,match.index!+match[0].length);const r=range.getBoundingClientRect();return {text:match[0],x:(r.left-box.left)/box.width,y:(r.top-box.top)/box.height,width:r.width/box.width,height:r.height/box.height}})}));setStatus('')}}catch(e){if(!cancelled){setStatus('Kitobni standart ko‘ruvchida ochyapmiz.');setFallback(true)}} })();return()=>{cancelled=true;renderTask?.cancel();textLayer?.cancel()}},[pdfDocument,page,width]);
 useEffect(()=>{if(root.current)root.current.scrollTop=0},[page]);
 if(fallback)return <div className="pdf-status" role="alert">Kitobni yuklab bo‘lmadi. Sahifani qayta oching.</div>;
 const select=()=>{if(rectangle)return;const selection=window.getSelection(),text=selection?.toString().trim()||'';if(selection?.anchorNode&&layer.current?.contains(selection.anchorNode)&&text&&text.length<=3000)onSelect(text)};
 return <div ref={root} className="selectable-pdf" onMouseUp={select} onKeyUp={select} onTouchEnd={()=>setTimeout(select,250)}>{status&&<div className="pdf-status" role="status">{status}</div>}{empty&&!status&&<div className="pdf-status">Bu sahifa rasm: matnni belgilash uchun OCR kerak.</div>}<div className="selectable-page"><canvas key={page} ref={canvas}/><div key={page} ref={layer} data-protection-selection className="textLayer"/>{rectangle&&<BookTextSelection key={page} words={words} onSelect={onSelect}/>}</div></div>
}
