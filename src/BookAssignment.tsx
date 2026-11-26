import ContentProtection,{useProtectedContent} from './ContentProtection';
import {protectedAssetUrl,useContentGrant} from './content-assets';
import {t as tr} from './i18n';
import {useEffect,useState} from 'react';
import type {ReactNode} from 'react';
import {ArrowLeft,ArrowRight,BookOpen,Check,Expand,Send} from 'lucide-react';
import {Button,Modal} from './components';
import {bookExercises,bookLabel,bookPage,normalizeBookSelection,pandaBook} from './book.mjs';
import type {BookSelection} from './book.mjs';
import {getProfileId} from './store';
import {BookQuizEditor} from './BookQuiz';
import {normalizeBookQuiz} from './book-quiz.mjs';
import type {BookQuizItem} from './book-quiz.mjs';
import {bookQuizSeeds} from './book-quiz-seeds.mjs';
import './BookAssignment.css';

export function BookPagePreview({page}:{page:number}){
 const protectedParent=useProtectedContent();
 return protectedParent?<BookPageImage page={page}/>:<ContentProtection active><BookPageImage page={page}/></ContentProtection>;
}
function BookPageImage({page}:{page:number}){
 useContentGrant();
 const selected=bookPage(page),[large,setLarge]=useState(false),[failed,setFailed]=useState(false);
 useEffect(()=>{setFailed(false);setLarge(false)},[page]);
 if(!selected)return <p role="status">1–{pandaBook.pageCount} {tr("oralig‘idagi kitob betini tanlang.")}</p>;
 return <div className={`book-page-preview ${large?'is-large':''}`}><div className="book-preview-heading"><span><BookOpen size={17}/> {page}{tr("-bet")} <small>{tr("PDF’dagi")} {selected.pdfPage}{tr("-sahifa")}</small></span><button onClick={()=>setLarge(n=>!n)} aria-pressed={large}><Expand size={15}/>{large?tr('Kichraytirish'):tr('Kattalashtirish')}</button></div>{selected.blank?<p role="status">{tr("Asl PDF’dagi bu bet bo‘sh. Misollar uchun boshqa betni tanlang.")}</p>:failed?<div role="alert"><p>{tr("Bet tasvirini yuklab bo‘lmadi.")}</p><Button kind="secondary" onClick={()=>setFailed(false)}>{tr("Qayta yuklash")}</Button></div>:<div className="book-page-image-scroll"><img key={page} src={protectedAssetUrl(selected.image)} alt={`The College Panda SAT Math, ${page}-bet. Misollar kitobning asl ko‘rinishida.`} width={selected.width} height={selected.height} decoding="async" onError={()=>setFailed(true)}/></div>}</div>;
}

export function BookAssignmentForm({busy,onCancel,onSave,initialBook,initialQuiz}:{busy:boolean;onCancel:()=>void;onSave:(data:{title:string;due:string;book:BookSelection;quiz:BookQuizItem[]})=>Promise<unknown>;initialBook?:BookSelection;initialQuiz?:BookQuizItem[]}){
 useContentGrant();
 const [page,setPage]=useState(initialBook?.page??9),[from,setFrom]=useState(initialBook?.from??20),[to,setTo]=useState(initialBook?.to??24),[title,setTitle]=useState(''),[due,setDue]=useState('');
 const [drafts,setDrafts]=useState<Record<string,BookQuizItem>>(()=>Object.fromEntries((initialQuiz||[]).map(q=>[(initialBook?.page||9)+':'+q.number,q])));
 let book:BookSelection|null=null,validation='';try{book=normalizeBookSelection({id:pandaBook.id,page,from,to})}catch(e){validation=(e as Error).message}
 const items=book?bookExercises(book).map(number=>drafts[page+':'+number]||bookQuizSeeds[page]?.[number]||{number,prompt:'',options:['','','','']}):[];
 let quiz:BookQuizItem[]|null=null,quizError='';if(book)try{quiz=normalizeBookQuiz(book,items)}catch(e){quizError=(e as Error).message}
 const setNumber=(setter:(n:number)=>void,value:string)=>setter(value===''?NaN:Number(value));
 return <div className="book-assignment-form">
  <div className="book-assignment-intro"><span className="stat-icon lavender"><BookOpen size={25}/></span><div><strong>{tr(pandaBook.title)}</strong><p>{tr("Bet va misollarni tanlang. O‘quvchi yozmaydi — test variantlarini bosib ishlaydi.")}</p></div></div>
  <div className="book-assignment-controls"><label className="field">{tr("Kitobdagi bet")}<input type="number" min="1" max={pandaBook.pageCount} disabled={!!initialBook} value={Number.isNaN(page)?'':page} aria-label={tr("Kitobdagi bet")} onChange={e=>setNumber(setPage,e.target.value)}/></label><div className="book-page-arrows"><button aria-label={tr("Oldingi bet")} disabled={!!initialBook||page<=1||!Number.isFinite(page)} onClick={()=>setPage(n=>n-1)}><ArrowLeft size={17}/></button><button aria-label={tr("Keyingi bet")} disabled={!!initialBook||page>=pandaBook.pageCount||!Number.isFinite(page)} onClick={()=>setPage(n=>n+1)}><ArrowRight size={17}/></button></div><label className="field">{tr("Misoldan")}<input aria-label={tr("Boshlang‘ich misol")} disabled={!!initialBook} type="number" min="1" max="100" value={Number.isNaN(from)?'':from} onChange={e=>setNumber(setFrom,e.target.value)}/></label><label className="field">{tr("Misolgacha")}<input aria-label={tr("Oxirgi misol")} disabled={!!initialBook} type="number" min="1" max="100" value={Number.isNaN(to)?'':to} onChange={e=>setNumber(setTo,e.target.value)}/></label></div>
  {book?<div className="book-range-summary" role="status"><Check size={18}/><div><strong>{bookLabel(book)}</strong><p>{from===to?tr(`${from}-misol ishlanadi.`):tr(`${from}-misoldan ${to}-misolgacha — jami ${to-from+1} ta misol.`)}</p></div><div className="book-exercise-chips">{bookExercises(book).map(n=><span key={n}>{n}</span>)}</div></div>:<p className="book-validation" role="alert">{validation}</p>}
  <BookPagePreview page={page}/><p className="small-note">{tr("Misol raqamlari, variantlar va javob kalitini asl kitobdan tekshiring. 9-betning 20–24-misollari uchun tekshirilgan test variantlari tayyor.")}</p>
  {book&&<BookQuizEditor book={book} items={items} onChange={next=>setDrafts(saved=>({...saved,...Object.fromEntries(next.map(q=>[page+':'+q.number,q]))}))}/>}
  {quizError&&<p className="book-validation" role="status">{quizError}</p>}
  {!initialBook&&<div className="book-assignment-details"><label className="field">{tr("Vazifa nomi")}<input value={title} onChange={e=>setTitle(e.target.value)} placeholder={book?bookLabel(book):'Kitobdan test'} maxLength={100}/></label><label className="field">{tr("Topshirish muddati")}<input type="date" value={due} onChange={e=>setDue(e.target.value)}/></label></div>}
  <div className="modal-actions"><Button kind="secondary" onClick={onCancel}>{tr("Bekor qilish")}</Button><Button disabled={busy||!book||!quiz} onClick={()=>{if(book&&quiz)void onSave({title:title.trim()||bookLabel(book),due,book,quiz})}}>{initialBook?tr('Testni saqlash'):tr('Vazifani berish')}<Check size={17}/></Button></div>
 </div>;
}

