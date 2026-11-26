import {findJeopardyGame,jeopardyGames,publicJeopardyGame} from './jeopardy-content.mjs';
const clean=s=>String(s||'').trim().slice(0,32);
export async function handleJeopardy({path,request,body,token,read,mutate,id,fail}){
 if(path[1]==='library'&&request.method==='GET')return Response.json({games:jeopardyGames.map(publicJeopardyGame)});
 const key='jeopardy:'+token;
 if(path[1]==='session'&&request.method==='GET'){const s=await read(key);return Response.json({session:s?publicSession(s):null})}
 if(path[1]==='start'&&request.method==='POST'){
  const game=body.gameId?findJeopardyGame(body.gameId):jeopardyGames[0];
  if(!game)fail('Arena mavzusi topilmadi.',404);
  const raw=Array.isArray(body.teams)?body.teams:[];
  if(raw.length<2||raw.length>12)fail('2–12 ta jamoa kiriting.');
  const teams=raw.map((t,i)=>({id:id(),name:clean(t.name)||`Jamoa ${i+1}`,color:clean(t.color)||['#D4AF37','#22C55E','#EF4444','#60A5FA','#C084FC'][i%5],score:Number.isFinite(t.score)?Number(t.score):0}));
  const session={id:id(),gameId:game.id,title:game.title,teams,cells:game.categories.flatMap(c=>c.questions.map((q,qi)=>({id:q.id,categoryId:c.id,questionIndex:qi,points:(qi+1)*100,used:false}))),selected:null,revealed:false,history:[],complete:false,startedAt:Date.now(),turn:0};
  return Response.json({session:publicSession(await mutate(key,()=>session))});
 }
 if(path[1]==='action'&&request.method==='POST'){
  const out=await mutate(key,s=>{if(!s)fail('Saqlangan Arena sessiyasi topilmadi.',404);if(s.complete)fail('O‘yin yakunlangan.',409);
   if(body.type==='pick'){if(s.selected)fail('Avval ochilgan savolni yakunlang.');const c=s.cells.find(x=>x.id===body.cellId);if(!c||c.used)fail('Bu katak allaqachon ishlatilgan.');s.selected=c.id;s.revealed=false}
   else if(body.type==='reveal'){if(!s.selected)fail('Avval savol tanlang.');s.revealed=true}
   else if(body.type==='score'){if(!s.selected)fail('Savol tanlanmagan.');const c=s.cells.find(x=>x.id===s.selected),team=s.teams.find(t=>t.id===body.teamId);if(!team)fail('Jamoa topilmadi.');const amount=Math.max(0,Math.min(5000,Number(body.amount)||c.points));const delta=(body.correct===false?-1:1)*amount;s.history.push({teamId:team.id,delta,at:Date.now(),cellId:c.id});team.score+=delta}
   else if(body.type==='undo'){const tx=s.history.pop();if(!tx)fail('Qaytariladigan amal yo‘q.');const team=s.teams.find(t=>t.id===tx.teamId);if(team)team.score-=tx.delta}
   else if(body.type==='complete'){if(!s.selected)fail('Savol tanlanmagan.');const c=s.cells.find(x=>x.id===s.selected);c.used=true;s.selected=null;s.revealed=false;s.turn=(s.turn+1)%s.teams.length;if(s.cells.every(x=>x.used))s.complete=true}
   else if(body.type==='rename'){const team=s.teams.find(t=>t.id===body.teamId);if(team)team.name=clean(body.name)||team.name}
   else fail('Arena amali topilmadi.');return s});
  return Response.json({session:publicSession(out)});
 }
 return null;
 function publicSession(s){const game=findJeopardyGame(s.gameId)||jeopardyGames[0];const selected=s.selected?game.categories.flatMap(c=>c.questions).find(q=>q.id===s.selected):null;return {...s,game:publicJeopardyGame(game),selectedQuestion:selected?(s.revealed?selected:{...selected,answer:undefined,explanation:undefined}):null}}
}
