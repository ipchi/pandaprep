import {useEffect,useRef,useState} from 'react';
import type {Cue,PlayerAdapter,PlayerSnapshot,VideoSource} from './core.mjs';
import {browserSpeechConstructor,LiveSpeechSession} from './liveSpeech';
import type {SpeechCue} from './liveSpeech';
import {LocalSpeechSession} from './localSpeech';

export function useVideoTranscription(options:{source:VideoSource|null;player:()=>PlayerAdapter|null;snapshot:PlayerSnapshot;onCues:(cues:Cue[])=>void}){
 const current=useRef(options);current.current=options;
 const [automatic,setAutomatic]=useState(true),[engine,setEngine]=useState('local'),[live,setLive]=useState(false),[caption,setCaption]=useState<SpeechCue|null>(null),[status,setStatus]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const session=useRef<LiveSpeechSession|LocalSpeechSession|null>(null),streams=useRef<MediaStream[]>([]),generation=useRef(0),alive=useRef(true),autoCaptureTried=useRef(false),lastPosition=useRef({time:0,at:performance.now()}),permissionId=useRef(0),resumeAfterFlow=useRef(false);
 const finished=useRef(false),browserAvailable=!!browserSpeechConstructor(),localAvailable=typeof Worker!=='undefined'&&typeof AudioContext!=='undefined'&&typeof AudioWorkletNode!=='undefined';
 function stopLive(){generation.current++;resumeAfterFlow.current=false;session.current?.stop();session.current=null;for(const stream of streams.current)stream.getTracks().forEach(track=>track.stop());streams.current=[];if(alive.current){setLive(false);setCaption(null);setBusy(false)}}
 function stop(){permissionId.current++;stopLive();setAutomatic(false);setStatus('STT to‘xtatildi')}
 async function startLive(allowTabPrompt=true,preparedTab?:MediaStream){
  stopLive();finished.current=false;const epoch=generation.current,Ctor=browserSpeechConstructor();setError('');
  if(engine==='local'&&!localAvailable){preparedTab?.getTracks().forEach(t=>t.stop());setError('Whisper STT uchun WebAssembly va AudioWorklet qo‘llaydigan yangi brauzer kerak. Chrome/Edge’da oching.');return}
  if(engine==='browser'&&!Ctor){preparedTab?.getTracks().forEach(t=>t.stop());setError('Tezkor tab STT bu brauzerda mavjud emas. Whisper rejimini tanlang.');return}
  setBusy(true);setStatus('Video ovozi ulanmoqda…');
  try{
   let media:MediaStream|null=null;if(!preparedTab)try{media=await current.current.player()?.captureAudio?.()||null}catch{}
   if(media){const tracks=media.getAudioTracks().filter(t=>t.readyState==='live');if(!tracks.length)media.getTracks().forEach(t=>t.stop());media=tracks.length?new MediaStream(tracks):null}
   if(!media){
    if(!allowTabPrompt&&!preparedTab){setStatus('Jonli STT uchun tab ovozini bir marta ulang.');return}
    if(!preparedTab&&!navigator.mediaDevices?.getDisplayMedia)throw Error('Brauzer tab ovozini ulay olmaydi. Videoni fayl sifatida oching yoki kompyuterdagi Chrome/Edge’dan foydalaning.');
    const display=preparedTab||await navigator.mediaDevices.getDisplayMedia({video:true,audio:true,preferCurrentTab:true,systemAudio:'exclude',selfBrowserSurface:'include'} as DisplayMediaStreamOptions);
    if(epoch!==generation.current||!alive.current){display.getTracks().forEach(t=>t.stop());return}
    const audio=display.getAudioTracks()[0];if(!audio){display.getTracks().forEach(t=>t.stop());throw Error('“Share tab audio”ni belgilang va PandaPrep video tabini tanlang.')}
    streams.current.push(display);media=new MediaStream([audio.clone()]);display.getTracks().forEach(t=>t.addEventListener('ended',()=>{if(epoch===generation.current){stopLive();setStatus('Tab ovozini ulash tugatildi.')}},{once:true}));
   }
   if(epoch!==generation.current||!alive.current){media.getTracks().forEach(t=>t.stop());return}
   streams.current.push(media);
   const callbacks={
    onCaption:(cue:SpeechCue|null)=>{if(epoch===generation.current&&alive.current)setCaption(cue)},
    onFinal:(cue:SpeechCue)=>{if(epoch===generation.current&&alive.current)current.current.onCues([cue])},
    onStatus:(message:string)=>{if(epoch===generation.current&&alive.current)setStatus(message)},
    onError:(message:string)=>{if(epoch===generation.current&&alive.current){stopLive();setError(message)}},
    onFlow:(paused:boolean)=>{
     if(epoch!==generation.current||!alive.current)return;
     if(paused&&current.current.snapshot.playing){resumeAfterFlow.current=true;void current.current.player()?.pause()}
     else if(!paused&&resumeAfterFlow.current){resumeAfterFlow.current=false;void current.current.player()?.play()}
    },
   };
   if(engine==='local'){
    const local=new LocalSpeechSession(media,()=>current.current.snapshot,callbacks);session.current=local;
    // Hold playback during the first model download so the lesson is not lost.
    const wasPlaying=current.current.snapshot.playing;if(wasPlaying)await current.current.player()?.pause();
    if(epoch!==generation.current||!alive.current)return;
    const ready=await local.start();if(epoch!==generation.current||!alive.current||!ready)return;
    setLive(true);if(wasPlaying)await current.current.player()?.play();
   }else{
    const native=new LiveSpeechSession(media.getAudioTracks()[0],()=>current.current.snapshot,callbacks,Ctor!);session.current=native;native.start();setLive(true);
   }
  }catch(e){stopLive();if(alive.current)setError((e as Error).name==='NotAllowedError'?'Tab ovozini ulash bekor qilindi. “Jonli STT”ni bosib qayta tanlang.':(e as Error).message)}finally{if(alive.current&&epoch===generation.current)setBusy(false)}
 }
 async function requestLiveOnOpen(url:string){
  if(!navigator.mediaDevices?.getDisplayMedia)return;
  const requestId=++permissionId.current;setStatus('Shu video tabini tanlab “Share tab audio”ni yoqing.');
  try{const display=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true,preferCurrentTab:true,systemAudio:'exclude',selfBrowserSurface:'include'} as DisplayMediaStreamOptions);if(!alive.current||requestId!==permissionId.current||current.current.source?.url!==url){display.getTracks().forEach(t=>t.stop());return}await startLive(true,display)}catch(e){if(alive.current&&requestId===permissionId.current)setError((e as Error).name==='NotAllowedError'?'Tab ovozi ulanmadi. “Jonli STT’ni yoqish”ni bosib qayta tanlang.':(e as Error).message)}
 }
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;permissionId.current++;stopLive()}},[]);
 useEffect(()=>{stopLive();autoCaptureTried.current=false;setAutomatic(true);setError('');setStatus('');return()=>{stopLive()}},[options.source?.url]);
 useEffect(()=>{
  if(options.snapshot.ended&&live&&!finished.current){finished.current=true;const epoch=generation.current,active=session.current;setStatus('Oxirgi ovoz bo‘lagi yakunlanmoqda…');void (async()=>{if(active instanceof LocalSpeechSession)await active.finish();if(epoch===generation.current&&alive.current){stopLive();setStatus('Video tugadi. Yig‘ilgan transkript saqlashga tayyor.')}})()}
  if(automatic&&options.source?.provider==='html5'&&options.snapshot.playing&&(localAvailable||browserAvailable)&&!autoCaptureTried.current&&!live){autoCaptureTried.current=true;void startLive(false)}
  const previous=lastPosition.current,at=performance.now(),jump=options.snapshot.time-previous.time,expected=(at-previous.at)/1000*(options.snapshot.rate||1);lastPosition.current={time:options.snapshot.time,at};
  if(live&&(jump<-.5||jump>expected+2)){session.current?.clearForSeek();setCaption(null)}
 },[options.snapshot.time,options.snapshot.playing,options.source?.provider,live,browserAvailable,localAvailable,automatic]);
 return {automatic,setAutomatic,engine,setEngine,live,caption,status,error,busy,browserAvailable,localAvailable,startLive,requestLiveOnOpen,stop};
}
