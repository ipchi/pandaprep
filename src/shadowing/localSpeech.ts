import type {PlayerSnapshot} from './core.mjs';
import {speechCue} from './liveSpeech';
import type {SpeechCue} from './liveSpeech';

type Chunk={text:string;timestamp:[number|null,number|null]};
type Result={text:string;chunks:Chunk[]};
type Packet={audio:Float32Array;sampleRate:number;final?:boolean};
type Pending={audio:Float32Array;start:number;end:number;epoch:number};
type Callbacks={onCaption:(cue:SpeechCue|null)=>void;onFinal:(cue:SpeechCue)=>void;onStatus:(message:string)=>void;onError:(message:string)=>void;onFlow?:(paused:boolean)=>void};

export function resampleAudio(audio:Float32Array,from:number,to=16000):Float32Array{
 if(!Number.isFinite(from)||from<8000||!audio.length)return new Float32Array();
 if(from===to)return audio;
 const result=new Float32Array(Math.round(audio.length*to/from)),ratio=from/to;
 for(let i=0;i<result.length;i++){const at=i*ratio,index=Math.floor(at),weight=at-index;result[i]=audio[Math.min(index,audio.length-1)]*(1-weight)+audio[Math.min(index+1,audio.length-1)]*weight}
 return result;
}
export function localResultCues(result:Result,segment:{start:number;end:number},id:string):SpeechCue[]{
 const duration=segment.end-segment.start;if(duration<=0)return [];
 const chunks=Array.isArray(result.chunks)&&result.chunks.length?result.chunks:[{text:result.text,timestamp:[0,null]} as Chunk];
 return chunks.flatMap((chunk,index)=>{
  const text=String(chunk.text||'').trim();if(!text||/^\[(?:blank_audio|silence|music)\]$/i.test(text))return [];
  const start=Number.isFinite(chunk.timestamp?.[0])?Math.max(0,Number(chunk.timestamp[0])):0;
  // The caller supplies the audio-to-video ratio. These are segment timestamps,
  // never fabricated word alignment or a pronunciation/accent score.
  const end=Number.isFinite(chunk.timestamp?.[1])?Number(chunk.timestamp[1]):duration;
  if(start>=duration)return [];
  return [{...speechCue(text,`${id}-${index}`,segment.start+start,segment.start+Math.min(duration,Math.max(start+.05,end)),'local-whisper-stt'),timing:'segment-estimated'}];
 });
}

