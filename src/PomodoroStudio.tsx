import {useEffect,useMemo,useRef,useState} from 'react';
import {Bell,Check,CheckCircle2,ChevronDown,ChevronUp,Clock3,Edit3,Lightbulb,Music2,Pause,PictureInPicture2,Play,Plus,RotateCcw,Settings2,Sparkles,Trash2,Volume2,VolumeX,X} from 'lucide-react';
import {api,getProfileId} from './store';
import './PomodoroStudio.css';

export type Mode='focus'|'short'|'long';
export type TimerStatus='idle'|'running'|'paused';
type Task={id:string;title:string;done:boolean;sessions:number};
type Session={id:string;completedAt:number;minutes:number;taskId:string|null};
type Durations=Record<Mode,number>;
export type TimerState={mode:Mode;status:TimerStatus;duration:number;remaining:number;deadline:number|null;cycle:number;activeTaskId:string|null;sound:boolean;autoBreak:boolean;autoBreakMigrated?:boolean};
export type SavedState={timer:TimerState;durations:Durations;tasks:Task[];sessions:Session[]};

const STORAGE_PREFIX='pandaprep:pomodoro:v1:';
let sharedStudyMusic:HTMLAudioElement|null=null;
let sharedLongBreakAlarm:HTMLAudioElement|null=null;
function getSharedStudyMusic(){
 if(typeof window==='undefined')return null;
 if(!sharedStudyMusic){sharedStudyMusic=new Audio('/audio/pomodoro-study.m4a');sharedStudyMusic.loop=true;sharedStudyMusic.preload='metadata';sharedStudyMusic.volume=.35;}
 return sharedStudyMusic;
}
function getLongBreakAlarm(){
 if(typeof window==='undefined')return null;
 if(!sharedLongBreakAlarm){sharedLongBreakAlarm=new Audio('/audio/pomodoro-long-break-alarm.mp3');sharedLongBreakAlarm.loop=true;sharedLongBreakAlarm.preload='auto';sharedLongBreakAlarm.volume=.8;}
 return sharedLongBreakAlarm;
}
function startLongBreakAlarm(){
 const player=getLongBreakAlarm();if(!player)return;
 player.currentTime=0;void player.play().then(()=>window.dispatchEvent(new Event('pandaprep-long-break-alarm'))).catch(()=>{});
}
function stopLongBreakAlarm(){
 if(sharedLongBreakAlarm){sharedLongBreakAlarm.pause();sharedLongBreakAlarm.currentTime=0;}
 if(typeof window!=='undefined')window.dispatchEvent(new Event('pandaprep-long-break-alarm-stop'));
}
const DEFAULT_DURATIONS:Durations={focus:25,short:5,long:20};
const DEFAULT_TASKS:Task[]=[
 {id:'sat-algebra',title:'SAT Math: Algebra',done:false,sessions:0},
 {id:'english-shadowing',title:'English: Shadowing',done:false,sessions:0},
 {id:'arabic-words',title:'Arabic: Yangi so‘zlar',done:false,sessions:0},
];
export const MODE_LABELS:Record<Mode,{title:string;short:string;icon:string;hint:string}>= {
 focus:{title:'Diqqat',short:'Diqqat vaqti',icon:'🎯',hint:'25 daqiqa diqqat bilan o‘rganish'},
 short:{title:'Qisqa dam',short:'Qisqa tanaffus',icon:'☕',hint:'5 daqiqa yengil tanaffus'},
 long:{title:'Uzun dam',short:'Katta tanaffus',icon:'🛋️',hint:'4 sikldan keyin 15–30 daqiqa dam'},
};
const modeSeconds=(mode:Mode,durations:Durations)=>durations[mode]*60;
const dateKey=(stamp:number)=>{const date=new Date(stamp);return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`};
const emptyTimer=(durations:Durations):TimerState=>({mode:'focus',status:'idle',duration:durations.focus,remaining:durations.focus*60,deadline:null,cycle:0,activeTaskId:null,sound:true,autoBreak:true,autoBreakMigrated:true});
const loadState=():SavedState=>{
 const durations={...DEFAULT_DURATIONS};
 const fallback:SavedState={timer:emptyTimer(durations),durations,tasks:DEFAULT_TASKS,sessions:[]};
 try{
  const raw=localStorage.getItem(STORAGE_PREFIX+getProfileId());
  if(!raw)return fallback;
  const saved=JSON.parse(raw) as Partial<SavedState>;
  const nextDurations={...durations,...(saved.durations||{})};
  const timer={...emptyTimer(nextDurations),...(saved.timer||{}),autoBreak:saved.timer?.autoBreakMigrated===true?saved.timer.autoBreak!==false:true,autoBreakMigrated:true};
  if(timer.status==='running'&&timer.deadline){
   timer.remaining=Math.max(0,Math.ceil((timer.deadline-Date.now())/1000));
  }
  return {timer,durations:nextDurations,tasks:Array.isArray(saved.tasks)?saved.tasks:fallback.tasks,sessions:Array.isArray(saved.sessions)?saved.sessions:[]};
 }catch{return fallback}
};

export function useSavedPomodoro(initialExpanded=false){
 const [saved,setSaved]=useState<SavedState>(loadState);
 const [now,setNow]=useState(Date.now());
 const [notice,setNotice]=useState<string|null>(null);
 const [expanded,setExpanded]=useState(initialExpanded);
 const [newTask,setNewTask]=useState('');
 const [editingTaskId,setEditingTaskId]=useState<string|null>(null);
 const [editingText,setEditingText]=useState('');
 const wakeLock=useRef<{released:boolean;release:()=>Promise<void>}|null>(null);
 const audio=useRef<AudioContext|null>(null);
 const completionLock=useRef(false);
 const channel=useRef<BroadcastChannel|null>(null);
 const key=STORAGE_PREFIX+getProfileId();
 const remaining=saved.timer.status==='running'&&saved.timer.deadline?Math.max(0,Math.ceil((saved.timer.deadline-now)/1000)):saved.timer.remaining;

 const persist=(next:SavedState)=>{setSaved(next);try{localStorage.setItem(key,JSON.stringify(next));channel.current?.postMessage({type:'state',key,state:next})}catch{}};
 useEffect(()=>{
  const receive=(next:SavedState)=>{setSaved(next);setNow(Date.now())};
  const storage=(event:StorageEvent)=>{if(event.key===key&&event.newValue)try{receive(JSON.parse(event.newValue) as SavedState)}catch{}};
  window.addEventListener('storage',storage);
  try{const bc=new BroadcastChannel('pandaprep-pomodoro');channel.current=bc;bc.onmessage=event=>{if(event.data?.type==='state'&&event.data.key===key)receive(event.data.state as SavedState)}}catch{}
  return()=>{window.removeEventListener('storage',storage);channel.current?.close();channel.current=null};
 },[key]);
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(saved))}catch{}},[saved,key]);
 useEffect(()=>{
  if(saved.timer.status!=='running')return;
  const tick=window.setInterval(()=>setNow(Date.now()),500);
  setNow(Date.now());
  return()=>window.clearInterval(tick);
 },[saved.timer.status,saved.timer.deadline]);
 useEffect(()=>{
  const onVisibility=()=>{setNow(Date.now());if(document.visibilityState==='visible'&&saved.timer.status==='running')void requestWakeLock()};
  document.addEventListener('visibilitychange',onVisibility);
  return()=>document.removeEventListener('visibilitychange',onVisibility);
 });
 useEffect(()=>{
  if(saved.timer.status==='running'&&remaining<=0&&!completionLock.current){
   completionLock.current=true;
   completePhase();
   window.setTimeout(()=>{completionLock.current=false},800);
  }
 },[remaining,saved.timer.status]);
 useEffect(()=>{if(saved.timer.status!=='running')void releaseWakeLock()},[saved.timer.status]);

 async function requestWakeLock(){
  if(!('wakeLock' in navigator)||document.visibilityState==='hidden')return;
  try{
   if(wakeLock.current&&!wakeLock.current.released)return;
   const lock=await (navigator as Navigator & {wakeLock?:{request:(type:'screen')=>Promise<{released:boolean;release:()=>Promise<void>}>}}).wakeLock?.request('screen');
   if(lock)wakeLock.current=lock;
  }catch{}
 }
 async function releaseWakeLock(){if(wakeLock.current){try{await wakeLock.current.release()}catch{}wakeLock.current=null}}
 function ensureAudio(){
  try{const AudioCtor=window.AudioContext||((window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext);if(!AudioCtor)return null;const ctx=audio.current||new AudioCtor();audio.current=ctx;if(ctx.state==='suspended')void ctx.resume();return ctx}catch{return null}
 }
 function chime(){
  if(!saved.timer.sound)return;
  const ctx=ensureAudio();if(!ctx)return;
  const start=ctx.currentTime;
  [0,0.22,0.44].forEach((offset,index)=>{const oscillator=ctx.createOscillator(),gain=ctx.createGain();oscillator.type='sine';oscillator.frequency.value=index===2?880:660;gain.gain.setValueAtTime(.0001,start+offset);gain.gain.exponentialRampToValueAtTime(.12,start+offset+.03);gain.gain.exponentialRampToValueAtTime(.0001,start+offset+.18);oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start(start+offset);oscillator.stop(start+offset+.2)});
 }
 function notify(title:string,body:string){
  if(!('Notification'in window)||Notification.permission!=='granted')return;
  try{new Notification(title,{body,icon:'/logo.png',tag:'pandaprep-pomodoro'})}catch{}
 }
 function updateTimer(patch:Partial<TimerState>){persist({...saved,timer:{...saved.timer,...patch}})}
 function startTimer(){
  ensureAudio();
  const seconds=Math.max(1,remaining||modeSeconds(saved.timer.mode,saved.durations));
  updateTimer({status:'running',remaining:seconds,deadline:Date.now()+seconds*1000,duration:modeSeconds(saved.timer.mode,saved.durations)});
  void requestWakeLock();
 }
 function pauseTimer(){const left=Math.max(0,remaining);updateTimer({status:'paused',remaining:left,deadline:null});void releaseWakeLock()}
 function resetTimer(){const seconds=modeSeconds(saved.timer.mode,saved.durations);updateTimer({status:'idle',remaining:seconds,deadline:null,duration:seconds});setNotice(null);void releaseWakeLock()}
 function chooseMode(mode:Mode){const seconds=modeSeconds(mode,saved.durations);updateTimer({mode,status:'idle',remaining:seconds,deadline:null,duration:seconds})}
 function completePhase(){
  const lockKey=`${key}:completion`,stamp=Date.now();
  try{const current=Number(localStorage.getItem(lockKey)||0);if(stamp-current<2000)return;localStorage.setItem(lockKey,String(stamp))}catch{}
  const phase=saved.timer.mode;
  chime();
  notify(phase==='focus'?'Fokus tugadi 🎯':'Tanaffus tugadi 🐼',phase==='focus'?'Zo‘r ish! Endi bir oz dam oling.':'Yangi fokus sessiyasiga tayyormisiz?');
  if(phase==='focus'){
   const taskId=saved.timer.activeTaskId;
   const session={id:crypto.randomUUID(),completedAt:Date.now(),minutes:saved.durations.focus,taskId};
   const sessions=[...saved.sessions,session];
   const tasks=saved.tasks.map(task=>task.id===taskId?{...task,sessions:task.sessions+1}:task);
   const nextCycle=Math.min(4,saved.timer.cycle+1);
   const nextMode:Mode=nextCycle===4?'long':'short';
   const seconds=modeSeconds(nextMode,saved.durations);
   const nextStatus=saved.timer.autoBreak?'running':'paused';
   persist({durations:saved.durations,sessions,tasks,timer:{...saved.timer,mode:nextMode,status:nextStatus,remaining:seconds,deadline:nextStatus==='running'?Date.now()+seconds*1000:null,duration:seconds,cycle:nextCycle}});
   void api('pomodoro/sessions',session).then(()=>window.dispatchEvent(new Event('pandaprep-pomodoro-session'))).catch(()=>{});
   setNotice(nextCycle===4?'Ajoyib! 4 ta fokus tugadi. 20 daqiqalik katta tanaffus avtomatik boshlandi.':'Ajoyib! Fokus sessiyasi tugadi. Keyingi tanaffus avtomatik boshlandi.');
  }else{
   if(phase==='long')startLongBreakAlarm();
   const seconds=modeSeconds(phase==='short'?'focus':'focus',saved.durations);
   const nextStatus=saved.timer.autoBreak?'running':'paused';
   persist({...saved,timer:{...saved.timer,mode:'focus',cycle:phase==='long'?0:saved.timer.cycle,status:nextStatus,remaining:seconds,deadline:nextStatus==='running'?Date.now()+seconds*1000:null,duration:seconds}});
   setNotice(phase==='long'?'Katta tanaffus tugadi. Yangi fokusga qaytamiz!':'Tanaffus tugadi. Yana bir fokusni boshlaymizmi?');
  }
 }
 function finishTimer(){
  if(saved.timer.status==='idle')return;
  if(saved.timer.mode!=='focus')return;
  const elapsedSeconds=Math.max(0,saved.timer.duration-remaining),minutes=Math.floor(elapsedSeconds/60);
  if(minutes<1){resetTimer();setNotice('Sessiya 1 daqiqaga yetmadi, natija reytingga yozilmadi.');return}
  const taskId=saved.timer.activeTaskId,session={id:crypto.randomUUID(),completedAt:Date.now(),minutes,taskId};
  const tasks=saved.tasks.map(task=>task.id===taskId?{...task,sessions:task.sessions+1}:task);
  const nextCycle=Math.min(4,saved.timer.cycle+1),nextMode:Mode=nextCycle===4?'long':'short',seconds=modeSeconds(nextMode,saved.durations),nextStatus=saved.timer.autoBreak?'running':'paused';
  persist({durations:saved.durations,sessions:[...saved.sessions,session],tasks,timer:{...saved.timer,mode:nextMode,cycle:nextCycle,status:nextStatus,remaining:seconds,deadline:nextStatus==='running'?Date.now()+seconds*1000:null,duration:seconds}});
  void releaseWakeLock();
  void api('pomodoro/sessions',session).then(()=>window.dispatchEvent(new Event('pandaprep-pomodoro-session'))).catch(()=>{});
  setNotice(nextCycle===4?`Sessiya tugadi. ${minutes} daqiqa qo‘shildi — Uzun dam avtomatik boshlandi.`:`Sessiya tugadi. ${minutes} daqiqa qo‘shildi — keyingi tanaffus boshlandi.`);
 }
 function addTask(){const title=newTask.trim();if(!title)return;persist({...saved,tasks:[...saved.tasks,{id:crypto.randomUUID(),title,done:false,sessions:0}]});setNewTask('')}
 function updateTask(id:string,patch:Partial<Task>){persist({...saved,tasks:saved.tasks.map(task=>task.id===id?{...task,...patch}:task)})}
 function selectTask(id:string){updateTimer({activeTaskId:id})}
 function toggleSound(){updateTimer({sound:!saved.timer.sound})}
 function toggleAutoBreak(){updateTimer({autoBreak:!saved.timer.autoBreak})}
 function removeTask(id:string){persist({...saved,tasks:saved.tasks.filter(task=>task.id!==id),timer:{...saved.timer,activeTaskId:saved.timer.activeTaskId===id?null:saved.timer.activeTaskId}})}
 function updateDuration(mode:Mode,value:string){const minimum=mode==='long'?15:1;const maximum=mode==='short'?30:60;const minutes=Math.max(minimum,Math.min(maximum,Number(value)||minimum));const durations={...saved.durations,[mode]:minutes};const patch=saved.timer.mode===mode&&saved.timer.status!=='running'?{duration:minutes*60,remaining:minutes*60}:{};persist({...saved,durations,timer:{...saved.timer,...patch}})}
 const today=dateKey(Date.now());
 const todaySessions=saved.sessions.filter(session=>dateKey(session.completedAt)===today);
 const week=useMemo(()=>Array.from({length:7},(_,index)=>{const day=new Date();day.setHours(12,0,0,0);day.setDate(day.getDate()-6+index);const key=dateKey(day.getTime());const minutes=saved.sessions.filter(session=>dateKey(session.completedAt)===key).reduce((sum,session)=>sum+session.minutes,0);return {key,minutes,label:['Ya','Du','Se','Cho','Pa','Ju','Sha'][day.getDay()]}}),[saved.sessions]);
 const weekTotal=week.reduce((sum,day)=>sum+day.minutes,0),maxMinutes=Math.max(30,...week.map(day=>day.minutes));
 async function requestNotifications(){if('Notification'in window&&Notification.permission==='default')try{await Notification.requestPermission()}catch{}}
 return {saved,remaining,notice,setNotice,expanded,setExpanded,newTask,setNewTask,editingTaskId,setEditingTaskId,editingText,setEditingText,startTimer:()=>{void requestNotifications();startTimer()},pauseTimer,resetTimer,finishTimer,chooseMode,updateTask,selectTask,toggleSound,toggleAutoBreak,removeTask,updateDuration,addTask,todaySessions,week,weekTotal,maxMinutes};
}

function TimerRing({remaining,duration,mode}:{remaining:number;duration:number;mode:Mode}){
 const circumference=2*Math.PI*100,progress=Math.max(0,Math.min(1,remaining/Math.max(duration,1))),offset=circumference*(1-progress);
 return <div className="pomodoro-ring-wrap"><svg className="pomodoro-ring" viewBox="0 0 236 236" role="img" aria-label={`${MODE_LABELS[mode].title}: ${Math.floor(remaining/60).toString().padStart(2,'0')}:${(remaining%60).toString().padStart(2,'0')}`}><defs><linearGradient id="pomodoro-gradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#4263FF"/><stop offset="100%" stopColor="#7138F5"/></linearGradient></defs><circle className="pomodoro-ring-track" cx="118" cy="118" r="100"/><circle className="pomodoro-ring-value" cx="118" cy="118" r="100" style={{stroke:'url(#pomodoro-gradient)',strokeDasharray:circumference,strokeDashoffset:offset}}/></svg><div className="pomodoro-ring-content"><span className="pomodoro-ring-emoji">{mode==='focus'?'🍅':mode==='short'?'☕':'🛋️'}</span><strong>{Math.floor(remaining/60).toString().padStart(2,'0')}:{(remaining%60).toString().padStart(2,'0')}</strong><span>{MODE_LABELS[mode].title} vaqti</span></div></div>
}

export default function PomodoroStudio({initialExpanded=false,onOpenPage}:{initialExpanded?:boolean;onOpenPage?:()=>void}={}){
 const {saved,remaining,notice,setNotice,expanded,setExpanded,newTask,setNewTask,editingTaskId,setEditingTaskId,editingText,setEditingText,startTimer,pauseTimer,resetTimer,finishTimer,chooseMode,updateTask,selectTask,toggleSound,toggleAutoBreak,removeTask,updateDuration,addTask,todaySessions,week,weekTotal,maxMinutes}=useSavedPomodoro(initialExpanded);
 const musicRef=useRef<HTMLAudioElement|null>(null),[musicOn,setMusicOn]=useState(()=>Boolean(sharedStudyMusic&&!sharedStudyMusic.paused));
 const [alarmPlaying,setAlarmPlaying]=useState(()=>Boolean(sharedLongBreakAlarm&&!sharedLongBreakAlarm.paused));
 useEffect(()=>{const player=getSharedStudyMusic();musicRef.current=player;setMusicOn(Boolean(player&&!player.paused));return()=>{musicRef.current=null}},[]);
 useEffect(()=>{const onStart=()=>setAlarmPlaying(true),onStop=()=>setAlarmPlaying(false);window.addEventListener('pandaprep-long-break-alarm',onStart);window.addEventListener('pandaprep-long-break-alarm-stop',onStop);return()=>{window.removeEventListener('pandaprep-long-break-alarm',onStart);window.removeEventListener('pandaprep-long-break-alarm-stop',onStop)}},[]);
 async function toggleMusic(){const player=musicRef.current;if(!player)return;if(musicOn){player.pause();setMusicOn(false);return}try{await player.play();setMusicOn(true)}catch{setNotice('Musiqani boshlash uchun tugmani yana bosing.')}}
 const {timer,durations,tasks}=saved;
 const activeTask=tasks.find(task=>task.id===timer.activeTaskId);
 const advice=timer.status==='running'?(timer.mode==='focus'?'Bitta vazifaga diqqat qil — sen uddalaysan!':'Dam olish ham o‘rganishning bir qismi.'):timer.cycle===0?'Oz-ozdan, lekin muntazam o‘rgan!':'Zo‘r! Yana bitta fokus siklini tugatamizmi?';
 const formattedToday=todaySessions.reduce((sum,session)=>sum+session.minutes,0);
 return <section className={`pomodoro-studio ${expanded?'is-expanded':'is-mini'}`} aria-labelledby="pomodoro-title">
  <div className="pomodoro-topline"><div><span className="pomodoro-kicker"><Clock3 size={14}/> PANDAPREP · FOCUS STUDIO</span><h2 id="pomodoro-title">Fokus vaqti <span>🎯</span></h2><p>Bugun bir qadam oldinga!</p></div><div className="pomodoro-top-actions"><span className={`pomodoro-status ${timer.status}`}><i/>{timer.status==='running'?'Ishlayapti':timer.status==='paused'?'Pauzada':'Tayyor'}</span><button className="pomodoro-expand" onClick={()=>window.dispatchEvent(new Event('pandaprep-pomodoro-pip'))} aria-label="Picture-in-Picture floating taymerni ochish" title="Floating taymer"><PictureInPicture2 size={16}/> PiP</button><button className="pomodoro-expand" onClick={()=>setExpanded(value=>!value)} aria-expanded={expanded}>{expanded?<><ChevronUp size={16}/> Yig‘ish</>:<>Studio’ni ochish <ChevronDown size={16}/></>}</button></div></div>
  {expanded?<>
   <div className="pomodoro-expanded-grid">
    <div className="pomodoro-main-column">
     <div className="pomodoro-modes" role="tablist" aria-label="Pomodoro rejimlari">{(['focus','short','long'] as Mode[]).map(mode=><button key={mode} role="tab" aria-selected={timer.mode===mode} className={timer.mode===mode?'active':''} onClick={()=>chooseMode(mode)}><span>{MODE_LABELS[mode].icon}</span><strong>{MODE_LABELS[mode].title}</strong><small>{durations[mode]} daq</small></button>)}</div>
     <div className="pomodoro-focus-card"><TimerRing remaining={remaining} duration={timer.duration} mode={timer.mode}/><div className="pomodoro-focus-controls"><div className="pomodoro-panda-stage"><span className="pomodoro-panda-orbit"/><img src="/images/pandaprep-hero-panda.webp" alt="Kitob o‘qiyotgan PandaPrep pandasi"/><span className="pomodoro-spark spark-a">✦</span><span className="pomodoro-spark spark-b">✧</span></div><div className="pomodoro-selected-task">{activeTask?<><span>Tanlangan vazifa</span><strong>{activeTask.title}</strong></>:<><span>Vazifa tanlanmagan</span><strong>Hozircha umumiy fokus</strong></>}</div><div className="pomodoro-actions"><button className="pomodoro-primary-action" onClick={timer.status==='running'?pauseTimer:startTimer}>{timer.status==='running'?<><Pause size={18}/> Pauza</>:<><Play size={18}/> {timer.status==='paused'?'Davom ettirish':'Boshlash'}</>}</button><div className="pomodoro-secondary-actions"><button onClick={resetTimer} title="Qayta boshlash" aria-label="Qayta boshlash"><RotateCcw size={18}/></button><button onClick={toggleSound} className="pomodoro-sound" title={timer.sound?'Ovozni o‘chirish':'Ovozni yoqish'} aria-label={timer.sound?'Ovozni o‘chirish':'Ovozni yoqish'}>{timer.sound?<Volume2 size={19}/>:<VolumeX size={19}/>}</button></div></div><div className="pomodoro-cycle"><div><strong>Bugungi sikl</strong><span>{timer.cycle} / 4</span></div><div className="pomodoro-dots" aria-label={`${timer.cycle} ta fokus sikli tugagan`}>{[0,1,2,3].map(index=><i className={index<timer.cycle?'done':''} key={index}>{index<timer.cycle?<Check size={13}/>:''}</i>)}</div><small>4 ta fokusdan keyin katta tanaffus</small></div></div></div>
    </div>
    <aside className="pomodoro-side-column"><section className="pomodoro-task-card"><div className="pomodoro-card-heading"><div><span className="pomodoro-eyebrow">BUGUNGI REJA</span><h3>Vazifalarga e’tiborli bo‘l!</h3></div><span className="pomodoro-card-icon">✓</span></div><div className="pomodoro-task-list">{tasks.map(task=><div className={`pomodoro-task-row ${task.id===timer.activeTaskId?'selected':''}`} key={task.id}><button className={`pomodoro-check ${task.done?'done':''}`} onClick={()=>updateTask(task.id,{done:!task.done})} aria-label={`${task.title} ${task.done?'bajarilmagan deb belgilash':'bajarildi deb belgilash'}`}><Check size={15}/></button>{editingTaskId===task.id?<input autoFocus value={editingText} onChange={event=>setEditingText(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){updateTask(task.id,{title:editingText.trim()||task.title});setEditingTaskId(null)}}} onBlur={()=>{updateTask(task.id,{title:editingText.trim()||task.title});setEditingTaskId(null)}}/>:<button className={`pomodoro-task-title ${task.done?'done':''}`} onClick={()=>selectTask(task.id)}>{task.title}<small>{task.sessions} fokus</small></button>}<button className="pomodoro-task-menu" onClick={()=>{setEditingTaskId(task.id);setEditingText(task.title)}} aria-label={`${task.title} tahrirlash`}><Edit3 size={15}/></button><button className="pomodoro-task-delete" onClick={()=>removeTask(task.id)} aria-label={`${task.title} o‘chirish`}><Trash2 size={15}/></button><button className="pomodoro-task-select" onClick={()=>selectTask(task.id)} aria-label={`${task.title}ni tanlash`}/></div>)}</div><div className="pomodoro-add-task"><input value={newTask} onChange={event=>setNewTask(event.target.value)} onKeyDown={event=>{if(event.key==='Enter')addTask()}} placeholder="Yangi vazifa nomi…" aria-label="Yangi vazifa nomi"/><button onClick={addTask} aria-label="Vazifa qo‘shish"><Plus size={18}/></button></div></section><section className="pomodoro-tip-card"><div className="pomodoro-tip-title"><Lightbulb size={19}/><h3>Panda maslahat beradi</h3></div><div className="pomodoro-tip-body"><img src="/images/pandaprep-hero-panda.webp" alt="Panda maslahat bermoqda"/><div><strong>{advice}</strong><p>{timer.mode==='focus'?'Multitasking emas, chuqur fokus — haqiqiy natija beradi.':'Ko‘zingni dam oldir, suv ich va keyingi bosqichga tayyorlan.'}</p></div></div></section></aside>
   </div>
   <div className="pomodoro-bottom-grid"><section className="pomodoro-stat-card"><span className="pomodoro-stat-icon"><Clock3 size={21}/></span><div><span>Bugungi fokus</span><strong>{formattedToday} <small>daq</small></strong><em>{todaySessions.length?`${todaySessions.length} ta tugallangan sessiya`:'Hali sessiya yo‘q'}</em></div></section><section className="pomodoro-stat-card"><span className="pomodoro-stat-icon"><Sparkles size={21}/></span><div><span>Bajarilgan sikl</span><strong>{todaySessions.length} <small>ta</small></strong><em>Reja: 4 ta</em></div></section><section className="pomodoro-week-card"><div className="pomodoro-card-heading"><div><span className="pomodoro-eyebrow">NATIJANGNI KUZAT</span><h3>Haftalik natija</h3></div><span className="pomodoro-total-pill">Jami: {weekTotal} daq</span></div><div className="pomodoro-chart">{week.map(day=><div className="pomodoro-chart-column" key={day.key}><div className="pomodoro-chart-bar-wrap"><i style={{height:`${day.minutes?Math.max(8,day.minutes/maxMinutes*100):4}%`}} title={`${day.minutes} daqiqa`}/></div><span>{day.label}</span></div>)}</div></section><section className="pomodoro-distraction-card"><span className="pomodoro-stat-icon"><Bell size={20}/></span><div><span>Chalg‘ituvchilar</span><p>Fokusni buzadigan omillarni o‘yin vaqtingga aralashtirma.</p></div></section></div>
   <details className="pomodoro-settings"><summary><Settings2 size={16}/> Taymer sozlamalari</summary><div><label>Diqqat <input type="number" min="1" max="60" value={durations.focus} onChange={event=>updateDuration('focus',event.target.value)}/></label><label>Qisqa dam <input type="number" min="1" max="30" value={durations.short} onChange={event=>updateDuration('short',event.target.value)}/></label><label>Uzun dam <input type="number" min="15" max="30" value={durations.long} onChange={event=>updateDuration('long',event.target.value)}/></label><label className="pomodoro-setting-toggle"><input type="checkbox" checked={timer.autoBreak} onChange={toggleAutoBreak}/> Tanaffusni avtomatik boshlash</label><span><Bell size={14}/> Vaqt tugaganda qisqa signal beriladi; ekran uyg‘oq qolishi qo‘llanadi.</span></div></details>
  </>:<div className="pomodoro-mini-body"><TimerRing remaining={remaining} duration={timer.duration} mode={timer.mode}/><div className="pomodoro-mini-copy"><span className="pomodoro-mini-mode">{MODE_LABELS[timer.mode].icon} {MODE_LABELS[timer.mode].short} · {durations[timer.mode]} daqiqa</span><strong>{Math.floor(remaining/60).toString().padStart(2,'0')}:{(remaining%60).toString().padStart(2,'0')}</strong><p>{activeTask?activeTask.title:'Vazifani tanlab, fokusni boshlang.'}</p><div className="pomodoro-mini-actions"><button className="pomodoro-primary-action" onClick={timer.status==='running'?pauseTimer:startTimer}>{timer.status==='running'?<><Pause size={16}/> Pauza</>:<><Play size={16}/> {timer.status==='paused'?'Davom ettirish':'Boshlash'}</>}</button><button onClick={resetTimer} aria-label="Qayta boshlash"><RotateCcw size={17}/></button></div></div><div className="pomodoro-mini-panda"><span/><img src="/images/pandaprep-hero-panda.webp" alt="PandaPrep pandasi"/></div></div>}
  {notice&&<div className="pomodoro-notice" role="status"><span><Bell size={17}/>{notice}</span><button onClick={()=>setNotice(null)} aria-label="Xabarni yopish"><X size={15}/></button></div>}
 <button className={`pomodoro-music-toggle ${musicOn?'active':''}`} onClick={()=>void toggleMusic()}>{musicOn?<Pause size={15}/>:<Music2 size={15}/>} {musicOn?'O‘qish musiqasi yoqilgan':'O‘qish musiqasini yoqish'}</button>
 {onOpenPage&&<button className="pomodoro-page-link" onClick={onOpenPage}>Pomodoro’ni Ta’lim bo‘limida ochish <ChevronDown size={15}/></button>}
 {timer.status!=='idle'&&timer.mode==='focus'&&<button className="pomodoro-finish-button" onClick={finishTimer}><CheckCircle2 size={16}/> Sessiyani tugatish</button>}
 {alarmPlaying&&<button className="pomodoro-alarm-stop" onClick={stopLongBreakAlarm}><VolumeX size={16}/> Alarmni o‘chirish</button>}
 </section>;
}
