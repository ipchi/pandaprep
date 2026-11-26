const DEFAULT_TIMEZONE = 'Asia/Tashkent';
function dateKey(value, timeZone = DEFAULT_TIMEZONE) { const parts = new Intl.DateTimeFormat('en-CA', {timeZone, year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(new Date(value)); const values = Object.fromEntries(parts.map(part => [part.type, part.value])); return `${values.year}-${values.month}-${values.day}`; }
function shiftDay(key, amount) { const date = new Date(`${key}T12:00:00Z`); date.setUTCDate(date.getUTCDate() + amount); return date.toISOString().slice(0, 10); }
function dayDistance(from, to) { return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000); }
function longestRun(days) { let best = 0, current = 0, previous = ''; for (const day of [...days].sort()) { current = previous && dayDistance(previous, day) === 1 ? current + 1 : 1; best = Math.max(best, current); previous = day; } return best; }
export function calculateStreak(profile, {now = Date.now, timeZone = DEFAULT_TIMEZONE} = {}) {
  const learningHistory = [...(profile?.history || []), ...Object.values(profile?.lessons || {}).flatMap(lesson => lesson.history || [])];
  const today = dateKey(now(), timeZone), activeDays = new Set(learningHistory.map(item => dateKey(item.at, timeZone))), orderedDays = [...activeDays].sort(), firstActivity = orderedDays[0] || null, hasActivity = activeDays.size > 0, todayComplete = activeDays.has(today), lastActivity = orderedDays.pop() || null;
  const missedFullDays = lastActivity ? Math.max(0, todayComplete ? 0 : dayDistance(lastActivity, today) - 1) : 0;
  let currentStreak = 0, cursor = todayComplete ? today : shiftDay(today, -1);
  while (activeDays.has(cursor)) { currentStreak++; cursor = shiftDay(cursor, -1); }
  const state = !hasActivity ? 'waiting' : missedFullDays >= 3 ? 'sad' : todayComplete ? 'happy' : 'waiting';
  const days = Array.from({length: 28}, (_, index) => { const day = shiftDay(today, index - 27), future = day > today, beforeStart = !firstActivity || day < firstActivity; return {date:day, completed:activeDays.has(day), future, status:future||beforeStart?'future':activeDays.has(day)?'completed':day===today?'pending':'missed'}; });
  return {currentStreak, longestStreak:longestRun(activeDays), totalActiveDays:activeDays.size, today, todayComplete, lastActivity, missedFullDays, state, days, timeZone};
}
