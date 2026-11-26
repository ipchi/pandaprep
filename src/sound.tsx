import {t as tr} from './i18n';
import {useSyncExternalStore} from 'react';
import {Volume2,VolumeX} from 'lucide-react';
import {clipUrl,feedbackClips,wrongStreakSoundUrl} from './sound-catalog';
import {music} from './music-instance';
export {wrongStreakSoundUrl} from './sound-catalog';
let enabled=true;try{enabled=localStorage.getItem('pandaprep-sound')!=='off'}catch{}
let hostEnabled=false;try{hostEnabled=localStorage.getItem('pandaprep-host-sound')==='on'}catch{}
let ctx:AudioContext|null=null,activated=false,player:HTMLAudioElement|null=null,playVersion=0;
let hostMuted=false;const muteListeners=new Set<()=>void>();
export function setHostSoundMuted(value:boolean){if(hostMuted===value)return;hostMuted=value;if(value){playVersion++;player?.pause();music.duck(false)}for(const update of muteListeners)update()}
export function setHostSoundMode(active:boolean){setHostSoundMuted(active&&!hostEnabled)}
const subscribeMute=(update:()=>void)=>{muteListeners.add(update);return()=>{muteListeners.delete(update)}};
function setSoundEnabled(value:boolean){enabled=value;if(!enabled){playVersion++;player?.pause();music.duck(false)}else unlockSound();try{localStorage.setItem('pandaprep-sound',enabled?'on':'off')}catch{}for(const update of muteListeners)update()}
const silent='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
export function unlockSound(){activated=true;try{ctx??=new AudioContext();void ctx.resume()}catch{}if(!player){player=new Audio(silent);player.volume=.3;void player.play().catch(()=>{})}}
export function installSound(){const h=()=>{unlockSound()};window.addEventListener('pointerdown',h,{once:true});window.addEventListener('keydown',h,{once:true});return()=>{window.removeEventListener('pointerdown',h);window.removeEventListener('keydown',h)}}
function tone(success:boolean,index:number){if(hostMuted||!enabled||!activated||!ctx)return;void ctx.resume();const at=ctx.currentTime,notes=success?index%2?[523,659,784,1046]:[659,880]:index%2?[220,174]:[320,240,160];notes.forEach((freq,i)=>{const o=ctx!.createOscillator(),g=ctx!.createGain();o.type=success?'sine':'triangle';o.frequency.setValueAtTime(freq,at+i*.11);g.gain.setValueAtTime(0,at+i*.11);g.gain.linearRampToValueAtTime(.065,at+i*.11+.015);g.gain.exponentialRampToValueAtTime(.001,at+i*.11+.2);o.connect(g);g.connect(ctx!.destination);o.start(at+i*.11);o.stop(at+i*.11+.22)})}
type SoundBag={remaining:string[];last:string|null};
const bags:Partial<Record<'correct'|'wrong',SoundBag>>={};
function nextFeedbackClip(success:boolean){
 const kind=success?'correct':'wrong',clips=feedbackClips[kind],key='pandaprep-sound-bag-v2:'+kind;
 let bag=bags[kind];
 if(!bag){
  let saved:Partial<SoundBag>={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
  const allowed=new Set(clips.map(clip=>clip.id));
  bag=bags[kind]={remaining:Array.isArray(saved.remaining)?[...new Set(saved.remaining.filter(id=>typeof id==='string'&&allowed.has(id)))]:[],last:typeof saved.last==='string'?saved.last:null};
 }
 if(!bag.remaining.length){
  bag.remaining=clips.map(clip=>clip.id);
  for(let i=bag.remaining.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag.remaining[i],bag.remaining[j]]=[bag.remaining[j],bag.remaining[i]]}
  if(bag.remaining.length>1&&bag.remaining.at(-1)===bag.last)[bag.remaining[0],bag.remaining[bag.remaining.length-1]]=[bag.remaining[bag.remaining.length-1],bag.remaining[0]];
 }
 const id=bag.remaining.pop()!;bag.last=id;
 try{localStorage.setItem(key,JSON.stringify(bag))}catch{}
 return clips.find(clip=>clip.id===id)!;
}
function playClip(url:string,success:boolean,index:number,maxMs=3500){if(hostMuted||!enabled||!activated||!player)return;const version=++playVersion;music.duck(true);player.pause();player.src=url;player.currentTime=0;player.volume=success?.22:.16;let failed=false;const fallback=()=>{if(failed||version!==playVersion)return;failed=true;player?.pause();music.duck(false);tone(success,index)};player.onended=()=>{if(version===playVersion)music.duck(false)};player.onerror=fallback;void player.play().catch(fallback);const active=player;setTimeout(()=>{if(version===playVersion&&active.readyState<2)fallback()},1800);setTimeout(()=>{if(version===playVersion){active.pause();music.duck(false)}},maxMs)}
export const bombSoundUrl='https://www.myinstants.com/media/sounds/cat-laugh-meme-1.mp3';
export function playBombSound(){playClip(bombSoundUrl,false,0,5000)}
export function playAllWrongSound(){playClip(wrongStreakSoundUrl,false,0,6500)}
// Small local chimes respect sound preference, browser activation, and host mute.
export function playResultSound(kind:'correct'|'climb'|'winner'){
 if(hostMuted||!enabled||!activated||!ctx)return;
 const notes=kind==='correct'?[659,880]:kind==='climb'?[523,659,784]:[523,659,784,1046];
 const at=ctx.currentTime;void ctx.resume();
 notes.forEach((freq,i)=>{const oscillator=ctx!.createOscillator(),gain=ctx!.createGain(),start=at+i*.1;oscillator.type='sine';oscillator.frequency.setValueAtTime(freq,start);gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.045,start+.015);gain.gain.exponentialRampToValueAtTime(.001,start+.16);oscillator.connect(gain);gain.connect(ctx!.destination);oscillator.start(start);oscillator.stop(start+.18)});
}
export function playFeedback(success:boolean,wrongStreak=0){
 if(hostMuted||!enabled||!activated)return;
 if(!success&&wrongStreak===3){playClip(wrongStreakSoundUrl,false,0,6500);return}
 const clip=nextFeedbackClip(success);
 playClip(clipUrl(clip),success,feedbackClips[success?'correct':'wrong'].indexOf(clip),3000);
}
export function playAnswerFeedback(answers:ReadonlyArray<{correct:boolean;chosen:number}>){
 const current=answers.at(-1);if(!current||current.chosen<0)return;
 let wrongStreak=0;
 for(let i=answers.length-1;i>=0;i--){if(answers[i].correct||answers[i].chosen<0)break;wrongStreak++}
 playFeedback(current.correct,wrongStreak);
}

