const roomCode=()=>String(Math.floor(100000+Math.random()*900000));
const clean=(value,max=100)=>String(value??'').trim().slice(0,max);
const phases=new Set(['question','pick','event','target','complete']);
const questionTypes=new Set(['write','choice','vocabulary']);
const solutionValue=(value,state)=>state?.question?.type==='vocabulary'&&Array.isArray(value)&&value.length===5?{questionId:state.question.id,words:value.map(item=>clean(item,120))}:null;

function publicState(value,teams){
  if(!value||typeof value!=='object')return null;
  const phase=phases.has(value.phase)?value.phase:'question';
  const teamIds=new Set(teams.map(team=>team.id));
  const question=value.question&&typeof value.question==='object'?{
    id:clean(value.question.id,240),
    type:questionTypes.has(value.question.type)?value.question.type:'write',
    topic:clean(value.question.topic,120),
    prompt:clean(value.question.prompt,500),
    options:Array.isArray(value.question.options)?value.question.options.slice(0,8).map(item=>clean(item,120)):undefined,
    words:Array.isArray(value.question.words)?value.question.words.slice(0,5).map(word=>({id:clean(word?.id,120),uzbek:clean(word?.uzbek,160),length:Math.max(1,Math.min(120,Math.floor(Number(word?.length)||40)))})):undefined
  }:null;
  return {
    phase,
    paused:value.paused===true,
    opened:Math.max(0,Math.min(25,Math.floor(Number(value.opened)||0))),
    turnTeamId:teamIds.has(value.turnTeamId)?value.turnTeamId:teams[0]?.id||null,
    question:question?.id?question:null,
    questionEndsAt:Math.max(0,Math.floor(Number(value.questionEndsAt)||(question?.id?Date.now()+105000:0))),
    tiles:Array.isArray(value.tiles)?value.tiles.slice(0,25).map(tile=>({id:clean(tile?.id,8),used:tile?.used===true})).filter(tile=>tile.id):[],
    result:value.result&&typeof value.result==='object'?{correct:value.result.correct===true,detail:clean(value.result.detail,300),wordResults:Array.isArray(value.result.wordResults)?value.result.wordResults.slice(0,5).map(Boolean):undefined}:null,
    message:clean(value.message,300),
    teams:Array.isArray(value.teams)?value.teams.filter(team=>teamIds.has(team?.id)).map(team=>({id:team.id,score:Math.round(Number(team.score)||0),correct:Math.max(0,Math.floor(Number(team.correct)||0)),total:Math.max(0,Math.floor(Number(team.total)||0))})):[],
    winners:Array.isArray(value.winners)?value.winners.filter(teamId=>teamIds.has(teamId)):[],
    showRanking:value.showRanking===true,
    rankingBefore:Array.isArray(value.rankingBefore)?value.rankingBefore.filter(teamId=>teamIds.has(teamId)):[]
  };
}

function view(room,token){
  const host=room.host===token,me=room.players.find(player=>player.token===token)||null;
  const state=structuredClone(room.state);
  if(state?.result&&room.solution?.questionId===state.question?.id)state.result.solutions=room.solution.words;
  return {
    code:room.code,
    host,
    revision:room.revision||0,
    teams:room.teams,
    players:room.players.map(({token:_,...player})=>player),
    me:me?{id:me.id,name:me.name,teamId:me.teamId}:null,
    state,
    submissions:host?(room.submissions||[]).map(({token:_,...submission})=>submission):[],
    reveals:host?(room.reveals||[]):[],
    tilePick:room.tilePick||null
  };
}

