import {advanceRank} from './rank.mjs';

export const freshMastery=()=>({division:0,points:0,session:null,history:[]});

// A server-scored run has one durable event ID, even if the client closes
// before opening Results, or the request is retried on another device.
export async function recordSoloResult({token,mutate},run){
 if(!run||run.mode!=='solo'||!run.complete||!run.ids?.length)return null;
 return recordSoloSummary({token,mutate},{id:run.id,correct:run.answers.filter(a=>a.correct).length,total:run.ids.length});
}

async function recordSoloSummary({token,mutate},{id,correct,total}){
 return mutate('sat-mastery:'+token,s=>{
  s.history??=[];
  const previous=s.history.find(event=>event.id==='solo:'+id);
  if(previous){
   if(previous.delta===3&&correct*100>total*55&&!s.history.some(event=>event.id==='solo-upgrade:'+id)){
    let points=s.points+4,division=s.division;
    while(points>=21&&division<29){points-=21;division++}
    s.division=division;s.points=division===29?Math.min(21,points):points;
    s.history.push({id:'solo-upgrade:'+id,correct,total,delta:4,division:s.division,points:s.points,at:new Date().toISOString()});
   }
   return s;
  }
  const outcome=correct*100>total*55?'win':'loss',ranking=advanceRank(s.division,s.points,correct,total,outcome,'solo');
  s.division=ranking.division;s.points=ranking.points;
  s.history.push({id:'solo:'+id,correct,total,outcome,...ranking,at:new Date().toISOString()});
  return s;
 },freshMastery());
}

export async function reconcileSoloResults(context,profile){
 const state=context.read?await context.read('sat-mastery:'+context.token):null;
 const events=new Map((state?.history||[]).map(event=>[event.id,event]));
 const missing=id=>!events.has('solo:'+id)||(events.get('solo:'+id)?.delta===3&&!events.has('solo-upgrade:'+id));
 for(const event of (profile?.history||[]).filter(event=>event.mode==='solo'&&missing(event.id)).slice().reverse())await recordSoloSummary(context,event);
 if(profile?.run&&missing(profile.run.id))await recordSoloResult(context,profile.run);
}
