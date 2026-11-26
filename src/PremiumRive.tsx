import {useEffect,useRef,useState} from 'react';
import {LoaderCircle,FileClock,RefreshCw} from 'lucide-react';
import {useReducedMotion} from './results-motion';
import {t as tr} from './i18n';
import registry from './premium-rive-assets.json';
import './PremiumRive.css';

export const premiumRiveAssets=registry;
type ApprovedAsset={id:string;name?:string;sourceUrl?:string;status:string;localPath?:string|null;license?:unknown;licenseEvidence?:unknown;attribution?:unknown;stateMachine?:unknown;animation?:unknown;artboard?:unknown};
type Instance={cleanup:()=>void;pause:()=>void;play:(animation?:string)=>void;resizeDrawingSurfaceToCanvas:(ratio?:number)=>void;drawFrame?:()=>void;volume?:number};
type Runtime={Rive:new(options:Record<string,unknown>)=>Instance};
let runtimePromise:Promise<Runtime>|null=null;
let liveInstances=0;
const buffers=new Map<string,ArrayBuffer>();
const changes=new Set<()=>void>();
const notify=()=>changes.forEach(update=>update());
function acquire(signal:AbortSignal):Promise<()=>void>{return new Promise((resolve,reject)=>{const cancel=()=>{changes.delete(check);reject(new Error('Animation cancelled'))};const check=()=>{if(signal.aborted){cancel();return}if(liveInstances>=2)return;changes.delete(check);signal.removeEventListener('abort',cancel);liveInstances++;let released=false;resolve(()=>{if(released)return;released=true;liveInstances--;notify()})};changes.add(check);signal.addEventListener('abort',cancel,{once:true});check()})}
function runtime(){
 return runtimePromise??=new Promise<Runtime>((resolve,reject)=>{
  const previous=(window as unknown as {rive?:Runtime}).rive;
  const script=document.createElement('script');
  script.src='https://unpkg.com/@rive-app/webgl2@2.40.1';script.async=true;script.crossOrigin='anonymous';
  const timer=setTimeout(()=>{script.remove();runtimePromise=null;reject(new Error('Animation unavailable'))},8000);
  script.onerror=()=>{clearTimeout(timer);script.remove();runtimePromise=null;reject(new Error('Animation unavailable'))};
  script.onload=()=>{clearTimeout(timer);const loaded=(window as unknown as {rive?:Runtime}).rive;if(previous)(window as unknown as {rive?:Runtime}).rive=previous;if(loaded?.Rive)resolve(loaded);else{runtimePromise=null;reject(new Error('Animation unavailable'))}};
  document.head.append(script);
 });
}

