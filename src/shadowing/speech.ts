import {useEffect,useRef,useState} from 'react';

// Browser speech is deliberately labeled as synthesized speech, never reference audio.
export function useEnglishSpeech(){
 const [voices,setVoices]=useState<SpeechSynthesisVoice[]>([]),[voice,setVoice]=useState(''),[speaking,setSpeaking]=useState(false),[iteration,setIteration]=useState(0),[error,setError]=useState('');
 const epoch=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|null>(null),utterance=useRef<SpeechSynthesisUtterance|null>(null);
 const available=typeof window!=='undefined'&&'speechSynthesis'in window&&'SpeechSynthesisUtterance'in window;
 function stop(){epoch.current++;if(timer.current)clearTimeout(timer.current);if(available)window.speechSynthesis.cancel();utterance.current=null;setSpeaking(false)}
 useEffect(()=>{if(!available)return;const update=()=>{const list=window.speechSynthesis.getVoices().filter(v=>/^en(?:-|_)/i.test(v.lang)).sort((a,b)=>Number(/^en-US/i.test(b.lang))-Number(/^en-US/i.test(a.lang)));setVoices(list)};update();window.speechSynthesis.addEventListener('voiceschanged',update);return()=>{epoch.current++;if(timer.current)clearTimeout(timer.current);window.speechSynthesis.removeEventListener('voiceschanged',update);window.speechSynthesis.cancel()}},[available]);
 function speak(text:string,{rate=1,repeats=1,gap=500,onDone,onEach}:{rate?:number;repeats?:number;gap?:number;onDone?:()=>void;onEach?:(seconds:number)=>void}={}){
  stop();setError('');if(!available){setError('Brauzerda TTS mavjud emas. Matn bilan mashq qilish davom etadi.');return}
  if(!text.trim()||!Number.isInteger(repeats)||repeats<1||repeats>1000||rate<.25||rate>2){setError('Matn, tezlik yoki takrorlar sonini tekshiring.');return}
  const token=epoch.current;let completed=0;setIteration(0);setSpeaking(true);try{window.speechSynthesis.resume()}catch{}
  const next=()=>{if(token!==epoch.current)return;const started=Date.now(),item=new window.SpeechSynthesisUtterance(text.slice(0,10000));utterance.current=item;item.lang='en-US';const selected=voices.find(v=>v.voiceURI===voice)||voices.find(v=>/^en-US$/i.test(v.lang))||voices[0];if(selected)item.voice=selected;item.rate=rate;
   item.onend=()=>{if(token!==epoch.current)return;completed++;setIteration(completed);onEach?.(Math.min(1800,(Date.now()-started)/1000));if(completed<repeats)timer.current=setTimeout(next,Math.max(0,gap));else{setSpeaking(false);onDone?.()}};
   item.onerror=event=>{if(token!==epoch.current||event.error==='canceled'||event.error==='interrupted')return;setSpeaking(false);setError('Ovoz o‘qilmadi. Boshqa English ovozini tanlang yoki qurilma TTS sozlamalarini tekshiring.')};window.speechSynthesis.speak(item);
  };next();
 }
 return {available,voices,voice,setVoice,speaking,iteration,error,speak,stop};
}
