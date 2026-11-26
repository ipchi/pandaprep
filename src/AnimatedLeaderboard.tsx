import {t as tr,locale} from './i18n';
import {ArrowDown,ArrowUp,Minus,Sparkles,Trophy} from 'lucide-react';
import {AnimalSkin,Button} from './components';
import type {Standing} from './results-types';
import {movementMessage} from './results-types';
import type {Presentation} from './results-motion';
import {scoreProgress} from './results-motion';
import {useEffect,useLayoutEffect,useRef} from 'react';
import {playResultSound} from './sound';
import './ResultsExperience.css';

const points=(n:number)=>new Intl.NumberFormat(locale()).format(n);
export default function AnimatedLeaderboard({standings,previousStandings,meId,motion,final=false,unit='ball'}:{standings:Standing[];previousStandings:Standing[];meId:string|null;motion:Presentation;final?:boolean;unit?:string}){
 const moving=motion.elapsed>=1500,highlight=motion.elapsed>=2300,progress=scoreProgress(motion.elapsed),count=1-(1-progress)**3;
 const order=moving?standings:previousStandings,previous=new Map(previousStandings.map(p=>[p.id,p]));
 const me=standings.find(p=>p.id===meId),beforeMe=me?previous.get(me.id)||me:null,tied=standings.some(p=>p.tied),played=useRef(false);
 const scene=useRef<HTMLElement>(null),scroll=useRef<HTMLDivElement>(null),manualScroll=useRef(false);
 useLayoutEffect(()=>{
  const list=scroll.current;if(!list)return;
  list.scrollTop=motion.skipped||motion.reduced?0:Math.max(0,list.scrollHeight-list.clientHeight);

 },[]);
 useLayoutEffect(()=>{
  const list=scroll.current;if(!list||manualScroll.current)return;
  const progress=motion.done||motion.skipped||motion.reduced?1:Math.min(1,Math.max(0,(motion.elapsed-700)/(motion.duration-700)));
  list.scrollTop=Math.max(0,list.scrollHeight-list.clientHeight)*(1-progress);
 },[motion.elapsed,motion.done,motion.skipped,motion.reduced,motion.duration]);
 useEffect(()=>{if(moving&&!motion.skipped&&!played.current){played.current=true;if(me&&(me.previousRank??me.rank)>me.rank)playResultSound('climb')}},[moving,motion.skipped,me]);
 return <section ref={scene} className={`card animated-leaderboard leaderboard ${motion.skipped?'motion-static':''}`} aria-labelledby="leaderboard-title" data-players={standings.length} data-phase={motion.done?'settled':highlight?'highlight':moving?'moving':motion.elapsed>=700?'counting':'previous'}>
  <div className="section-heading"><div><span className="eyebrow">{final?tr('YAKUNIY NATIJALAR'):tr('HAR BIR JAVOB — YANGI IMKONIYAT')}</span><h2 id="leaderboard-title"><Trophy size={22}/>{final?tr('Yakuniy reyting'):tr('Jonli reyting')}</h2></div>{!motion.done&&<Button kind="quiet" onClick={motion.skip}>{tr("Animatsiyani o‘tkazish")}</Button>}</div>
  {me&&beforeMe&&<div className="rank-personal"><span className="avatar-circle"><AnimalSkin animal={me.animal}/></span><div><strong>{tr("Sening natijang")} <span className="you-pill">{tr("SEN")}</span></strong><p>{motion.done?tr(movementMessage(me)):tr('Natijalar yangilanmoqda…')}</p></div><b><span aria-hidden="true">{(moving?me:beforeMe).tied?tr('Teng '):tr('')}{moving?me.rank:beforeMe.rank}</span><span className="sr-only">{me.tied?tr('Teng '):tr('')}{me.rank}</span><small>{tr("o‘rin")}</small></b><b><span aria-hidden="true">{points(motion.done?me.score:Math.round(beforeMe.score+(me.score-beforeMe.score)*count))}</span><span className="sr-only">{points(me.score)}</span><small>{unit}</small></b></div>}
  <div ref={scroll} className="leaderboard-scroll" tabIndex={0} aria-label={tr("Barcha ishtirokchilarning reytingi")} onWheel={()=>{manualScroll.current=true}} onTouchStart={()=>{manualScroll.current=true}} onPointerDown={()=>{manualScroll.current=true}} onKeyDown={e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))manualScroll.current=true}}><ol className="leaderboard-track" style={{height:`calc(${standings.length} * var(--standing-height))`}}>
   {order.map((display,index)=>{
    const player=standings.find(p=>p.id===display.id)!;const before=previous.get(player.id)||player,delta=before.rank-player.rank,climber=delta>0;
    const score=motion.done?player.score:Math.round(before.score+(player.score-before.score)*count);
    return <li key={player.id} data-player-id={player.id} data-score={player.score} data-rank={player.rank} className={`standing-slot ${climber&&moving?'is-climbing':''} ${player.id===meId?'is-you':''}`} style={{transform:`translateY(calc(${index} * var(--standing-height)))`}}>
     <div className={`standing-row leader-row rank-${moving?player.rank:before.rank}`}><span className="standing-rank" aria-label={`${player.rank}-o‘rin${player.tied?', teng ball':''}`}>{moving?player.rank:before.rank}{(moving?player:before).tied&&<small>{tr("TENG")}</small>}</span><span className="avatar-circle"><AnimalSkin animal={player.animal}/></span><span className="standing-name"><strong title={player.name}>{player.name}</strong>{player.id===meId&&<span className="you-pill">{tr("SEN")}</span>}<small>{final?tr(`${player.correct} to‘g‘ri · ${player.percent}%`):tr('Ishtirokchi')}</small></span>
      <span className={`standing-gain ${player.roundPoints<0?'negative':''} ${motion.elapsed>=400?'shown':''}`} aria-label={`Bu savolda ${player.roundPoints} ${unit}`}>{player.roundPoints>=0?'+':''}{points(player.roundPoints)}</span>
      <strong className="standing-score"><span aria-hidden="true">{points(score)}</span><span className="sr-only">{points(player.score)}</span><small>{unit}</small></strong>
      <span className={`standing-movement ${moving?'shown':''}`} aria-label={delta>0?`${delta} pog‘ona ko‘tarildi`:delta<0?`${-delta} pog‘ona tushdi`:'O‘rni saqlandi'}>{delta>0?<><ArrowUp size={25} strokeWidth={4.5}/>{delta}</>:delta<0?<><ArrowDown size={23} strokeWidth={4}/>{-delta}</>:<Minus size={18} strokeWidth={3.5}/>}</span>
      {climber&&moving&&!motion.done&&!motion.reduced&&!motion.skipped&&<span className="rank-sparkles" aria-hidden="true"><Sparkles size={15}/><i>✦</i><i>✧</i></span>}
     </div>
    </li>;
   })}
  </ol></div>
  <p className="tie-note">{tied?tr('Teng ball — teng o‘rin. Bir xil ballda ko‘rsatish tartibi xonaga ulanish ketma-ketligiga bog‘liq.'):tr('Reyting haqiqiy o‘yin ballari bo‘yicha.')}</p>
  <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{motion.done?(me?`${final?'Yakuniy':'Savoldan keyingi'} natija: ${me.rank}-o‘rin${me.tied?', teng ball':''}, ${me.score} ${unit}. ${movementMessage(me)}`:`Reyting yangilandi. ${standings.length} ishtirokchi.`):tr('')}</span>
 </section>;
}
