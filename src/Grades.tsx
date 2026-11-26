import {t as tr} from './i18n';
import {useEffect,useRef,useState} from 'react';
import {ArrowRight,Award,Check,ClipboardList,GraduationCap,MessageCircle,RefreshCw,Trophy} from 'lucide-react';
import {Button} from './components';
import type {StudentGrade,TeacherGrade} from './data';
import {bookLabel} from './book.mjs';
import {gradeAverage} from './grading-model.mjs';
import {api,navigate,useStore} from './store';
import './Grades.css';

const gradeDate=(at:string)=>{const d=new Date(at),months=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()} · ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};

export function GradeBadge({grade,awaitingReview=false}:{grade:TeacherGrade;awaitingReview?:boolean}){
 return <span className={`teacher-grade-badge ${awaitingReview?'awaiting-review':''}`} data-score={grade.score} aria-label={`${awaitingReview?'Oldingi baho':'Ustoz bahosi'}: ${grade.score} / ${grade.maxScore}`}><Award size={17}/><strong>{grade.score}<small> / {grade.maxScore}</small></strong></span>;
}

export function GradeDetails({grade,awaitingReview=false}:{grade:TeacherGrade;awaitingReview?:boolean}){
 return <div className="teacher-grade-details"><GradeBadge grade={grade} awaitingReview={awaitingReview}/><div><strong>{awaitingReview?tr('Oldingi yechim bahosi'):tr('Ustoz bahosi')}</strong><time dateTime={grade.at}>{gradeDate(grade.at)}</time>{grade.feedback&&<p>{grade.feedback}</p>}{awaitingReview&&<p className="grade-review-note">{tr("Yangi yechim topshirilgan. Ustoz qayta tekshirgach, baho yangilanadi.")}</p>}</div></div>;
}

export function TeacherGradeForm({grade,busy,onSave}:{grade?:TeacherGrade;busy:boolean;onSave:(score:number,feedback:string)=>Promise<unknown>}){
 const [score,setScore]=useState<number|null>(grade?.score??null),[feedback,setFeedback]=useState(grade?.feedback||'');
 return <form className="teacher-grade-form" onSubmit={e=>{e.preventDefault();if(score!==null&&!busy)void onSave(score,feedback)}}><div className="grade-form-heading"><span className="stat-icon lavender"><GraduationCap size={23}/></span><div><h3>{grade?tr('Bahoni yangilash'):tr('Yechimni baholash')}</h3><p>{tr("Baho va izoh o‘quvchining shaxsiy sahifasiga tushadi.")}</p></div></div><fieldset disabled={busy}><legend>{tr("Baho tanlang · 5 ballik tizim")}</legend><div className="grade-score-options">{[1,2,3,4,5].map(n=><button type="button" key={n} aria-label={`${n} baho`} aria-pressed={score===n} className={score===n?'selected':''} onClick={()=>setScore(n)}>{n}{score===n&&<Check size={15}/>}</button>)}</div></fieldset><label className="field">{tr("O‘quvchiga izoh")} <small>{tr("ixtiyoriy")}</small><textarea value={feedback} maxLength={1000} rows={3} disabled={busy} placeholder={tr("Qaysi qadam yaxshi chiqdi? Nimani yaxshilash mumkin?")} onChange={e=>setFeedback(e.target.value)}/></label><div className="grade-save-row"><small>{feedback.length}{tr("/1000 · avtomatik SAT balliga ta’sir qilmaydi")}</small><Button type="submit" disabled={busy||score===null}>{busy?tr('Saqlanmoqda…'):grade?tr('Bahoni yangilash'):tr('Bahoni saqlash')}<Check size={17}/></Button></div></form>;
}

