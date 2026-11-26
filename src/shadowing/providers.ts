import type {PlayerAdapter,PlayerSnapshot,VideoSource} from './core.mjs';

type SDK=Record<string,any>;
declare global {interface Window {YT?:SDK;Vimeo?:SDK;onYouTubeIframeAPIReady?:()=>void}}
const scripts=new Map<string,Promise<void>>();
function loadSDK(src:string,ready:()=>boolean){
 if(ready())return Promise.resolve();
 const existing=scripts.get(src);if(existing)return existing;
 const job=new Promise<void>((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.async=true;let timer:ReturnType<typeof setInterval>;const deadline=Date.now()+20000;const finish=(error?:Error)=>{clearInterval(timer);if(error){scripts.delete(src);script.remove();reject(error)}else resolve()};timer=setInterval(()=>{if(ready())finish();else if(Date.now()>deadline)finish(Error('Video player kutubxonasi yuklanmadi. Internetni tekshiring.'))},100);script.onerror=()=>finish(Error('Video xizmatiga ulanib bo‘lmadi.'));document.head.appendChild(script)});
 scripts.set(src,job);return job;
}
const initial:PlayerSnapshot={time:0,duration:0,playing:false,buffering:false,seeking:false,ended:false,rate:1,volume:1,rates:[1],title:''};
export async function createPlayer(container:HTMLElement,source:VideoSource,onError:(message:string)=>void):Promise<PlayerAdapter>{
 if(source.provider==='html5')return html5(container,source,onError);
 if(source.provider==='youtube'){
  await loadSDK('https://www.youtube.com/iframe_api',()=>!!window.YT?.Player);
  const node=document.createElement('div');container.replaceChildren(node);
  let player:SDK,dead=false;
  await new Promise<void>((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(Error('YouTube video javob bermadi. Video havolasini tekshiring.')),20000);
   player=new window.YT!.Player(node,{videoId:source.id,width:'100%',height:'100%',host:'https://www.youtube-nocookie.com',playerVars:{origin:location.origin,playsinline:1,rel:0,cc_load_policy:0,start:Math.floor(source.start)},events:{onReady:()=>{clearTimeout(timeout);resolve()},onError:(event:{data:number})=>{clearTimeout(timeout);const message=[101,150].includes(event.data)?'Muallif videoni boshqa saytda ko‘rsatishga ruxsat bermagan. Boshqa video tanlang.':event.data===153?'YouTube sayt manzilini tasdiqlay olmadi. Saytni http://localhost:5173 orqali oching.':'YouTube video yopiq, mavjud emas yoki yuklanmadi.';onError(message);reject(Error(message))}}});
  });
  return {
   async snapshot(){if(dead)throw Error('Player yopilgan.');const state=player.getPlayerState();return {...initial,time:player.getCurrentTime()||0,duration:player.getDuration()||0,playing:state===1,buffering:state===3,ended:state===0,rate:player.getPlaybackRate()||1,volume:player.isMuted()?0:player.getVolume()/100,rates:player.getAvailablePlaybackRates()||[1],title:player.getVideoData()?.title||'YouTube video'}},
   async seek(t){player.seekTo(t,true)},async play(){player.playVideo()},async pause(){player.pauseVideo()},
   async speed(rate){if(!player.getAvailablePlaybackRates().includes(rate))throw Error('Bu tezlik videoda mavjud emas.');player.setPlaybackRate(rate);for(let i=0;i<15;i++){await new Promise(r=>setTimeout(r,100));if(dead)return;if(Math.abs(player.getPlaybackRate()-rate)<.01)return}throw Error('YouTube tezlik o‘zgarishini tasdiqlamadi.')},
   async volume(value){if(value>0)player.unMute();else player.mute();player.setVolume(value*100)},
   async fullscreen(){await container.requestFullscreen()},destroy(){dead=true;player.destroy()}
  };
 }
 await loadSDK('https://player.vimeo.com/api/player.js',()=>!!window.Vimeo?.Player);
 container.replaceChildren();const player=new window.Vimeo!.Player(container,{url:source.url,responsive:true,dnt:true,playsinline:true});
 await player.ready();let buffering=false,seeking=false,ended=false,dead=false;
 const events:Record<string,()=>void>={bufferstart:()=>{buffering=true},bufferend:()=>{buffering=false},seeking:()=>{seeking=true},seeked:()=>{seeking=false},ended:()=>{ended=true},play:()=>{ended=false}};
 for(const [event,fn] of Object.entries(events))player.on(event,fn);
 player.on('error',(e:{message?:string})=>onError(e.message||'Vimeo videoni ko‘rsatishga ruxsat bermadi.'));
 return {
  async snapshot(){if(dead)throw Error('Player yopilgan.');const [time,duration,paused,rate,volume,title]=await Promise.all([player.getCurrentTime(),player.getDuration(),player.getPaused(),player.getPlaybackRate(),player.getVolume(),player.getVideoTitle()]);return {...initial,time,duration,playing:!paused,buffering,seeking,ended,rate,volume,title,rates:null}},
  async seek(t){await player.setCurrentTime(t)},async play(){await player.play()},async pause(){await player.pause()},
  async speed(rate){try{await player.setPlaybackRate(rate);if(Math.abs(await player.getPlaybackRate()-rate)>.01)throw Error()}catch{throw Error('Bu Vimeo videosida tanlangan tezlikka ruxsat yo‘q. Oldingi tezlik saqlandi.')}},
  async volume(value){await player.setVolume(value);if(Math.abs(await player.getVolume()-value)>.05)throw Error('Ovoz balandligini qurilmaning o‘zida boshqaring.')},async fullscreen(){await player.requestFullscreen()},
  destroy(){dead=true;for(const [event,fn]of Object.entries(events))player.off(event,fn);void player.destroy()}
 };
}
function html5(container:HTMLElement,source:VideoSource,onError:(m:string)=>void):Promise<PlayerAdapter>{
 let audioContext:AudioContext|null=null,audioDestination:MediaStreamAudioDestinationNode|null=null;
 const video=document.createElement('video');video.controls=true;video.playsInline=true;video.preload='metadata';video.src=source.url;video.setAttribute('aria-label',source.title||'Mashq videosi');container.replaceChildren(video);
 const error=()=>onError('Video formati, havolasi yoki kirish ruxsatini tekshiring. MP4/WebM faylini yuklashni sinab ko‘ring.');video.addEventListener('error',error);
 const adapter:PlayerAdapter={
  async captureAudio(){
   const element=video as HTMLVideoElement&{captureStream?:()=>MediaStream;mozCaptureStream?:()=>MediaStream};
   const capture=element.captureStream||element.mozCaptureStream;
   if(capture){const stream=capture.call(video);stream.getVideoTracks().forEach(track=>track.stop());if(stream.getAudioTracks().length)return new MediaStream(stream.getAudioTracks());stream.getTracks().forEach(track=>track.stop())}
   if(!source.uploaded&&new URL(source.url,location.href).origin!==location.origin)throw Error('Bu video uchun tab ovozini ulang.');
   if(!audioContext){audioContext=new AudioContext();const node=audioContext.createMediaElementSource(video);audioDestination=audioContext.createMediaStreamDestination();node.connect(audioContext.destination);node.connect(audioDestination)}
   await audioContext.resume();return new MediaStream(audioDestination!.stream.getAudioTracks().map(track=>track.clone()));
  },
  async snapshot(){return {...initial,time:video.currentTime||0,duration:Number.isFinite(video.duration)?video.duration:0,playing:!video.paused&&!video.ended,buffering:!video.paused&&video.readyState<3,seeking:video.seeking,ended:video.ended,rate:video.playbackRate,volume:video.muted?0:video.volume,rates:null,title:source.title||'Video fayl'}},
  async seek(t){video.currentTime=t},async play(){await video.play()},async pause(){video.pause()},
  async speed(rate){if(!Number.isFinite(rate)||rate<.25||rate>2)throw Error('Tezlik 0,25–2 oralig‘ida bo‘lsin.');video.playbackRate=rate;if(Math.abs(video.playbackRate-rate)>.01)throw Error('Brauzer bu tezlikni qo‘llamaydi.')},
  async volume(value){video.muted=value===0;video.volume=value},async fullscreen(){if(video.requestFullscreen)await video.requestFullscreen();else if('webkitEnterFullscreen'in video)(video as unknown as {webkitEnterFullscreen:()=>void}).webkitEnterFullscreen();else throw Error('To‘liq ekran bu qurilmada mavjud emas.')},
  destroy(){video.pause();video.removeEventListener('error',error);video.removeAttribute('src');video.load();video.remove();void audioContext?.close()}
 };
 return Promise.resolve(adapter);
}
