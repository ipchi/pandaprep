import {useLayoutEffect,useRef} from 'react';
import type {MouseEvent} from 'react';

/** Animate committed bottom-bar navigation without delaying the router or remounting pages. */
export function useMobilePageTransition(route:string,mobile:boolean){
 const contentRef=useRef<HTMLElement>(null);
 const pending=useRef<{route:string;direction:number}|null>(null);
 const running=useRef<Animation|null>(null);
 const reducedMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;

 function prepareTransition(event:MouseEvent<HTMLElement>){
  pending.current=null;
  if(!mobile||reducedMotion()||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
  const link=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('a[href^="#"]'):null;
  if(!link||!event.currentTarget.contains(link)||link.target==='_blank')return;
  const destination=link.hash.slice(1);
  if(!destination||destination===route)return;
  // Use CSS order so the direction follows the visible tab order, including grading mode.
  const links=Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>('a')).filter(item=>getComputedStyle(item).display!=='none');
  links.sort((a,b)=>(Number(getComputedStyle(a).order)||0)-(Number(getComputedStyle(b).order)||0));
  const active=links.find(item=>item.getAttribute('aria-current')==='page');
  pending.current={route:destination,direction:active&&links.indexOf(link)<links.indexOf(active)?-1:1};
 }

 useLayoutEffect(()=>{
  const request=pending.current;
  pending.current=null;
  running.current?.cancel();running.current=null;
  const content=contentRef.current;
  if(!request||request.route!==route||!mobile||reducedMotion()||typeof content?.animate!=='function')return;
  const animation=content.animate([
   // The small scale keeps the translated edge inside the viewport at every width.
   {opacity:0,transform:`translateX(${request.direction*1.5}%) scale(.97)`},
   {opacity:1,transform:'translateX(0) scale(1)'}
  ],{duration:220,easing:'cubic-bezier(.22,.8,.25,1)',fill:'none'});
  running.current=animation;
  return()=>{animation.cancel();if(running.current===animation)running.current=null};
 },[route,mobile]);

 return {contentRef,prepareTransition};
}
