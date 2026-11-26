import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {build} from 'esbuild';
const compiled=await build({stdin:{contents:"export * from './src/shadowing/localSpeech';export * from './src/shadowing/liveSpeech';export * from './src/shadowing/localAudio';",resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'browser',format:'esm'});
const {LocalSpeechSession,LiveSpeechSession,resampleAudio,localResultCues,mergeSpeechCues,transcribeLocalAudio}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
assert.equal(resampleAudio(new Float32Array(48000).fill(.5),48000).length,16000);
assert.ok(resampleAudio(new Float32Array(48000).fill(.5),48000).every(v=>v===.5));
const mapped=localResultCues({text:'I know.',chunks:[{text:'I know.',timestamp:[.5,2]}]},{start:10,end:14},'segment');
assert.equal(mapped[0].start,10.5);assert.equal(mapped[0].end,12);assert.equal(mapped[0].text,'I know.');assert.equal(mapped[0].annotations.find(a=>a.ruleId==='silent').start,2);
assert.deepEqual(localResultCues({text:'[BLANK_AUDIO]',chunks:[]},{start:0,end:4},'empty'),[]);
const packets=[],outputs=[],workletContext={sampleRate:16000,Float32Array,AudioWorkletProcessor:class{constructor(){this.port={postMessage:packet=>packets.push(packet)}}},registerProcessor:(name,Ctor)=>{workletContext.Processor=Ctor}};
vm.runInNewContext(await readFile('public/studio/pcm-worklet.js','utf8'),workletContext);
const processor=new workletContext.Processor();for(let i=0;i<32;i++){const output=new Float32Array(128).fill(1);processor.process([[new Float32Array(128).fill(.25),new Float32Array(128).fill(.75)]],[[output]]);outputs.push(output)}
assert.equal(packets.length,1);assert.equal(packets[0].audio.length,4000);processor.port.onmessage({data:{type:'flush'}});assert.equal(packets[1].audio.length,96,'worklet flush preserves the final sub-packet');assert.equal(packets[1].final,true);assert.ok(packets[0].audio.every(value=>value===.5));assert.ok(outputs.every(output=>output.every(value=>value===0)),'capture never duplicates the reference audio');
let snapshot={time:0,rate:1,playing:true,seeking:false,buffering:false,ended:false,duration:120,volume:1,rates:null,title:'fixture'};
const instances=[],nodes=[],contexts=[];
class WorkerFixture{
 constructor(url,options){assert.equal(url,'/studio/whisper-worker.js');assert.equal(options.type,'module');this.requests=[];this.terminated=false;instances.push(this)}
 postMessage(message){this.requests.push(message);if(message.type==='init')queueMicrotask(()=>this.onmessage?.({data:{type:'ready',id:message.id}}))}
 complete(index=this.requests.length-1,text='I know the lamb.'){const message=this.requests[index];this.onmessage?.({data:{type:'result',id:message.id,text,chunks:[{text,timestamp:[0,3.8]}]}})}
 terminate(){this.terminated=true}
}
class ContextFixture{
 constructor(){this.audioWorklet={addModule:async path=>assert.equal(path,'/studio/pcm-worklet.js')};this.destination={};contexts.push(this)}
 createMediaStreamSource(stream){assert.equal(stream,media);return {connect(){},disconnect(){}}}async decodeAudioData(){return {duration:1,length:16000,sampleRate:16000,numberOfChannels:1,getChannelData:()=>new Float32Array(16000).fill(.1)}}async resume(){}async close(){this.closed=true}
}
class WorkletFixture{constructor(){this.port={};nodes.push(this)}connect(){}disconnect(){this.disconnected=true}}
const original={Worker:globalThis.Worker,AudioContext:globalThis.AudioContext,AudioWorkletNode:globalThis.AudioWorkletNode};
globalThis.Worker=WorkerFixture;globalThis.AudioContext=ContextFixture;globalThis.AudioWorkletNode=WorkletFixture;
const media={getAudioTracks:()=>[{kind:'audio',readyState:'live'}]},finals=[],captions=[],errors=[],flows=[];
const callbacks={onFinal:cue=>finals.push(cue),onCaption:cue=>captions.push(cue),onStatus(){},onError:error=>errors.push(error),onFlow:paused=>flows.push(paused)};
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
async function feed(seconds){for(let i=0;i<seconds*4;i++){snapshot.time+=.25;nodes.at(-1).port.onmessage({data:{audio:new Float32Array(12000).fill(.1),sampleRate:48000}})}await tick()}
try{
 const session=new LocalSpeechSession(media,()=>snapshot,callbacks);assert.equal(await session.start(),true);const worker=instances.at(-1);
 await feed(4);assert.equal(worker.requests[1].audio.length,64000,'4 seconds are resampled to 16 kHz');worker.complete();await tick();assert.equal(finals.length,1);assert.ok(captions.at(-1).annotations.some(a=>a.ruleId==='silent'));
 for(let i=0;i<5;i++){await feed(4);worker.complete();await tick()}assert.equal(finals.length,6,'all recognized segments are retained beyond two sentences');assert.equal(mergeSpeechCues([],finals).length,6);
 snapshot.playing=false;await feed(4);assert.equal(worker.requests.length,7,'paused video never becomes STT input');snapshot.playing=true;snapshot.buffering=true;await feed(4);assert.equal(worker.requests.length,7,'buffering never becomes STT input');snapshot.buffering=false;
 await feed(4);const stale=worker.requests.length-1;session.clearForSeek();snapshot.time=70;worker.complete(stale,'This is a stale result.');await tick();assert.equal(finals.length,6,'seek invalidates old in-flight audio');
 await feed(4);await feed(4);await feed(4);assert.ok(flows.includes(true),'a slow device pauses playback instead of discarding accumulated speech');worker.complete(worker.requests.length-1);await tick();worker.complete(worker.requests.length-1);await tick();worker.complete(worker.requests.length-1);await tick();assert.equal(flows.at(-1),false);
 await feed(1);const finishing=session.finish();await new Promise(resolve=>setTimeout(resolve,60));worker.complete();await finishing;assert.ok(finals.length>=10,'the final partial segment is flushed at video end');assert.equal(worker.terminated,true);assert.equal(contexts.at(-1).closed,true);assert.equal(nodes.at(-1).disconnected,true);assert.deepEqual(errors,[]);
 const cancelled=new LocalSpeechSession(media,()=>snapshot,callbacks);const loading=cancelled.start();cancelled.stop();assert.equal(await loading,false);assert.equal(instances.at(-1).terminated,true,'cancelling model loading terminates its worker');
 const conversion=transcribeLocalAudio(new Blob(['authorized audio'],{type:'audio/wav'}),()=>{});await tick();instances.at(-1).complete();assert.equal(await conversion,'I know the lamb.');assert.equal(instances.at(-1).terminated,true,'recording/file STT is also keyless and cleans up');
 const recognizers=[];class RecognitionFixture{constructor(){recognizers.push(this)}start(track){this.track=track}abort(){this.aborted=true}}
 const track={kind:'audio',readyState:'live'},nativeFinals=[];const native=new LiveSpeechSession(track,()=>snapshot,{...callbacks,onFinal:cue=>nativeFinals.push(cue)},RecognitionFixture);native.start();const recognizer=recognizers.at(-1);assert.equal(recognizer.track,track,'native STT receives video audio, not the microphone');const results=[];
 for(let i=0;i<5;i++){snapshot.time=80+i;recognizer.onspeechstart();results.push({isFinal:true,0:{transcript:'I know sentence '+i}});recognizer.onresult({resultIndex:i,results})}
 assert.equal(nativeFinals.length,5);native.stop();assert.equal(recognizer.aborted,true);assert.equal(recognizer.onresult,null,'stop detaches stale callbacks');
 console.log('PASS video STT: real PCM worklet mono/silent output, 16 kHz resampling, model-worker protocol, all segments beyond two sentences, colored live captions, pause/buffer exclusion, seek cancellation, backpressure, end-of-video flush, cancellation cleanup and video-audio-only native fallback. Acoustic model accuracy requires a real browser/model download.');
}finally{for(const [key,value] of Object.entries(original)){if(value===undefined)delete globalThis[key];else globalThis[key]=value}}
