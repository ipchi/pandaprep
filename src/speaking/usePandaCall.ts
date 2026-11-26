import {useCallback,useEffect,useRef,useState} from 'react';
import {speakingRequest,SpeakingError,audioBase64} from './transport';
import type {CallState,CallSession,CallMessage,CallResult,SpeakingLanguage} from './types';

type AudioWindow=Window & {webkitAudioContext?:typeof AudioContext};
const id=()=>crypto.randomUUID();
const mime=()=>['audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg;codecs=opus'].find(type=>MediaRecorder.isTypeSupported(type));
const withTimeout=async<T>(promise:Promise<T>,ms:number,message:string)=>{let timer:ReturnType<typeof setTimeout>|undefined;try{return await Promise.race([promise,new Promise<T>((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms)})])}finally{if(timer)clearTimeout(timer)}};

export function usePandaCall(language:SpeakingLanguage){
 const [state,setState]=useState<CallState>('idle'),[session,setSession]=useState<CallSession|null>(null),[remaining,setRemaining]=useState(600),[muted,setMuted]=useState(false),[level,setLevel]=useState(0),[error,setError]=useState(''),[notice,setNotice]=useState(''),[transcript,setTranscript]=useState<CallMessage[]>([]),[pendingAudio,setPendingAudio]=useState(false),[endingReason,setEndingReason]=useState('');
 const live=useRef(true),stateRef=useRef<CallState>('idle'),sessionRef=useRef<CallSession|null>(null),clientId=useRef(id()),mic=useRef<MediaStream|null>(null),context=useRef<AudioContext|null>(null),analyser=useRef<AnalyserNode|null>(null),sourceNode=useRef<MediaStreamAudioSourceNode|null>(null),recorder=useRef<MediaRecorder|null>(null),voice=useRef<AudioBufferSourceNode|null>(null),buffer=useRef<AudioBuffer|null>(null),mutedRef=useRef(false),generation=useRef(0),request=useRef<AbortController|null>(null),busy=useRef(false),starting=useRef(false),offset=useRef(0),lastServer=useRef<{server:number;monotonic:number}|null>(null),startedCapture=useRef(0),lastSpeech=useRef(0),speechMs=useRef(0),bargeMs=useRef(0),maxCapture=useRef<ReturnType<typeof setTimeout>|null>(null),warnings=useRef(new Set<number>()),warningRetry=useRef(new Map<number,number>()),queuedWarning=useRef<CallResult|null>(null),receiveRef=useRef<(data:CallResult,epoch:number)=>Promise<void>>(async()=>{}),captureAgain=useRef<()=>void>(()=>{}),sendAudio=useRef<(blob:Blob)=>void>(()=>{}),interruptRef=useRef<()=>void>(()=>{}),finishRef=useRef<(reason:string)=>void>(()=>{});
 const ar=language==='ar';
 const transition=useCallback((next:CallState)=>{stateRef.current=next;if(live.current)setState(next)},[]);
 const serverTime=useCallback(()=>{const sample=lastServer.current;return sample?sample.server+(performance.now()-sample.monotonic):Date.now()+offset.current},[]);
 const active=useCallback(()=>sessionRef.current?.status==='active'&&!!sessionRef.current.endsAt&&sessionRef.current.endsAt>serverTime(),[serverTime]);
 const discardCapture=useCallback(()=>{if(maxCapture.current)clearTimeout(maxCapture.current);const r=recorder.current;recorder.current=null;if(r){r.ondataavailable=null;r.onstop=null;if(r.state!=='inactive')try{r.stop()}catch{}}speechMs.current=0},[]);
 const stopVoice=useCallback(()=>{const v=voice.current;voice.current=null;if(v){v.onended=null;try{v.stop()}catch{}v.disconnect()}buffer.current=null;if(live.current)setPendingAudio(false)},[]);
 const stopMedia=useCallback(()=>{generation.current++;request.current?.abort();request.current=null;busy.current=false;discardCapture();stopVoice();mic.current?.getTracks().forEach(track=>track.stop());mic.current=null;sourceNode.current?.disconnect();sourceNode.current=null;analyser.current=null;const c=context.current;context.current=null;if(c&&c.state!=='closed')void c.close().catch(()=>{});if(live.current)setLevel(0)},[discardCapture,stopVoice]);
 const apply=useCallback((data:CallResult)=>{
  if(typeof data.serverNow==='number'){offset.current=data.serverNow-Date.now();lastServer.current={server:data.serverNow,monotonic:performance.now()}}
  if(data.session){sessionRef.current=data.session;if(live.current)setSession(data.session);if(data.session.status==='ended')finishRef.current(data.session.reason||'ended')}
 },[]);
 const finish=useCallback((reason:string)=>{const s=sessionRef.current;if(stateRef.current==='ended')return;stopMedia();if(s){sessionRef.current={...s,status:'ended',reason};if(live.current)setSession(sessionRef.current)}if(live.current){setEndingReason(reason);if(reason==='timeout')setRemaining(0)}transition('ended');if(s&&s.status!=='ended')void speakingRequest({action:'end',sessionId:s.id,clientId:clientId.current,reason},undefined,true).catch(()=>{})},[stopMedia,transition]);
 finishRef.current=finish;
 const end=useCallback(()=>finish('ended'),[finish]);
 const handleError=useCallback((e:unknown)=>{
  if(e instanceof DOMException&&e.name==='AbortError')return;
  if(e instanceof SpeakingError){apply(e.result);if(e.status===410){finish(e.result.session?.reason||'timeout');return}if(e.status===401||e.status===403||e.status===409&&e.result.code==='SESSION_OWNED'){finish('connection');}}
  if(live.current)setError(e instanceof Error?e.message:'Panda connection failed.');
 },[apply,finish]);
 const playBuffer=useCallback(async()=>{
  const c=context.current,b=buffer.current;if(!c||!b||!active())return;
  const epoch=generation.current;await c.resume();
  if(epoch!==generation.current||context.current!==c||buffer.current!==b||voice.current||!active())return;
  if(c.state!=='running'){if(live.current)setPendingAudio(true);transition('thinking');return}
  const v=c.createBufferSource();v.buffer=b;v.connect(c.destination);voice.current=v;buffer.current=null;bargeMs.current=0;
  v.onended=()=>{if(voice.current!==v)return;voice.current=null;v.disconnect();if(active()){transition('listening');captureAgain.current()}else finish('timeout')};
  if(live.current)setPendingAudio(false);v.start();transition('speaking');
 },[active,finish,transition]);
 const resumeAudio=useCallback(async()=>{
  const c=context.current,epoch=generation.current;
  try{if(c&&voice.current){await c.resume();if(epoch!==generation.current||context.current!==c||!active())return;if(c.state==='running'){setPendingAudio(false);transition('speaking')}else setPendingAudio(true)}else await playBuffer()}catch(e){if(epoch===generation.current&&active())handleError(e)}
 },[active,handleError,playBuffer,transition]);
 const receive=useCallback(async(data:CallResult,epoch:number)=>{
  if(epoch!==generation.current||!live.current)return;apply(data);if(!active())return;
  if(data.transcript)setTranscript(messages=>[...messages,{id:id(),role:'user' as const,text:data.transcript!}].slice(-30));
  if(data.reply){const reply=data.reply;setTranscript(messages=>[...messages,{id:id(),role:'assistant' as const,text:reply.text,...(reply.correction?{correction:reply.correction}:{})}].slice(-30));
   const raw=Uint8Array.from(atob(reply.audio),c=>c.charCodeAt(0));const c=context.current;if(!c)return;const decoded=await c.decodeAudioData(raw.buffer);if(epoch!==generation.current||!active())return;buffer.current=decoded;await playBuffer();
  }else{transition('listening');captureAgain.current()}
 },[active,apply,playBuffer,transition]);
 receiveRef.current=receive;
 const capture=useCallback(()=>{
  if(queuedWarning.current&&active()&&!busy.current&&!voice.current&&!buffer.current){const warning=queuedWarning.current;queuedWarning.current=null;discardCapture();void receiveRef.current(warning,generation.current).catch(handleError);return}
  if(!active()||mutedRef.current||busy.current||voice.current||buffer.current||recorder.current||!mic.current)return;
  try{const type=mime(),r=new MediaRecorder(mic.current,{...(type?{mimeType:type}:{}),audioBitsPerSecond:32000}),chunks:BlobPart[]=[];
  recorder.current=r;startedCapture.current=performance.now();lastSpeech.current=0;speechMs.current=0;
  r.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};
  r.onerror=()=>{discardCapture();if(live.current)setError(ar?'تعذّر تسجيل الصوت. تحقق من الميكروفون.':'Microphone recording failed. Check your audio device.');finish('device');};
  r.onstop=()=>{if(recorder.current!==r)return;recorder.current=null;if(maxCapture.current)clearTimeout(maxCapture.current);if(!active()||mutedRef.current)return;const blob=new Blob(chunks,{type:r.mimeType||type||'audio/webm'});if(speechMs.current>=250&&blob.size>500)sendAudio.current(blob);else captureAgain.current()};
  r.start(250);maxCapture.current=setTimeout(()=>{if(r.state==='recording')r.stop()},30000);
  }catch{discardCapture();if(live.current)setError(ar?'تعذّر تسجيل الصوت. تحقق من الميكروفون وابدأ مجددًا.':'Microphone recording is unavailable. Check your device and start again.');finish('device')}
 },[active,ar,discardCapture,finish,handleError]);
 captureAgain.current=capture;
 const submit=useCallback(async(payload:Record<string,unknown>)=>{
  const s=sessionRef.current;if(!s||!active()||busy.current)return;
  discardCapture();stopVoice();busy.current=true;setError('');transition('thinking');const epoch=++generation.current,controller=new AbortController();request.current=controller;
  try{const data=await speakingRequest({action:'turn',sessionId:s.id,clientId:clientId.current,turnId:id(),...payload},controller.signal);if(epoch===generation.current){busy.current=false;await receive(data,epoch)}}catch(e){if(epoch===generation.current){busy.current=false;handleError(e);if(active()){transition('listening');captureAgain.current()}}}finally{if(request.current===controller)request.current=null}
 },[active,discardCapture,handleError,receive,stopVoice,transition]);
 sendAudio.current=blob=>{const epoch=generation.current;void audioBase64(blob).then(audio=>{if(epoch===generation.current&&active())return submit({audio,mimeType:blob.type})}).catch(e=>{if(epoch===generation.current&&active()){handleError(e);captureAgain.current()}})};
 const sendText=useCallback(async(text:string)=>{const value=text.trim();if(!value)return;await submit({text:value.slice(0,2000)})},[submit]);
 const interrupt=useCallback(()=>{
  const s=sessionRef.current;if(!s||!active())return;
  const epoch=++generation.current;request.current?.abort();request.current=null;busy.current=true;discardCapture();stopVoice();transition('thinking');
  void speakingRequest({action:'cancel',sessionId:s.id,clientId:clientId.current}).then(data=>{if(epoch!==generation.current||sessionRef.current?.id!==s.id)return;apply(data);busy.current=false;if(active()){transition('listening');captureAgain.current()}}).catch(e=>{if(epoch!==generation.current||sessionRef.current?.id!==s.id)return;busy.current=false;handleError(e);if(active())finish('connection')});
 },[active,apply,discardCapture,finish,handleError,stopVoice,transition]);interruptRef.current=interrupt;
 const toggleMute=useCallback(()=>{if(!active())return;mutedRef.current=!mutedRef.current;setMuted(mutedRef.current);mic.current?.getAudioTracks().forEach(track=>track.enabled=!mutedRef.current);if(mutedRef.current)discardCapture();else captureAgain.current()},[active,discardCapture]);
 const submitSpeech=useCallback(()=>{const r=recorder.current;if(r?.state==='recording'&&speechMs.current>=250)r.stop()},[]);
 const start=useCallback(async()=>{
  if(starting.current||['connecting','listening','thinking','speaking'].includes(stateRef.current))return;
  starting.current=true;stopMedia();setError('');setNotice('');setTranscript([]);setEndingReason('');setRemaining(600);setMuted(false);mutedRef.current=false;warnings.current.clear();warningRetry.current.clear();queuedWarning.current=null;sessionRef.current=null;setSession(null);transition('connecting');
  const epoch=generation.current,controller=new AbortController();request.current=controller;
  try{
   if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw new Error(ar?'يتطلب الصوت متصفحًا حديثًا واتصال HTTPS أو localhost.':'Voice needs a modern browser on HTTPS or localhost.');
   const AudioContextClass=window.AudioContext||(window as AudioWindow).webkitAudioContext;if(!AudioContextClass)throw new Error('Web Audio is not supported in this browser.');
   const c=new AudioContextClass();context.current=c;
   c.onstatechange=()=>{if(context.current!==c||!active()||!voice.current)return;if(c.state!=='running'&&c.state!=='closed'){setPendingAudio(true);transition('thinking')}else if(c.state==='running'){setPendingAudio(false);transition('speaking')}};
   await c.resume();
   const config=await withTimeout(speakingRequest({action:'config',language},controller.signal),12000,ar?'تعذّر الوصول إلى خادم باندا. تحقق من اتصال الإنترنت.':'Panda server did not respond. Check your internet connection.');if(epoch!==generation.current)return;apply({serverNow:config.serverNow});
   if(!config.configured)throw new Error((ar?'إعدادات الخادم المطلوبة: ':'Server configuration required: ')+(config.missing||['OPENAI_API_KEY']).join(', '));
   const reserved=await withTimeout(speakingRequest({action:'start',language,clientId:clientId.current},controller.signal),12000,ar?'تعذّر بدء جلسة باندا.':'Panda session could not start.');if(epoch!==generation.current)return;apply(reserved);
   const stream=await withTimeout(navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false}),15000,ar?'الميكروفون لم يستجب. اسمح بالوصول إليه ثم حاول مجددًا.':'Microphone permission did not respond. Allow microphone access, then try again.');
   if(epoch!==generation.current||!live.current){stream.getTracks().forEach(track=>track.stop());return}mic.current=stream;
   for(const track of stream.getAudioTracks())track.onended=()=>{if(active()||stateRef.current==='connecting'){setError(ar?'انقطع الميكروفون. ابدأ جلسة جديدة بعد توصيله.':'Microphone disconnected. Reconnect it and start a new session.');finish('device')}};
   const meter=c.createAnalyser();meter.fftSize=512;analyser.current=meter;const node=c.createMediaStreamSource(stream);sourceNode.current=node;node.connect(meter);
   const activated=await withTimeout(speakingRequest({action:'activate',sessionId:(sessionRef.current as CallSession|null)?.id,clientId:clientId.current},controller.signal),20000,ar?'تعذّر تشغيل صوت باندا.':'Panda voice did not start.');
   if(epoch!==generation.current)return;await receive(activated,epoch);
  }catch(e){if(epoch===generation.current){const s=sessionRef.current as CallSession|null;stopMedia();transition('idle');if(e instanceof DOMException&&e.name==='NotAllowedError')setError(ar?'لم يُسمح بالميكروفون. اسمح له من إعدادات المتصفح ثم حاول مجددًا.':'Microphone permission was denied. Allow it in your browser settings and try again.');else if(e instanceof DOMException&&e.name==='NotFoundError')setError(ar?'لم يتم العثور على ميكروفون.':'No microphone was found. Connect one and try again.');else handleError(e);if(s)void speakingRequest({action:'end',sessionId:s.id,clientId:clientId.current,reason:'error'}).catch(()=>{})}}finally{starting.current=false;if(request.current===controller)request.current=null}
 },[active,apply,ar,finish,handleError,language,receive,stopMedia,transition]);

 useEffect(()=>{
  live.current=true;document.documentElement.classList.add('panda-voice-open');
  const samples=new Float32Array(512);let lastMeter=performance.now(),lastHeart=0,heartBusy=false,warningBusy=false;
  const ticker=window.setInterval(()=>{
   const now=performance.now(),elapsed=Math.min(150,now-lastMeter);lastMeter=now;
   const a=analyser.current;let rms=0;if(a){a.getFloatTimeDomainData(samples);rms=Math.sqrt(samples.reduce((sum,v)=>sum+v*v,0)/samples.length)}
   if(live.current)setLevel(mutedRef.current?0:Math.min(1,rms*8));
   const s=sessionRef.current;if(!s||s.status!=='active'||!s.endsAt)return;
   const seconds=Math.max(0,Math.ceil((s.endsAt-serverTime())/1000));setRemaining(seconds);
   if(seconds===0){finish('timeout');return}
   if(stateRef.current==='listening'&&!mutedRef.current&&recorder.current){
    if(rms>.018){lastSpeech.current=now;speechMs.current+=elapsed}
    if(speechMs.current>=250&&lastSpeech.current&&now-lastSpeech.current>1150&&now-startedCapture.current>600){const r=recorder.current;if(r.state==='recording')r.stop()}
   }
   // Echo cancellation is requested; a sustained louder voice can interrupt playback.
   if(stateRef.current==='speaking'&&!mutedRef.current){bargeMs.current=rms>.075?bargeMs.current+elapsed:0;if(bargeMs.current>450){bargeMs.current=0;interruptRef.current()}}
   if(now-lastHeart>5000&&!heartBusy){lastHeart=now;heartBusy=true;const epoch=generation.current;void speakingRequest({action:'heartbeat',sessionId:s.id,clientId:clientId.current}).then(data=>{if(epoch===generation.current)apply(data);if(live.current)setNotice('')}).catch(e=>{if(!live.current||sessionRef.current?.id!==s.id||sessionRef.current.status!=='active')return;handleError(e);if(stateRef.current!=='ended')finish('connection')}).finally(()=>heartBusy=false)}
   for(const mark of [60,10])if(seconds<=mark&&!warnings.current.has(mark)&&now>=(warningRetry.current.get(mark)||0)){
    warnings.current.add(mark);setNotice(ar?(mark===60?'بقيت دقيقة واحدة.':'بقيت عشر ثوانٍ.'):(mark===60?'One minute remaining.':'Ten seconds remaining.'));
    if(!warningBusy){warningBusy=true;void speakingRequest({action:'warning',sessionId:s.id,clientId:clientId.current,remaining:mark}).then(async data=>{if(sessionRef.current?.id!==s.id||!active())return;if(data.reply){queuedWarning.current=data;if(!voice.current&&!buffer.current&&!busy.current&&speechMs.current<250){discardCapture();captureAgain.current()}}}).catch(e=>{if(!live.current||sessionRef.current?.id!==s.id||sessionRef.current.status!=='active')return;if(e instanceof SpeakingError&&e.status===409){warnings.current.delete(mark);warningRetry.current.set(mark,performance.now()+2000)}else handleError(e)}).finally(()=>warningBusy=false)}else{warnings.current.delete(mark);warningRetry.current.set(mark,now+2000)}
   }
  },80);
  const close=()=>{const s=sessionRef.current;stopMedia();if(s&&s.status!=='ended')void speakingRequest({action:'end',sessionId:s.id,clientId:clientId.current,reason:'navigation'},undefined,true).catch(()=>{})};
  const identity=()=>{close();finish('account')};
  window.addEventListener('pagehide',close);window.addEventListener('pandaprep-session-expired',identity);window.addEventListener('pandaprep-auth-accepted',identity);
  return()=>{live.current=false;window.clearInterval(ticker);window.removeEventListener('pagehide',close);window.removeEventListener('pandaprep-session-expired',identity);window.removeEventListener('pandaprep-auth-accepted',identity);close();document.documentElement.classList.remove('panda-voice-open')};
 },[active,apply,ar,discardCapture,finish,handleError,receive,serverTime,stopMedia]);

 return {state,session,remaining,muted,level,error,notice,transcript,pendingAudio,endingReason,start,end,toggleMute,interrupt,resumeAudio,sendText,submitSpeech};
}
