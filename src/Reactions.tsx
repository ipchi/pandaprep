import {t as tr} from './i18n';
import {memo,useEffect,useRef,useState} from 'react';
import {api,useStore} from './store';
import {createIdentity} from './identity.mjs';

export type ReactionEvent={id:string;name:string;kind:string;at:number};
type VisibleReaction=ReactionEvent&{left:number;delay:string;expiresAt:number;snapshot?:string};
const kinds=['reaction0','reaction1','reaction2','reaction3','reaction4','reaction5'];
const fallback=[['😄','Xursand'],['😍','Zo‘r'],['😮','Vau'],['😎','Ajoyib'],['🥳','Bayram'],['😢','Afsus']];
const source='https://public.rive.app/community/runtime-files/1714-4322-rives-animated-emojis.riv';
const collection='https://rive.app/marketplace/1714-4322-rives-animated-emojis/';
type Artboard={name:string;animations:{name:string}[];stateMachines:{name:string}[]};
type Instance={contents:{artboards:Artboard[]};cleanup:()=>void;resizeDrawingSurfaceToCanvas:(ratio?:number)=>void;play:(name?:string)=>void;pause:()=>void;drawFrame:()=>void;volume:number};
type SharedFile={init:()=>Promise<void>;cleanup:()=>void;getInstance:()=>unknown};
type Runtime={Rive:new(options:Record<string,unknown>)=>Instance;RiveFile:new(options:Record<string,unknown>)=>SharedFile};
type Pack={runtime:Runtime;file:SharedFile;artboards:Artboard[]};
const snapshots=new Map<number,string>();
let packPromise:Promise<Pack>|undefined;
const disposedRives=new WeakSet<Instance>();
function disposeRive(instance:Instance|null|undefined){if(!instance||disposedRives.has(instance))return;disposedRives.add(instance);try{instance.cleanup()}catch{/* A broken decorative asset must not unmount the game. */}}
function loadPack():Promise<Pack>{
 if(packPromise)return packPromise;
 packPromise=(async()=>{
  const runtime=await new Promise<Runtime>((resolve,reject)=>{
   const w=window as unknown as {rive?:Runtime};if(w.rive)return resolve(w.rive);
   const script=document.createElement('script');script.src='https://unpkg.com/@rive-app/canvas@2.20.0/rive.js';script.async=true;
   const timer=setTimeout(()=>{script.remove();reject(new Error('Rive unavailable'))},8000);
   script.onload=()=>{clearTimeout(timer);w.rive?resolve(w.rive):reject(new Error('Rive unavailable'))};script.onerror=()=>{clearTimeout(timer);reject(new Error('Rive unavailable'))};document.head.append(script);
  });
  const response=await fetch(source,{signal:AbortSignal.timeout(8000)});if(!response.ok)throw new Error('Emoji file unavailable');const buffer=await response.arrayBuffer();
  if(new TextDecoder().decode(buffer.slice(0,4))!=='RIVE')throw new Error('Invalid emoji file');
  const file=await new Promise<SharedFile>((resolve,reject)=>{const shared=new runtime.RiveFile({buffer,onLoad:()=>resolve(shared),onLoadError:reject});void shared.init().catch(reject)});
  // Rive 2.20 releases its file reference on cleanup. Retain one reference for
  // the module cache, so the metadata probe and route changes cannot delete it.
  if(!file.getInstance())throw new Error('Emoji file unavailable');
  try{
   const artboards=await new Promise<Artboard[]>((resolve,reject)=>{
    const probe=document.createElement('canvas');let instance:Instance|undefined,settled=false;
    const finish=(error?:Error,boards?:Artboard[])=>{if(settled)return;settled=true;clearTimeout(timer);disposeRive(instance);error?reject(error):resolve(boards!)};
    const timer=setTimeout(()=>finish(new Error('Rive load timed out')),8000);
    instance=new runtime.Rive({canvas:probe,riveFile:file,autoplay:false,onLoad:()=>{if(settled)return;try{const boards=instance!.contents.artboards.filter(a=>a.name!=='Emoji_package'&&(a.animations.length||a.stateMachines.length));finish(boards.length?undefined:new Error('No emoji artboards'),boards)}catch{finish(new Error('Emoji load failed'))}},onLoadError:()=>finish(new Error('Emoji load failed'))});
   });
   return {runtime,file,artboards};
  }catch(error){try{file.cleanup()}catch{}throw error}
 })();return packPromise;
}
const RiveEmoji=memo(function RiveEmoji({index,playing}:{index:number;playing:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),instance=useRef<Instance|null>(null),animation=useRef(''),playRef=useRef(playing);
 const [loaded,setLoaded]=useState(false),[label,setLabel]=useState(fallback[index][1]);playRef.current=playing;
 useEffect(()=>{let active=true,ready=false,owned:Instance|null=null,observer:ResizeObserver|undefined,timer:ReturnType<typeof setTimeout>|undefined;
  function fail(){clearTimeout(timer);observer?.disconnect();instance.current=null;if(ready){disposeRive(owned);owned=null}if(active)setLoaded(false)}
  void loadPack().then(({runtime,file,artboards})=>{if(!active||!canvas.current)return;
   const preferred=[/happy|smile|laugh|joy/i,/love|heart/i,/surprise|shock|wow/i,/cool|sunglass/i,/party|celebrat/i,/sad|cry/i][index];
   const artboard=artboards.find(a=>preferred.test(a.name))||artboards[index%artboards.length];setLabel(artboard.name);animation.current=artboard.stateMachines[0]?.name||artboard.animations[0]?.name||'';
   owned=new runtime.Rive({canvas:canvas.current,riveFile:file,artboard:artboard.name,autoplay:false,shouldDisableRiveListeners:true,...(artboard.stateMachines[0]?{stateMachines:animation.current}:{animations:animation.current}),onLoad:()=>{ready=true;if(!active){fail();return}const inst=owned;if(!inst)return;instance.current=inst;try{inst.volume=0;inst.resizeDrawingSurfaceToCanvas(Math.min(devicePixelRatio||1,2));inst.drawFrame();setLoaded(true);timer=setTimeout(()=>{if(!active)return;try{if(canvas.current)snapshots.set(index,canvas.current.toDataURL('image/png'));if(playRef.current&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)inst.play(animation.current)}catch{fail()}},80)}catch{fail()}},onLoadError:()=>{ready=true;fail()}});
   if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(()=>{if(!active||!ready||!instance.current)return;try{instance.current.resizeDrawingSurfaceToCanvas(Math.min(devicePixelRatio||1,2));instance.current.drawFrame()}catch{fail()}});observer.observe(canvas.current)}
  }).catch(fail);return()=>{active=false;fail()};
 },[index]);
 useEffect(()=>{if(!loaded||!instance.current)return;try{if(playing&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)instance.current.play(animation.current);else instance.current.pause()}catch{const broken=instance.current;instance.current=null;disposeRive(broken);setLoaded(false)}},[playing,loaded]);
 return <span className={`reaction-emoji ${loaded?'rive-loaded':''}`} title={label}><span aria-hidden="true">{fallback[index][0]}</span><canvas ref={canvas} aria-label={label} role="img"/></span>
});
const FloatingEmoji=memo(function FloatingEmoji({index,snapshot}:{index:number;snapshot?:string}){return <span className="reaction-emoji floating-emoji" role="img" aria-label={fallback[index][1]}>{snapshot?<img src={snapshot} alt="" draggable={false}/>:<span aria-hidden="true">{fallback[index][0]}</span>}</span>});
export function Reactions({code,events,onSent,serverOffset=0,endpoint}:{code:string;events:ReactionEvent[];serverOffset?:number;onSent:(events:ReactionEvent[])=>void;endpoint?:string}){
 const {toast,profile}=useStore(),[sending,setSending]=useState(false),[cooldown,setCooldown]=useState(0),[visible,setVisible]=useState<VisibleReaction[]>([]),[playing,setPlaying]=useState<number|null>(null);
 const seen=useRef(new Set<string>()),lane=useRef(0),sendLock=useRef(false),lastSent=useRef(0),pulse=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 function visual(e:ReactionEvent):VisibleReaction{const age=Math.max(0,Math.min(5000,Date.now()+serverOffset-e.at)),index=Math.max(0,kinds.indexOf(e.kind));return {...e,left:10+(lane.current++%6)*15,delay:-age/1000+'s',expiresAt:Date.now()+6000-age,snapshot:snapshots.get(index)}}
 useEffect(()=>{const incoming=events.filter(e=>!seen.current.has(e.id));for(const e of incoming)seen.current.add(e.id);if(incoming.length)setVisible(v=>[...v,...incoming.map(visual)].slice(-10));if(seen.current.size>300)seen.current=new Set(events.map(e=>e.id));},[events]);
 useEffect(()=>{if(!visible.length)return;const timer=setInterval(()=>setVisible(v=>{const next=v.filter(e=>Date.now()<e.expiresAt);return next.length===v.length?v:next}),250);return()=>clearInterval(timer)},[visible.length]);
 useEffect(()=>{if(!cooldown)return;const timer=setTimeout(()=>setCooldown(0),650);return()=>clearTimeout(timer)},[cooldown]);
 useEffect(()=>()=>clearTimeout(pulse.current),[]);
 async function react(kind:string){if(sendLock.current||Date.now()-lastSent.current<650)return;sendLock.current=true;lastSent.current=Date.now();setSending(true);setCooldown(Date.now());const eventId=createIdentity(),event={id:eventId,name:profile?.name||'Sen',kind,at:Date.now()+serverOffset};seen.current.add(eventId);setVisible(v=>[...v,visual(event)].slice(-10));setPlaying(kinds.indexOf(kind));clearTimeout(pulse.current);pulse.current=setTimeout(()=>setPlaying(null),650);
  try{const room=await api<{reactions:ReactionEvent[]}>(endpoint||'rooms/'+code+'/react',{kind,eventId});onSent(room.reactions)}catch(e){setVisible(v=>v.filter(e=>e.id!==eventId));seen.current.delete(eventId);toast((e as Error).message)}finally{sendLock.current=false;setSending(false)}}
 return <><div className="reaction-stage" aria-live="polite" aria-label={tr("Do‘stlarning reaksiyalari")}>{visible.map(e=><div className="reaction-bubble" key={e.id} style={{left:e.left+'%',animationDelay:e.delay}}><FloatingEmoji index={Math.max(0,kinds.indexOf(e.kind))} snapshot={e.snapshot}/><span>{e.name}</span></div>)}</div><section className="reaction-panel"><div className="reaction-caption"><strong>{tr("Reaksiyangni bildir!")}</strong><span>{tr("Butun xona ko‘radi")}</span></div><div className="reaction-buttons">{kinds.map((kind,i)=><button key={kind} aria-label={fallback[i][1]+' reaksiyasini yuborish'} title={fallback[i][1]} disabled={sending||!!cooldown} onPointerEnter={()=>setPlaying(i)} onPointerLeave={()=>setPlaying(null)} onFocus={()=>setPlaying(i)} onBlur={()=>setPlaying(null)} onClick={()=>void react(kind)}><RiveEmoji index={i} playing={playing===i}/></button>)}</div><small><a href={collection} target="_blank" rel="noreferrer">{tr("Animated emojis · JcToon / Rive ↗")}</a></small></section></>
}
