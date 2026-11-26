import {useMemo,useState} from 'react';
import {ArrowLeft,Headphones,Play} from 'lucide-react';
import {PageHeading} from './components';
import type {PracticeSubject} from './practice-types';
import './ShadowingStudio.css';

const levels=['Beginner','Elementary','Pre-intermediate','Intermediate','Upper-intermediate','Advanced'];
type Video={title:string;channel:string;id:string};
const videos:{en:Video[];ar:Video[]}={
 en:[
  {title:'Train Your Mind For Success · beginner English story',channel:'Voice of English',id:'5F7ebLoSPlw'},
  {title:'5-Day English Shadowing Challenge',channel:'English with Lucy',id:'YxKALSesXiE'},
  {title:'Motivational success story · English listening A1–C2',channel:'Learn English Through Stories',id:'bvtGw9baOzA'},
  {title:'Inspiring life story · English listening A2–C1',channel:'Learn English Through Stories',id:'VF5PB1oDuKY'},
  {title:'Stop Following Your Passion · A2–B1 listening',channel:'English Listening Practice',id:'FislJnxTY7Y'},
  {title:'How to stay motivated while learning English',channel:'Miss Jean Teaches',id:'NXyvuuyqKjI'},
  {title:'Motivation story · daily English listening',channel:'English Speaking Course',id:'TJ-VncXNayY'},
  {title:'Think Big · inspiring B1–B2 listening story',channel:'Speak Easy English with James',id:'F9v1SXd-MfI'},
  {title:'Build confidence through English · A1–A2 story',channel:'English Listening for Beginners',id:'0PP8IcNEe6I'},
  {title:'Success story · English listening practice',channel:'English Listening Practice',id:'XEFSpCRx-ao'},
 ],
 ar:[
  {title:'The most important advice · Arabic motivational speech',channel:'Arabic Motivation',id:'NRu7g8A9hCo'},
  {title:'Never give up · Arabic motivational speech',channel:'Mystro Motivation',id:'sehqfrxWDJc'},
  {title:'Willpower · Arabic motivational video',channel:'Arabic Motivation',id:'ANHzd-ReDbQ'},
  {title:'The strength of willpower · Arabic speech',channel:'Mystro Motivation',id:'eFkm2-CzAe0'},
  {title:'Learn from mistakes · Jack Ma motivational speech',channel:'Arabic motivational speech',id:'X3gk17NVL5E'},
  {title:'Show your talent · Arabic motivational speech',channel:'Arabic Motivation',id:'el-aKWz472g'},
  {title:'Build a legendary life · Arabic motivational speech',channel:'Arabic motivational speech',id:'yHS4DjZuUmA'},
  {title:'Never give up · Arabic motivational video',channel:'Arabic Motivation',id:'_g-cXUbEduM'},
  {title:'Do not give up whatever happens · Arabic motivation',channel:'Arabic Motivation',id:'uuub0HmNP44'},
  {title:'Achieve your dreams · Arabic motivational speech',channel:'Arabic Motivation',id:'06bPNsAbibE'},
 ]
};
const lessons={en:levels.flatMap(level=>videos.en.map(video=>({...video,level}))),ar:levels.flatMap(level=>videos.ar.map(video=>({...video,level})))};
export default function ShadowingStudio({subject}:{subject:PracticeSubject}){
 const [level,setLevel]=useState<string>('Beginner'),[playing,setPlaying]=useState<string|null>(null),english=subject==='en';
 const items=useMemo(()=>lessons[english?'en':'ar'].filter(x=>x.level===level),[english,level]);
 return <section className="page shadowing-page" dir={english?'ltr':'rtl'}><a className="text-link" href={'#interactive/'+subject}><ArrowLeft size={17}/> Panda Lab’ga qaytish</a><PageHeading eyebrow={english?'ENGLISH · SPEAKING & LISTENING':'العربية · الاستماع والتحدث'} title={english?'Shadowing Lab':'مختبر الترديد'} description={english?'Videoni tingla, qisqa bo‘lakni pauza qil va talaffuz ohangiga ergashib takrorla.':'Tinglang, qisqa bo‘lakni pauza qiling va ohangga ergashib takrorlang. Videolardagi lahja yorlig‘ini tekshiring.'}/>
  <section className="shadowing-intro"><span><Headphones size={28}/></span><div><strong>{english?'Tingla. Pauza qil. Takrorla.':'استمع. توقّف. كرّر.'}</strong><p>{english?'Avval subtitr bilan, keyin subtitrsiz takrorlashni sinab ko‘r. Bitta gapni 2–3 marta qaytarish yetarli.':'أعد الجملة مرتين أو ثلاثًا. التهجئة والنحو في المختبرات الأخرى، وهنا نركّز على الإيقاع والاستماع.'}</p></div></section>
  <div className="shadowing-levels" role="group" aria-label="Video darajasini tanlang">{levels.map(name=><button type="button" key={name} aria-pressed={level===name} className={level===name?'active':''} onClick={()=>{setLevel(name);setPlaying(null)}}>{name}</button>)}</div>
  <section className="shadowing-lessons" aria-live="polite">{items.map((video,index)=><article className="shadowing-card" data-video-id={video.id} key={video.level+'-'+video.id}><div className="shadowing-card-copy"><span className="ip-kicker">{video.level.toUpperCase()} · SHADOWING · {index+1}/10</span><h2>{video.title}</h2><p>{video.channel}</p></div><div className="shadowing-card-actions"><button type="button" className="shadowing-play" aria-expanded={playing===video.id} onClick={()=>setPlaying(playing===video.id?null:video.id)}><Play size={17}/>{playing===video.id?'Yopish':'Sayt ichida ko‘rish'}</button></div>{playing===video.id&&<div className="shadowing-player"><iframe src={'https://www.youtube-nocookie.com/embed/'+video.id+'?rel=0'} title={video.title+' — '+video.channel} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/></div>}</article>)}</section>
  <p className="shadowing-note">Har darajada o‘zing tanlaydigan 10 ta video bor. YouTube videolari shu sahifaning ichida ochiladi; ayrim videolarda muallif embedni o‘chirgan bo‘lishi mumkin.</p>
 </section>;
}
