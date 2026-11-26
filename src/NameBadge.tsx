import {useEffect,useRef,useState} from 'react';
import type {CSSProperties} from 'react';
import {Anchor,Bird,BookOpen,Cat,Clover,Coffee,Crown,Fish,Flag,Flame,Flower2,Gamepad2,Gem,Ghost,GraduationCap,Headphones,Heart,Infinity as InfinityIcon,Leaf,Medal,Moon,Music,Orbit,Palette,PawPrint,Rocket,Shield,Sparkles,Star,Sun,Trophy,Zap} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import badges from './name-badges.json';
import './NameBadge.css';

export const nameBadges=badges;
export const pandaBadgeSource='https://assets-v2.lottiefiles.com/a/004bef96-1182-11ee-832b-9731fa3dbf76/pHzQhs2rxX.lottie';
const glyphs:Record<string,LucideIcon>={anchor:Anchor,bird:Bird,book:BookOpen,cat:Cat,clover:Clover,coffee:Coffee,crown:Crown,diamond:Gem,fish:Fish,flag:Flag,flame:Flame,flower:Flower2,gamepad:Gamepad2,ghost:Ghost,graduate:GraduationCap,headphones:Headphones,heart:Heart,infinity:InfinityIcon,leaf:Leaf,lightning:Zap,medal:Medal,moon:Moon,music:Music,palette:Palette,paw:PawPrint,planet:Orbit,rocket:Rocket,shield:Shield,sparkles:Sparkles,star:Star,sun:Sun,trophy:Trophy};
let playerReady:Promise<void>|undefined;
function loadPlayer(){
 if(customElements.get('dotlottie-player'))return Promise.resolve();
 if(!playerReady)playerReady=new Promise<void>((resolve,reject)=>{
  const script=document.createElement('script');script.type='module';script.src='https://unpkg.com/@dotlottie/player-component@2.7.12/dist/dotlottie-player.mjs';script.crossOrigin='anonymous';
  script.onload=()=>{void customElements.whenDefined('dotlottie-player').then(()=>resolve())};script.onerror=()=>{playerReady=undefined;script.remove();reject(new Error('Badge unavailable'))};document.head.append(script);
 });
 return playerReady;
}
function AnimatedPanda(){
 const host=useRef<HTMLSpanElement>(null),[ready,setReady]=useState(false);
 useEffect(()=>{
  let disposed=false,player:HTMLElement&{pause?:()=>void;play?:()=>void};const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const update=()=>{if(document.hidden||motion?.matches)player?.pause?.();else player?.play?.()};
  void loadPlayer().then(()=>{if(disposed||!host.current)return;player=document.createElement('dotlottie-player');player.setAttribute('src',pandaBadgeSource);player.setAttribute('loop','');player.setAttribute('renderer','svg');if(!motion?.matches)player.setAttribute('autoplay','');player.setAttribute('aria-hidden','true');player.addEventListener('ready',()=>{if(!disposed){setReady(true);update()}});player.addEventListener('error',()=>{if(!disposed)setReady(false)});host.current.append(player)}).catch(()=>{});
  document.addEventListener('visibilitychange',update);motion?.addEventListener?.('change',update);
  return()=>{disposed=true;player?.remove();document.removeEventListener('visibilitychange',update);motion?.removeEventListener?.('change',update)};
 },[]);
 return <span className="name-badge-panda" data-ready={ready}><span className="name-badge-fallback"><PandaOutline/></span><span ref={host} className="name-badge-player"/></span>;
}
function PandaOutline(){return <svg className="name-badge-panda-outline" viewBox="0 0 40 40" aria-hidden="true"><circle cx="10" cy="9" r="7" fill="#252238"/><circle cx="30" cy="9" r="7" fill="#252238"/><ellipse cx="20" cy="23" rx="17" ry="15" fill="#fff" stroke="#ddd6ef" strokeWidth="1.5"/><ellipse cx="13" cy="22" rx="5" ry="6" fill="#252238" transform="rotate(20 13 22)"/><ellipse cx="27" cy="22" rx="5" ry="6" fill="#252238" transform="rotate(-20 27 22)"/><circle className="panda-blink" cx="14" cy="21" r="1.6" fill="white"/><circle className="panda-blink" cx="26" cy="21" r="1.6" fill="white"/><path d="M17 29q3 4 6 0M17 27q3-3 6 0l-3 3Z" fill="#252238" stroke="#252238" strokeWidth="1.5" strokeLinecap="round"/></svg>}
function VerificationMark({round}:{round:boolean}){
 return <svg className="name-badge-check" viewBox="0 0 24 24" fill="none" aria-hidden="true">{round?<circle cx="12" cy="12" r="11" fill="currentColor"/>:<path fill="currentColor" d="m12 1 2.35 1.82 2.96-.16 1.31 2.66 2.66 1.31-.16 2.96L23 12l-1.88 2.41.16 2.96-2.66 1.31-1.31 2.66-2.96-.16L12 23l-2.41-1.82-2.96.16-1.31-2.66-2.66-1.31.16-2.96L1 12l1.82-2.41-.16-2.96 2.66-1.31 1.31-2.66 2.96.16L12 1Z"/>}<path className="name-badge-check-stroke" pathLength="1" d="m7.2 12.1 3.1 3.1 6.5-6.5" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
export default function NameBadge({badge,animate=true}:{badge?:string|null;animate?:boolean}){
 const item=nameBadges.find(item=>item.id===badge);if(!item)return null;
 const Icon=glyphs[item.icon],verified=item.icon.startsWith('verified');
 return <span className={`name-badge ${verified?'name-badge-verification':item.icon==='panda'?'name-badge-lottie':'name-badge-enamel'}`} role="img" aria-label={item.name+' nishoni'} title={item.name+' · '+item.description} data-badge={item.id} data-motion={animate?item.motion:'none'} style={{'--badge-color':item.color,'--badge-surface':item.surface} as CSSProperties}>
  {verified?<VerificationMark round={item.icon==='verified-round'}/>:item.icon==='panda'?(animate?<AnimatedPanda/>:<span className="name-badge-fallback" aria-hidden="true"><PandaOutline/></span>):Icon?<Icon className="name-badge-glyph" size={24} strokeWidth={2.4} aria-hidden="true"/>:null}
 </span>;
}
