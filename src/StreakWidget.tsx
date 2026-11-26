import {useEffect,useState} from 'react';
import {Check,X} from 'lucide-react';
import {api,useStore} from './store';
import type {Profile} from './data';
import './StreakImage.css';

type Day={date:string;completed:boolean;future:boolean;status:'completed'|'missed'|'pending'|'future'};
type Streak={days:Day[]};
const empty:Streak={days:[]};
function localDays(profile:Profile):Day[]{const history=[...profile.history,...Object.values(profile.lessons||{}).flatMap(lesson=>lesson.history||[])];const active=new Set(history.map(item=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tashkent'}).format(new Date(item.at))));const ordered=[...active].sort(),first=ordered[0]||'',today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tashkent'}).format(new Date());return Array.from({length:28},(_,index)=>{const date=new Date(`${today}T12:00:00Z`);date.setUTCDate(date.getUTCDate()+index-27);const key=date.toISOString().slice(0,10),beforeStart=!first||key<first;return {date:key,completed:active.has(key),future:key>today||beforeStart,status:key>today||beforeStart?'future':active.has(key)?'completed':key===today?'pending':'missed'} as Day})}
export default function StreakWidget(){
 const {profile}=useStore(),[streak,setStreak]=useState<Streak>(empty);
 useEffect(()=>{let active=true;const load=async()=>{if(!profile)return;try{const next=await api<Streak>('streak');if(active)setStreak(next)}catch{if(active)setStreak({days:localDays(profile)})}};void load();const timer=window.setInterval(()=>void load(),60000);return()=>{active=false;window.clearInterval(timer)}},[profile]);
 if(!profile)return null;
 const days=streak.days.slice(-10);
 return <div className="streak-image-widget" aria-label="Panda kunlik streak" role="img"><img src="/streak/panda-streak.png" alt="Panda streak" width="2048" height="1024" draggable={false}/><div className="streak-image-slots" aria-hidden="true">{days.map((day,index)=><span className={`streak-image-slot slot-${index} ${day.status}`} key={day.date}>{day.status==='completed'?<Check/>:day.status==='missed'?<X/>:null}</span>)}</div></div>;
}