export async function handleMysteryGrid({path,request,body,token,read,mutate,id,fail}){
  if(path[1]==='create'){
    if(request.method!=='POST')fail('Xona yaratish uchun POST kerak.',405);
    if(!Array.isArray(body.teams)||body.teams.length<2||body.teams.length>6)fail('2–6 ta jamoa tayyorlang.');
    const seen=new Set();
    const teams=body.teams.map((team,index)=>{
      const teamId=clean(team?.id,80),name=clean(team?.name,40),color=clean(team?.color,24),animal=clean(team?.animal,30);
      if(!teamId||seen.has(teamId)||!name)fail('Jamoa ma’lumotlarini tekshiring.');
      seen.add(teamId);
      return {id:teamId,name,color:color||['#20a9ff','#ff4f72','#ffc337','#8a62ff','#27d49a','#ff8737'][index],animal:animal||'panda'};
    });
    let code;do{code=roomCode()}while(await read('mystery-room:'+code));
    const state=publicState(body.state,teams),room={code,host:token,teams,players:[],state,solution:solutionValue(body.solutions,state),submissions:[],reveals:[],tilePick:null,createdAt:Date.now(),revision:1};
    await mutate('mystery-room:'+code,()=>room);
    return Response.json(view(room,token),{headers:{'Cache-Control':'no-store'}});
  }

  const code=path[1];
  if(!/^\d{6}$/.test(code||''))fail('6 xonali Mystery Grid kodini kiriting.');
  const key='mystery-room:'+code;
  let room=await read(key);
  if(!room)fail('Bu kodli Mystery Grid xonasi topilmadi.',404);
  if(Date.now()-room.createdAt>86400000)fail('Xona muddati tugagan.',410);

  if(request.method==='GET')return Response.json(view(room,token),{headers:{'Cache-Control':'no-store'}});
  if(request.method!=='POST')fail('Bu amal uchun POST kerak.',405);

  let reveal=null;
  room=await mutate(key,current=>{
    if(!current)fail('Xona topilmadi.',404);
    const changed=structuredClone(current),action=path[2];
    if(action==='join'){
      const teamId=clean(body.teamId,80),team=changed.teams.find(item=>item.id===teamId),name=clean(body.name,40);
      if(!team)fail('Jamoani tanlang.');
      if(name.length<2)fail('Ismingizni kiriting.');
      const existing=changed.players.find(player=>player.token===token);
      if(existing){existing.name=name;existing.teamId=teamId;existing.seenAt=Date.now()}
      else changed.players.push({id:id(),token,name,teamId,joinedAt:Date.now(),seenAt:Date.now()});
    }else if(action==='sync'){
      if(changed.host!==token)fail('Faqat boshlovchi o‘yin holatini yangilaydi.',403);
      const previousQuestion=changed.state?.question?.id;
      changed.state=publicState(body.state,changed.teams);
      changed.solution=solutionValue(body.solutions,changed.state);
      if(previousQuestion!==changed.state?.question?.id){changed.submissions=[];changed.reveals=[];changed.tilePick=null}
    }else if(action==='reveal'){
      const player=changed.players.find(item=>item.token===token),index=Number(body.index),state=changed.state;
      if(!player)fail('Avval jamoaga qo‘shiling.',403);
      if(!state||state.phase!=='question'||state.paused||state.result||Date.now()>state.questionEndsAt||player.teamId!==state.turnTeamId)fail('Hozir kartani aylantirib bo‘lmaydi.',409);
      if(state.question?.type!=='vocabulary'||changed.solution?.questionId!==state.question.id||!Number.isInteger(index)||index<0||index>=5)fail('Flashcard topilmadi.');
      reveal={index,answer:changed.solution.words[index]};
      if(!(changed.reveals||[]).some(item=>item.teamId===player.teamId&&item.questionId===state.question.id&&item.index===index))changed.reveals=[...(changed.reveals||[]),{teamId:player.teamId,questionId:state.question.id,index}];
      player.seenAt=Date.now();
    }else if(action==='answer'){
      const player=changed.players.find(item=>item.token===token);
      if(!player)fail('Avval jamoaga qo‘shiling.',403);
      const state=changed.state;
      if(!state||state.phase!=='question'||state.paused||state.result||Date.now()>state.questionEndsAt)fail('Vaqt tugadi. Endi javob yuborib bo‘lmaydi.',409);
      if(player.teamId!==state.turnTeamId)fail('Hozir boshqa jamoaning navbati.',409);
      if(clean(body.questionId,240)!==state.question?.id)fail('Bu savol allaqachon almashgan.',409);
      const answer=clean(body.answer,240),wordAnswers=Array.isArray(body.wordAnswers)?body.wordAnswers.slice(0,5).map(item=>clean(item,120)):[];
      if(state.question.type==='vocabulary'?(wordAnswers.length!==5||wordAnswers.some(item=>!item)):!answer)fail('Javobni to‘liq yozing.');
      changed.submissions=(changed.submissions||[]).filter(item=>item.token!==token||item.questionId!==state.question.id);
      changed.submissions.push({id:id(),token,playerId:player.id,name:player.name,teamId:player.teamId,questionId:state.question.id,answer,wordAnswers,at:Date.now()});
      changed.submissions=changed.submissions.slice(-30);
      player.seenAt=Date.now();
    }else if(action==='pick'){
      const player=changed.players.find(item=>item.token===token),state=changed.state,tileId=clean(body.tileId,8);
      if(!player)fail('Avval jamoaga qo‘shiling.',403);
      if(!state||state.phase!=='pick'||state.paused||player.teamId!==state.turnTeamId)fail('Hozir katak tanlab bo‘lmaydi.',409);
      const tile=state.tiles?.find(item=>item.id===tileId);
      if(!tile||tile.used)fail('Bu katakni tanlab bo‘lmaydi.',409);
      changed.tilePick={playerId:player.id,teamId:player.teamId,tileId,at:Date.now()};
      player.seenAt=Date.now();
    }else fail('Mystery Grid amali topilmadi.',404);
    changed.revision=(changed.revision||0)+1;
    return changed;
  });
  return Response.json({...view(room,token),...(reveal?{reveal}:{})},{headers:{'Cache-Control':'no-store'}});
}
