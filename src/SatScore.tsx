import {t as tr} from './i18n';
import {BookOpen,Calculator,Info,Sparkles} from 'lucide-react';
import type {PracticeScore} from './sat-exam.mjs';
import './SatScore.css';

export default function SatScore({result}:{result:PracticeScore}){
 return <section className="sat-score" aria-labelledby="sat-score-title">
  <div className="sat-score-header"><span><Sparkles size={17}/> {tr("SINOV YAKUNLANDI")}</span><h1 id="sat-score-title">{tr("Mehnatingning natijasi.")}</h1><p>{tr("PandaPrep mashq shkalasi · taxminiy baho")}</p></div>
  <div className="sat-score-grid">
   <div className="sat-score-total"><span>{tr("Jami natija")}</span><strong>{result.total??'—'}<small> / 1600</small></strong><p>{result.total===null?tr('Jami ball uchun ikkala bo‘limni ham to‘liq sinovda topshir.'):tr('Reading & Writing + Math')}</p></div>
   {(['rw','math'] as const).map(kind=>{const score=result[kind];return <div key={kind} className={'sat-score-section '+kind}><span className="sat-score-icon">{kind==='rw'?<BookOpen size={24}/>:<Calculator size={24}/>}</span><h2>{kind==='rw'?tr('Reading & Writing'):tr('Math')}</h2><strong>{score?.score??'—'}<small> / 800</small></strong><p>{score?tr(`${score.correct} / ${score.total} ta to‘g‘ri javob`):tr('Bu sinovda topshirilmagan')}</p><div className="sat-score-bar"><i style={{width:(score?score.score/800*100:0)+'%'}}/></div></div>})}
  </div>
  <details className="sat-score-note"><summary><Info size={17}/> {tr("Bu ball qanday hisoblandi?")}</summary><p>{tr("Har bo‘lim: 200 + 600 × (to‘g‘ri javoblar / jami savollar), 10 ballgacha yaxlitlanadi. Jami — ikki bo‘lim yig‘indisi. Javobsiz savollar to‘g‘ri javoblar soniga qo‘shilmaydi.")}</p><p>{tr("Bu PandaPrepning oddiy mashq shkalasi; rasmiy yoki bashorat qilingan SAT natijasi emas. Haqiqiy SAT adaptiv bo‘lib, savol qiyinligi va javoblar ketma-ketligi ham bahoga ta’sir qiladi.")} <a href="https://satsuite.collegeboard.org/scores/what-scores-mean/how-scores-calculated" target="_blank" rel="noreferrer">{tr("College Board izohi ↗")}</a></p></details>
 </section>;
}
