import {useState} from 'react';
import {LoaderCircle,Trophy} from 'lucide-react';
import {AnimalSkin,Ring} from './components';
import {t as tr} from './i18n';
import type {LiveRoom,RoomPlayer} from './results-types';
import './GoldQuest.css';

const gold=(amount:number)=>new Intl.NumberFormat('uz').format(amount);
function ChestImage(){
 const [failed,setFailed]=useState(false);
 return failed?<span className="chest-fallback" aria-hidden="true">🎁</span>:<img src="https://www.svgrepo.com/show/275527/treasure-chest.svg" alt="" onError={()=>setFailed(true)}/>;
}
function GoldLeaderboard({players}:{players:RoomPlayer[]}){
 const sorted=[...players].sort((a,b)=>a.rank-b.rank);
 return <section className="card gold-leaderboard" aria-labelledby="gold-leaderboard-title"><h2 id="gold-leaderboard-title"><Trophy size={25}/>{tr('Jonli oltin reytingi')} 🪙</h2><div className="gold-ranking-scroll" tabIndex={0} aria-label={tr('Barcha o‘yinchilarning oltin reytingi')}><ol style={{height:`${sorted.length*88}px`}}>{sorted.map((player,index)=><li key={player.id} style={{transform:`translateY(${index*88}px)`}} className={player.isMe?'gold-ranking-me':''}><b className="gold-rank">{player.rank}</b><AnimalSkin animal={player.animal}/><strong>{player.name}{player.isMe&&<small>{tr('SEN')}</small>}</strong><span>🪙 {gold(player.score)}<small>{tr('oltin')}</small></span></li>)}</ol></div></section>;
}
export default function GoldQuest({room,left,busy,onAction}:{room:LiveRoom;left:number;busy:boolean;onAction:(action:string,body:Record<string,unknown>)=>void}){
 const stage=room.goldQuest,mine=room.players.find(p=>p.isMe),opponents=room.players.filter(p=>!p.isMe),event=stage?.event;
 return <section className={`gold-quest-stage ${room.host?'gold-host-stage':''}`}>
  <div className="gold-stage-heading"><div><span className="eyebrow">{tr('GOLD QUEST')} · {room.round+1}/{room.total}</span><h1>{room.host?tr('Sandiqlar ochilmoqda!'):stage?.pendingTarget?tr('O‘yinchini tanla'):stage?.eligible?tr('Sening sandig‘ingda nima bor?'):tr('Keyingi sandiq seni kutadi!')}</h1><p>{room.host?tr('Oltin, syurprizlar va jonli reyting — hammasi shu yerda.'):tr('Har bir sandiq — yangi syurpriz! 🎁✨')}</p></div><div className="round-timer"><Ring value={Math.min(100,Math.round(left/12*100))} size={68}/><strong>{left}<small>{tr('soniya')}</small></strong></div></div>
  {!room.host&&<div className="gold-balance"><span aria-hidden="true">🪙</span><div>{tr('Sening oltining')}<strong>{gold(mine?.score||0)}</strong></div><span className="neutral-pill">{mine?.rank||'—'}{tr('-o‘rin')}</span></div>}
  {room.host?<><GoldLeaderboard players={room.players}/>{!!room.goldEvents?.length&&<div className="gold-event-feed" aria-label={tr('Sandiq syurprizlari')} aria-live="polite">{room.goldEvents.slice(-5).reverse().map(reward=><article className="gold-feed-event" key={reward.id}><span aria-hidden="true">{reward.icon}</span><div><strong>{reward.name} · {tr(reward.title)}</strong><p>{reward.text}</p></div></article>)}</div>}<p className="gold-wait-note"><LoaderCircle className="answer-wait-spinner" size={20}/>{tr('O‘yinchilar sandiq tanlayapti. Keyin natijalar ochiladi.')}</p></>:stage?.eligible?<>
   {stage.selected===null?<><div className="gold-chests">{[0,1,2].map(index=><button key={index} disabled={busy||left===0} className="gold-chest" aria-label={`${index+1}-sandiqni ochish`} onClick={()=>onAction('chest',{round:room.round,index})}><ChestImage/><strong>{index+1}{tr('-sandiq')}</strong><span>{tr('Ochish')} ✨</span></button>)}</div><p className="gold-choice-note">{tr('3 ta yopiq sandiqdan bittasini tanla. 🎁')}</p></>:event&&<article className="card gold-reward" role="status"><span className="gold-reward-sticker" aria-hidden="true">{event.icon}</span><h2>{tr(event.title)}</h2><p>{event.text}</p>{event.amount!==undefined&&<b>{event.amount>0?'+':''}{gold(event.amount)} 🪙</b>}</article>}
   {stage.pendingTarget&&<section className="gold-targets" aria-label={tr('O‘yinchi tanlash')}><h2>{event?.kind==='swap'?tr('Kim bilan oltin almashtirasan?'):tr('Kimdan oltin olasan?')}</h2><div>{opponents.map(player=><button key={player.id} disabled={busy||left===0} onClick={()=>onAction('target',{round:room.round,targetId:player.id})}><AnimalSkin animal={player.animal}/><strong>{player.name}</strong><span>🪙 {gold(player.score)}</span></button>)}</div>{opponents.length===0&&<p>{tr('Boshqa o‘yinchi yo‘q. Mukofot avtomatik yakunlanadi.')}</p>}</section>}
   {stage.selected!==null&&!stage.pendingTarget&&<p className="gold-wait-note"><LoaderCircle className="answer-wait-spinner" size={20}/>{tr('Boshqalar sandiq ochishini kutyapmiz…')}</p>}
  </>:<div className="card gold-round-wait"><span aria-hidden="true">🐼💪</span><h2>{tr('Keyingi savolda yana urinib ko‘r!')}</h2><p>{tr('To‘g‘ri javob berganlar sandiq ochyapti. Yangi savol tez orada boshlanadi.')}</p><LoaderCircle className="answer-wait-spinner" size={30}/></div>}
 </section>;
}
