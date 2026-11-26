import {t as tr} from './i18n';
import {MusicControls} from './music';
import {useEffect,useLayoutEffect,useRef} from 'react';
import {ArrowLeft,ArrowRight,Check,Clock3,Repeat2,Sparkles,Trophy,WifiOff,X} from 'lucide-react';
import {AnimalSkin,Button,FullscreenButton} from './components';
import {HostSoundToggle,SoundToggle,playAllWrongSound,playFeedback} from './sound';
import {navigate,useStore} from './store';
import RoundResults from './RoundResults';
import AnimatedLeaderboard from './AnimatedLeaderboard';
import {PersonalFinish,Podium} from './Celebration';
import {rankingDuration,usePresentation} from './results-motion';
import type {LiveRoom} from './results-types';
import './ResultsExperience.css';
import './ResultsStage.css';

// A dedicated screen, driven only by the server's closed-question state.
// Unmounting restores the app chrome and cancels the presentation clock.
export default function LiveResults({room,autoLeft,error,onNext,onAuto}:{room:LiveRoom;autoLeft:number;error:string;onNext:()=>void;onAuto:()=>void}){
 const {start,busy}=useStore(),result=room.roundResult!,final=room.status==='finished';
 const eventKey=`room:${room.code}:${room.round}:player:${room.meId||'host'}`;
 const motion=usePresentation(eventKey,room.host?rankingDuration(room.players.length):600),celebrating=final&&motion.done,played=useRef(false),heading=useRef<HTMLHeadingElement>(null),screen=useRef<HTMLDivElement>(null),footer=useRef<HTMLDivElement>(null);
 const reward=room.goldQuest?.event&&<section className="card gold-result-event" role="status"><span aria-hidden="true">{room.goldQuest.event.icon}</span><h2>{tr(room.goldQuest.event.title)}</h2><p>{tr(room.goldQuest.event.text)}</p></section>;
 const unit=room.gameMode==='gold-quest'?'oltin':'ball';
 const me=result.standings.find(p=>p.id===room.meId);
 useLayoutEffect(()=>{document.documentElement.classList.add('live-results-route');return()=>document.documentElement.classList.remove('live-results-route')},[]);
 useLayoutEffect(()=>{heading.current?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'})},[celebrating]);
 useLayoutEffect(()=>{const measure=()=>screen.current?.style.setProperty('--results-footer-height',`${footer.current?.getBoundingClientRect().height||80}px`);measure();if(typeof ResizeObserver==='undefined'||!footer.current)return;const observer=new ResizeObserver(measure);observer.observe(footer.current);return()=>observer.disconnect()},[celebrating]);
 useEffect(()=>{if(motion.elapsed>=200&&!motion.skipped&&!played.current){played.current=true;if(room.host&&result.total>0&&result.wrong===result.total)playAllWrongSound();else if(result.me&&result.me.chosen!==null)playFeedback(result.me.correct,result.me.wrongStreak??0)}},[motion.elapsed,motion.skipped,result.me?.correct]);
 return <div ref={screen} className={`room-results-screen results-experience ${room.host?'teacher-results':'phone-results'} ${celebrating?'celebration-screen':'ranking-screen'}`} data-screen={celebrating?'celebration':'ranking'} data-view={room.host?'teacher':'player'}>
  <div className="results-stage-art" aria-hidden="true"><i/><i/><span>✦</span><span>✧</span><span>✦</span></div>
  <header className="results-screen-header"><button className="text-link" onClick={()=>navigate('live')}><ArrowLeft size={18}/> {tr("Do‘stlar bilan")}</button><span className="results-room-code">{tr("XONA")} {room.code.slice(0,3)} {room.code.slice(3)} · {room.round+1}/{room.total}{room.controllerMode&&room.host?' · CONTROLLER MODE':''}</span><div className="results-screen-tools">{!final&&<MusicControls/>}{room.host?<HostSoundToggle/>:<SoundToggle/>}{room.host&&!final&&<button className={`auto-mode-toggle ${room.auto?'enabled':''}`} aria-pressed={room.auto} disabled={busy} onClick={onAuto}><Repeat2 size={17}/> {tr("Auto")} <span>{room.auto?tr('ON'):tr('OFF')}</span></button>}<FullscreenButton/></div></header>
  <div className="results-screen-content">
   <div className="results-screen-title"><span className="eyebrow"><Sparkles size={14}/>{final?tr('JONLI QUIZ YAKUNLANDI'):tr(`${room.round+1}-SAVOL YAKUNLANDI`)}</span><h1 ref={heading} tabIndex={-1}>{tr(room.host?(celebrating?'Birga nishonlaymiz!':final?'Yakuniy reyting':'Har javob — yangi imkoniyat!'):(celebrating?'Sarguzashtni yakunlading!':'Har javob bilan oldinga!'))}</h1><p>{tr(room.host?(celebrating?'Har bir ishtirokchi — bugungi sarguzashtning bir qismi.':final?'Oxirgi javob ballari qo‘shilmoqda. Keyin g‘oliblarni nishonlaymiz!':'Ballar qo‘shildi. Endi kim necha pog‘ona ko‘tarildi?'):(celebrating?'Mana sening haqiqiy natijalaring. Bugungi mehnatingni nishonla!':'Javobing va ballaring shu yerda. Umumiy reyting — ustoz doskasida.'))}</p><div className="results-hero-avatar" aria-hidden="true"><span>✦</span>{(me||result.standings[0])&&<AnimalSkin animal={(me||result.standings[0]).animal}/>}<Trophy size={26}/></div></div>
   {error&&<div className="connection-error" role="alert"><WifiOff size={17}/>{error} {tr("— qayta ulanmoqda...")}</div>}
   {celebrating?<>
    {room.host&&<Podium key={eventKey+':podium'} eventKey={eventKey+':podium'} standings={result.standings} meId={room.meId} unit={unit} autoStart/>}
    {room.host&&<section className="teacher-round-stats final-class-statistics" aria-label={tr("O‘yin statistikasi")}><div><b>{result.standings.length}</b><span>{tr("ishtirokchi")}</span></div><div><b>{room.total}</b><span>{tr("savol")}</span></div><div><Check size={22}/><b>{result.standings.reduce((sum,p)=>sum+p.correct,0)} / {room.total*result.standings.length}</b><span>{tr("jami to‘g‘ri javob")}</span></div></section>}
    {!room.host&&reward}
    {me&&<PersonalFinish player={me} total={room.total} learning={room.learning} unit={unit}/>}
    <details className="final-round-review"><summary>{room.host?tr('Oxirgi savol va barcha natijalar'):tr('Oxirgi javobimni ko‘rish')}</summary><div className="round-results-layout"><RoundResults result={result} final motion={motion} personalOnly={!room.host} unit={unit}/>{room.host&&<AnimatedLeaderboard standings={result.standings} previousStandings={result.previousStandings} meId={null} motion={{...motion,skipped:true}} final unit={unit}/>}</div></details>
   </>:room.host?<>
    <section className="teacher-round-stats" aria-label={tr("Sinf statistikasi")}><div><span className="class-accuracy">{result.percent}%</span><span>{tr("to‘g‘ri javob")}</span></div><div><Check size={22}/><b>{result.correct}</b><span>{tr("to‘g‘ri")}</span></div><div><X size={22}/><b>{result.wrong}</b><span>{tr("xato")}</span></div><div><Clock3 size={22}/><b>{result.unanswered}</b><span>{tr("javobsiz")}</span></div></section>
    <AnimatedLeaderboard standings={result.standings} previousStandings={result.previousStandings} meId={null} motion={motion} final={final} unit={unit}/>
    <details className="teacher-answer-review"><summary>{tr("To‘g‘ri javob va javoblar statistikasi")}</summary><RoundResults result={result} final={final} motion={motion} unit={unit}/></details>
   </>:<div className="phone-answer-result">{reward}<RoundResults result={result} final={final} motion={motion} personalOnly compact unit={unit}/></div>}
  </div>
  <div ref={footer} className="results-screen-footer">
   {!final?<>{room.auto?<p className="auto-countdown"><Repeat2 size={20}/> {tr("Keyingi savol")} {autoLeft} {tr("soniyadan keyin")}</p>:<p>{room.host?tr('Tayyor bo‘lgach, keyingi savolni oching.'):tr('Boshlovchi keyingi savolni ochishini kutyapmiz.')}</p>}{room.host&&<Button disabled={busy} onClick={onNext}>{tr("Keyingi savol")} <ArrowRight size={18}/></Button>}</>:celebrating?<div className="result-actions">
    {!room.host&&<Button kind="secondary" onClick={()=>navigate('mistakes')}>{tr("Xatolarimni ko‘rish")}</Button>}
    {!!room.learning?.weakTopics.length&&<Button disabled={busy} kind="secondary" onClick={()=>void start({mode:'solo',topics:room.learning!.weakTopics.map(t=>t.id),count:10,title:'Qayta ko‘rish uchun mavzular'})}>{tr("Shu mavzularni mashq qilish")}</Button>}
    <Button onClick={()=>navigate('topics/live')}>{tr("Yana o‘ynash")} <ArrowRight size={18}/></Button><Button kind="quiet" onClick={()=>navigate('home')}>{tr("Mening panelim")}</Button>
   </div>:<p>{tr("Natijalardan keyin nishonlash ekrani avtomatik ochiladi ✦")}</p>}
  </div>
 </div>;
}
