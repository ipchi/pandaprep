import {t as tr} from './i18n';
import {useEffect,useRef,useState} from 'react';
import {Award,Check,Flame,Target,Trophy} from 'lucide-react';
import {AnimalSkin,Button} from './components';
import type {Learning,Standing} from './results-types';
import {usePresentation} from './results-motion';
import {playResultSound} from './sound';
import './ResultsExperience.css';

export function Podium({standings,eventKey,unit='ball',meId=null,autoStart=false}:{standings:Standing[];eventKey:string;unit?:string;meId?:string|null;autoStart?:boolean}){
 const scene=useRef<HTMLElement>(null),[visible,setVisible]=useState(()=>autoStart||typeof IntersectionObserver==='undefined');
 useEffect(()=>{if(autoStart||typeof IntersectionObserver==='undefined'||!scene.current)return;const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setVisible(true);observer.disconnect()}},{threshold:.2});observer.observe(scene.current);return()=>observer.disconnect()},[autoStart]);
 const motion=usePresentation(eventKey,5200,visible),winner=motion.elapsed>=2400,played=useRef(false);
 const top=standings.slice(0,3),others=standings.slice(3),slots=[top[1],top[0],top[2]],times=[1400,2400,450];
 useEffect(()=>{if(winner&&!played.current&&!motion.skipped){played.current=true;playResultSound('winner')}},[winner,motion.skipped]);
 return <section ref={scene} className={`podium-celebration ${motion.skipped?'motion-static':''} ${visible&&!motion.done&&!motion.skipped?'is-presenting':''}`} aria-labelledby="celebration-title" data-phase={motion.done?'settled':winner?'winner':'entrance'}>
  <div className="celebration-heading"><span className="eyebrow">{tr("KICHIK QADAMLARDAN KATTA YUTUQQA")}</span><h1 id="celebration-title" tabIndex={-1}>{tr("Sarguzasht yakunlandi!")}</h1><p>{top.length===1?tr('Bugungi qahramonni nishonlaymiz!'):top.some(p=>p.rank===1&&p.tied)?tr('Bir xil ball, bir xil o‘rin. Birga nishonlaymiz!'):tr('Har bir javob bilan oldinga qadam qo‘yding.')}</p></div>
  {!motion.done&&<Button kind="secondary" className="podium-skip" onClick={()=>{motion.skip();scene.current?.querySelector<HTMLElement>('.celebration-heading h1')?.focus({preventScroll:true})}}>{tr("Animatsiyani o‘tkazish")}</Button>}
  <div className="podium-scene" aria-hidden="true"><span className="podium-orbit orbit-one">✦</span><span className="podium-orbit orbit-two">✧</span><span className="podium-orbit orbit-three">★</span><div className="podium-floor"/>
   <div className={`podium-lineup players-${top.length}`}>{slots.map((player,slot)=>player&&<div key={player.id} data-player-id={player.id} className={`podium-place place-${slot} ${motion.elapsed>=times[slot]?'revealed':''} ${player.rank===1?'golden-place':''}`}>
    {!motion.skipped&&!motion.reduced&&motion.elapsed>=times[slot]-250&&motion.elapsed<times[slot]+1100&&<div className="podium-smoke" aria-hidden="true">{Array.from({length:5},(_,i)=><i key={i} style={{'--puff-x':`${(i-2)*23}px`,'--puff-delay':`${i*.07}s`} as React.CSSProperties}/>)}</div>}
    <div className="podium-player">{player.rank===1&&<span className="podium-trophy"><Trophy size={32} strokeWidth={2.4}/></span>}<AnimalSkin animal={player.animal}/><strong title={player.name}>{player.name}</strong><span>{player.score.toLocaleString('uz')} {unit}</span></div>
    <div className="podium-block"><span className="podium-top"/><span className="podium-side"/><div className="podium-face"><b>{player.rank}</b><span>{player.tied?tr('TENG O‘RIN'):tr('O‘RIN')}</span><i>✦</i></div></div>
   </div>)}</div>
   {winner&&!motion.done&&!motion.reduced&&!motion.skipped&&<div className="confetti-burst">{Array.from({length:20},(_,i)=><i key={i} style={{left:`${10+(i*37)%80}%`,background:['#7959be','#e6b44b','#8dccae','#ed9b88'][i%4],animationDelay:`${(i%5)*.06}s`,'--drift':`${(i%2?1:-1)*(20+(i*11)%80)}px`} as React.CSSProperties}/>)}</div>}
  </div>
  {!!others.length&&<section className={`ground-finish ${motion.elapsed>=3450?'revealed':''}`} aria-labelledby="ground-finish-title"><h2 id="ground-finish-title">{tr("Birga marraga yetdik!")}</h2><p>{tr("Har biringiz bu sarguzashtning qahramonisiz.")}</p><ol className="ground-lineup" aria-label={tr("Qolgan ishtirokchilarning yakuniy natijalari")}>{others.map(player=><li key={player.id} data-player-id={player.id} data-rank={player.rank} data-score={player.score} className={`ground-player ${player.id===meId?'is-you':''}`}><div className="ground-player-avatar"><AnimalSkin animal={player.animal}/><span className="ground-player-shadow" aria-hidden="true"/></div><strong title={player.name}>{player.name}</strong>{player.id===meId&&<span className="you-pill">{tr("SEN")}</span>}<span>{player.tied?tr('Teng '):tr('')}{player.rank}{tr("-o‘rin")}</span><b>{player.score.toLocaleString('uz')} {unit}</b></li>)}</ol></section>}
  <ol className="podium-text-standings" aria-label={tr("Podiumdagi yakuniy natijalar")}>{top.map(p=><li key={p.id}><span>{p.tied?tr('Teng '):tr('')}{p.rank}{tr("-o‘rin")} {p.id===meId&&<span className="you-pill">{tr("SEN")}</span>}</span><strong>{p.name}</strong><b>{p.score.toLocaleString('uz')} {unit}</b></li>)}</ol>
  {standings.some(p=>p.tied)&&<p className="podium-tie-note">{tr("Teng ballar bir xil o‘rinni oladi. Bir xil ballda ko‘rsatish tartibi xonaga ulanish ketma-ketligiga bog‘liq. Barcha natijalar reytingda bor.")}</p>}
  <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{motion.done?tr(`O‘yin yakunlandi. ${top.map(p=>`${p.rank}-o‘rin${p.tied?', teng ball':''}: ${p.name}, ${p.score} ${unit}`).join('. ')}.${meId&&others.some(p=>p.id===meId)?` Sening natijang: ${others.find(p=>p.id===meId)!.rank}-o‘rin, ${others.find(p=>p.id===meId)!.score} ${unit}.`:''}`):tr('')}</span>
 </section>;
}

