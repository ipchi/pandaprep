import {useEffect,useId,useState} from 'react';
import {Crown,Diamond,Heart,Sparkles,Trophy,ChevronRight,ShieldCheck} from 'lucide-react';
import {Modal} from './components';
import {api,useStore} from './store';
import type {PremiumExperienceData,PremiumSupporter} from './premium-types';
import './TopDonaters.css';

type Donor={id:string;name:string;amount?:number;rank:number;sample?:boolean};
const showcase:Donor[]=[
 {id:'sample-1',name:'Norov Muhammadali',amount:10000,rank:1,sample:true},
 {id:'sample-2',name:'Aziz Raxbarov',amount:5000,rank:2,sample:true},
 {id:'sample-3',name:'Sardor Karimov',amount:3000,rank:3,sample:true},
 {id:'sample-4',name:'Javohir Aliyev',amount:2000,rank:4,sample:true},
 {id:'sample-5',name:'Muhammad Yusuf',amount:1000,rank:5,sample:true},
];
const titles=['Legendary Donator','Diamond Supporter','Platinum Panda','Gold Guardian','Panda Champion'];
const title=(rank:number)=>titles[Math.min(rank-1,4)];
const amount=(value?:number)=>value===undefined?'Miqdor yashirin':new Intl.NumberFormat('uz-UZ').format(value)+' so‘m';
function Avatar({rank=5}:{rank?:number}){
 const id=useId().replace(/:/g,'');
 return <span className={`da-avatar da-tone-${Math.min(rank,5)}`}>
  <svg viewBox="0 0 120 120" role="img" aria-label="Panda VIP avatar">
   <defs><radialGradient id={id}><stop stopColor="#ffffff"/><stop offset="1" stopColor="#b9c5df"/></radialGradient></defs>
   <ellipse cx="60" cy="107" rx="35" ry="7" fill="#000" opacity=".25"/>
   <circle cx="29" cy="32" r="18" fill="#151b30"/><circle cx="91" cy="32" r="18" fill="#151b30"/>
   <circle cx="29" cy="32" r="10" fill="#414963"/><circle cx="91" cy="32" r="10" fill="#414963"/>
   <ellipse cx="60" cy="65" rx="44" ry="40" fill={`url(#${id})`}/>
   <ellipse cx="40" cy="62" rx="14" ry="18" transform="rotate(25 40 62)" fill="#20273c"/>
   <ellipse cx="80" cy="62" rx="14" ry="18" transform="rotate(-25 80 62)" fill="#20273c"/>
   <circle cx="43" cy="60" r="5" fill="white"/><circle cx="77" cy="60" r="5" fill="white"/>
   <circle cx="44" cy="61" r="2.5" fill="#171b2b"/><circle cx="76" cy="61" r="2.5" fill="#171b2b"/>
   <ellipse cx="60" cy="79" rx="7" ry="5" fill="#20273c"/><path d="M50 87 Q60 96 70 87" stroke="#20273c" strokeWidth="3" fill="none" strokeLinecap="round"/>
   <ellipse cx="31" cy="81" rx="7" ry="4" fill="#ef91a6" opacity=".6"/><ellipse cx="89" cy="81" rx="7" ry="4" fill="#ef91a6" opacity=".6"/>
  </svg><span className="da-avatar-gem"><Diamond size={12}/></span>
 </span>;
}
function Badge({rank}:{rank:number}){return <span className="da-badge"><Sparkles size={11}/>{title(rank)}</span>}
function adapt(person:PremiumSupporter,index:number):Donor{return {id:person.publicId||person.id||`anonymous-${index}`,name:person.anonymous?'Anonim yordamchi':person.name||'Panda',rank:person.rank||index+1,amount:person.amount}}

