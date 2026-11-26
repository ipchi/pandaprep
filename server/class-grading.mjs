import {latestResult} from '../src/grading-model.mjs';
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};

// Called inside the existing class transaction; validate the whole batch BEFORE writing.
export function saveClassGrades(classroom,teacherId,changes,{legacy=false}={}) {
  if(!classroom)fail('Sinf topilmadi.',404);
  if(classroom.owner!==teacherId)fail('Faqat shu sinf ustozining baho qo‘yish huquqi bor.',403);
  if(!Array.isArray(changes)||!changes.length||changes.length>100)fail('1–100 ta o‘zgarishni tanlang.');
  const seen=new Set(),at=new Date().toISOString();
  const planned=changes.map(change=>{
    if(!change||typeof change!=='object')fail('Baho formati noto‘g‘ri.');
    const assignment=classroom.assignments.find(a=>a.id===change.assignmentId);
    if(!assignment)fail('Vazifa topilmadi.',404);
    if(!classroom.members.some(m=>m.token===change.studentToken))fail('O‘quvchi bu sinfda topilmadi.',404);
    const key=JSON.stringify([assignment.id,change.studentToken]);
    if(seen.has(key))fail('Bir topshiriq uchun baho takrorlangan.');seen.add(key);
    const result=latestResult(assignment.results,change.studentToken);
    if(!result)fail('O‘quvchi hali yechim topshirmagan.',409);
    if(!change.submissionId||result.run!==change.submissionId)fail('O‘quvchi yechimini yangilagan. Yangi yechimni ochib, qayta tekshiring.',409);
    if(!Number.isInteger(change.score)||change.score<(legacy?1:2)||change.score>5)fail(legacy?'1 dan 5 gacha butun baho tanlang.':'2 dan 5 gacha butun baho tanlang.');
    if(change.feedback!==undefined&&(typeof change.feedback!=='string'||change.feedback.length>1000))fail('Izoh 1000 belgidan oshmasin.');
    const feedback=(change.feedback??result.grade?.feedback??'').trim();
    const identical=result.grade?.submissionId===result.run&&result.grade.score===change.score&&result.grade.feedback===feedback;
    if(!legacy&&!identical&&(!Object.hasOwn(change,'expectedGradeAt')||change.expectedGradeAt!==(result.grade?.at??null)))fail('Baho boshqa oynada yangilangan. Sahifani yangilab, o‘zgarishingizni tekshiring.',409);
    const grade=identical?result.grade:{score:change.score,maxScore:5,feedback,at,submissionId:result.run};
    return {result,grade,assignmentId:assignment.id,studentToken:change.studentToken};
  });
  for(const item of planned)item.result.grade=item.grade;
  return planned.map(({grade,assignmentId,studentToken})=>({grade,assignmentId,studentToken}));
}
