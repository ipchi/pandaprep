export const QUIZ_MASTER_SRC='/audio/quiz-master-382651.mp3';
// One long-lived player. Session ownership prevents stale effects or fades
// from stopping a new quiz; question changes never recreate the audio.
export class QuizMusicManager{
 constructor(env={}){
  let storage=null;try{storage=globalThis.localStorage}catch{}
  this.env={createAudio:()=>new Audio(QUIZ_MASTER_SRC),createContext:()=>{const C=globalThis.AudioContext||globalThis.webkitAudioContext;return C?new C():null},storage,raf:fn=>requestAnimationFrame(fn),caf:id=>cancelAnimationFrame(id),now:()=>performance.now(),...env};
  this.audio=null;this.context=null;this.gain=null;this.owner=null;this.unlocked=false;this.silent=false;this.quizPaused=false;this.hidden=false;this.ducked=false;this.level=0;this.frame=null;this.version=0;this.listeners=new Set();
  let settings={};try{settings=JSON.parse(this.env.storage?.getItem('pandaprep-music-v1')||'{}')||{}}catch{}
  this.enabled=typeof settings.enabled==='boolean'?settings.enabled:true;this.volume=typeof settings.volume==='number'&&Number.isFinite(settings.volume)?Math.max(0,Math.min(.5,settings.volume)):.25;
  this.state=Object.freeze({enabled:this.enabled,volume:this.volume,playing:false,status:'idle',silent:false,paused:false});
 }
 subscribe=(fn)=>{this.listeners.add(fn);return()=>this.listeners.delete(fn)};
 getSnapshot=()=>this.state;
 publish(extra={}){this.state=Object.freeze({...this.state,enabled:this.enabled,volume:this.volume,silent:this.silent,paused:this.quizPaused,...extra});for(const fn of this.listeners)fn();}
 save(){try{this.env.storage?.setItem('pandaprep-music-v1',JSON.stringify({enabled:this.enabled,volume:this.volume}))}catch{}}
 ensure(){
  if(this.audio)return;
  this.audio=this.env.createAudio();this.audio.src=QUIZ_MASTER_SRC;this.audio.loop=true;this.audio.preload='none';this.audio.volume=0;
  try{this.context=this.env.createContext();if(this.context?.createMediaElementSource){this.gain=this.context.createGain();this.context.createMediaElementSource(this.audio).connect(this.gain);this.gain.connect(this.context.destination);this.audio.volume=1;this.gain.gain.value=0;}}catch{this.context=null;this.gain=null;}
  this.audio.addEventListener?.('error',()=>{this.cancel();this.audio.pause();this.publish({playing:false,status:'error'})});
 }
 prepareGesture(){
  this.unlocked=true;if(!this.enabled)return;this.ensure();void this.context?.resume().catch(()=>{});
  if(this.owner){if(!this.silent&&!this.quizPaused&&!this.hidden)void this.play();return;}
  // Prime this exact media element during the start/join gesture for Safari.
  // No sound is emitted and a later owner can reuse the same permission.
  if(!this.audio.paused)return;const version=++this.version;this.setLevel(0);this.audio.preload='auto';
  void this.audio.play().then(()=>{if(version===this.version&&!this.owner)this.audio.pause()}).catch(()=>{});
 }
 claim(owner,{silent=false}={}){
  if(this.owner===owner){if(this.silent!==silent){this.silent=silent;this.publish();if(silent)this.stop(false);else void this.play()}return;}
  this.cancel();if(this.audio){this.audio.pause();this.audio.currentTime=0;}this.owner=owner;this.silent=silent;this.quizPaused=false;this.setLevel(0);this.publish({playing:false,status:silent?'silent':'ready'});
  if(!silent&&this.enabled&&this.unlocked&&!this.hidden)void this.play();
 }
 release(owner){if(this.owner!==owner)return;this.owner=null;this.stop(true);}
 cancel(){this.version++;if(this.frame!==null)this.env.caf(this.frame);this.frame=null;}
 setLevel(level){this.level=level;if(this.gain)this.gain.gain.value=level;else if(this.audio)this.audio.volume=level;}
 target(){return this.volume*(this.ducked?.22:1);}
 fade(to,duration,done){
  this.cancel();const version=this.version,from=this.level,start=this.env.now();let firstFrame=null;
  const frame=timestamp=>{if(version!==this.version)return;const time=Number.isFinite(timestamp)?timestamp:this.env.now();firstFrame??=Number.isFinite(timestamp)?timestamp:start;const t=Math.max(0,Math.min(1,(time-firstFrame)/duration));this.setLevel(from+(to-from)*(t*t*(3-2*t)));if(t<1)this.frame=this.env.raf(frame);else{this.frame=null;done?.()}};
  this.frame=this.env.raf(frame);
 }
 async play(){
  if(!this.owner||this.silent||!this.enabled||this.quizPaused||this.hidden)return;
  if(!this.unlocked){this.publish({status:'blocked',playing:false});return;}
  this.ensure();this.audio.preload='auto';this.cancel();const version=this.version;
  try{await this.context?.resume();if(version!==this.version)return;await this.audio.play();if(version!==this.version)return;this.publish({playing:true,status:'playing'});this.fade(this.target(),450);}
  catch{if(version===this.version)this.publish({playing:false,status:this.audio.error?'error':'blocked'})}
 }
 stop(reset=false){const status=this.silent?'silent':this.quizPaused?'paused':this.owner?'ready':'idle';this.publish({playing:false,status});if(!this.audio)return;this.fade(0,220,()=>{this.audio.pause();if(reset)this.audio.currentTime=0;this.publish({playing:false,status})});}
 setEnabled(enabled){this.enabled=!!enabled;if(enabled)this.silent=false;this.save();this.publish();if(enabled)this.prepareGesture();else this.stop(false);}
 setVolume(value){if(!Number.isFinite(value))return;this.volume=Math.max(0,Math.min(.5,value));this.save();this.publish();if(this.state.playing){this.cancel();this.setLevel(this.target());}}
 setPaused(paused){if(this.quizPaused===paused)return;this.quizPaused=paused;this.publish();if(paused)this.stop(false);else void this.play();}
 setHidden(hidden){this.hidden=hidden;if(hidden){this.cancel();this.audio?.pause();this.setLevel(0);this.publish({playing:false,status:'paused'})}else if(this.owner&&!this.quizPaused)void this.play();}
 duck(on){this.ducked=on;if(this.state.playing)this.fade(this.target(),on?80:300);}
 dispose(){this.cancel();this.audio?.pause();if(this.audio){this.audio.removeAttribute?.('src');this.audio.load?.()}void this.context?.close();this.audio=null;this.context=null;this.gain=null;this.owner=null;this.publish({playing:false,status:'idle'})}
}
