// Resolve the owner-requested removal once, then keep the exclusion tied to its public ID.
export const rankingRemovals=[{key:'remove-umar-prime-2026-10-12',name:'Umar prime Muymun',animal:'monkey'}];

export function resolveRankingRemovals(previous,entries){
 const resolved={...previous};
 for(const request of rankingRemovals){
  if(resolved[request.key])continue;
  const matches=entries.filter(entry=>entry.name===request.name&&entry.animal===request.animal);
  if(matches.length===1)resolved[request.key]=matches[0].id;
 }
 return resolved;
}

export function visibleRankings(entries,removals){
 const excluded=new Set(Object.values(removals||{}));
 // Keep every learner visible. New learners start at 0 XP and should still
 // appear in the community ranking until they earn their first points.
 return entries.filter(entry=>!excluded.has(entry.id));
}