export function BookAssignmentReader({assignmentId,title,book,answers:submitted,onClose,onSubmit,busy,review,hasGrade=false}:{assignmentId:string;title:string;book:BookSelection;answers?:Record<string,string>;onClose:()=>void;onSubmit?:(answers:Record<string,string>)=>Promise<unknown>;busy:boolean;review?:ReactNode;hasGrade?:boolean}){
 const numbers=bookExercises(book),key=`pandaprep-book-draft:${getProfileId()}:${assignmentId}:${book.id}:${book.page}:${book.from}:${book.to}`;
 const [answers,setAnswers]=useState<Record<string,string>>(()=>{if(submitted)return submitted;try{const saved=JSON.parse(localStorage.getItem(key)||'{}');return Object.fromEntries(numbers.map(n=>[String(n),typeof saved[n]==='string'?saved[n].slice(0,4000):'']))}catch{return {}}});
 useEffect(()=>{if(!onSubmit)return;try{localStorage.setItem(key,JSON.stringify(answers))}catch{}},[answers,key,onSubmit]);
 return <Modal title={title} className="book-assignment-modal" onClose={onClose}><div className="book-range-summary"><BookOpen size={20}/><div><strong>{bookLabel(book)}</strong><p>{numbers.length} {tr("ta misol ·")} {onSubmit?tr('Yechimlaringizni yozing. O‘qituvchi tekshiradi.'):tr('Kitobdagi asl misollar va topshirilgan yechimlar.')}</p></div></div><BookPagePreview page={book.page}/>{(onSubmit||submitted)&&<section className="book-written-answers" aria-label={tr("Misollar yechimi")}><h3>{onSubmit?tr('Har bir misol uchun javob yoki yechim'):tr('Topshirilgan yechimlar')}</h3>{numbers.map(n=><label className="field" key={n}>{n}{tr("-misol")}<textarea maxLength={4000} rows={3} value={answers[n]||''} readOnly={!onSubmit} onChange={e=>setAnswers(a=>({...a,[n]:e.target.value}))} placeholder={tr("Javob va yechim qadamlaringiz…")}/></label>)}{onSubmit&&<><p className="small-note">{tr("Qoralama shu brauzerda saqlanadi. Bu kitob vazifasi avtomatik SAT balli bilan baholanmaydi.")}{hasGrade&&' Qayta topshirsangiz, avvalgi baho saqlanadi; yangi yechim ustoz tomonidan qayta tekshiriladi.'}</p><Button disabled={busy||!numbers.every(n=>answers[n]?.trim())} onClick={()=>void onSubmit(answers)}>{tr("Yechimlarni topshirish")}<Send size={16}/></Button></>}</section>}{review}</Modal>;
}
