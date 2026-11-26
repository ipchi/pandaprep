// Shared read-only grading calculations. Percentages are never converted to grades.
export const gradingSubjects = [
  {id:'en',label:'Ingliz tili',tone:'blue'},
  {id:'sat-math',label:'SAT Math',tone:'mint'},
  {id:'ar',label:'Arabic',tone:'purple'},
  {id:'sat-rw',label:'Reading & Writing',tone:'blue'},
  {id:'other',label:'Boshqa fanlar',tone:'purple'},
];
export function assignmentSubject(assignment, topics = []) {
  let id=assignment.subjectId;
  if(!gradingSubjects.some(s=>s.id===id)) {
    const selected=(assignment.topics||[]).map(id=>topics.find(t=>t.id===id)).filter(Boolean);
    id=assignment.book?'sat-math':selected.length&&selected.every(t=>t.curriculum==='ar')?'ar':selected.length&&selected.every(t=>t.curriculum==='en')?'en':selected.length&&selected.every(t=>t.section==='math')?'sat-math':selected.length&&selected.every(t=>t.section==='rw')?'sat-rw':'other';
  }
  return gradingSubjects.find(s=>s.id===id);
}
export function latestResult(results, studentId) {
  return (results||[]).filter(r=>r.token===studentId).reduce((latest,r)=>!latest||String(r.at)>=String(latest.at)?r:latest,null);
}
export function currentGrade(result) {
  const g=result?.grade;
  return g&&g.submissionId===result.run&&Number.isInteger(g.score)&&g.score>=1&&g.score<=5?g:null;
}
export function gradeAverage(grades) {
  const valid=grades.filter(g=>Number.isInteger(g?.score)&&g.score>=1&&g.score<=5);
  return valid.length?valid.reduce((sum,g)=>sum+g.score,0)/valid.length:null;
}
export function gradingRowKey(classCode,assignmentId,studentId) {return JSON.stringify([classCode,assignmentId,studentId]);}
export function teacherMetrics(rows,memberCount) {
  const submitted=rows.filter(r=>r.result),graded=submitted.filter(r=>currentGrade(r.result));
  return {students:memberCount,graded:graded.length,pending:submitted.length-graded.length,average:gradeAverage(graded.map(r=>currentGrade(r.result)))};
}
