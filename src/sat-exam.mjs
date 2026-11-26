export const isSatExam = mode => ['exam', 'exam-rw', 'exam-math'].includes(mode);

export function examModules(mode, count = 10) {
  const rw = [
    {start: 0, end: 27, seconds: 1920, title: 'Reading & Writing · 1-modul'},
    {start: 27, end: 54, seconds: 1920, title: 'Reading & Writing · 2-modul'}
  ];
  const math = [
    {start: 0, end: 22, seconds: 2100, title: 'Math · 1-modul'},
    {start: 22, end: 44, seconds: 2100, title: 'Math · 2-modul'}
  ];
  if (mode === 'exam') return [...rw, ...math.map(m => ({...m, start: m.start + 54, end: m.end + 54}))];
  if (mode === 'exam-rw') return rw;
  if (mode === 'exam-math') return math;
  if (mode === 'sprint') return [{start: 0, end: count, seconds: 720, title: 'Quick Drill · qisqa mashq'}];
  return [];
}

// A transparent app-only scale, not College Board's adaptive/IRT score model.
// Never project a short drill or an uncompleted section onto the SAT scale.
export function practiceScore(run, questions) {
  if (!run?.complete || !isSatExam(run.mode)) return null;
  const byId = new Map(questions.map(q => [q.id, q]));
  const answers = new Map(run.answers.map(a => [a.qid, a]));
  const section = (kind, expected) => {
    const ids = run.ids.filter(id => byId.get(id)?.section === kind);
    if (ids.length !== expected || new Set(ids).size !== expected) return null;
    const correct = ids.filter(id => answers.get(id)?.correct === true).length;
    return {correct, total: expected, score: Math.round((200 + 600 * correct / expected) / 10) * 10};
  };
  const rw = run.mode === 'exam-math' ? null : section('rw', 54);
  const math = run.mode === 'exam-rw' ? null : section('math', 44);
  if (run.mode === 'exam' ? !rw || !math : !rw && !math) return null;
  return {method: 'practice-linear-v1', rw, math, total: rw && math ? rw.score + math.score : null};
}
