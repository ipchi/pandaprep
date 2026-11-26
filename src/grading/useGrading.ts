import {useCallback,useEffect,useRef,useState} from 'react';
import type {Assignment,AssignmentResult,Classroom,StudentGrade,TeacherGrade} from '../data';
import {api,getProfileId} from '../store';
import {gradingRowKey,latestResult} from '../grading-model.mjs';

export type GradingRow={key:string;classCode:string;className:string;student:Classroom['members'][number];assignment:Assignment;result:AssignmentResult|null};
export type GradeDraft={classCode:string;assignmentId:string;studentToken:string;submissionId:string;score:number|null;feedback:string;expectedGradeAt:string|null};
export const rowsForClass=(cl:Classroom):GradingRow[]=>cl.assignments.flatMap(assignment=>cl.members.map(student=>({key:gradingRowKey(cl.code,assignment.id,student.token),classCode:cl.code,className:cl.name,student,assignment,result:latestResult(assignment.results,student.token)})));

export function useGradingData(student=false){
  const [classes,setClasses]=useState<Classroom[]>([]),[grades,setGrades]=useState<StudentGrade[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
  const revision=useRef(0),active=useRef(true);
  const refresh=useCallback(async()=>{
    const request=++revision.current;
    try{
      const [next,nextGrades]=await Promise.all([api<Classroom[]>('classes'),student?api<StudentGrade[]>('classes/grades'):Promise.resolve([])]);
      if(active.current&&request===revision.current){setClasses(next);setGrades(nextGrades);setError('')}
      return next;
    }catch(e){if(active.current&&request===revision.current)setError((e as Error).message);return null}
    finally{if(active.current&&request===revision.current)setLoading(false)}
  },[student]);
  useEffect(()=>{active.current=true;void refresh();const visible=()=>{if(document.visibilityState!=='hidden')void refresh()};const timer=setInterval(visible,10000);window.addEventListener('focus',visible);return()=>{active.current=false;revision.current++;clearInterval(timer);window.removeEventListener('focus',visible)}},[refresh]);
  const applySaved=(code:string,saved:{assignmentId:string;studentToken:string;grade:TeacherGrade}[])=>setClasses(previous=>previous.map(cl=>cl.code!==code?cl:{...cl,assignments:cl.assignments.map(a=>({...a,results:a.results.map(r=>{const item=saved.find(s=>s.assignmentId===a.id&&s.studentToken===r.token&&s.grade.submissionId===r.run);return item?{...r,grade:item.grade}:r})}))}));
  return {classes,grades,loading,error,refresh,applySaved};
}

export function useGradeDrafts(){
  const storageKey='pandaprep:grading-drafts:v1:'+getProfileId();
  const [drafts,setDrafts]=useState<Record<string,GradeDraft>>(()=>{
    try{const value=JSON.parse(localStorage.getItem(storageKey)||'{}');if(!value||typeof value!=='object'||Array.isArray(value))return {};return Object.fromEntries(Object.entries(value).filter(([,v])=>{const d=v as GradeDraft;return d&&typeof d.classCode==='string'&&typeof d.studentToken==='string'&&typeof d.assignmentId==='string'&&typeof d.submissionId==='string'&&typeof d.feedback==='string'&&d.feedback.length<=1000&&(d.score===null||[1,2,3,4,5].includes(d.score))&&(d.expectedGradeAt===null||typeof d.expectedGradeAt==='string')})) as Record<string,GradeDraft>}catch{return {}}
  });
  const [storageError,setStorageError]=useState('');
  useEffect(()=>{try{if(Object.keys(drafts).length)localStorage.setItem(storageKey,JSON.stringify(drafts));else localStorage.removeItem(storageKey);setStorageError('')}catch{setStorageError('Qoralamalar qurilmada saqlanmadi. Sahifani yopishdan oldin serverga saqlang.')}},[drafts,storageKey]);
  const dirty=Object.keys(drafts).length>0;
  useEffect(()=>{
    if(!dirty)return;
    const beforeUnload=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=''};
    const leave=(event:Event)=>{if(!window.confirm('Saqlanmagan baholar bor. Sahifadan chiqasizmi? Qoralamalar shu qurilmada qoladi.'))event.preventDefault()};
    window.addEventListener('beforeunload',beforeUnload);window.addEventListener('pandaprep-before-route-change',leave);
    return()=>{window.removeEventListener('beforeunload',beforeUnload);window.removeEventListener('pandaprep-before-route-change',leave)};
  },[dirty]);
  const edit=(row:GradingRow,patch:Partial<Pick<GradeDraft,'score'|'feedback'>>)=>{
    if(!row.result)return;
    setDrafts(previous=>{
      const base=previous[row.key]||{classCode:row.classCode,assignmentId:row.assignment.id,studentToken:row.student.token,submissionId:row.result!.run,score:row.result!.grade?.score??null,feedback:row.result!.grade?.feedback||'',expectedGradeAt:row.result!.grade?.at??null};
      const next={...base,...patch},result={...previous};
      if(next.score===(row.result!.grade?.score??null)&&next.feedback===(row.result!.grade?.feedback||'')&&next.submissionId===row.result!.grade?.submissionId)delete result[row.key];else result[row.key]=next;
      return result;
    });
  };
  return {drafts,setDrafts,edit,storageError};
}
