import {useMemo,useState} from 'react';
import {ArrowRight,BookOpen,Clock,Layers,MessageCircle} from 'lucide-react';
import {Modal} from '../components';
import {allTopics} from '../data';
import type {StudentGrade} from '../data';
import {getProfileId,navigate} from '../store';
import {assignmentSubject,gradeAverage,gradingSubjects,latestResult} from '../grading-model.mjs';
import {useGradingData} from './useGrading';
import {GradeDetailsSheet,GradingEmpty,GradingError,GradingLoading,GradingPageHeader,GradingStatsCard,RecentGradeRow,StudentSubjectGradeCard,SubjectIcon} from './components';
import './grading.css';

export default function StudentGradesPage(){
  const {classes,grades,loading,error,refresh}=useGradingData(true);
  const [subject,setSubject]=useState('all'),[detail,setDetail]=useState<StudentGrade|null>(null),[course,setCourse]=useState<string|null>(null),[comments,setComments]=useState(false);
  const studentId=getProfileId();
  const assignments=useMemo(()=>classes.filter(cl=>!cl.teacher).flatMap(cl=>cl.assignments.map(assignment=>({cl,assignment,subject:assignmentSubject(assignment,allTopics),result:latestResult(assignment.results,studentId)}))),[classes,studentId]);
  const filteredAssignments=assignments.filter(row=>subject==='all'||row.subject.id===subject);
  const filtered=grades.filter(g=>subject==='all'||(g.subject?.id||'other')===subject);
  const active=filtered.filter(g=>!g.awaitingReview),feedback=filtered.filter(g=>g.grade.feedback);
  const courses=useMemo(()=>{
    const map=new Map<string,{title:string;subjectId:string;completed:number;total:number;grades:StudentGrade[]}>();
    for(const row of filteredAssignments){
      const title=row.assignment.courseTitle||row.subject.label,key=row.subject.id+':'+title;
      const item=map.get(key)||{title,subjectId:row.subject.id,completed:0,total:0,grades:[]};
      item.total++;if(row.result)item.completed++;
      const grade=filtered.find(g=>g.classCode===row.cl.code&&g.assignmentId===row.assignment.id);if(grade)item.grades.push(grade);
      map.set(key,item);
    }
    return [...map].map(([key,item])=>({key,...item,grades:item.grades.sort((a,b)=>b.grade.at.localeCompare(a.grade.at))}));
  },[filteredAssignments,filtered]);
  const selectedCourse=courses.find(c=>c.key===course);
  const subjects=gradingSubjects.filter(s=>['en','sat-math','ar'].includes(s.id)||assignments.some(r=>r.subject.id===s.id));
  const testCount=filteredAssignments.filter(r=>r.assignment.quiz||r.assignment.kind!=='book').length;
  return <div className="pg-page pg-student-page"><GradingPageHeader/>{loading?<GradingLoading/>:<>
    {error&&<GradingError message={error} onRetry={()=>void refresh()}/>}
    <GradingStatsCard average={gradeAverage(active.map(g=>g.grade))} assignments={filteredAssignments.length-testCount} tests={testCount} comments={feedback.length}/>
    <nav className="pg-subject-filters" aria-label="Fan bo‘yicha filtrlash"><button aria-pressed={subject==='all'} onClick={()=>setSubject('all')}>Barchasi</button>{subjects.map(s=><button key={s.id} aria-pressed={subject===s.id} onClick={()=>setSubject(s.id)}><SubjectIcon id={s.id}/>{s.label}</button>)}</nav>
    <section className="pg-section"><h2><Layers/>Fanlar bo‘yicha</h2>{courses.length?<div className="pg-subject-list">{courses.map(c=><StudentSubjectGradeCard key={c.key} title={c.title} subjectId={c.subjectId} completed={c.completed} total={c.total} average={gradeAverage(c.grades.filter(g=>!g.awaitingReview).map(g=>g.grade))} comment={c.grades.find(g=>g.grade.feedback)?.grade.feedback} onOpen={()=>setCourse(c.key)}/>)}</div>:<GradingEmpty><button className="pg-button secondary" onClick={()=>navigate('teacher')}><BookOpen size={18}/>Sinf va vazifalar</button></GradingEmpty>}</section>
    <section className="pg-section"><h2><Clock/>So‘nggi baholar</h2>{filtered.length?<div className="pg-recent-list">{filtered.slice(0,6).map(item=><RecentGradeRow key={item.classCode+item.assignmentId} item={item} onOpen={()=>setDetail(item)}/>)}</div>:courses.length?<GradingEmpty/>:<p className="pg-footnote">Baholangan topshiriqlar shu yerda ko‘rinadi.</p>}{filtered.length>6&&<button className="pg-text-button" onClick={()=>setCourse('all')}>Barcha {filtered.length} ta baho <ArrowRight size={16}/></button>}</section>
    <section className="pg-comments-callout"><span className="pg-callout-icon"><MessageCircle size={30}/></span><div><h2>Ustoz izohlari</h2><p>Barcha izohlarni bir joyda ko‘ring.</p></div><button className="pg-button secondary" onClick={()=>setComments(true)}>Batafsil ko‘rish<ArrowRight size={18}/></button></section>
  </>}
  {(selectedCourse||course==='all')&&!detail&&<Modal title={selectedCourse?.title||'Barcha baholar'} className="pg-sheet" onClose={()=>setCourse(null)}>{(selectedCourse?.grades||filtered).length?(selectedCourse?.grades||filtered).map(item=><RecentGradeRow key={item.classCode+item.assignmentId} item={item} onOpen={()=>setDetail(item)}/>):<GradingEmpty/>}</Modal>}
  {comments&&!detail&&<Modal title="Ustoz izohlari" className="pg-sheet" onClose={()=>setComments(false)}>{feedback.length?feedback.map(item=><button className="pg-feedback pg-feedback-button" key={item.classCode+item.assignmentId} onClick={()=>setDetail(item)}><strong>{item.title}</strong><p>{item.grade.feedback}</p><small>{item.teacherName||'Sinf ustozi'} · {item.subject?.label}</small><ArrowRight size={16}/></button>):<p>Hozircha ustoz izoh qoldirmagan.</p>}</Modal>}
  {detail&&<GradeDetailsSheet item={detail} onClose={()=>setDetail(null)}/>}
  </div>;
}
