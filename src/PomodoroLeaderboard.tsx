import {useEffect,useMemo,useState} from 'react';
import {ArrowRight,CalendarDays,ChevronRight,Clock3,Crown,RefreshCw,Sparkles,Trophy,Users} from 'lucide-react';
import NameBadge from './NameBadge';
import {AnimalSkin,Button,Empty,Modal,PageHeading} from './components';
import {api,navigate} from './store';
import type {Animal} from './data';
import './PomodoroLeaderboard.css';

export type PomodoroRankingEntry={id:string;name:string;animal:Animal;cosmetic:string;nameBadge?:string|null;totalMinutes:number;totalSessions:number;weekMinutes:number;todayMinutes:number;days:{date:string;minutes:number}[];rank:number;isMe:boolean;isOnline?:boolean};
type PomodoroRankingResponse={entries:PomodoroRankingEntry[];total:number;week:string[]};

const dayNames=['Du','Se','Cho','Pa','Ju','Sha','Ya'];
const minuteText=(minutes:number)=>{if(minutes<60)return `${minutes} daqiqa`;const hours=Math.floor(minutes/60),rest=minutes%60;return rest?`${hours} soat ${rest} daqiqa`:`${hours} soat`};
const dayLabel=(date:string)=>{const day=new Date(`${date}T12:00:00`).getDay();return dayNames[(day+6)%7]};
const weekLabel=(date:string)=>new Intl.DateTimeFormat('uz-UZ',{day:'numeric',month:'short'}).format(new Date(`${date}T12:00:00`));

function UserDetails({entry,onClose}:{entry:PomodoroRankingEntry;onClose:()=>void}){
 const max=Math.max(1,...entry.days.map(day=>day.minutes));
 return <Modal title="Fokus profili" className="pomodoro-user-modal" onClose={onClose}>
  <div className="pomodoro-user-hero"><div className="pomodoro-user-avatar"><AnimalSkin animal={entry.animal} cosmetic={entry.cosmetic}/><span>{entry.rank===1?'🏆':entry.rank<4?'✦':'🐼'}</span></div><div><span className="pomodoro-ranking-kicker">FOCUS HALL OF FAME · #{entry.rank}</span><h2 className="user-name-with-badge"><span className="user-name-text">{entry.name}</span><NameBadge badge={entry.nameBadge}/></h2><p>{entry.isMe?'Bu sizning fokus tarixingiz.':'O‘quvchining oxirgi 7 kunlik haqiqiy fokus vaqti.'}</p></div></div>
  <div className="pomodoro-user-total"><div><span>Jami fokus</span><strong>{minuteText(entry.totalMinutes)}</strong></div><div><span>7 kunlik natija</span><strong>{minuteText(entry.weekMinutes)}</strong></div><div><span>Tugallangan sessiya</span><strong>{entry.totalSessions} ta</strong></div></div>
  <section className="pomodoro-days-detail"><header><div><span className="pomodoro-ranking-kicker">HAFTALIK KUNLIK TAQSIMOT</span><h3>Har kuni qancha o‘qidi?</h3></div><CalendarDays size={21}/></header><div className="pomodoro-days-chart">{entry.days.map(day=><div className="pomodoro-day-column" key={day.date}><div className="pomodoro-day-bar-wrap"><i style={{height:`${day.minutes?Math.max(8,day.minutes/max*100):3}%`}}/><span>{day.minutes?minuteText(day.minutes):'—'}</span></div><strong>{dayLabel(day.date)}</strong><small>{weekLabel(day.date)}</small></div>)}</div></section>
  <div className="pomodoro-user-note"><Sparkles size={17}/><span>Har bir tugallangan 25 daqiqalik fokus sessiyasi reytingga qo‘shiladi. Tanaffuslar hisoblanmaydi.</span></div>
 </Modal>;
}

function RankingRow({entry,onSelect,compact=false}:{entry:PomodoroRankingEntry;onSelect:(entry:PomodoroRankingEntry)=>void;compact?:boolean}){
 return <button className={`pomodoro-ranking-row ${entry.isMe?'is-me':''} ${compact?'compact':''}`} onClick={()=>onSelect(entry)} aria-label={`${entry.name} fokus profilini ochish`}><span className={`pomodoro-ranking-place place-${entry.rank}`}>{entry.rank<=3?<>{entry.rank===1?'🥇':entry.rank===2?'🥈':'🥉'}</>:`#${entry.rank}`}</span><span className="pomodoro-ranking-avatar"><AnimalSkin animal={entry.animal} cosmetic={entry.cosmetic}/>{entry.isOnline&&<i title="Onlayn"/>}</span><span className="pomodoro-ranking-person"><strong className="user-name-with-badge"><span className="user-name-text">{entry.name}</span><NameBadge badge={entry.nameBadge}/>{entry.isMe&&<small>Siz</small>}</strong><span>{entry.weekMinutes?`Hafta: ${minuteText(entry.weekMinutes)}`:'Hali fokus yo‘q'}</span></span><b className="pomodoro-ranking-minutes"><Clock3 size={15}/>{minuteText(entry.totalMinutes)}</b><ChevronRight size={17}/></button>;
}

