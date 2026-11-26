import {t as tr} from './i18n';
import {useEffect,useId,useSyncExternalStore} from 'react';
import {Music2,Pause,Play,Volume2,VolumeX} from 'lucide-react';
import {music} from './music-instance';
export {music} from './music-instance';
import './music.css';
export function installMusic(){
 const visibility=()=>music.setHidden(document.hidden),leave=()=>music.setHidden(true);
 document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',leave);window.addEventListener('pageshow',visibility);
 return()=>{document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',leave);window.removeEventListener('pageshow',visibility);music.dispose()};
}
export function useQuizMusic(owner:string|null,{silent=false,paused=false}:{silent?:boolean;paused?:boolean}={}){
 useEffect(()=>{if(!owner)return;music.claim(owner,{silent});return()=>music.release(owner)},[owner,silent]);
 useEffect(()=>{if(owner)music.setPaused(paused)},[owner,paused]);
}
export function MusicControls({exam=false,pauseLocked=false}:{exam?:boolean;pauseLocked?:boolean}){
 const s=useSyncExternalStore(music.subscribe,music.getSnapshot),id=useId(),on=s.enabled&&!s.silent;
 return <div className={`quiz-music ${s.playing?'is-playing':''}`} aria-label={tr("Quiz Master musiqa boshqaruvi")}>
  <button className="music-switch" aria-pressed={on} aria-label={on?'Musiqani o‘chirish':'Musiqani yoqish'} onClick={()=>music.setEnabled(!on)} title={exam?'SAT mashqida musiqa boshida o‘chiq':'Quiz Master · BackgroundMusicMaster / Pixabay'}>
   {s.playing?<span className="music-waves" aria-hidden="true"><i/><i/><i/><i/></span>:on?<Music2 size={16}/>:<VolumeX size={16}/>}<span>{tr("Musiqa")} <b>{on?tr('ON'):tr('OFF')}</b></span>
  </button>
  {on&&<><label className="music-volume" htmlFor={id}><Volume2 size={14}/><input id={id} aria-label={tr("Musiqa balandligi")} type="range" min="0" max="50" step="1" value={Math.round(s.volume*100)} onChange={e=>music.setVolume(Number(e.target.value)/100)}/><output htmlFor={id}>{Math.round(s.volume*100)}%</output></label>
   <button disabled={pauseLocked} className="music-play" aria-label={s.playing&&!s.paused?'Musiqani pauza qilish':'Musiqani davom ettirish'} onClick={()=>{if(s.playing&&!s.paused)music.setPaused(true);else{music.prepareGesture();music.setPaused(false)}}}>{s.playing&&!s.paused?<Pause size={14}/>:<Play size={14}/>}</button>
  </>}
  {s.status==='error'&&<small role="status">{tr("Musiqa yuklanmadi. OFF/ON orqali qayta urin.")}</small>}{s.status==='blocked'&&<small role="status">{tr("▶ tugmasini bosib musiqani boshlang.")}</small>}
 </div>;
}
