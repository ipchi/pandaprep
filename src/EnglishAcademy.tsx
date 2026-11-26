import {BookOpen,Brain,ChevronRight,GraduationCap,Headphones,Mic2,Pencil,RefreshCcw,Sparkles} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import {navigate} from './store';
import './EnglishAcademy.css';

type AcademyTopic={level:string};
type Skill={label:string;title:string;description:string;color:string;icon:LucideIcon;action:string};
const levels=[
 {id:'A1',name:'Beginner',uz:'Boshlang‘ich poydevor',description:'Oddiy gaplar, kundalik so‘zlar va asosiy muloqot.',tone:'sky',available:false},
 {id:'A2',name:'Elementary',uz:'Kundalik muloqot',description:'Tanish vaziyatlarda fikr bildirish va savol berish.',tone:'mint',available:false},
 {id:'B1',name:'Intermediate',uz:'Mustaqil muloqot',description:'Fikrni tushuntirish, tajriba aytish va bog‘langan matn.',tone:'blue',available:true},
 {id:'B2',name:'Upper-intermediate',uz:'Aniq argument',description:'Murakkab g‘oyalarni dalil va misollar bilan ifodalash.',tone:'coral',available:true},
 {id:'C1',name:'Advanced',uz:'Nuans va ravonlik',description:'Murakkab mavzularda aniq, moslashuvchan va ishonchli til.',tone:'violet',available:false},
] as const;
const skills:Skill[]=[
 {label:'GRAMMAR',title:'Qoidani tushun',description:'Formula, misol, xato tahlili va mustaqil mashq.',color:'grammar',icon:BookOpen,action:'grammar'},
 {label:'VOCABULARY',title:'So‘zni faol ishlat',description:'Destination so‘zlari: eshit, yoz, gapda qo‘lla.',color:'vocabulary',icon:Brain,action:'vocabulary'},
 {label:'LISTENING',title:'Eshitib anglash',description:'Shadowing, audio va tinglab yozish mashqlari.',color:'listening',icon:Headphones,action:'listening'},
 {label:'SPEAKING',title:'Ovoz chiqarib gapir',description:'Qisqa javobdan tabiiy suhbatgacha.',color:'speaking',icon:Mic2,action:'speaking'},
 {label:'WRITING',title:'Yozishni qur',description:'Gap bloklaridan mustaqil matngacha bosqichma-bosqich.',color:'writing',icon:Pencil,action:'writing'},
 {label:'REVIEW',title:'Zaif joyni takrorla',description:'Xatolaring asosida moslashtirilgan qayta mashq.',color:'review',icon:RefreshCcw,action:'review'},
];

export default function EnglishAcademy({topics,questions,levelFilter,onLevelFilter}:{topics:AcademyTopic[];questions:unknown[];levelFilter:string;onLevelFilter:(level:string)=>void}){
 const available=topics.length,questionCount=questions.length;
 const openSkill=(action:string)=>{if(action==='grammar'){document.getElementById('academy-topic-library')?.scrollIntoView({behavior:'smooth',block:'start'});return}if(action==='vocabulary')navigate('english/destination-b1');if(action==='listening')navigate('interactive/en/videos');if(action==='speaking')navigate('interactive/en/club');if(action==='writing')navigate('interactive/en');if(action==='review')navigate('practice')};
 return <section className="english-academy" aria-label="PandaPrep English Academy">
  <div className="academy-hero"><div className="academy-hero-copy"><span className="academy-kicker"><Sparkles size={14}/> PANDA PREP · ENGLISH ACADEMY</span><h1>Ingliz tilini<br/><em>mavzu bo‘yicha</em> o‘rgan.</h1><p>Tushun → kuzat → qur → mashq qil → gapir → yoz. Har bir mavzu avval tushuntiriladi, keyin mustaqil tekshiriladi.</p><div className="academy-hero-meta"><span><strong>{available}</strong> ta grammar lesson</span><span><strong>{questionCount}</strong> ta mavjud savol</span><span><GraduationCap size={15}/> A1 → C1 yo‘l xaritasi</span></div></div><div className="academy-hero-art" aria-hidden="true"><div className="academy-orbit orbit-one"/><div className="academy-orbit orbit-two"/><div className="academy-book"><BookOpen size={38}/><span>EN</span></div><span className="academy-float float-one">build</span><span className="academy-float float-two">speak</span><span className="academy-float float-three">write</span></div></div>
  <div className="academy-section-head"><div><span className="academy-kicker">YOUR LEARNING PATH</span><h2>Darajangizni tanlang</h2><p>Mavjud lesson’lar B1–B2 grammar yo‘nalishida. Qolgan darajalar uchun yo‘l xaritasi tayyorlanmoqda.</p></div><span className="academy-count-pill"><GraduationCap size={15}/> {available} lesson</span></div>
  <div className="academy-levels">{levels.map(level=><button key={level.id} className={`academy-level ${level.tone} ${levelFilter===level.id?'selected':''} ${!level.available?'locked':''}`} onClick={()=>level.available&&onLevelFilter(levelFilter===level.id?'all':level.id)} disabled={!level.available} aria-pressed={levelFilter===level.id}><span className="academy-level-code">{level.id}</span><span><strong>{level.name}</strong><small>{level.uz}</small></span><ChevronRight size={17}/>{!level.available&&<em>Tez kunda</em>}</button>)}</div>
  <div className="academy-section-head skill-head"><div><span className="academy-kicker">LEARN BY SKILL</span><h2>Har bir ko‘nikma alohida kuchayadi</h2></div></div>
  <div className="academy-skills">{skills.map(skill=>{const Icon=skill.icon;return <button className={`academy-skill ${skill.color}`} key={skill.action} onClick={()=>openSkill(skill.action)}><span className="academy-skill-icon"><Icon size={21}/></span><span><small>{skill.label}</small><strong>{skill.title}</strong><em>{skill.description}</em></span><ChevronRight size={18}/></button>})}</div>
  <div className="academy-flow"><span>UNDERSTAND</span><i>→</i><span>BUILD</span><i>→</i><span>PRACTICE</span><i>→</i><span>PRODUCE</span><i>→</i><span>IMPROVE</span></div>
 </section>;
}
