import {getProfileId,getToken} from '../store';
import type {Annotation,Cue,LoopState,VideoSource} from './core.mjs';
export type SavedSession={originalText?:string;id:string;title:string;mode:'video'|'text';source:VideoSource|null;text:string;cues:Cue[];annotations:Annotation[];position:number;speed:number;offset:number;loop:LoopState;selected:string[];silent:boolean;colors:boolean;updatedAt?:number};
export type PracticeEvent={id:string;at?:number;seconds:number;repetitions:number;sentences:number;completed:boolean;rules:string[];kind?:string};
export type Library={sessions:SavedSession[];events:PracticeEvent[];vocabulary:Record<string,{attempts:number;correct:number;at:number}>};
const empty=():Library=>({sessions:[],events:[],vocabulary:{}});
const key=()=>`pandaprep:english-studio:v1:${getProfileId()}`;
function read():Library{try{return {...empty(),...JSON.parse(localStorage.getItem(key())||'{}')}}catch{return empty()}}
function write(value:Library){try{localStorage.setItem(key(),JSON.stringify(value))}catch{throw Error('Qurilmada joy yetarli emas. Eski saqlangan darslarni o‘chiring.')}}
export async function studioRequest<T=Library>(path:string,body?:unknown):Promise<{data:T;local:boolean}>{
 if(path==='save'&&body){const value=body as {session:SavedSession};body={...value,session:{...value.session,cues:value.session.cues.map(c=>c.annotationMode==='automatic'?{...c,annotations:[]}:c)}}}
 const token=getToken(),identity=getProfileId();let response:Response|undefined;
 try{response=await fetch('/api/english-studio/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},cache:'no-store',signal:AbortSignal.timeout(15000),...(body===undefined?{}:{body:JSON.stringify(body)})})}catch{}
 if(token!==getToken()||identity!==getProfileId())throw Error('Profil o‘zgardi. Qayta oching.');
 if(response?.ok&&response.headers.get('content-type')?.includes('application/json')){const data=await response.json();if(path==='library')try{write(data)}catch{}return {data,local:false}}
 if(response&&response.status<500&&response.status!==404){const d=await response.json().catch(()=>({}));throw Error(d.error||'Saqlash amalga oshmadi.')}
 const library=read();const payload=body as Record<string,any>|undefined;
 if(path==='library')return {data:library as T,local:true};
 if(path==='save'&&payload?.session){const session={...payload.session,updatedAt:Date.now()};library.sessions=[session,...library.sessions.filter(s=>s.id!==session.id)].slice(0,24);write(library);return {data:{session} as T,local:true}}
 if(path==='delete'){library.sessions=library.sessions.filter(s=>s.id!==payload?.id);write(library);return {data:{ok:true} as T,local:true}}
 if(path==='practice'&&payload){if(!library.events.some(e=>e.id===payload.id))library.events=[{...payload,at:Date.now()} as PracticeEvent,...library.events].slice(0,1000);write(library);return {data:{ok:true} as T,local:true}}
 if(path==='vocabulary'&&payload){const previous=library.vocabulary[payload.wordId]||{attempts:0,correct:0,at:0};library.vocabulary[payload.wordId]={attempts:previous.attempts+1,correct:previous.correct+Number(payload.correct),at:Date.now()};write(library);return {data:{ok:true} as T,local:true}}
 throw Error('Bu xizmat uchun serverga ulanish kerak.');
}
export function downloadText(name:string,text:string,type='text/plain;charset=utf-8'){const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export function learningStats(events:PracticeEvent[]){
 const days=new Set(events.filter(e=>e.seconds>0||e.repetitions>0).map(e=>new Date(e.at||0).toLocaleDateString('en-CA'))),daily=Array.from({length:7},(_,i)=>{const day=new Date();day.setDate(day.getDate()-6+i);const date=day.toLocaleDateString('en-CA');return {label:day.toLocaleDateString('uz',{weekday:'short'}),minutes:events.filter(e=>new Date(e.at||0).toLocaleDateString('en-CA')===date).reduce((s,e)=>s+e.seconds,0)/60}});
 let streak=0;const today=new Date();if(!days.has(today.toLocaleDateString('en-CA')))today.setDate(today.getDate()-1);while(days.has(today.toLocaleDateString('en-CA'))){streak++;today.setDate(today.getDate()-1)}
 return {minutes:events.reduce((s,e)=>s+e.seconds,0)/60,repetitions:events.reduce((s,e)=>s+e.repetitions,0),completed:events.filter(e=>e.completed).length,sentences:events.reduce((s,e)=>s+e.sentences,0),streak,daily};
}