export function SoundToggle(){const on=useSyncExternalStore(subscribeMute,()=>enabled),muted=useSyncExternalStore(subscribeMute,()=>hostMuted);if(muted)return <button className="sound-toggle host-sound-muted" disabled aria-label={tr('Boshlovchi ovozi o‘chiq')}><VolumeX size={16}/><span>{tr('Boshlovchi ovozi o‘chiq')}</span></button>;return <button className="sound-toggle" aria-label={on?'Ovozni o‘chirish':'Ovozni yoqish'} aria-pressed={on} onClick={()=>setSoundEnabled(!enabled)}>{on?<Volume2 size={16}/>:<VolumeX size={16}/>}<span>{on?tr('Ovoz yoqilgan'):tr('Ovoz o‘chiq')}</span></button>}
export function HostSoundToggle(){const on=useSyncExternalStore(subscribeMute,()=>!hostMuted&&enabled);return <button className={`sound-toggle host-sound-toggle ${on?'':'host-sound-muted'}`} aria-label={on?tr('Boshlovchida effektlarni o‘chirish'):tr('Boshlovchida effektlarni yoqish')} aria-pressed={on} onClick={()=>{hostEnabled=!on;try{localStorage.setItem('pandaprep-host-sound',hostEnabled?'on':'off')}catch{}setHostSoundMuted(!hostEnabled);if(hostEnabled)setSoundEnabled(true)}}>{on?<Volume2 size={16}/>:<VolumeX size={16}/>}<span>{on?tr('Boshlovchida effektlar yoqilgan'):tr('Boshlovchida effektlar o‘chiq')}</span></button>}
