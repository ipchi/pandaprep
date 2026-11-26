// Concealed rewards stay in server storage. All mutations run inside room transactions.
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const MAX_GOLD=1_000_000_000_000;
const gold=value=>Math.min(MAX_GOLD,Math.max(0,Math.floor(Number.isFinite(value)?value:0)));
const targeted=new Set(['steal10','steal25','swap']);
const rewards=['gold','gold','gold','bonus','steal10','steal25','swap','lose10','lose25','double','triple','nothing','dragon'];
const titles={gold:'Oltin topildi!',bonus:'Bonus oltin!',steal10:'10% oltin olish',steal25:'25% oltin olish',swap:'Oltinlarni almashtirish',lose10:'10% oltin yo‘qoldi',lose25:'25% oltin yo‘qoldi',double:'Oltin ×2!',triple:'Oltin ×3!',nothing:'Bo‘sh sandiq',dragon:'Ajdarho xazinasi!'};
const icons={gold:'🪙',bonus:'🎁',steal10:'🦊',steal25:'🤑',swap:'🔄',lose10:'💸',lose25:'😱',double:'✨',triple:'🦄',nothing:'🧚',dragon:'🐉'};
function reward(){const kind=rewards[Math.floor(Math.random()*rewards.length)];return {kind,amount:kind==='bonus'?500:[100,150,200,250][Math.floor(Math.random()*4)]}}
function eventFor(kind,text,amount){return {kind,title:titles[kind],text,icon:icons[kind],...(amount===undefined?{}:{amount})}}
function record(room,player,event){
  player.goldQuest.event=event;
  room.goldEvents??=[];
  room.goldEvents.push({id:crypto.randomUUID(),playerId:player.id,name:player.name,...event,at:Date.now()});
}
const eligible=room=>room.players.filter(p=>p.goldQuest?.round===room.round);
const opponents=(room,player)=>room.players.filter(p=>p.id!==player.id);
function transfer(from,to,percentage){
  from.score=gold(from.score);to.score=gold(to.score);
  const amount=Math.min(Math.floor(from.score*percentage),MAX_GOLD-to.score);
  from.score-=amount;to.score+=amount;return amount;
}
function resolve(room,player,target=null){
  const claim=player.goldQuest,reward=claim.chests[claim.selected],kind=reward.kind;
  if(claim.resolved)return;
  player.score=gold(player.score);
  const before=player.score;
  let text;
  if(targeted.has(kind)){
    if(!target){
      claim.pendingTarget=true;
      claim.event=eventFor(kind,'O‘yinchini tanlang.');
      return;
    }
    target.score=gold(target.score);
    if(kind==='swap'){
      [player.score,target.score]=[target.score,player.score];
      text=`${player.name} va ${target.name} oltinlari almashdi.`;
    }else{
      const amount=transfer(target,player,kind==='steal25'?.25:.1);
      text=`${target.name}dan ${amount} oltin olindi.`;
    }
  }else if(kind==='gold'||kind==='bonus'){
    player.score=gold(player.score+reward.amount);text=`+${player.score-before} oltin!`;
  }else if(kind==='double'||kind==='triple'){
    player.score=gold(player.score*(kind==='double'?2:3));text=`Oltin ${kind==='double'?'ikki':'uch'} baravar bo‘ldi!`;
  }else if(kind==='lose10'||kind==='lose25'){
    player.score-=Math.floor(player.score*(kind==='lose25'?.25:.1));text=`${before-player.score} oltin yo‘qotildi.`;
  }else if(kind==='dragon'){
    let total=0;for(const other of opponents(room,player))total+=transfer(other,player,.1);
    text=`Ajdarho barcha raqiblardan ${total} oltin yig‘di!`;
  }else text='Bu safar sandiq bo‘sh.';
  claim.pendingTarget=false;claim.resolved=true;
  record(room,player,eventFor(kind,text,player.score-before));
}
export function beginGoldQuest(room,now){
  room.goldEvents=[];room.goldQuestDeadline=now+12_000;
  for(const player of room.players){
    player.score=gold(player.score);
    player.goldQuest=player.answers[room.round]?.correct?{round:room.round,chests:Array.from({length:3},reward),selected:null,event:null,pendingTarget:false,resolved:false}:null;
  }
  room.status='chests';room.deadline=room.goldQuestDeadline;room.nextAt=null;
}
export function goldQuestReady(room){return eligible(room).every(p=>p.goldQuest.resolved)}
export function chooseChest(room,player,index){
  if(room.status!=='chests')fail('Sandiq tanlash vaqti tugagan.',409);
  if(!Number.isInteger(index)||index<0||index>2)fail('Uch sandiqdan birini tanlang.');
  const claim=player.goldQuest;
  if(!claim||claim.round!==room.round)fail('Sandiq uchun to‘g‘ri javob kerak.',403);
  if(claim.selected!==null){if(claim.selected===index)return;fail('Sandiq allaqachon tanlangan.',409)}
  claim.selected=index;
  const others=opponents(room,player);
  if(targeted.has(claim.chests[index].kind)&&!others.length){claim.chests[index]={kind:'nothing'};}
  resolve(room,player);
}
export function chooseTarget(room,player,targetId){
  if(room.status!=='chests')fail('Sandiq tanlash vaqti tugagan.',409);
  const claim=player.goldQuest;
  if(!claim||claim.round!==room.round||claim.selected===null)fail('Avval sandiq tanlang.',409);
  if(claim.resolved){if(claim.targetId===targetId)return;fail('Mukofot allaqachon olingan.',409)}
  if(!claim.pendingTarget)fail('Bu sandiq uchun raqib tanlanmaydi.',409);
  const target=opponents(room,player).find(p=>p.id===targetId);
  if(!target)fail('Boshqa o‘yinchini tanlang.');
  claim.targetId=targetId;resolve(room,player,target);
}
export function settleGoldQuest(room){
  for(const player of eligible(room)){
    const claim=player.goldQuest;
    if(claim.resolved)continue;
    if(claim.selected===null)chooseChest(room,player,Math.floor(Math.random()*3));
    if(claim.pendingTarget){const others=opponents(room,player);claim.targetId=others[Math.floor(Math.random()*others.length)]?.id;resolve(room,player,others.find(p=>p.id===claim.targetId));}
  }
}
export function finishGoldQuest(room){
  const before=new Map((room.standingsBeforeRound?.players||[]).map(p=>[p.id,p.score]));
  room.goldRoundDeltas={round:room.round,players:{}};
  for(const player of room.players){
    player.score=gold(player.score);
    const delta=player.score-gold(before.get(player.id)??player.score);
    room.goldRoundDeltas.players[player.id]=delta;
    if(player.answers[room.round])player.answers[room.round].points=delta;
  }
}
export function publicGoldQuest(room,player){
  if(room.gameMode!=='gold-quest')return null;
  const claim=player?.goldQuest?.round===room.round?player.goldQuest:null;
  return {eligible:!!claim,selected:claim?.selected??null,event:claim?.event??null,pendingTarget:!!claim?.pendingTarget,deadline:room.status==='chests'?room.goldQuestDeadline:null};
}
