import {createContext,useContext,useEffect,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {api,getToken} from './store';
import {clearPrivateBookQuestions,loadPrivateBookQuestions} from './data';
import type {Question} from './data';
import {setContentGrant} from './content-assets';
import {bookQuizSeeds} from './book-quiz-seeds.mjs';
import './ContentProtection.css';

type Session={grant:string;expiresAt:number;watermark:{user:string;session:string;issuedAt:string}};
const editable=(target:EventTarget|null)=>target instanceof Element&&!!target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]');
const ProtectedContext=createContext(false);
let activeBoundaries=0;
export const useProtectedContent=()=>useContext(ProtectedContext);
export default function ContentProtection({active,children,scope='books'}:{active:boolean;children:ReactNode;scope?:'books'|'reports'}){
 const root=useRef<HTMLDivElement>(null),[session,setSession]=useState<Session|null>(null),[error,setError]=useState(''),[retry,setRetry]=useState(0),token=getToken();
 useEffect(()=>{
  const clearBooks=()=>{if(scope==='books'){setContentGrant('');clearPrivateBookQuestions()}};
  if(!active){setSession(null);clearBooks();return}
  let cancelled=false,timer=0;setSession(null);setError('');
  async function refresh(){try{
   const next=await api<Session>('content/session'+(scope==='reports'?'?scope=reports':'')),catalog=scope==='books'?await api<{questions:Question[];seeds?:typeof bookQuizSeeds}>('content/catalog'):null;
   if(cancelled||token!==getToken())return;
   if(catalog){Object.assign(bookQuizSeeds,catalog.seeds||{});loadPrivateBookQuestions(catalog.questions);setContentGrant(next.grant)}setSession(next);setError('');
   timer=window.setTimeout(()=>void refresh(),Math.max(1000,next.expiresAt-Date.parse(next.watermark.issuedAt)-45000));
  }catch(e){if(!cancelled){clearBooks();setSession(null);setError((e as Error).message)}}}
  void refresh();
  const clear=()=>{clearBooks();setSession(null)};
  const visibility=()=>{if(document.visibilityState==='visible'){window.clearTimeout(timer);void refresh()}};
  window.addEventListener('pandaprep-session-expired',clear);window.addEventListener('pagehide',clear);window.addEventListener('pageshow',visibility);document.addEventListener('visibilitychange',visibility);
  return()=>{cancelled=true;window.clearTimeout(timer);clearBooks();window.removeEventListener('pandaprep-session-expired',clear);window.removeEventListener('pagehide',clear);window.removeEventListener('pageshow',visibility);document.removeEventListener('visibilitychange',visibility)};
 },[active,token,retry,scope]);
 useEffect(()=>{
  if(!active)return;activeBoundaries++;document.documentElement.classList.add('pp-protected-page');
  const within=(event:Event)=>{const node=window.getSelection()?.anchorNode;return !!root.current&&((event.target instanceof Node&&root.current.contains(event.target))||!!node&&root.current.contains(node))};
  const prevent=(event:Event)=>{if(within(event)&&!editable(event.target))event.preventDefault()};
  const shortcuts=(event:KeyboardEvent)=>{if((event.ctrlKey||event.metaKey)&&!event.altKey){const key=event.key.toLowerCase();if(key==='s'||key==='p'||(['c','x'].includes(key)&&within(event)&&!editable(event.target)))event.preventDefault()}};
  const events=['copy','cut','dragstart','contextmenu'];for(const event of events)document.addEventListener(event,prevent,true);document.addEventListener('keydown',shortcuts,true);
  return()=>{activeBoundaries--;if(!activeBoundaries)document.documentElement.classList.remove('pp-protected-page');for(const event of events)document.removeEventListener(event,prevent,true);document.removeEventListener('keydown',shortcuts,true)};
 },[active]);
 if(!active)return <>{children}</>;
 return <div ref={root} className="content-protection" data-content-protected="true"><ProtectedContext.Provider value={true}>{session?children:<div className="page content-access-state" role="status"><p>{error||'Himoyalangan kontent yuklanmoqda…'}</p>{error&&<><a href="#login">Akkauntga kirish</a><button onClick={()=>setRetry(v=>v+1)}>Qayta urinish</button></>}</div>}</ProtectedContext.Provider>{session&&createPortal(<div className="content-watermark" aria-hidden="true" data-testid="content-watermark">{Array.from({length:36},(_,i)=><span key={i}>PandaPrep · {session.watermark.user}<br/>{session.watermark.session} · {session.watermark.issuedAt.slice(0,16)} UTC</span>)}</div>,root.current?.closest('dialog')||document.body)}</div>;
}