export function PersonalFinish({player,total,learning,unit='ball',ranked=true}:{player:Standing;total:number;learning:Learning|null;unit?:string;ranked?:boolean}){
 const perfect=total>0&&player.correct===total;
 return <section className="card personal-finish" aria-labelledby="personal-finish-title"><div className="section-heading"><div><span className="eyebrow">{tr("SENING YUTUQLARING")}</span><h2 id="personal-finish-title">{tr("Har bir mashq — yangi tajriba")}</h2></div><span className="avatar-circle"><AnimalSkin animal={player.animal}/></span></div>
  <div className="finish-stats">{ranked&&<div><Trophy size={20}/><strong>{player.rank}<small>{player.tied?tr('teng o‘rin'):tr('o‘rin')}</small></strong><span>{tr("Yakuniy o‘rning")}</span></div>}<div><Award size={20}/><strong>{player.score.toLocaleString('uz')}<small>{unit}</small></strong><span>{unit==='Coin'?tr('Mashq mukofoti'):unit==='oltin'?tr('Jami oltin'):tr('Jami o‘yin ballari')}</span></div><div><Check size={20}/><strong>{player.correct}<small>/ {total}</small></strong><span>{tr("To‘g‘ri javob")}</span></div><div><Target size={20}/><strong>{player.percent}<small>%</small></strong><span>{tr("Aniqlik")}</span></div><div><Flame size={20}/><strong>{player.bestStreak}<small>{tr("ta")}</small></strong><span>{tr("Eng yaxshi ketma-ketlik")}</span></div></div>
  {(perfect||learning?.strongFinish)&&<div className="performance-badges">{perfect&&<span><Award size={17}/> {tr("Mukammal mashq")} <small>{tr("Barcha")} {total} {tr("javob to‘g‘ri")}</small></span>}{learning?.strongFinish&&<span><Flame size={17}/> {tr("Kuchli yakun")} <small>{tr("Oxirgi 3 javob to‘g‘ri")}</small></span>}</div>}
  {learning?.weakTopics.length?<div className="learning-feedback"><h3>{tr("Qayta ko‘rish uchun mavzular")}</h3><p>{tr("Bu o‘yindagi javoblaring asosida. Tushuntirishlarni o‘rganib, keyin yana sinab ko‘r.")}</p><ul>{learning.weakTopics.map(topic=><li key={topic.id}><strong>{tr(topic.title)}</strong><span>{topic.correct}/{topic.total} {tr("to‘g‘ri")}</span></li>)}</ul></div>:<p className="learning-feedback">{perfect?tr('Barcha savolni to‘g‘ri ishlading. Yangi mavzu bilan davom et!'):tr('Bugungi natijang saqlandi. Mashq bilan keyingi qadamingni qo‘y.')}</p>}
  <p className="points-learning-note">{unit==='Coin'?tr('Coin — mashq mukofoti.'):unit==='oltin'?tr('Oltin — sandiqlardagi mukofot va syurprizlar.'):tr('Ball — o‘yindagi natija.')} {tr("Aniqlik — shu savollardagi bilim ko‘rsatkichi. Bu rasmiy SAT bali emas.")}</p>
 </section>;
}
