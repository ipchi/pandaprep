import {useEffect,useMemo,useRef,useState} from 'react';
import {BookOpen,Check,ClipboardList,Clock,GraduationCap,Layers,PenLine,Plus,Search,Users} from 'lucide-react';
import {Modal} from '../components';
import {allTopics} from '../data';
import type {ManualGrade,TeacherGrade} from '../data';
import {api,navigate} from '../store';
import {assignmentSubject,gradeAverage,gradingSubjects,teacherMetrics} from '../grading-model.mjs';
import {rowsForClass,useGradeDrafts,useGradingData} from './useGrading';
import type {GradeDraft,GradingRow} from './useGrading';
import {FilterSelect,GradeBadge,GradingEmpty,GradingError,GradingLoading,GradingPageHeader,GradingStatsCard,SaveGradesBar,SubmissionDetails,TeacherCommentSheet,TeacherStudentCard} from './components';
import './grading.css';

export default function TeacherGradingPage(){
  const data=useGradingData(),{drafts,setDrafts,edit,storageError}=useGradeDrafts();
  const [classCode,setClassCode]=useState(''),[subject,setSubject]=useState('all'),[assignmentId,setAssignmentId]=useState('all'),[status,setStatus]=useState('all'),[query,setQuery]=useState(''),[sort,setSort]=useState('name');
  const [commentKey,setCommentKey]=useState<string|null>(null),[inspectKey,setInspectKey]=useState<string|null>(null),[chooseComment,setChooseComment]=useState(false),[manualOpen,setManualOpen]=useState(false),[manualId,setManualId]=useState(''),[manualStudent,setManualStudent]=useState(''),[manualSubject,setManualSubject]=useState('en'),[manualTitle,setManualTitle]=useState(''),[manualScore,setManualScore]=useState<number|null>(null),[manualFeedback,setManualFeedback]=useState(''),[manualError,setManualError]=useState(''),[busy,setBusy]=useState(false),[saveError,setSaveError]=useState(''),[success,setSuccess]=useState('');
  const saving=useRef(false);
  const classes=data.classes.filter(c=>c.teacher),cl=classes.find(c=>c.code===classCode)||classes[0];
  const allRows=useMemo(()=>data.classes.filter(c=>c.teacher).flatMap(rowsForClass),[data.classes]);
  const assignments=(cl?.assignments||[]).filter(a=>subject==='all'||assignmentSubject(a,allTopics).id===subject);
  const rows=allRows.filter(r=>r.classCode===cl?.code&&assignments.some(a=>a.id===r.assignment.id)&&(assignmentId==='all'||r.assignment.id===assignmentId));
  const visible=rows.filter(r=>!query||r.student.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())).filter(r=>status==='all'||status==='unsubmitted'&&!r.result||status==='pending'&&r.result&&r.result.grade?.submissionId!==r.result.run||status==='graded'&&r.result?.grade?.submissionId===r.result?.run&&!!r.result).sort((a,b)=>sort==='recent'?String(b.result?.at||'').localeCompare(String(a.result?.at||'')):a.student.name.localeCompare(b.student.name,'uz'));
  const manualGrades=cl?.manualGrades||[];
  const assignmentMetrics=teacherMetrics(rows,cl?.members.length||0),metrics={...assignmentMetrics,graded:assignmentMetrics.graded+manualGrades.length,average:gradeAverage([...rows.filter(row=>row.result?.grade?.submissionId===row.result?.run).map(row=>row.result!.grade!),...manualGrades.map(grade=>({score:grade.score,maxScore:5 as const,feedback:grade.feedback,at:grade.at,submissionId:grade.id}))])},pending=Object.entries(drafts).filter(([,d])=>d.classCode===cl?.code);
  const commentRow=allRows.find(r=>r.key===commentKey),inspectRow=allRows.find(r=>r.key===inspectKey);
  // Remove orphaned local drafts only after a successful authorization refresh.
  useEffect(()=>{if(data.loading||data.error)return;const allowed=new Set(allRows.filter(r=>r.result).map(r=>r.key));setDrafts(previous=>{const keep=Object.fromEntries(Object.entries(previous).filter(([key])=>allowed.has(key)));return Object.keys(keep).length===Object.keys(previous).length?previous:keep})},[allRows,data.loading,data.error,setDrafts]);
  const conflict=(row:GradingRow)=>!!drafts[row.key]&&(drafts[row.key].submissionId!==row.result?.run||drafts[row.key].expectedGradeAt!==(row.result?.grade?.at??null));
  const discard=(key:string)=>setDrafts(previous=>{const next={...previous};delete next[key];return next});
  async function save(entries:[string,GradeDraft][]){
    if(saving.current||!entries.length)return false;
    setSaveError('');setSuccess('');
    if(entries.some(([,d])=>d.score===null||d.score<2||d.score>5)){setSaveError('Har bir tahrirlangan topshiriq uchun 2–5 dan baho tanlang.');return false}
    if(entries.some(([key])=>{const row=allRows.find(r=>r.key===key);return !row||conflict(row)})){setSaveError('Yangilangan ishlar bor. Belgilangan kartalarni qayta tekshiring; qoralamalar saqlangan.');return false}
    if(entries.length>100){setSaveError('Bir vaqtda 100 tagacha baho saqlanadi. Avval ayrim izohlarni alohida saqlang.');return false}
    saving.current=true;setBusy(true);
    try{
      const result=await api<{ok:boolean;saved:{assignmentId:string;studentToken:string;grade:TeacherGrade}[]}>(`classes/${entries[0][1].classCode}/grades`,{changes:entries.map(([,d])=>d)});
      if(!result.ok||result.saved.length!==entries.length)throw new Error('Server saqlashni tasdiqlamadi. Qayta urinib ko‘ring.');
      data.applySaved(entries[0][1].classCode,result.saved);
      setDrafts(previous=>{const next={...previous};for(const [key,draft] of entries)if(JSON.stringify(previous[key])===JSON.stringify(draft))delete next[key];return next});
      setSuccess('Baholar muvaffaqiyatli saqlandi!');void data.refresh();return true;
    }catch(e){setSaveError((e as Error).message);void data.refresh();return false}
    finally{saving.current=false;setBusy(false)}
  }
  async function saveComment(row:GradingRow,score:number,feedback:string){
    if(!row.result)return;
    const draft:GradeDraft={...(drafts[row.key]||{classCode:row.classCode,assignmentId:row.assignment.id,studentToken:row.student.token,submissionId:row.result.run,expectedGradeAt:row.result.grade?.at??null}),score,feedback};
    setDrafts(previous=>({...previous,[row.key]:draft}));
    if(await save([[row.key,draft]]))setCommentKey(null);
  }
  function openComment(row:GradingRow){setSaveError('');setCommentKey(row.key);setChooseComment(false)}
  function openManual(grade?:ManualGrade){setManualId(grade?.id||'');setManualStudent(grade?.studentToken||cl?.members[0]?.token||'');setManualSubject(grade?.subjectId||'en');setManualTitle(grade?.title||'');setManualScore(grade?.score||null);setManualFeedback(grade?.feedback||'');setManualError('');setManualOpen(true)}
  async function saveManual(event:React.FormEvent<HTMLFormElement>){event.preventDefault();if(!cl||!manualStudent||manualScore===null)return;setManualError('');setBusy(true);try{await api(`classes/${cl.code}/manual-grades`,{...(manualId?{id:manualId}:{}),studentToken:manualStudent,subjectId:manualSubject,title:manualTitle,score:manualScore,feedback:manualFeedback});setManualOpen(false);setSuccess('Oddiy baho muvaffaqiyatli saqlandi!');await data.refresh()}catch(e){setManualError((e as Error).message)}finally{setBusy(false)}}
  return <div className="pg-page pg-teacher-page"><GradingPageHeader teacher/>{data.loading?<GradingLoading/>:<>
    {data.error&&<GradingError message={data.error} onRetry={()=>void data.refresh()}/>}
    <GradingStatsCard average={metrics.average} teacher={metrics}/>
    <p className="pg-footnote">Baholandi / kutilmoqda — topshirilgan ishlar soni. O‘rtacha faqat saqlangan baholardan hisoblanadi.</p>
    <div className="pg-teacher-filters">
      <FilterSelect label="Sinf" value={cl?.code||''} icon={<Users size={17}/>} onChange={value=>{setClassCode(value);setAssignmentId('all');setSaveError('');setSuccess('')}}>{!classes.length&&<option value="">Sinf yo‘q</option>}{classes.map(c=><option key={c.code} value={c.code}>{c.name}</option>)}</FilterSelect>
      <FilterSelect label="Fan" value={subject} onChange={value=>{setSubject(value);setAssignmentId('all')}}><option value="all">Barcha fanlar</option>{gradingSubjects.filter(s=>(cl?.assignments||[]).some(a=>assignmentSubject(a,allTopics).id===s.id)).map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</FilterSelect>
      <FilterSelect label="Topshiriq" value={assignmentId} icon={<ClipboardList size={17}/>} onChange={setAssignmentId}><option value="all">Barcha topshiriqlar</option>{assignments.map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</FilterSelect>
      <FilterSelect label="Holat" value={status} icon={<Clock size={17}/>} onChange={setStatus}><option value="all">Barchasi</option><option value="pending">Baho kutilmoqda</option><option value="graded">Baholangan</option><option value="unsubmitted">Topshirilmagan</option></FilterSelect>
    </div>
    <div className="pg-manual-action"><button className="pg-button secondary" type="button" onClick={()=>openManual()} disabled={!cl?.members.length}><PenLine size={18}/> Oddiy / offlayn baho qo‘yish</button><span>Topshiriq yoki internet bo‘lmasa ham baho kiriting.</span></div>
    <section className="pg-section"><div className="pg-section-heading"><h2><Layers/>O‘quvchilar ro‘yxati</h2><span>{visible.length} ta ish</span></div><div className="pg-list-toolbar"><label><Search size={17}/><input aria-label="O‘quvchini qidirish" value={query} onChange={e=>setQuery(e.target.value)} placeholder="O‘quvchini qidirish…"/></label><select aria-label="Saralash" value={sort} onChange={e=>setSort(e.target.value)}><option value="name">Ism bo‘yicha</option><option value="recent">Yangi topshiriqlar</option></select></div>
    {visible.length?<div className="pg-student-list">{visible.map(row=>{const draft=drafts[row.key];return <TeacherStudentCard key={row.key} row={row} score={draft?draft.score:row.result?.grade?.score??null} feedback={draft?.feedback??row.result?.grade?.feedback??''} edited={!!draft} busy={busy} conflict={conflict(row)} onGrade={score=>{edit(row,{score});setSuccess('')}} onComment={()=>openComment(row)} onInspect={()=>setInspectKey(row.key)} onDiscard={()=>discard(row.key)}/>})}</div>:<GradingEmpty teacher><button className="pg-button secondary" onClick={()=>navigate('teacher')}><GraduationCap size={18}/>Sinf va vazifalarni boshqarish</button></GradingEmpty>}</section>
    <section className="pg-section pg-manual-section"><div className="pg-section-heading"><h2><PenLine/>Oddiy / offlayn baholar</h2><button className="pg-text-button" onClick={()=>openManual()} disabled={!cl?.members.length}><Plus size={16}/>Qo‘shish</button></div>{manualGrades.length?<div className="pg-manual-list">{manualGrades.map(grade=><article className="pg-manual-row" key={grade.id}><div><strong>{cl?.members.find(member=>member.token===grade.studentToken)?.name||'O‘quvchi'}</strong><span>{grade.title} · {gradingSubjects.find(subjectOption=>subjectOption.id===grade.subjectId)?.label||'Boshqa fanlar'}</span>{grade.feedback&&<small>{grade.feedback}</small>}</div><GradeBadge score={grade.score} small/><button className="pg-icon-action" aria-label={`${grade.title} bahosini tahrirlash`} onClick={()=>openManual(grade)}><PenLine size={16}/></button></article>)}</div>:<p className="pg-footnote">Hali oddiy baho kiritilmagan.</p>}</section>
    {storageError&&<p className="pg-error" role="alert">{storageError}</p>}{saveError&&!commentRow&&<GradingError message={saveError} onRetry={()=>void save(pending)}/>}{success&&<div className="pg-success" role="status"><Check size={19}/>{success}</div>}
    {!!cl&&rows.some(r=>r.result)&&<SaveGradesBar count={pending.length} busy={busy} onSave={()=>void save(pending)} onComment={()=>setChooseComment(true)}/>}
    {Object.values(drafts).some(d=>d.classCode!==cl?.code)&&<p className="pg-notice">Boshqa sinflarda ham saqlanmagan qoralamalar bor. Ularni tegishli sinfdan saqlang.</p>}
    <button className="pg-text-button" onClick={()=>navigate('teacher')}><BookOpen size={17}/>Sinf va topshiriqlarni boshqarish</button>
  </>}
  {commentRow&&<TeacherCommentSheet key={commentRow.key} row={commentRow} score={drafts[commentRow.key]?.score??commentRow.result?.grade?.score??null} feedback={drafts[commentRow.key]?.feedback??commentRow.result?.grade?.feedback??''} busy={busy} error={saveError} onClose={()=>setCommentKey(null)} onSave={(score,feedback)=>void saveComment(commentRow,score,feedback)}/>}
  {chooseComment&&<Modal title="Kimga izoh qoldirasiz?" className="pg-sheet" onClose={()=>setChooseComment(false)}>{rows.filter(r=>r.result).map(row=><button className="pg-comment-choice" key={row.key} onClick={()=>openComment(row)}><strong>{row.student.name}</strong><span>{row.assignment.title}</span></button>)}</Modal>}
  {inspectRow&&<Modal title="Topshirilgan ish" className="pg-sheet" onClose={()=>setInspectKey(null)}><div className="pg-detail-heading"><GradeBadge score={inspectRow.result?.grade?.score??null}/><div><h3>{inspectRow.student.name}</h3><p>{inspectRow.assignment.title}</p></div></div><p>{inspectRow.result?.percent!=null?`Test natijasi: ${inspectRow.result.percent}%`:'Yozma topshiriq'} · {inspectRow.result?.at?new Date(inspectRow.result.at).toLocaleString('uz-UZ'):''}</p><SubmissionDetails answers={inspectRow.result?.answers} questions={inspectRow.result?.questionResults}/>{!inspectRow.result?.answers&&!inspectRow.result?.questionResults&&<p>Ushbu topshiriqda batafsil yechimlar saqlanmagan.</p>}{inspectRow.result?.grade?.feedback&&<section className="pg-feedback"><h3>Saqlangan izoh</h3><p>{inspectRow.result.grade.feedback}</p></section>}</Modal>}
  {manualOpen&&cl&&<Modal title={manualId?'Oddiy bahoni tahrirlash':'Oddiy / offlayn baho'} className="pg-sheet" onClose={()=>{if(!busy)setManualOpen(false)}}><form className="pg-manual-form" onSubmit={saveManual}><label>O‘quvchi<select value={manualStudent} onChange={event=>setManualStudent(event.target.value)} required>{cl.members.map(member=><option key={member.token} value={member.token}>{member.name}</option>)}</select></label><label>Fan<select value={manualSubject} onChange={event=>setManualSubject(event.target.value)}>{gradingSubjects.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label><label>Baho mavzusi<input value={manualTitle} onChange={event=>setManualTitle(event.target.value)} maxLength={100} placeholder="Masalan, darsdagi faol qatnashuv" required/></label><fieldset className="pg-manual-scores" disabled={busy}><legend>Baho tanlang</legend>{[1,2,3,4,5].map(score=><button type="button" key={score} aria-pressed={manualScore===score} data-grade={score} className={manualScore===score?'selected':''} onClick={()=>setManualScore(score)}>{score}{manualScore===score&&<Check size={14}/>}</button>)}</fieldset><label>Izoh <small>ixtiyoriy</small><textarea value={manualFeedback} onChange={event=>setManualFeedback(event.target.value)} maxLength={1000} rows={4} placeholder="O‘quvchiga qisqa izoh…"/></label>{manualError&&<p className="pg-error" role="alert">{manualError}</p>}<div className="pg-sheet-actions"><button className="pg-button secondary" type="button" disabled={busy} onClick={()=>setManualOpen(false)}>Bekor qilish</button><button className="pg-button" type="submit" disabled={busy||!manualStudent||!manualTitle.trim()||manualScore===null}><Check size={18}/>{busy?'Saqlanmoqda…':'Bahoni saqlash'}</button></div></form></Modal>}
  </div>;
}
