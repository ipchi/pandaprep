import {useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Flame,Headphones,Pause,Play,Swords} from 'lucide-react';
import {navigate} from './store';
import {homeAssets} from './home-assets';

const slides=[
 {id:'vs',kicker:'DO‘STLAR BILAN',title:'VS ARENA',description:'Bilim jangi. Qaynoq raqobat!',action:'Jangni boshlash',route:'duel',image:'arenaVs',Icon:Swords},
 {id:'shadowing',kicker:'PANDA SHADOWING',title:'ESHIT. TAKRORLA.',description:'O‘z ovozing bilan ishonchli gapir.',action:'Shadowingni ochish',route:'english/shadowing/video',image:'arenaShadowing',Icon:Headphones},
 {id:'listening',kicker:'VOCABULARY PATH',title:'TINGLA. ESLAB QOL.',description:'Eshit, o‘rgan va yangi so‘zlarni mustahkamla.',action:'Tinglashni boshlash',route:'english/destination-b1',image:'arenaListening',Icon:Headphones}
] as const;

export default function MobileHeroCarousel(){
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[hovered,setHovered]=useState(false),[focused,setFocused]=useState(false),touch=useRef<{x:number;y:number}|null>(null);
 const go=(next:number)=>setIndex((next+slides.length)%slides.length);
 useEffect(()=>{
  if(paused||hovered||focused||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
  const timer=window.setInterval(()=>{if(document.visibilityState!=='hidden')setIndex(value=>(value+1)%slides.length)},2000);
  return()=>window.clearInterval(timer);
 },[paused,hovered,focused,index]);
 const slide=slides[index],Icon=slide.Icon;
 return <section className="mh2-carousel" aria-label="PandaPrep tavsiyalari" aria-roledescription="carousel" tabIndex={0}
  onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();go(index+(event.key==='ArrowRight'?1:-1))}}}
  onPointerEnter={event=>{if(event.pointerType==='mouse')setHovered(true)}} onPointerLeave={()=>setHovered(false)}
  onFocusCapture={()=>setFocused(true)} onBlurCapture={event=>{if(!(event.relatedTarget instanceof Node)||!event.currentTarget.contains(event.relatedTarget))setFocused(false)}}
  onTouchStart={event=>{touch.current={x:event.touches[0].clientX,y:event.touches[0].clientY}}}
  onTouchEnd={event=>{const start=touch.current;touch.current=null;if(!start)return;const dx=event.changedTouches[0].clientX-start.x,dy=event.changedTouches[0].clientY-start.y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))go(index+(dx<0?1:-1))}}>
  <button className={'mh2-arena seasonal-'+slide.id} aria-label={slide.title+' — '+slide.action} onClick={()=>navigate(slide.route)}>
   <div><span><Icon size={15}/>{slide.kicker}{slide.id==='vs'&&<em className="mh2-hot"><Flame size={12} fill="currentColor"/> HOT</em>}</span><h2>{slide.title}</h2><p>{slide.description}</p><strong>{slide.action} <b>→</b></strong></div>
   <img src={homeAssets[slide.image]} alt="" draggable={false}/>
   <span className="mh2-season-spark season-one" aria-hidden="true"/><span className="mh2-season-spark season-two" aria-hidden="true"/>
  </button>
  <div className="mh2-carousel-controls"><button className="mh2-carousel-arrow" aria-label="Oldingi banner" onClick={()=>go(index-1)}><ChevronLeft size={17}/></button><div className="mh2-dots" role="group" aria-label="Banner tanlash">{slides.map((item,i)=><button key={item.id} className={i===index?'active':''} aria-label={`${i+1}-banner: ${item.title}`} aria-pressed={i===index} onClick={()=>go(i)}><span/></button>)}</div><button className="mh2-carousel-arrow" aria-label="Keyingi banner" onClick={()=>go(index+1)}><ChevronRight size={17}/></button><button className="mh2-carousel-pause" aria-label={paused?'Bannerlarni davom ettirish':'Bannerlarni to‘xtatish'} aria-pressed={paused} onClick={()=>setPaused(value=>!value)}>{paused?<Play size={13}/>:<Pause size={13}/>}</button></div>
 </section>;
}
