import {t as tr} from './i18n';
import {isSatExam} from './sat-exam.mjs';
import {createContext,useContext,useEffect,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import type {Profile} from './data';
import {loadPrivateBookQuestions} from './data';
import {usePreferences} from './preferences';
import {createIdentity} from './identity.mjs';
import {music} from './music-instance';
import {t} from './i18n';
import {offlineApi} from './offline';
let localMode=false;
export const isLocalMode=()=>localMode;
let sessionToken='';
let profileIdentity='';
export function getToken(){if(sessionToken)return sessionToken;try{const signed=localStorage.getItem('pandaprep-session');if(signed&&/^pp_[a-f0-9]{64}$/.test(signed))return sessionToken=signed;const saved=localStorage.getItem('pandaprep-key');sessionToken=saved&&/^[a-f0-9-]{36}$/.test(saved)?saved:createIdentity();localStorage.setItem('pandaprep-key',sessionToken)}catch{sessionToken=createIdentity()}return sessionToken}
export function getProfileId(){return profileIdentity||getToken()}
function switchIdentity(token?:string,profileId=''){sessionToken=token||createIdentity();profileIdentity=profileId;localMode=false;try{localStorage.removeItem('pandaprep-key');localStorage.removeItem('pandaprep-session');localStorage.setItem(token?'pandaprep-session':'pandaprep-key',sessionToken)}catch{}return sessionToken}
export function acceptAuthSession(data:{token:string;profileId:string;profile?:Profile;account?:unknown}){
 if(!/^pp_[a-f0-9]{64}$/.test(data.token)||!/^[a-f0-9-]{36}$/.test(data.profileId))throw new Error('Kirish tasdig‘i yaroqsiz.');
 const sameLearner=getProfileId()===data.profileId;
 switchIdentity(data.token,data.profileId);
 window.dispatchEvent(new CustomEvent('pandaprep-auth-accepted',{detail:{...data,sameLearner}}));
}
export async function api<T>(path:string,body?:unknown):Promise<T>{
 const token=getToken(),auth=path.startsWith('auth/'),protectedService=path.startsWith('content/')||path.startsWith('destination-party')||path.startsWith('mystery-rooms')||auth||path==='classes'||path.startsWith('classes/')||path.startsWith('experience')||path.startsWith('hippo/')||path.startsWith('interactive')||path.startsWith('duel')||path.startsWith('groups')||path.startsWith('sat-mastery')||path.startsWith('english-studio/')||path==='presence'||path.startsWith('book/')||path.startsWith('panda-ai'),signed=token.startsWith('pp_');
 const useOffline=async()=>{if(signed)throw new Error('Serverga ulanib bo‘lmadi. Akkauntingiz va darajangiz saqlangan; internetni tekshirib qayta urining.');if(path.startsWith('interactive'))throw new Error('Interaktiv mashqlar uchun serverga ulanish kerak. Internetni tekshirib qayta urining.');if(protectedService)throw new Error(path.startsWith('hippo/')?'I HATE HIPPO uchun o‘yin serveriga ulaning. Internetni tekshirib qayta urining.':auth?'Kirish serveriga ulanib bo‘lmadi.':'Serverga ulanish kerak. Internetni tekshirib qayta urining.');if(path.split('?')[0]==='rankings')throw new Error('Umumiy reyting uchun serverga ulanish kerak. Internetni tekshirib, qayta urinib ko‘ring.');localMode=true;return offlineApi<T>(path,token,body)};
 let res:Response;
 try{res=await fetch('/api/'+path,{method:body===undefined?'GET':'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},...(body===undefined?{}:{body:JSON.stringify(body)})})}
 catch{return useOffline()}
 if(!res.headers.get('content-type')?.includes('application/json')||(!res.ok&&(res.status===404||res.status>=500)))return useOffline();
 const data=await res.json();
 if(token!==getToken())throw new Error('Profil o‘zgardi. Qayta urinib ko‘ring.');
 if(!res.ok){if(res.status===401&&signed&&!path.startsWith('auth/password/'))window.dispatchEvent(new Event('pandaprep-session-expired'));throw new Error(data.error||'So‘rov bajarilmadi.')}
 if(path==='run/answer'&&data.feedback?.book)loadPrivateBookQuestions([data.feedback]);
 localMode=false;return data;
}
export function navigate(route:string){window.location.hash=route;window.scrollTo({top:0,behavior:'instant'})}
export function useRoute(){const [route,setRoute]=useState(()=>location.hash.slice(1)||'home');useEffect(()=>{let current=location.hash.slice(1)||'home';const h=()=>{const next=location.hash.slice(1)||'home';if(next===current)return;const event=new Event('pandaprep-before-route-change',{cancelable:true});if(!window.dispatchEvent(event)){history.replaceState(null,'','#'+current);return}current=next;setRoute(next);window.scrollTo({top:0,behavior:'instant'})};window.addEventListener('hashchange',h);return()=>window.removeEventListener('hashchange',h)},[]);return route}
const Context=createContext<{profile:Profile|null;setProfile:(p:Profile)=>void;authReady:boolean;refresh:()=>Promise<void>;busy:boolean;error:string;toast:(s:string)=>void;perform:<T>(fn:()=>Promise<T>)=>Promise<T|null>;start:(config:Record<string,unknown>)=>Promise<void>}|null>(null);
export function Provider({children}:{children:ReactNode}){const {setPreferences}=usePreferences();const [profile,setProfile]=useState<Profile|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[authReady,setAuthReady]=useState(false),[identityVersion,setIdentityVersion]=useState(0);
  async function refresh(){const token=getToken();try{if(token.startsWith('pp_')){const data=await api<{profileId:string}>('auth/session');if(token!==getToken())return;profileIdentity=data.profileId}else{profileIdentity=token}const p=await api<Profile>('profile');if(token!==getToken())return;setProfile(p);setPreferences({learningLanguage:'sat',...p.preferences});setError('')}catch(e){if(token===getToken())setError((e as Error).message)}finally{setAuthReady(true)}}
  const presenceClient=useRef(createIdentity());
  useEffect(()=>{
    if(!authReady||!profile)return;
    const token=getToken(),clientId=presenceClient.current;
    const heartbeat=()=>{if(token===getToken())void api('presence',{clientId,active:document.visibilityState!=='hidden'}).catch(()=>{})};
    const leave=()=>{if(token!==getToken())return;void fetch('/api/presence',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({clientId,active:false})}).catch(()=>{})};
    heartbeat();const timer=setInterval(heartbeat,25000);
    document.addEventListener('visibilitychange',heartbeat);window.addEventListener('pagehide',leave);
    return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',heartbeat);window.removeEventListener('pagehide',leave);leave()};
  },[authReady,identityVersion,!!profile]);
  useEffect(()=>{const retry=()=>void refresh();window.addEventListener('online',retry);return()=>window.removeEventListener('online',retry)},[]);
  useEffect(()=>{const expired=()=>{switchIdentity();setProfile(null);setIdentityVersion(v=>v+1);setMessage('Mehmon profili ochildi.');navigate('home');void refresh()};const changed=(event:StorageEvent)=>{if(event.key!==null&&event.key!=='pandaprep-session'&&event.key!=='pandaprep-key')return;const previous=sessionToken;sessionToken='';if(previous===getToken())return;profileIdentity='';localMode=false;setProfile(null);setAuthReady(false);setIdentityVersion(v=>v+1);navigate('home');void refresh()};window.addEventListener('pandaprep-session-expired',expired);window.addEventListener('storage',changed);void refresh();return()=>{window.removeEventListener('pandaprep-session-expired',expired);window.removeEventListener('storage',changed)}},[]);useEffect(()=>{if(message){const t=setTimeout(()=>setMessage(''),4000);return()=>clearTimeout(t)}},[message]);
  async function perform<T>(fn:()=>Promise<T>):Promise<T|null>{setBusy(true);try{return await fn()}catch(e){setMessage((e as Error).message);return null}finally{setBusy(false)}}
  useEffect(()=>{const accepted=(event:Event)=>{const data=(event as CustomEvent<{profile?:Profile;sameLearner:boolean}>).detail;if(!data.sameLearner){setIdentityVersion(v=>v+1);navigate('profile')}if(data.profile){setProfile(data.profile);setPreferences({learningLanguage:'sat',...data.profile.preferences});setAuthReady(true);setError('')}else void refresh()};window.addEventListener('pandaprep-auth-accepted',accepted);return()=>window.removeEventListener('pandaprep-auth-accepted',accepted)},[]);
  async function start(config:Record<string,unknown>){
    const active=!!profile?.run&&!profile.run.complete;
    if(active&&(profile!.run!.modules.length||isSatExam(config.mode)||config.mode==='sprint')){setMessage('Boshlangan mashqingizni davom ettiring.');navigate('game');return}
    if(!isSatExam(config.mode))music.prepareGesture();
    await perform(async()=>{setProfile(await api<Profile>('run/start',{...config,...(active?{restart:true}:{})}));navigate('game')})
  }
  return <Context.Provider value={{profile,setProfile,authReady,refresh,busy,error,toast:setMessage,perform,start}}><IdentitySurface key={identityVersion}>{children}</IdentitySurface>{message&&<div className="toast" role="status">{t(message)}<button aria-label={tr("Bildirishnomani yopish")} onClick={()=>setMessage('')}>×</button></div>}</Context.Provider>
}
function IdentitySurface({children}:{children:ReactNode}){return <>{children}</>}
export function useStore(){const c=useContext(Context);if(!c)throw new Error('Provider required');return c}
export function useNow(){const [now,setNow]=useState(Date.now());useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),500);return()=>clearInterval(t)},[]);return now}
export const timeLeft=(deadline:number|null,now:number)=>Math.max(0,Math.ceil(((deadline||now)-now)/1000));
export const clock=(seconds:number)=>`${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`;