export function PremiumRive({assetId,size=96,active=true,className='',asset:approved}:{assetId:string;size?:number;active?:boolean;className?:string;asset?:ApprovedAsset}){
 const reference=registry.find(item=>item.id===assetId),reduced=useReducedMotion();
 const licenseApproved=!!reference&&!!approved&&approved.id===assetId&&approved.sourceUrl===reference.sourceUrl&&typeof approved.license==='string'&&['CC-BY-4.0','CC0-1.0','CC0'].includes(approved.license)&&typeof approved.licenseEvidence==='string'&&!!approved.licenseEvidence.trim()&&(approved.license!=='CC-BY-4.0'||typeof approved.attribution==='string'&&!!approved.attribution.trim());
 const bundledApproved=reference?.license.verified&&reference.license.commercialUse===true&&reference.status==='ready';
 const asset=licenseApproved?approved:reference;
 const wrapper=useRef<HTMLSpanElement>(null),canvas=useRef<HTMLCanvasElement>(null),instance=useRef<Instance|null>(null);
 const [visible,setVisible]=useState(false),[status,setStatus]=useState<'static'|'loading'|'ready'|'error'>('static'),[attempt,setAttempt]=useState(0);
 const ready=(licenseApproved||!approved&&bundledApproved)&&asset?.status==='ready'&&typeof asset.localPath==='string'&&/^\/premium\/rive\/[a-zA-Z0-9_-]+\.riv$/.test(asset.localPath);
 useEffect(()=>{
  if(!wrapper.current)return;
  if(typeof IntersectionObserver==='undefined'){setVisible(true);return}
  const observer=new IntersectionObserver(entries=>setVisible(entries.some(entry=>entry.isIntersecting)),{rootMargin:'80px'});
  observer.observe(wrapper.current);return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  if(!ready||!visible||!active||!canvas.current)return;
  let cancelled=false,disposed=false,release:(()=>void)|undefined,resize:ResizeObserver|undefined;
  const abort=new AbortController();
  let timer:ReturnType<typeof setTimeout>|undefined;
  const cleanup=()=>{if(disposed)return;disposed=true;clearTimeout(timer);resize?.disconnect();const current=instance.current;instance.current=null;try{current?.cleanup()}catch{}release?.();release=undefined};
  const fail=()=>{if(cancelled)return;setStatus('error');abort.abort();cleanup()};
  setStatus('loading');
  void (async()=>{
   release=await acquire(abort.signal);if(cancelled){release();release=undefined;return}
   timer=setTimeout(fail,20000);
   const path=asset!.localPath!;let buffer=buffers.get(path);
   if(!buffer){const response=await fetch(path,{signal:abort.signal});if(!response.ok)throw new Error('Animation unavailable');buffer=await response.arrayBuffer();if(buffer.byteLength<8||buffer.byteLength>8_000_000||new TextDecoder().decode(buffer.slice(0,4))!=='RIVE')throw new Error('Invalid animation');if(cancelled||disposed)return;buffers.set(path,buffer)}
   const api=await runtime();if(cancelled||disposed)return;
   const rive=new api.Rive({canvas:canvas.current,buffer,autoplay:!document.hidden&&!reduced,autoBind:true,...(typeof asset!.stateMachine==='string'&&asset!.stateMachine?{stateMachines:asset!.stateMachine,stateMachine:asset!.stateMachine}:{}),...(typeof asset!.animation==='string'&&asset!.animation?{animations:asset!.animation}:{}),...(typeof asset!.artboard==='string'&&asset!.artboard?{artboard:asset!.artboard}:{}),onLoad:()=>{queueMicrotask(()=>{if(cancelled||disposed)return;clearTimeout(timer);try{const current=instance.current;if(!current)return;current.volume=0;current.resizeDrawingSurfaceToCanvas(Math.min(window.devicePixelRatio||1,1.5));if(reduced){current.pause();current.drawFrame?.()}setStatus('ready')}catch{fail()}})},onLoadError:()=>queueMicrotask(fail)});
   if(cancelled||disposed){try{rive.cleanup()}catch{}return}instance.current=rive;
   if(typeof ResizeObserver!=='undefined'){resize=new ResizeObserver(()=>{try{instance.current?.resizeDrawingSurfaceToCanvas(Math.min(window.devicePixelRatio||1,1.5))}catch{fail()}});resize.observe(canvas.current!)}
  })().catch(fail);
  const visibility=()=>{try{if(document.hidden||reduced)instance.current?.pause();else instance.current?.play()}catch{fail()}};document.addEventListener('visibilitychange',visibility);
  return()=>{cancelled=true;abort.abort();document.removeEventListener('visibilitychange',visibility);cleanup();setStatus('static')};
 },[ready,reduced,visible,active,assetId,asset?.localPath,asset?.stateMachine,asset?.animation,asset?.artboard,attempt]);
 return <span ref={wrapper} className={`premium-rive ${className}`} style={{width:size,height:size}} role="img" aria-label={`${asset?.name||tr('Profil bezagi')}${status==='ready'?'':` · ${tr('Statik ko‘rinish')}`}`} data-asset-id={assetId} data-status={status}>
  <span className="premium-rive-static premium-rive-pending" aria-hidden="true" style={{visibility:status==='ready'?'hidden':'visible'}}>{status==='loading'?<LoaderCircle size={24}/>:<FileClock size={24}/>}<small>{status==='loading'?tr('Yuklanmoqda…'):status==='error'?tr('Animatsiya yuklanmadi. Qayta urinib ko‘r.'):ready?asset?.name:tr('Animatsiya fayli kutilmoqda')}</small></span>
  {status==='error'&&<button type="button" className="premium-rive-retry" aria-label={tr('Qayta yuklash')} onClick={event=>{event.stopPropagation();setAttempt(value=>value+1)}}><RefreshCw size={15}/></button>}
  {ready&&<canvas ref={canvas} width={Math.round(size*1.5)} height={Math.round(size*1.5)} style={{width:size,height:size,position:'absolute',inset:0,opacity:status==='ready'?1:0}} aria-hidden="true"/>}
 </span>;
}

export default PremiumRive;
