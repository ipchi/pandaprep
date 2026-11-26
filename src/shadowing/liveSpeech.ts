import {analyzePronunciation} from './core.mjs';
import type {Cue,PlayerSnapshot} from './core.mjs';
export type SpeechCue=Cue&{source?:string;timing?:string;interim?:boolean};
type RecognitionResult={isFinal:boolean;[index:number]:{transcript:string;confidence?:number}};
type Recognition={lang:string;continuous:boolean;interimResults:boolean;maxAlternatives:number;onresult:((event:{resultIndex:number;results:ArrayLike<RecognitionResult>})=>void)|null;onerror:((event:{error:string})=>void)|null;onend:(()=>void)|null;onspeechstart:(()=>void)|null;start:(track:MediaStreamTrack)=>void;abort:()=>void;stop:()=>void};
type SpeechConstructor=new()=>Recognition;
type SpeechWindow=Window&{SpeechRecognition?:SpeechConstructor;webkitSpeechRecognition?:SpeechConstructor};
export function browserSpeechConstructor():SpeechConstructor|null{
 const w=window as SpeechWindow;
 // Unprefixed Chrome 139+/Firefox 160+ support audioTrack. Do not fall back to a
 // legacy microphone-only implementation that might ignore the supplied track.
 if(w.SpeechRecognition)return w.SpeechRecognition;
 const desktopChrome=navigator.userAgent.match(/(?:Chrome|Chromium)\/(\d+)/);
 return desktopChrome&&Number(desktopChrome[1])>=135&&!/Android|Mobile/.test(navigator.userAgent)?w.webkitSpeechRecognition||null:null;
}
export function speechCue(text:string,id:string,start:number,end:number,source='browser-live-stt',interim=false):SpeechCue{
 return {id,text,annotationMode:'automatic',originalText:text,start,end:Math.max(start+.05,end),annotations:analyzePronunciation(text,id).annotations,source,timing:'speech-estimated',interim};
}
export function mergeSpeechCues(previous:Cue[],incoming:Cue[]):Cue[]{
 const byId=new Map(previous.map(c=>[c.id,c]));
 for(const cue of incoming){
  const match=previous.find(old=>old.start!==null&&cue.start!==null&&Math.abs(old.start-cue.start)<.25&&old.text.toLowerCase()===cue.text.toLowerCase());
  if(match&&!cue.id.startsWith('live-'))continue;
  byId.set(cue.id,cue);
 }
 return [...byId.values()].sort((a,b)=>(a.start??Infinity)-(b.start??Infinity));
}
export class LiveSpeechSession{
 private recognition:Recognition|null=null;private timer:ReturnType<typeof setTimeout>|null=null;private stopped=false;private id=crypto.randomUUID();private run=0;private speechStart:number|null=null;private finals=new Set<number>();private lastTime=0;
 constructor(private track:MediaStreamTrack,private snapshot:()=>PlayerSnapshot,private callbacks:{onCaption:(cue:SpeechCue|null)=>void;onFinal:(cue:SpeechCue)=>void;onStatus:(value:string)=>void;onError:(message:string)=>void},private Ctor:SpeechConstructor){
  if(track.kind!=='audio'||track.readyState!=='live')throw Error('Video ovozi mavjud emas. Tab audiosini ulashni tekshiring.');
 }
 start(){this.stopped=false;this.begin()}
 private begin(){
  if(this.stopped||this.track.readyState!=='live')return;
  const rec=new this.Ctor(),run=++this.run;this.recognition=rec;this.finals.clear();this.speechStart=null;
  rec.lang='en-US';rec.continuous=true;rec.interimResults=true;rec.maxAlternatives=1;
  rec.onspeechstart=()=>{if(!this.stopped&&run===this.run)this.speechStart=this.snapshot().time};
  rec.onresult=event=>{
   if(this.stopped||run!==this.run)return;
   const snap=this.snapshot();if(!snap.playing||snap.seeking||snap.buffering)return;
   if(snap.time<this.lastTime-.5)this.speechStart=null;this.lastTime=snap.time;
   for(let index=event.resultIndex;index<event.results.length;index++){
    const result=event.results[index],text=result[0]?.transcript?.trim();if(!text||this.finals.has(index))continue;
    const start=Math.max(0,this.speechStart??snap.time-.6),cue=speechCue(text,`live-${this.id}-${run}-${index}`,start,Math.max(start+.05,snap.time),'browser-live-stt',!result.isFinal);
    this.callbacks.onCaption(cue);this.callbacks.onStatus(result.isFinal?'Jonli STT · gap tanildi':'Jonli STT · tinglanmoqda…');
    if(result.isFinal){this.finals.add(index);this.callbacks.onFinal(cue);this.speechStart=null;}
   }
  };
  rec.onerror=event=>{
   if(this.stopped||run!==this.run||['aborted','no-speech'].includes(event.error))return;
   this.stop();this.callbacks.onError(event.error==='network'?'Brauzerning STT xizmatiga ulanib bo‘lmadi. Internetni tekshiring.':event.error==='not-allowed'||event.error==='service-not-allowed'?'Brauzer nutqni tanishga ruxsat bermadi. Chrome/Edge ruxsatlarini tekshiring.':'Video ovozini tanib bo‘lmadi. Jonli STT’ni qayta yoqing.');
  };
  rec.onend=()=>{if(!this.stopped&&run===this.run)this.timer=setTimeout(()=>this.begin(),300)};
  try{rec.start(this.track);this.callbacks.onStatus('Jonli STT · video ovozi ulandi')}catch(error){this.stop();throw error}
 }
 clearForSeek(){this.speechStart=null;this.callbacks.onCaption(null);if(!this.stopped){this.run++;const rec=this.recognition;if(rec){rec.onend=null;rec.onresult=null;rec.abort()}if(this.timer)clearTimeout(this.timer);this.timer=setTimeout(()=>this.begin(),150)}}
 stop(){this.stopped=true;this.run++;if(this.timer)clearTimeout(this.timer);const rec=this.recognition;this.recognition=null;if(rec){rec.onresult=null;rec.onend=null;rec.onerror=null;rec.onspeechstart=null;try{rec.abort()}catch{}}this.callbacks.onCaption(null)}
}
