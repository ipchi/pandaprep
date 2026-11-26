import {useState} from 'react';
import Rankings from './Rankings';
import {DonatersBoard} from './TopDonaters';
import PomodoroLeaderboard from './PomodoroLeaderboard';
import './RankingsWithDonaters.css';
export default function RankingsWithDonaters(){const [tab,setTab]=useState<'ranking'|'pomodoro'|'donaters'>('ranking');return <div className="rankings-hub leaderboard-page"><div className="leaderboard-background" aria-hidden="true"/><div className="leaderboard-content"><div className="rankings-tabs" role="tablist" aria-label="Reyting bo‘limlari"><button className={tab==='ranking'?'active':''} role="tab" aria-selected={tab==='ranking'} onClick={()=>setTab('ranking')}><span>♛</span> Oddiy reyting</button><button className={tab==='pomodoro'?'active':''} role="tab" aria-selected={tab==='pomodoro'} onClick={()=>setTab('pomodoro')}><span>🎯</span> Pomodoro</button><button className={tab==='donaters'?'active':''} role="tab" aria-selected={tab==='donaters'} onClick={()=>setTab('donaters')}><span>◆</span> Top donatlar</button></div>{tab==='ranking'?<Rankings/>:tab==='pomodoro'?<PomodoroLeaderboard/>:<div className="rankings-donaters-wrap"><DonatersBoard/></div>}</div></div>}