export class LocalSpeechSession{
 private worker:Worker|null=null;private context:AudioContext|null=null;private source:MediaStreamAudioSourceNode|null=null;private node:AudioWorkletNode|null=null;
 private stopped=false;private finishing=false;private epoch=0;private sequence=0;private id=crypto.randomUUID();private parts:Float32Array[]=[];private samples=0;private startTime=0;private endTime=0;private queue:Pending[]=[];private working=false;private flow=false;private captionTimer:ReturnType<typeof setTimeout>|null=null;
 private pending=new Map<number,{resolve:(result:Result)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
 constructor(private stream:MediaStream,private snapshot:()=>PlayerSnapshot,private callbacks:Callbacks){}
 async start(){
  if(this.stopped)return false;
  try{
   if(!this.stream.getAudioTracks().some(track=>track.readyState==='live'))throw Error('Video ovozi mavjud emas. “Share tab audio”ni yoqing.');
   this.worker=new Worker('/studio/whisper-worker.js',{type:'module'});
   this.worker.onmessage=event=>{
    if(this.stopped)return;const data=event.data;
    if(data.type==='progress'){
     const p=data.progress,percent=Number.isFinite(p?.progress)?` ${Math.round(p.progress)}%`:'';
     this.callbacks.onStatus(`Whisper modeli yuklanmoqda${percent} · birinchi ochishda internet kerak`);return;
    }
    const entry=this.pending.get(data.id);if(!entry)return;clearTimeout(entry.timer);this.pending.delete(data.id);
    if(data.type==='error')entry.reject(Error(data.message));else entry.resolve(data);
   };
   this.worker.onerror=()=>{const error=Error('Whisper kutubxonasi yuklanmadi. Internetni va brauzer ruxsatlarini tekshirib qayta yoqing.');for(const task of this.pending.values()){clearTimeout(task.timer);task.reject(error)}this.pending.clear()};
   this.callbacks.onStatus('Whisper STT tayyorlanmoqda · model birinchi marta yuklanadi…');
   await this.request('init');if(this.stopped)return false;
   this.context=new AudioContext();
   await this.context.audioWorklet.addModule('/studio/pcm-worklet.js');if(this.stopped)return false;
   this.source=this.context.createMediaStreamSource(this.stream);
   this.node=new AudioWorkletNode(this.context,'panda-video-pcm');this.node.port.onmessage=event=>this.accept(event.data);
   this.source.connect(this.node);this.node.connect(this.context.destination);await this.context.resume();
   this.callbacks.onStatus('Whisper jonli STT · ovoz qurilmangizda tahlil qilinadi');
   return true;
  }catch(error){if(!this.stopped){this.stop();this.callbacks.onError((error as Error).message||'Whisper STT ishga tushmadi.')}return false}
 }
 private request(type:string,audio?:Float32Array):Promise<Result>{
  const id=++this.sequence;
  return new Promise((resolve,reject)=>{
   if(this.stopped||!this.worker){reject(Error('STT to‘xtatildi.'));return}
   const timer=setTimeout(()=>{this.pending.delete(id);reject(Error(type==='init'?'Whisper modelini yuklash uzoq davom etdi. Internetni tekshirib qayta yoqing.':'Qurilma ovozni vaqtida tahlil qila olmadi. Qisqaroq bo‘lak yoki tezkor brauzer STT rejimini sinang.'))},type==='init'?300000:90000);
   this.pending.set(id,{resolve,reject,timer});this.worker.postMessage({type,id,...audio?{audio}:{}},audio?[audio.buffer as ArrayBuffer]:[]);
  });
 }
 private accept(packet:Packet){
  if(this.stopped||!packet?.audio?.length)return;
  const snap=this.snapshot();
  if((!snap.playing||snap.buffering||snap.seeking)&&!(packet.final&&this.finishing)){this.flush();return}
  const audio=resampleAudio(packet.audio,packet.sampleRate);if(!audio.length)return;
  if(!this.samples)this.startTime=Math.max(0,snap.time-audio.length/16000*snap.rate);
  this.parts.push(audio);this.samples+=audio.length;this.endTime=snap.time;
  if(this.samples>=16000*4)this.flush();
 }
 private flush(){
  if(!this.samples)return;
  const audio=new Float32Array(this.samples);let offset=0;for(const part of this.parts){audio.set(part,offset);offset+=part.length}
  const start=this.startTime,end=this.endTime;this.parts=[];this.samples=0;
  let power=0;for(const value of audio)power+=value*value;
  if(audio.length<4000||Math.sqrt(power/audio.length)<.003||end<=start)return;
  this.queue.push({audio,start,end,epoch:this.epoch});
  if(this.queue.length>=2&&!this.flow){this.flow=true;this.callbacks.onFlow?.(true);this.callbacks.onStatus('Ovoz tahlili yetib olishi uchun video qisqa pauzada…')}
  void this.drain();
 }
 private async drain(){
  if(this.working||this.stopped)return;this.working=true;
  try{
   while(this.queue.length&&!this.stopped){
    const segment=this.queue.shift()!,length=segment.audio.length/16000,ratio=(segment.end-segment.start)/length;
    const result=await this.request('transcribe',segment.audio);
    if(this.stopped||segment.epoch!==this.epoch)continue;
    const scaled:Result={text:result.text,chunks:result.chunks?.map(chunk=>({...chunk,timestamp:[chunk.timestamp?.[0]===null?null:Number(chunk.timestamp?.[0]||0)*ratio,chunk.timestamp?.[1]===null?null:Number(chunk.timestamp?.[1])*ratio]}))};
    const cues=localResultCues(scaled,segment,`whisper-${this.id}-${this.sequence}`);
    for(const cue of cues)this.callbacks.onFinal(cue);
    if(cues.length){this.callbacks.onCaption(cues.at(-1)!);if(this.captionTimer)clearTimeout(this.captionTimer);this.captionTimer=setTimeout(()=>this.callbacks.onCaption(null),4500)}
    this.callbacks.onStatus('Whisper STT · '+(cues.length?'subtitr yangilandi':'nutq aniqlanmadi')+' · segment vaqtlari taxminiy');
   }
  }catch(error){if(!this.stopped){this.stop();this.callbacks.onError((error as Error).message)}}
  finally{this.working=false;if(this.flow){this.flow=false;this.callbacks.onFlow?.(false)}}
 }
 clearForSeek(){this.epoch++;this.parts=[];this.samples=0;this.queue=[];if(this.captionTimer)clearTimeout(this.captionTimer);this.callbacks.onCaption(null)}
 async finish(){this.finishing=true;this.node?.port.postMessage?.({type:'flush'});await new Promise(resolve=>setTimeout(resolve,50));this.flush();while(this.working&&!this.stopped)await new Promise(resolve=>setTimeout(resolve,50));this.stop()}
 stop(){
  this.stopped=true;this.epoch++;this.parts=[];this.samples=0;this.queue=[];
  if(this.captionTimer)clearTimeout(this.captionTimer);
  for(const item of this.pending.values()){clearTimeout(item.timer);item.reject(Error('STT to‘xtatildi.'))}this.pending.clear();
  this.worker?.terminate();this.worker=null;this.node?.disconnect();if(this.node)this.node.port.onmessage=null;this.source?.disconnect();void this.context?.close().catch(()=>{});this.context=null;
  this.callbacks.onCaption(null);
 }
}
