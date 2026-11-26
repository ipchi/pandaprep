import {ArrowRight,BookOpen,Gamepad2,Heart,PlayCircle,Sparkles,Trophy,Users} from 'lucide-react';
import {AnimalSkin,Button} from './components';
import {navigate} from './store';
import './AboutPremium.css';

const features=[
  {title:'Ingliz tili',text:'Ingliz tilini bosqichma-bosqich, qiziqarli va amaliy usulda o‘rganing.',icon:BookOpen,image:'/assets/about-english-book.svg',tone:'blue',mark:'EN',path:'topics'},
  {title:'Arab tili',text:'Arab tilini noldan boshlab, tushunarli darslar va mashqlar bilan o‘rganing.',icon:BookOpen,image:'/assets/about-arabic-book.svg',tone:'gold',mark:'ع',path:'topics'},
  {title:'O‘yinli mashqlar',text:'Bilimingizni mustahkamlaydigan interaktiv, qiziqarli va o‘yin tarzidagi mashqlar.',icon:Gamepad2,image:'/assets/about-gamepad.svg',tone:'violet',mark:'✦',path:'practice'},
  {title:'Reyting va yutuqlar',text:'Faolligingiz uchun reytingda ko‘tariling va maxsus yutuqlarni qo‘lga kiriting.',icon:Trophy,image:'/assets/about-trophy.svg',tone:'yellow',mark:'1',path:'rankings'},
  {title:'Hamjamiyat',text:'Boshqa o‘quvchilar bilan muloqot qiling, tajriba almashing va birga rivojlaning.',icon:Users,image:'/assets/about-community.svg',tone:'people',mark:'+',path:'groups'},
  {title:'Videolar va amaliy topshiriqlar',text:'Foydali videodarslar tomosha qiling va real hayotga yaqin amaliy topshiriqlarni bajaring.',icon:PlayCircle,image:'/assets/about-video.svg',tone:'purple',mark:'▶',path:'tutor'},
] as const;

export default function AboutPremium(){
 return <div className="about-premium-page"><div className="about-background" aria-hidden="true"/><div className="about-premium-inner">
  <section className="about-premium-hero"><div className="about-hero-copy"><span className="about-kicker"><Sparkles size={14}/> PandaPrep haqida</span><h1>Sayt haqida</h1><span className="about-title-underline"/><p>PandaPrep — tillarni qiziqarli, zamonaviy va samarali usulda o‘rganish uchun yaratilgan ta’lim platformasi.</p><div className="about-language-note"><span>🎯</span><p>Hozirda PandaPrep <b>Ingliz tili</b> va <b>Arab tili</b> o‘rganishga asosiy e’tibor qaratmoqda.</p></div></div><div className="about-mascot-wrap"><span className="about-mascot-spark spark-a">✦</span><span className="about-mascot-spark spark-b">✧</span><img className="about-mascot" src="/images/pandaprep-hero-panda.webp" alt="PandaPrep kitoblar ustida turgan quvnoq panda" width="520" height="520"/></div></section>
  <section className="about-creator-card"><div className="about-creator-avatar"><img src="/logo.png" alt="PandaPrep logotipi" width="112" height="112"/><span>✦</span></div><div><span className="about-card-kicker">YARATUVCHI</span><h2>Norov Muhammadali</h2><p>Bu ilovani 2012-yilda tug‘ilgan Norov Muhammadali tayyorlagan.</p></div><span className="creator-laurel">❮❮ ❯❯</span></section>
  <section className="about-features"><div className="about-section-heading"><span><Sparkles size={17}/> PANDA PREP IMKONIYATLARI</span><h2>O‘rganish uchun kerakli hamma narsa</h2></div><div className="about-feature-grid">{features.map(({title,text,icon:Icon,image,tone,mark,path})=><button key={title} className={`about-feature-card tone-${tone}`} onClick={()=>navigate(path)}><span className={`about-feature-art art-${tone}`}><img src={image} alt=""/><Icon className="about-feature-fallback" size={31}/><i>{mark}</i></span><span className="about-feature-copy"><strong>{title}</strong><small>{text}</small></span><span className="about-feature-arrow"><ArrowRight size={18}/></span></button>)}</div></section>
  <section className="about-bottom-banner"><BookOpen size={31}/><p>PandaPrep bilan tillarni o‘rganish — oson, qiziqarli va ilhomlantiruvchi sayohat!</p><Heart size={21}/></section>
 </div></div>;
}
