// Shared curriculum filtering and sequence rules. Contains no multiplayer state.
import bank from './destination-b1.json' with {type:'json'};
export const arenaUnits=bank.units;
export const arenaCategories=[...new Set(bank.entries.map(e=>e.category))];
export const arenaDefaults={units:[bank.units[0].id],categories:arenaCategories,sequence:'cycle',count:20,seconds:30,direction:'uz-en',mode:'flashcards',battle:'individual',venue:'remote',scoring:'speed',music:false,sound:true,explanations:true,leaderboard:true,lateJoin:false,auto:false};
export function eligibleEntries(config){return bank.entries.filter(e=>config.units.includes(e.unit)&&config.categories.includes(e.category)&&e.english.trim()&&e.uzbek.trim())}
export function categoryCounts(units){return Object.fromEntries(arenaCategories.map(c=>[c,bank.entries.filter(e=>units.includes(e.unit)&&e.category===c).length]))}
export function shuffleArena(items,random=Math.random){const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
export function scheduleArena(config,{random=Math.random,preview=false}={}){
 const pool=eligibleEntries(config),mix=a=>preview?[...a]:shuffleArena(a,random),count=Math.min(config.count,pool.length);
 if(config.sequence==='random')return mix(pool).slice(0,count);
 if(config.sequence==='units')return config.units.flatMap(u=>mix(pool.filter(e=>e.unit===u))).slice(0,count);
 if(config.sequence==='sections')return config.categories.flatMap(c=>mix(pool.filter(e=>e.category===c))).slice(0,count);
 const groups=config.categories.map(c=>mix(pool.filter(e=>e.category===c))),result=[];
 while(result.length<count){let advanced=false;for(const group of groups){if(group.length&&result.length<count){result.push(group.shift());advanced=true}}if(!advanced)break}
 return result;
}
export const normalizePartyAnswer=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[‘’ʻʼ`]/g,"'").replace(/[.,!?;:()]/g,' ').replace(/\s+/g,' ').trim();
export function matchesPartyAnswer(input,answer){const value=normalizePartyAnswer(input);return !!value&&(value===normalizePartyAnswer(answer)||answer.split(/[,;\/]/).some(part=>value===normalizePartyAnswer(part)))}