function useStudentGrades(classCodes:string[]){
 const [grades,setGrades]=useState<StudentGrade[]>([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 const refresh=useRef<()=>void>(()=>{}),membership=classCodes.join(',');
 useEffect(()=>{
  let active=true,inFlight=false;
  setGrades([]);setError('');setLoading(!!membership);
  async function load(){
   if(!active||inFlight||!membership)return;
   inFlight=true;
   try{const next=await api<StudentGrade[]>('classes/grades');if(active){setGrades(next);setError('')}}
   catch(e){if(active)setError((e as Error).message)}
   finally{inFlight=false;if(active)setLoading(false)}
  }
  const visibleRefresh=()=>{if(document.visibilityState!=='hidden')void load()};
  refresh.current=()=>{if(active){setLoading(true);void load()}};
  void load();
  const timer=membership?window.setInterval(visibleRefresh,5000):null;
  window.addEventListener('focus',visibleRefresh);document.addEventListener('visibilitychange',visibleRefresh);
  return()=>{active=false;if(timer!==null)clearInterval(timer);window.removeEventListener('focus',visibleRefresh);document.removeEventListener('visibilitychange',visibleRefresh);refresh.current=()=>{}};
 },[membership]);
 return {grades,error,loading,refresh:()=>refresh.current()};
}

export function StudentGrades(){
 const {profile}=useStore(),{grades,error,loading,refresh}=useStudentGrades(profile?.classCodes||[]),[expanded,setExpanded]=useState(false);
 const visible=expanded?grades:grades.slice(0,3);
 const average=gradeAverage(grades.filter(item=>!item.awaitingReview).map(item=>item.grade));
 const commentCount=grades.filter(item=>item.grade.feedback).length;
 return <section className="card student-grades" aria-label={tr("Mening baholarim")}><div className="section-heading grades-heading"><span className="grades-heading-icon"><GraduationCap size={26}/></span><div><span className="eyebrow">{tr("03 · BAHOLAR")}</span><h2>{tr("Mening baholarim")}</h2></div><button className="icon-button" aria-label={tr("Baholarni yangilash")} disabled={loading} onClick={refresh}><RefreshCw size={18}/></button></div><p className="grades-sync-note"><span/> {tr("Baholar, o‘rtacha natija va ustoz izohlarini qulay ko‘ring.")}</p>{grades.length>0&&<div className="home-grade-summary" aria-label={tr("Baholar statistikasi")}><div className="home-grade-average"><Trophy size={18}/><span>{tr("Umumiy o‘rtacha")}</span><strong>{average===null?'—':average.toFixed(1)}</strong></div><span><ClipboardList size={16}/><b>{grades.length}</b> {tr("baholangan ish")}</span><span><MessageCircle size={16}/><b>{commentCount}</b> {tr("izoh")}</span></div>}{error&&<p className="grade-load-error" role="alert">{tr("Baholarni yangilab bo‘lmadi.")} {error}</p>}{!grades.length?<div className="grades-empty" role="status"><GraduationCap size={26}/><p>{loading?tr('Baholar yuklanmoqda…'):error?tr('Ulanish tiklangach, baholar shu yerda ko‘rinadi.'):tr('Ustozingiz baho qo‘ygandan so‘ng natijalar shu yerda ko‘rinadi.')}</p></div>:<div className="student-grade-list" aria-live="polite" aria-atomic="false">{visible.map(item=><article className="student-grade-item" data-score={item.grade.score} key={item.classCode+':'+item.assignmentId}><GradeBadge grade={item.grade} awaitingReview={item.awaitingReview}/><div className="student-grade-copy"><small>{item.className}</small><h3>{tr(item.title)}</h3><span>{item.book?bookLabel(item.book):item.subject?.label||'Topshiriq'}</span>{item.grade.feedback&&<p>{item.grade.feedback}</p>}<time dateTime={item.grade.at}>{gradeDate(item.grade.at)}</time>{item.awaitingReview&&<p className="grade-review-note">{tr("Bu oldingi yechim bahosi. Yangi yechim tekshirilmoqda.")}</p>}</div></article>)}</div>}<div className="grades-footer"><Button onClick={()=>navigate('grades')}>{tr("Mening baholarim")}<ArrowRight size={16}/></Button>{grades.length>3&&<Button kind="quiet" onClick={()=>setExpanded(v=>!v)} aria-expanded={expanded}>{expanded?tr('Kamroq ko‘rsatish'):tr(`Barcha ${grades.length} ta baho`)}</Button>}<Button kind="secondary" onClick={()=>navigate('teacher')}>{tr("Vazifalarni ochish")}<ArrowRight size={16}/></Button></div></section>;
}
