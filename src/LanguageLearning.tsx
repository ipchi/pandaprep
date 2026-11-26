import {InteractiveEntry} from './PracticeEntry';
import {useEffect,useState} from 'react';
import {ArrowLeft,ArrowRight,BookOpen,Check,CheckCircle2,GraduationCap,Lightbulb,Search,Sparkles,Target,Users,X} from 'lucide-react';
import {AnimalSkin,Answers,Button,PageHeading,QuestionCard} from './components';
import {navigate,useStore} from './store';
import {questions as questionBank} from './data';
import type {Question} from './data';
import type {LearningLanguage} from './preferences';
import {cefrLevels} from './cefr-grammar/index.mjs';
import {grammarGroups,grammarTopics} from './curriculum';
import {ModePicker} from './pages';
import './LanguageLearning.css';

type CourseLanguage=Exclude<LearningLanguage,'sat'>;
type Lesson=typeof grammarTopics[number];
const questionsByTopic=new Map<string,Question[]>();
for(const q of questionBank){
 if(!q.curriculum)continue;
 const list=questionsByTopic.get(q.topic);
 if(list)list.push(q);else questionsByTopic.set(q.topic,[q]);
}
const names={en:'Ingliz tili',ar:'Arab tili'};
export default function LanguageLearning({language,route}:{language:CourseLanguage;route:string}){
 const {profile,start,busy}=useStore();
 const [query,setQuery]=useState(''),[roomTopic,setRoomTopic]=useState<string|null>(null);
 const [group,setGroup]=useState('all'),[level,setLevel]=useState('all');
 const parts=route.split('/'),live=parts.includes('live'),board=parts.includes('board');
 const englishLibrary=profile?.preferences?.learningLanguage==='en'?'topics':'topics/en';
 const lessons=grammarTopics.filter(t=>t.curriculum===language);
 const cefrLessons=lessons.filter(t=>t.id.startsWith('en-cefr-'));
 const isSolutions=(t:Lesson)=>t.id.startsWith('solutions-');
 const inLevel=(t:Lesson)=>level==='solutions'?isSolutions(t):!isSolutions(t)&&(level==='all'||t.level===level);
 const levelLessons=language==='en'?lessons.filter(inLevel):lessons;
 const lesson=lessons.find(t=>parts.includes(t.id));
 const activeQuestions=lesson?questionsByTopic.get(lesson.id)||[]:[];
 const questionCount=levelLessons.reduce((total,t)=>total+(questionsByTopic.get(t.id)?.length||0),0);
 const levelOptions=[{id:'all',title:'Barchasi',count:cefrLessons.length},...cefrLevels.map(({id,title})=>({id,title:`${id} · ${title}`,count:cefrLessons.filter(t=>t.level===id).length})),{id:'solutions',title:'Solutions',count:lessons.filter(isSolutions).length}];
 useEffect(()=>{
  const section=route.split('/').find(part=>part==='verbs'||part==='syntax');
  setGroup(section||'all');
  setRoomTopic(null);
 },[route]);
 function open(topic:Lesson){if(live)setRoomTopic(topic.id);else if(board)navigate('board/setup/'+topic.id);else navigate('learn/'+topic.id)}
 function practice(topic:Lesson){void start({topics:[topic.id],count:Math.min(20,activeQuestions.length),title:names[language]+' · '+topic.title,mode:'solo'})}
 if(lesson)return <><GrammarLesson key={lesson.id} lesson={lesson} questions={activeQuestions} onBack={()=>navigate(language==='en'?englishLibrary:'topics')} onPractice={()=>practice(lesson)} onLive={()=>setRoomTopic(lesson.id)} busy={busy}/>{roomTopic&&<ModePicker selected={[roomTopic]} mode="live" onClose={()=>setRoomTopic(null)}/>}</>;
 const normalizeSearch=(text:string)=>text.toLocaleLowerCase('uz').replace(/[‘’ʻʼ]/g,"'");
 const search=normalizeSearch(query.trim());
 const list=levelLessons.filter(t=>(group==='all'||t.group===group)&&normalizeSearch(t.title+' '+t.subtitle).includes(search));
 return <div className="page grammar-library" data-learning-language={language}>
  <PageHeading eyebrow="AVVAL MAVZU, KEYIN O‘RGANISH VA MASHQ" title="Mavzular kutubxonasi" description={language==='en'?'Ingliz grammatikasi: zamonlar, gap tuzilishi va murakkab qoliplarni izohli misollar bilan o‘rgan.':'Arab grammatikasi: nahv, sarf, i’rob va fe’l shakllarini misollar tahlili orqali o‘rgan.'}/>
  <InteractiveEntry subject={language}/>
  {language==='en'&&<div className="library-toolbar"><div className="segmented" role="group" aria-label="Grammatika darajasi">{levelOptions.map(({id,title,count})=><button key={id} data-grammar-level={id} aria-pressed={level===id} className={level===id?'active':''} onClick={()=>setLevel(id)}>{title} <small>{count}</small></button>)}</div></div>}
  <div className="library-toolbar"><div className="segmented"><button className={group==='all'?'active':''} onClick={()=>setGroup('all')}>Barchasi <small>{levelLessons.length}</small></button>{(['verbs','syntax'] as const).map(key=><button key={key} className={group===key?'active':''} onClick={()=>setGroup(key)}>{grammarGroups[language][key]} <small>{levelLessons.filter(t=>t.group===key).length}</small></button>)}</div><label className="search-field"><Search size={18}/><input aria-label="Mavzuni qidirish" placeholder="Mavzuni qidirish..." value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
  <div className="book-banner rw"><span className="book-symbol">{language==='en'?'V³':'نحو'}</span><div><span className="eyebrow">{language==='en'?(level==='solutions'?'SOLUTIONS · PRE-INTERMEDIATE · THIRD EDITION':'CEFR · A1–B1 GRAMMATIKA'):'NAHV VA SARF · GRAMMATIKA'}</span><h2>{names[language]}</h2><p>{levelLessons.length} mavzu · {questionCount} original savol. Har darsda qoida, izohli misol, xato tahlili va mustaqil mashq.</p></div><AnimalSkin animal="panda"/></div>
  <div className="library-meta"><span>{list.length} ta mavzu</span><span>{live?'Jonli o‘yin uchun mavzu tanlang':board?'Doska uchun mavzu tanlang':'Mavzuni ochib, avval tushunib o‘rganing'}</span></div>
  <div className="topic-grid">{list.map((topic,i)=>{const qids=new Set(questionsByTopic.get(topic.id)?.map(q=>q.id)),attempts=profile?.attempts.filter(a=>qids.has(a.qid))||[],accuracy=attempts.length?Math.round(attempts.filter(a=>a.correct).length/attempts.length*100):null;return <button className="topic-tile grammar-topic" key={topic.id} data-grammar-topic={topic.id} onClick={()=>open(topic)}><div className="grammar-topic-top"><span className={`topic-number color-${i%4}`}>{String(topic.chapter).padStart(2,'0')}</span><span className="neutral-pill">{topic.level}</span></div><h3>{topic.title}</h3><p>{topic.subtitle}</p><div className="grammar-topic-bottom"><span>{accuracy===null?'Dars + '+Math.min(20,qids.size)+' ta savol':accuracy+'% to‘g‘ri javob'}</span><span>{live?'Xona yaratish':board?'Doskani tayyorlash':'Darsni ochish'} <ArrowRight size={15}/></span></div></button>})}</div>
  {!list.length&&<p className="card grammar-empty" role="status">Qidiruvga mos mavzu topilmadi.</p>}
  {roomTopic&&<ModePicker selected={[roomTopic]} mode="live" onClose={()=>setRoomTopic(null)}/>} 
 </div>;
}
function completedSentence(question:Question){const pieces=question.options[question.correct].split(' / ');let index=0;return question.passage.includes('___')?question.passage.replace(/___/g,()=>pieces[index++]||pieces[pieces.length-1]):question.options[question.correct]}
function GrammarLesson({lesson,questions,onBack,onPractice,onLive,busy}:{lesson:Lesson;questions:Question[];onBack:()=>void;onPractice:()=>void;onLive:()=>void;busy:boolean}){
 const [chosen,setChosen]=useState<number|null>(null),[checked,setChecked]=useState(false),[sample,setSample]=useState(1),q=questions[sample],worked=questions[0],language=lesson.curriculum as CourseLanguage;
 return <div className="page grammar-lesson-page" data-grammar-lesson={lesson.id}>
  <div className="game-topline"><button className="text-link" onClick={onBack}><ArrowLeft size={16}/> Mavzular kutubxonasi</button><span className="neutral-pill">{names[language]} · {lesson.level}</span></div>
  <PageHeading eyebrow="QOIDA → MISOL TAHLILI → MUSTAQIL MASHQ" title={lesson.title} description={lesson.subtitle}/>
  <div className="grammar-lesson-layout"><article className="grammar-lesson-content">
   <section className="card grammar-lesson-section" id="grammar-rule"><div className="section-heading"><h2><BookOpen size={23}/> Qoidani tushunamiz</h2><span className="neutral-pill">01</span></div><p className="grammar-rule-copy">{lesson.rule}</p><div className="grammar-pattern" lang={language} dir="auto">{lesson.pattern}</div><ul className="grammar-key-points">{lesson.points.map(point=><li key={point}><CheckCircle2 size={18}/><span>{point}</span></li>)}</ul></section>
   <section className="card grammar-lesson-section" id="grammar-examples"><div className="section-heading"><h2><Lightbulb size={23}/> Misollarni tahlil qilamiz</h2><span className="neutral-pill">02</span></div><div className="grammar-examples">{lesson.examples.map(example=><div className="grammar-example" key={example.target}><strong lang={language} dir="auto">{example.target}</strong><p>{example.meaning}</p><div><Sparkles size={16}/><span>{example.reason}</span></div></div>)}</div></section>
   <section className="card grammar-lesson-section" id="grammar-worked"><div className="section-heading"><h2><GraduationCap size={23}/> Bir misolni birga yechamiz</h2><span className="neutral-pill">03</span></div><p className="grammar-worked-question" lang={language} dir="auto">{worked.passage}</p><ol className="grammar-worked-steps"><li><strong>Qolipni aniqlang.</strong><span dir="auto">{lesson.pattern}</span></li><li><strong>Qoidani shu gapga qo‘llang.</strong><span>{worked.explanation}</span></li><li><strong>Natijani gap ichida tekshiring.</strong><span lang={language} dir="auto">{completedSentence(worked)}</span></li></ol></section>
   <section className="card grammar-lesson-section" id="grammar-mistake"><div className="section-heading"><h2><Target size={23}/> Keng tarqalgan xato</h2><span className="neutral-pill">04</span></div><div className="grammar-mistake wrong"><X size={20}/><span dir="auto">{lesson.mistake.wrong}</span></div><div className="grammar-mistake correct"><Check size={20}/><span dir="auto">{lesson.mistake.correct}</span></div><p>{lesson.mistake.reason}</p></section>
   <section className="card grammar-lesson-section grammar-guided" id="grammar-check"><div className="section-heading"><h2><Target size={23}/> Endi o‘zing sinab ko‘r</h2><span className="neutral-pill">05</span></div><p className="grammar-guided-note">Bu dars ichidagi tekshiruv. Natijani saqlash uchun pastdagi mustaqil mashqni boshlang.</p><QuestionCard question={q}/><Answers question={q} chosen={chosen} onChoose={setChosen} disabled={checked} reveal={checked}/>{checked?<div className={`answer-feedback ${chosen===q.correct?'success':'incorrect'}`} role="status"><h3>{chosen===q.correct?'To‘g‘ri — sababini ham eslab qol!':'Sababini birga tushunamiz.'}</h3><p>{q.explanation}</p><Button kind="secondary" onClick={()=>{setSample(sample===questions.length-1?1:sample+1);setChosen(null);setChecked(false)}}>Yana bir misol<ArrowRight size={17}/></Button></div>:<Button disabled={chosen===null} onClick={()=>setChecked(true)}>Javobni tekshirish<Check size={17}/></Button>}</section>
   <section className="card grammar-lesson-section grammar-start"><div><span className="eyebrow">BILIMNI MUSTAHKAMLASH</span><h2>Mustaqil mashqqa tayyormisan?</h2>{lesson.productionTask&&<><p>{lesson.productionTask.speaking}</p><p>{lesson.productionTask.writing}</p></>}<p>{Math.min(20,questions.length)} ta savol, har javobga tushuntirish. Natija va xatolar profilingda saqlanadi.</p></div><div className="grammar-start-actions"><Button disabled={busy} onClick={onPractice}>Mustaqil mashqni boshlash<ArrowRight size={17}/></Button><Button kind="secondary" disabled={busy} onClick={onLive}><Users size={17}/> Do‘stlar bilan mashq</Button></div></section>
  </article><aside className="card grammar-lesson-outline"><span className="eyebrow">DARS YO‘LI</span><h3>O‘rganish bosqichlari</h3>{[['grammar-rule','Qoidani tushunish'],['grammar-examples','Izohli misollar'],['grammar-worked','Birga yechish'],['grammar-mistake','Xatoni tahlil qilish'],['grammar-check','O‘zingni tekshirish']].map(([id,label],i)=><button key={id} onClick={()=>document.getElementById(id)?.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}><span>{i+1}</span>{label}</button>)}<Button disabled={busy} onClick={onPractice}>{Math.min(20,questions.length)} savollik mashq<ArrowRight size={16}/></Button><small>Qo‘shimcha o‘qish: <a href={language==='en'?'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2':'https://learning.aljazeera.net/'} target="_blank" rel="noreferrer">{language==='en'?'British Council · Grammar':'Al Jazeera · Arab tili'}</a></small></aside></div>
 </div>;
}
