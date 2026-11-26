import MobileHeroCarousel from './MobileHeroCarousel';
import {useEffect,useState} from 'react';
import vocabulary from './destination-b1.json';
import HomeIcon from './HomeIcon';
import {homeAssets} from './home-assets';
import {BookOpen,Play,Zap} from 'lucide-react';
import {AnimalSkin} from './components';
import type {Profile} from './data';
import {api,getProfileId,navigate} from './store';

export default function MobileHome({profile,learning}:{profile:Profile;learning:string}){
 const xp=profile.xp.toLocaleString('uz-UZ');
 const [rank,setRank]=useState<number|null>(null),[rankError,setRankError]=useState('');
 useEffect(()=>{
  let current=true;
  const reload=()=>{if(document.visibilityState==='hidden')return;void api<{me?:{rank:number}}>('rankings').then(value=>{if(current){setRank(Number.isInteger(value.me?.rank)&&value.me!.rank>0?value.me!.rank:null);setRankError('')}}).catch(error=>{if(current){setRank(null);setRankError((error as Error).message)}})};
  reload();const timer=window.setInterval(reload,15000);
  const visible=()=>{if(document.visibilityState==='visible')reload()};
  window.addEventListener('focus',reload);window.addEventListener('online',reload);document.addEventListener('visibilitychange',visible);
  return()=>{current=false;window.clearInterval(timer);window.removeEventListener('focus',reload);window.removeEventListener('online',reload);document.removeEventListener('visibilitychange',visible)};
 },[profile.xp,profile.name,profile.animal,profile.profileImage]);
 let selected='',progress:Record<string,{learned?:boolean;correct?:number}>={};
 try{selected=localStorage.getItem('pandaprep:destination-last-unit')||'';const saved=JSON.parse(localStorage.getItem(`pandaprep:destination-vocab:v2:${getProfileId()}`)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))progress=saved}catch{}
 const unit=vocabulary.units.find(item=>String(item.id)===selected)||vocabulary.units[0],entries=vocabulary.entries.filter(item=>item.unit===unit.id),percent=entries.length?Math.round(entries.filter(item=>progress[item.id]?.learned||(progress[item.id]?.correct||0)>0).length/entries.length*100):0;
 return <section className="mobile-home-2" aria-label="PandaPrep mobile home">
  <header className="mh2-header">
   <button className="mh2-profile" onClick={()=>navigate('profile')}><AnimalSkin animal={profile.animal} image={profile.profileImage}/><span><strong>{profile.name}</strong><small>Destination B1</small></span><span className="mh2-chevron">›</span></button>
   <div className="mh2-actions"><button aria-label="Reyting" onClick={()=>navigate('rankings')}><HomeIcon name="trophy"/></button><button aria-label="Bildirishnomalar va baholar" onClick={()=>navigate('grades')}><HomeIcon name="bell"/></button><button aria-label="Xabarlar" onClick={()=>navigate('groups')}><HomeIcon name="chat"/></button></div>
  </header>
  <section className="mh2-hero">
   <div className="mh2-hero-copy"><span className="mh2-pill"><BookOpen size={15}/> Destination B1</span><h1>Unit {unit.id}</h1><div className="mh2-progress"><i style={{width:percent+'%'}}/></div><strong className="mh2-progress-value">{percent}%</strong><button onClick={()=>navigate(`english/destination-b1/unit-${unit.id}/study`)}><span><Play size={16} fill="currentColor"/></span>Davom etish <b>→</b></button></div>
   <div className="mh2-hero-art"><span className="mh2-cloud cloud-a"/><span className="mh2-cloud cloud-b"/><img src={homeAssets.pandaLearning} alt="PandaPrep panda" /></div>
  </section>
  <section className="mh2-stat-grid">
   <button className="mh2-stat coins" onClick={()=>navigate('profile')}><HomeIcon name="coin"/><span><strong>{xp}</strong><small>Ballar</small></span><b>›</b></button>
   <button className="mh2-stat score" onClick={()=>navigate('results')}><HomeIcon name="star"/><span><strong>{xp}</strong><small>XP natijasi</small></span><b>›</b></button>
   <a className="mh2-stat mh2-stat-rank" href="#rankings" aria-label="Umumiy reytingni ochish" title={rankError||'Umumiy reyting'}><HomeIcon name="rank"/><span><strong>{rank===null?'—':rank+'-o‘rin'}</strong><small>Umumiy reyting</small></span><b>›</b></a>
  </section>
  <MobileHeroCarousel/>
  <section className="mh2-library"><div className="mh2-section-title"><h2><BookOpen/> Kutubxona</h2><button onClick={()=>navigate('english/destination-b1')}>Barchasini ko‘rish →</button></div><div className="mh2-library-grid"><button className="podcast" onClick={()=>navigate('english/destination-b1')}><span><HomeIcon name="headphones"/></span><div><strong>Tingla. Eshit.<br/>Eslab qol.</strong><small>Vocabulary Path</small></div></button><button className="videos" onClick={()=>navigate('english/shadowing/video')}><span><HomeIcon name="video"/></span><div><strong>Shadowing</strong><small>Ko‘r. Tingla. Takrorla.</small></div></button></div></section>
  <section className="mh2-quick"><h2><Zap fill="currentColor"/> Tezkor kirish</h2><div>{[
   ['IELTS','ielts','target'],['Mavzular kutubxonasi','topics','book'],['Til darslari','tutor','education'],
   ['Shaxsiy mashq','practice','flash'],['Panda Lab','interactive/'+learning,'lab'],['Shadowing Studio','english/shadowing/video','headphones'],
   ['Tingla. Eslab qol.','english/destination-b1','headphones'],['Essential Words','english/essential-english-words','book'],['Do‘stlar bilan','live','game'],
   ['VS Arena','duel','swords'],['Guruhlar','groups','chat'],['Reyting','rankings','chart'],
   ['Mening baholarim','grades','checklist'],['Pomodoro','pomodoro','timer'],['O‘rganish sirlari','learning-secrets','star'],
   ['Galaktika','panda-galaxy','star'],['Mening profilim','profile','home'],['Sozlamalar','settings','settings']
  ].map(([label,route,icon])=><button key={route} onClick={()=>navigate(route)}><HomeIcon name={icon as Parameters<typeof HomeIcon>[0]['name']}/><span>{label}</span></button>)}</div><button className="mh2-all-pages" aria-controls="navigation-menu" aria-haspopup="dialog" onClick={()=>window.dispatchEvent(new Event('pandaprep-open-navigation'))}><HomeIcon name="more"/> Barcha sahifalar <span>→</span></button></section>
 </section>
}