export default function PomodoroLeaderboard({compact=false}:{compact?:boolean}){
 const [data,setData]=useState<PomodoroRankingResponse|null>(null),[selected,setSelected]=useState<PomodoroRankingEntry|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[version,setVersion]=useState(0);
 const timeZone=useMemo(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'}catch{return 'UTC'}},[]);
 useEffect(()=>{let active=true;const load=()=>{if(document.visibilityState==='hidden')return;setLoading(true);void api<PomodoroRankingResponse>(`pomodoro/leaderboard?tz=${encodeURIComponent(timeZone)}`).then(result=>{if(active){setData(result);setError('')}}).catch(e=>{if(active)setError((e as Error).message)}).finally(()=>{if(active)setLoading(false)})};load();const timer=setInterval(load,30000);const refresh=()=>{setVersion(value=>value+1)};window.addEventListener('focus',load);window.addEventListener('pandaprep-pomodoro-session',refresh);return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',load);window.removeEventListener('pandaprep-pomodoro-session',refresh)}},[timeZone,version]);
 const entries=data?.entries||[];
 const leaders=compact?entries.slice(0,5):entries;
 return <section className={`pomodoro-ranking-card ${compact?'is-compact':'is-full'}`} aria-label="Pomodoro fokus reytingi">
  {!compact&&<PageHeading eyebrow="PANDAPREP · FOCUS HALL OF FAME" title="Pomodoro reytingi" description="Haqiqiy tugallangan fokus sessiyalari bo‘yicha eng tirishqoq o‘quvchilar." action={<Button kind="secondary" disabled={loading} onClick={()=>setVersion(value=>value+1)}><RefreshCw size={17}/> Yangilash</Button>}/>} 
  <div className="pomodoro-ranking-banner"><div className="pomodoro-ranking-banner-panda"><span>✦</span><AnimalSkin animal="panda"/></div><div><span className="pomodoro-ranking-kicker"><Trophy size={14}/> HAFTALIK FOKUS ARENASI</span><h2>{compact?'Eng ko‘p fokus qilganlar':'Har bir daqiqa hisobda'}</h2><p>O‘zingni sinab ko‘r, do‘stlaring bilan birga kuchliroq bo‘l.</p></div><div className="pomodoro-ranking-count"><Users size={16}/><strong>{data?.total||0}</strong><span>o‘quvchi</span></div></div>
  {error?<Empty title="Fokus reytingi yuklanmadi" text={error} action={<Button onClick={()=>setVersion(value=>value+1)}>Qayta urinish</Button>}/>:loading&&!data?<p className="pomodoro-ranking-loading" role="status">Fokus reytingi yuklanmoqda…</p>:entries.length===0?<div className="pomodoro-ranking-empty"><Trophy size={26}/><strong>Hali fokus sessiyalari yo‘q</strong><span>Birinchi 25 daqiqalik fokusni tugatib, reytingda o‘zingni ko‘rsat!</span></div>:<>
   <div className="pomodoro-ranking-heading"><div><span className="pomodoro-ranking-kicker">{compact?'TOP O‘QUVCHILAR':'BARCHA FOKUSCHILAR'}</span><h3>{compact?'Rekordchilar':'Fokus bo‘yicha to‘liq reyting'}</h3></div><span>{entries.length} ta profil</span></div>
   {!compact&&leaders.slice(0,3).length>0&&<div className="pomodoro-podium">{[leaders[1],leaders[0],leaders[2]].map((entry,index)=>entry?<button key={entry.id} className={`pomodoro-podium-item podium-${entry.rank}`} onClick={()=>setSelected(entry)}><span className="pomodoro-podium-crown">{entry.rank===1?<Crown size={18}/>:entry.rank===2?'✦':'✧'}</span><AnimalSkin animal={entry.animal} cosmetic={entry.cosmetic}/><strong>{entry.name}</strong><small>{minuteText(entry.totalMinutes)}</small><b>#{entry.rank}</b></button>:<span key={index}/>)}</div>}
   <div className="pomodoro-ranking-list">{leaders.map(entry=><RankingRow key={entry.id} entry={entry} onSelect={setSelected} compact={compact}/>)}</div>
   {compact&&<button className="pomodoro-ranking-more" onClick={()=>navigate('rankings')}>To‘liq reytingni ko‘rish <ArrowRight size={16}/></button>}
  </>}
  {selected&&<UserDetails entry={selected} onClose={()=>setSelected(null)}/>} 
 </section>;
}
