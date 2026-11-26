import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react';

const preference=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
function subscribePreference(update:()=>void){const media=window.matchMedia?.('(prefers-reduced-motion: reduce)');media?.addEventListener('change',update);return()=>media?.removeEventListener('change',update)}
export const useReducedMotion=()=>useSyncExternalStore(subscribePreference,preference,()=>true);
const ledgerKey='pandaprep-presented-results-v1';
function wasPresented(key:string){try{return (JSON.parse(localStorage.getItem(ledgerKey)||'[]') as string[]).includes(key)}catch{return true}}
function remember(key:string){try{const previous=JSON.parse(localStorage.getItem(ledgerKey)||'[]') as string[];localStorage.setItem(ledgerKey,JSON.stringify([...previous.filter(k=>k!==key),key]));return true}catch{return false}}

// Marks a presentation at its start, so interrupted/reopened screens settle immediately.
// The scoring/reward transaction stays entirely on the server.
export function usePresentation(key:string,duration:number,active=true){
 const reduced=useReducedMotion(),initial=useRef(wasPresented(key));
 const [elapsed,setElapsed]=useState(initial.current||reduced?duration:0),[skipped,setSkipped]=useState(initial.current||reduced);
 const frame=useRef<number|null>(null),stopped=useRef(false);
 const skip=useCallback(()=>{stopped.current=true;if(frame.current!==null)cancelAnimationFrame(frame.current);remember(key);setSkipped(true);setElapsed(duration)},[key,duration]);
 useEffect(()=>{
  if(!active)return;
  if(initial.current||reduced||stopped.current){skip();return}
  // If persistence is unavailable, prefer static results to replaying celebrations on refresh.
  if(!remember(key)){skip();return}let started:number|null=null,cancelled=false;
  const tick=(now:number)=>{if(cancelled||stopped.current)return;started??=now;const next=Math.min(duration,now-started);setElapsed(next);if(next<duration)frame.current=requestAnimationFrame(tick)};
  frame.current=requestAnimationFrame(tick);
  return()=>{cancelled=true;if(frame.current!==null)cancelAnimationFrame(frame.current)};
 },[key,duration,reduced,active,skip]);
 return {elapsed,duration,done:elapsed>=duration,skipped,reduced,skip};
}
export type Presentation=ReturnType<typeof usePresentation>;
export const rankingDuration=(players:number)=>Math.max(4000,2600+players*750);
export const scoreProgress=(elapsed:number)=>Math.min(1,Math.max(0,(elapsed-700)/800));
