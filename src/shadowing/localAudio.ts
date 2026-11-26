import {resampleAudio} from './localSpeech';

/** Explicitly requested transcription of an authorized file/recording, on device. */
export async function transcribeLocalAudio(blob:Blob,onStatus:(message:string)=>void,signal?:AbortSignal):Promise<string>{
 if(typeof Worker==='undefined'||typeof AudioContext==='undefined')throw Error('Qurilmadagi STT bu brauzerda mavjud emas. Chrome/Edge’da oching.');
 if(blob.size>50*1024*1024)throw Error('Audio 50 MB dan oshmasin. Qisqaroq fayl tanlang.');
 const worker=new Worker('/studio/whisper-worker.js',{type:'module'}),context=new AudioContext();
 let nextId=0,pending:{id:number;resolve:(value:{text:string})=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}|null=null;
 const abort=()=>pending?.reject(Error('STT bekor qilindi.'));
 worker.onmessage=event=>{const data=event.data;if(data.type==='progress'){const value=Number.isFinite(data.progress?.progress)?` ${Math.round(data.progress.progress)}%`:'';onStatus(`Whisper modeli yuklanmoqda${value}…`);return}if(!pending||pending.id!==data.id)return;clearTimeout(pending.timer);if(data.type==='error')pending.reject(Error(data.message));else pending.resolve(data);pending=null};
 worker.onerror=()=>pending?.reject(Error('Whisper kutubxonasi yuklanmadi. Internetni tekshiring.'));
 function request(type:string,audio?:Float32Array){return new Promise<{text:string}>((resolve,reject)=>{if(signal?.aborted){reject(Error('STT bekor qilindi.'));return}const id=++nextId,timer=setTimeout(()=>reject(Error('STT vaqti tugadi. Internetni va qurilmani tekshiring.')),type==='init'?300000:90000);pending={id,resolve,reject,timer};worker.postMessage({type,id,...audio?{audio}:{}},audio?[audio.buffer as ArrayBuffer]:[])})}
 signal?.addEventListener('abort',abort,{once:true});
 try{
  onStatus('Whisper STT tayyorlanmoqda…');await request('init');
  const decoded=await context.decodeAudioData(await blob.arrayBuffer());if(decoded.duration>1800)throw Error('Audio 30 daqiqadan oshmasin.');
  const mono=new Float32Array(decoded.length);for(let channel=0;channel<decoded.numberOfChannels;channel++){const values=decoded.getChannelData(channel);for(let i=0;i<mono.length;i++)mono[i]+=values[i]/decoded.numberOfChannels}
  const audio=resampleAudio(mono,decoded.sampleRate),texts:string[]=[],size=16000*20,total=Math.ceil(audio.length/size);
  for(let offset=0;offset<audio.length;offset+=size){onStatus(`Qurilmada transkripsiya · ${Math.floor(offset/size)+1}/${total}`);const result=await request('transcribe',audio.slice(offset,offset+size));if(result.text?.trim())texts.push(result.text.trim())}
  if(!texts.length)throw Error('Ovozdan inglizcha nutq aniqlanmadi.');return texts.join(' ');
 }finally{if(pending)clearTimeout(pending.timer);signal?.removeEventListener('abort',abort);worker.terminate();await context.close().catch(()=>{})}
}