export function DonatersBoard(){
 const {profile}=useStore();
 const [period,setPeriod]=useState<'monthly'|'allTime'>('monthly');
 const [data,setData]=useState<PremiumExperienceData|null>(null);
 const [selected,setSelected]=useState<Donor|null>(null);
 const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
 useEffect(()=>{let active=true;api<PremiumExperienceData>('experience/supporters').then(value=>{if(active){setData(value);setStatus('ready')}}).catch(()=>{if(active)setStatus('error')});return()=>{active=false}},[]);
 const real=(data?.supporters?.[period]||[]).map(adapt);
 const sample=real.length===0;
 const people=sample?showcase:real;
 const me=!sample?people.find(person=>person.id===data?.profile.publicId):undefined;
 return <section className="donor-arena" aria-label="Top donaterlar">
  <div className="da-stars" aria-hidden="true">✦<span>✧</span><i>✦</i></div>
  <header className="da-header"><span className="da-eyebrow"><Sparkles size={14}/> PANDA PREP HALL OF FAME</span><h1>TOP <span>DONATERLAR</span></h1><p>Katta niyat. Katta qo‘llab-quvvatlash. <strong>Haqiqiy afsonalar.</strong></p></header>
  <div className="da-period" role="group" aria-label="Reyting davri"><button aria-pressed={period==='monthly'} onClick={()=>setPeriod('monthly')}>Shu oy</button><button aria-pressed={period==='allTime'} onClick={()=>setPeriod('allTime')}>Barcha davr</button></div>
  <div className="da-stage-label"><span/><Crown size={15}/> THE LEGENDARY THREE <span/></div>
  <div className="da-stage">{[people[1],people[0],people[2]].map((person,i)=>person?<button className={`da-champion da-place-${i===1?1:i===0?2:3}`} key={person.id} onClick={()=>setSelected(person)} aria-label={`${person.rank}-o‘rin, ${person.name}, profilni ochish`}>
   <Crown className="da-crown"/><Avatar rank={person.rank}/><strong className="da-champion-name">{person.name}</strong><Badge rank={person.rank}/><b className="da-champion-amount">{amount(person.amount)}</b><div className="da-pedestal"><span>{String(person.rank).padStart(2,'0')}</span><small>{person.rank===1?'LEGENDARY':person.rank===2?'DIAMOND':'PLATINUM'}</small></div>
  </button>:<div key={i}/>)}</div>
  {sample&&<p className="da-sample" role="status"><ShieldCheck size={14}/>Namuna reytingi · Donat qabul qilish hali ochilmagan.{status==='loading'?' Ma’lumot tekshirilmoqda…':''}</p>}
  <div className="da-lower"><section className="da-board"><header><div><span className="da-eyebrow">THE INNER CIRCLE</span><h2>Afsonalar safi</h2></div><span className="da-count">{people.length} donor</span></header><div className="da-table-label"><span>O‘RIN / DONATOR</span><span>QO‘LLAB-QUVVATLASH</span></div>
   {people.map(person=><button className={`da-row ${me?.id===person.id?'da-me':''}`} key={person.id} onClick={()=>setSelected(person)}><span className="da-rank">{String(person.rank).padStart(2,'0')}</span><Avatar rank={person.rank}/><span className="da-row-name"><strong>{person.name}</strong><Badge rank={person.rank}/></span><b>{amount(person.amount)}</b><ChevronRight size={15}/></button>)}
  </section><aside className="da-aside"><div className="da-spotlight"><span className="da-eyebrow">SIZNING HIKOYANGIZ</span><Avatar rank={me?.rank||5}/><h3>{profile?.name||'Panda do‘sti'}</h3><p>{me?`${me.rank}-o‘rin · ${amount(me.amount)}`:'Har bir afsona birinchi qadamdan boshlanadi.'}</p><span className="da-your-status">{me?title(me.rank):'Sizning navbatingiz keladi'}</span></div><div className="da-thanks"><Heart size={22}/><h3>Bilimga qo‘shilgan hissa.</h3><p>Har bir yordam — yangi darslar, yangi imkoniyatlar va katta orzular uchun.</p><span>PandaPrep jamoasidan rahmat <Sparkles size={12}/></span></div></aside></div>
  <footer className="da-footer"><Trophy size={14}/> E’tirof — qo‘llab-quvvatlaganingiz uchun. Bilim reytingi alohida hisoblanadi.</footer>
  {selected&&<Modal title="Donator profili" className="da-modal" onClose={()=>setSelected(null)}><div className="da-profile"><Avatar rank={selected.rank}/><span className="da-eyebrow">HALL OF FAME · #{selected.rank}</span><h2>{selected.name}</h2><Badge rank={selected.rank}/><div className="da-profile-amount"><small>{period==='monthly'?'Shu oy':'Barcha davr'}</small><strong>{amount(selected.amount)}</strong></div>{selected.sample&&<p>Namuna profil · tasdiqlangan to‘lov emas.</p>}</div></Modal>}
 </section>;
}
export default function TopDonaters(){return <div className="page da-page"><DonatersBoard/></div>}
