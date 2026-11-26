import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {BookOpen,Users,ChartNoAxesCombined,PawPrint,Settings,Search,Star,Clock3,ChevronDown,PanelLeftClose,PanelLeftOpen,X,GraduationCap} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import {getProfileId} from './store';
import './SidebarNavigation.css';

export type NavEntry=readonly [string,string,LucideIcon];
const groups=[
 {id:'learn',title:'Ta’lim',icon:BookOpen,paths:['ielts','topics','tutor','practice','interactive','exam','learning-secrets']},
 {id:'community',title:'Hamjamiyat',icon:Users,paths:['groups','live','rankings']},
 {id:'results',title:'Natijalarim',icon:ChartNoAxesCombined,paths:['grades','mistakes','profile']},
 {id:'world',title:'Panda olami',icon:PawPrint,paths:['games','premium','shop','avatar']},
 {id:'manage',title:'Boshqaruv',icon:Settings,paths:['teacher','teacher/grading','settings','about']},
];
function readList(key:string){try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value.filter((x:unknown):x is string=>typeof x==='string'):[]}catch{return []}}
function save(key:string,value:unknown){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
export function useMobileNavigation(){const [mobile,setMobile]=useState(()=>typeof window!=='undefined'&&(window.matchMedia?.('(max-width: 900px)').matches??window.innerWidth<=900));useEffect(()=>{const query=window.matchMedia?.('(max-width: 900px)');if(!query)return;const update=()=>setMobile(query.matches);query.addEventListener('change',update);return()=>query.removeEventListener('change',update)},[]);return mobile}
export function useSidebarDrawer(open:boolean,close:()=>void){
 const closeRef=useRef(close);closeRef.current=close;
 useEffect(()=>{if(!open)return;const sidebar=document.getElementById('navigation-menu'),previous=document.activeElement as HTMLElement|null,scrollY=window.scrollY;
 const body=document.body,html=document.documentElement,prior={overflow:body.style.overflow,position:body.style.position,top:body.style.top,width:body.style.width,html:html.style.overflow};
 body.style.overflow='hidden';body.style.position='fixed';body.style.top=`-${scrollY}px`;body.style.width='100%';html.style.overflow='hidden';
 const targets=()=>Array.from(sidebar?.querySelectorAll<HTMLElement>('a[href],button,input,select,[tabindex="0"]')||[]).filter(el=>el.getClientRects().length>0&&!el.hasAttribute('disabled')&&!el.closest('[inert]'));
 targets()[0]?.focus();
 const keydown=(event:KeyboardEvent)=>{if(document.querySelector('.pp-nav-search[open]'))return;if(event.key==='Escape'){event.preventDefault();closeRef.current();return}if(event.key==='Tab'){const all=targets(),first=all[0],last=all.at(-1);if(!all.length){event.preventDefault();return}if(event.shiftKey&&(document.activeElement===first||!sidebar?.contains(document.activeElement))){event.preventDefault();last?.focus()}else if(!event.shiftKey&&(document.activeElement===last||!sidebar?.contains(document.activeElement))){event.preventDefault();first?.focus()}}};
 const resize=()=>{if(window.innerWidth>900)closeRef.current()};document.addEventListener('keydown',keydown);window.addEventListener('resize',resize);
 return()=>{Object.assign(body.style,{overflow:prior.overflow,position:prior.position,top:prior.top,width:prior.width});html.style.overflow=prior.html;window.scrollTo({top:scrollY,behavior:'instant'});document.removeEventListener('keydown',keydown);window.removeEventListener('resize',resize);if(previous?.isConnected)previous.focus({preventScroll:true})};
 },[open]);
}
export default function SidebarNavigation({entries,current,route,collapsed,onCollapse,teacher,mistakes=0,drawerOpen=false,onNavigate=()=>{}}:{entries:readonly NavEntry[];current:string;route:string;collapsed:boolean;onCollapse:()=>void;teacher:boolean;mistakes?:number;drawerOpen?:boolean;onNavigate?:()=>void}){
 const mobile=useMobileNavigation();
 const [mobileQuery,setMobileQuery]=useState(''),[pinMessage,setPinMessage]=useState('');
 const navigation=useRef<HTMLElement>(null);
 const storage='pandaprep:navigation:'+getProfileId();
 const [pins,setPins]=useState(()=>readList(storage+':pins'));
 const [recent,setRecent]=useState(()=>readList(storage+':recent'));
 const [expanded,setExpanded]=useState<string|null>(()=>groups.find(g=>g.paths.includes(current))?.id||'learn');
 const [search,setSearch]=useState(false),[query,setQuery]=useState('');
 const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLInputElement>(null),restoreFocus=useRef<HTMLElement|null>(null);
 const href=(path:string)=>'#'+(path==='games'?'games/i-hate-hippo':path);
 const label=(item:NavEntry)=>item[0]==='teacher'&&!teacher?'Mening sinflarim':item[1];
 useEffect(()=>{setPins(readList(storage+':pins'));setRecent(readList(storage+':recent'))},[storage]);
 useEffect(()=>{if(!entries.some(x=>x[0]===current))return;const next=[current,...readList(storage+':recent').filter(x=>x!==current)].slice(0,3);setRecent(next);save(storage+':recent',next);setExpanded(groups.find(g=>g.paths.includes(current))?.id||null)},[route,current,storage]);
 useEffect(()=>{if(drawerOpen){setExpanded(groups.find(g=>g.paths.includes(current))?.id||null);setMobileQuery('')}},[drawerOpen]);
 useEffect(()=>{const sync=()=>setPins(readList(storage+':pins'));window.addEventListener('storage',sync);window.addEventListener('pandaprep-nav-pins',sync);return()=>{window.removeEventListener('storage',sync);window.removeEventListener('pandaprep-nav-pins',sync)}},[storage]);
 useEffect(()=>{if(!pinMessage)return;const t=setTimeout(()=>setPinMessage(''),1800);return()=>clearTimeout(t)},[pinMessage]);
 const openSearch=()=>{restoreFocus.current=document.activeElement as HTMLElement;setQuery('');setSearch(true)};
 useEffect(()=>{const shortcut=(event:KeyboardEvent)=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();openSearch()}};window.addEventListener('keydown',shortcut);return()=>window.removeEventListener('keydown',shortcut)},[]);
 useEffect(()=>{if(!search)return;dialog.current?.showModal();input.current?.focus();return()=>{dialog.current?.close();restoreFocus.current?.focus()}},[search]);
 const pin=(path:string)=>{const next=pins.includes(path)?pins.filter(x=>x!==path):[...pins,path];setPins(next);save(storage+':pins',next);setPinMessage(next.includes(path)?'Sevimlilarga qo‘shildi':'Sevimlilardan olindi');window.dispatchEvent(new window.Event('pandaprep-nav-pins'))};
 const byPaths=(paths:string[])=>paths.map(path=>entries.find(x=>x[0]===path)).filter((x):x is NavEntry=>!!x);
 const row=(item:NavEntry,searchResult=false)=>{const [path,,Icon]=item;return <div className="pp-nav-row" key={path}><a href={href(path)} className={'pp-nav-link'+(current===path?' active mobile-nav-active':'')} aria-current={current===path?'page':undefined} aria-label={label(item)} title={label(item)} onClick={()=>{setSearch(false);setMobileQuery('');onNavigate()}}><Icon size={19}/><span className="pp-nav-text">{highlight(label(item),searchResult?(mobile?mobileQuery:query):'')}</span>{path==='mistakes'&&mistakes>0&&<small className="pp-nav-count">{mistakes}</small>}</a>{<button className={'pp-pin'+(pins.includes(path)?' selected':'')} aria-label={`${label(item)}: ${pins.includes(path)?'sevimlilardan olib tashlash':'sevimlilarga qo‘shish'}`} aria-pressed={pins.includes(path)} onClick={()=>pin(path)} title="Sevimli sahifa"><Star size={15} fill={pins.includes(path)?'currentColor':'none'}/></button>}</div>};
 const quickPins=byPaths([...new Set(pins)].filter(path=>path!=='home'));
 const usefulRecent=byPaths([...new Set(recent)].filter(path=>path!=='home'&&path!==current&&!pins.includes(path))).slice(0,3);
 function highlight(text:string,term:string){const i=text.toLocaleLowerCase().indexOf(term.trim().toLocaleLowerCase());return !term.trim()||i<0?text:<>{text.slice(0,i)}<mark>{text.slice(i,i+term.trim().length)}</mark>{text.slice(i+term.trim().length)}</>}
 const normalize=(text:string)=>text.toLocaleLowerCase().replace(/[’‘'`ʻʼ]/g,'');
 const results=entries.filter(item=>normalize(label(item)+' '+item[0]+' '+(groups.find(g=>g.paths.includes(item[0]))?.title||'')).includes(normalize((mobile?mobileQuery:query).trim())));
 return <>
  {typeof document!=='undefined'&&createPortal(<nav className="desktop-main-nav" aria-label="Asosiy menyu"><a className={current==='home'?'active':''} href="#home" aria-current={current==='home'?'page':undefined}><BookOpen size={18}/><span>Bosh sahifa</span></a>{groups.map(group=>{const items=entries.filter(x=>group.paths.includes(x[0]));if(!items.length)return null;const Icon=group.icon,active=group.paths.includes(current);return <div className={'desktop-nav-group'+(active?' active':'')} key={group.id}><button type="button" aria-haspopup="true"><Icon size={18}/><span>{group.title}</span><ChevronDown size={14}/></button><div className="desktop-nav-menu">{items.map(([path,itemLabel,ItemIcon])=><a key={path} href={href(path)} className={current===path?'active':''} aria-current={current===path?'page':undefined}><ItemIcon size={16}/><span>{path==='teacher'&&!teacher?'Mening sinflarim':itemLabel}</span></a>)}</div></div>})}</nav>,document.body)}
  <div className="pp-nav-tools"><label className="mobile-search"><Search size={20}/><input aria-label="Mobil sahifa qidirish" placeholder="Qidirish…" value={mobileQuery} onChange={e=>setMobileQuery(e.target.value)} onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();navigation.current?.querySelector<HTMLAnchorElement>('a')?.focus()}}}/>{mobileQuery&&<button aria-label="Qidiruvni tozalash" onClick={()=>setMobileQuery('')}><X size={18}/></button>}</label><button className="pp-search-trigger" onClick={openSearch} aria-label="Sahifa qidirish (Ctrl+K)" title="Sahifa qidirish (Ctrl+K)"><Search size={18}/><span>Qidirish…</span><kbd>Ctrl K</kbd></button><button className="pp-collapse" onClick={onCollapse} aria-label={collapsed?'Menyuni kengaytirish':'Menyuni kichraytirish'} title={collapsed?'Kengaytirish':'Kichraytirish'}>{collapsed?<PanelLeftOpen size={19}/>:<PanelLeftClose size={19}/>}</button></div>
  <nav ref={navigation} className="pp-navigation" aria-label="Sahifalar" onKeyDown={e=>{if(!mobileQuery||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;const links=Array.from(navigation.current?.querySelectorAll<HTMLAnchorElement>('a')||[]),i=links.indexOf(document.activeElement as HTMLAnchorElement);if(!links.length)return;e.preventDefault();links[e.key==='Home'?0:e.key==='End'?links.length-1:(i+(e.key==='ArrowDown'?1:-1)+links.length)%links.length]?.focus()}}>
   {mobile&&mobileQuery?<section className="mobile-search-results" aria-label="Qidiruv natijalari"><h3>{results.length} ta sahifa</h3>{results.map(x=>row(x,true))}{!results.length&&<p role="status">Sahifa topilmadi. Boshqa nom bilan qidiring.</p>}</section>:<>
   {entries.filter(x=>x[0]==='home').map(x=>row(x))}
   {!!quickPins.length&&<section className="pp-nav-shortcuts" aria-label="Sevimlilar"><h3><Star size={13}/><span>Sevimlilar</span></h3>{quickPins.map(x=>row(x))}</section>}
   {!!usefulRecent.length&&<section className="pp-nav-shortcuts" aria-label="Oxirgi sahifalar"><h3><Clock3 size={13}/><span>Oxirgi sahifalar</span></h3>{usefulRecent.map(x=>row(x))}</section>}
   <div className="pp-nav-groups">{groups.map(group=>{const items=entries.filter(x=>group.paths.includes(x[0]));if(!items.length)return null;const Icon=group.icon,open=expanded===group.id;return <section key={group.id} className={'pp-nav-group'+(open?' expanded':'')}><button className="pp-group-toggle" aria-expanded={open} aria-controls={'pp-group-'+group.id} aria-label={group.title} title={group.title} onClick={()=>setExpanded(open?null:group.id)}><Icon size={19}/><span>{group.title}</span><ChevronDown size={15}/></button><div id={'pp-group-'+group.id} className="pp-group-panel mobile-nav-submenu" aria-hidden={!open} inert={!open}><div>{items.map(x=>row(x))}</div></div></section>})}</div>
  </>}<span className="mobile-pin-feedback" role="status">{pinMessage}</span></nav>
  <div className="pp-nav-role"><GraduationCap size={15}/><span>{teacher?'O‘qituvchi maydoni':'O‘quvchi maydoni'}</span></div>
  {search&&createPortal(<dialog className="pp-nav-search" ref={dialog} aria-labelledby="pp-search-title" onCancel={()=>setSearch(false)} onClick={e=>{if(e.target===dialog.current)setSearch(false)}}><header><h2 id="pp-search-title">Sahifani topish</h2><button aria-label="Qidiruvni yopish" onClick={()=>setSearch(false)}><X size={20}/></button></header><label className="pp-search-input"><Search size={20}/><input ref={input} value={query} onChange={e=>setQuery(e.target.value)} placeholder="IELTS, baholar, mavzular…" aria-label="Sahifa nomi" onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();dialog.current?.querySelector<HTMLAnchorElement>('.pp-nav-link')?.focus()}}}/></label><div className="pp-search-results">{results.map(x=>row(x,true))}{!results.length&&<p role="status">Sahifa topilmadi. Boshqa nom bilan qidiring.</p>}</div><footer>Tab — tanlash · Enter — ochish · Esc — yopish</footer></dialog>,document.body)}
 </>;
}
