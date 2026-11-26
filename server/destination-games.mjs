import bank from '../src/destination-b1.json' with {type:'json'};
import skins from '../src/animal-assets.json' with {type:'json'};
import {profileAnimal} from '../src/profile-animal.mjs';

const prefix='destination-games:v1:';
const categories=[...new Set(bank.entries.map(entry=>entry.category))];
// Word Search always reads left-to-right, top-to-bottom, or diagonally forward.
// Reverse/right-to-left placements are deliberately excluded for classroom readability.
const directions=[[0,1],[1,0],[1,1]];
const cleanName=(value,fallback)=>String(value||fallback).normalize('NFKC').replace(/[\u0000-\u001f\u007f-\u009f<>]/g,'').trim().slice(0,24)||fallback;
const letters=value=>String(value||'').toUpperCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z]/g,'');
const uniqueEntries=(units,selectedCategories)=>bank.entries.filter(entry=>units.includes(entry.unit)&&selectedCategories.includes(entry.category)&&entry.english.trim()&&entry.uzbek.trim());
const shuffle=items=>{const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}return result};
const pageEntries=(entries,size)=>{const pages=[];for(let i=0;i<entries.length;i+=size)pages.push(entries.slice(i,i+size));return pages};
const validWord=entry=>{const word=letters(entry.english);return word.length>=3&&word.length<=14&&word.length===entry.english.replace(/[^A-Za-z]/g,'').length};

export function normalizeGameConfig(body,fail){
 const game=body.game==='word-search'?'word-search':'memory-match';
 const units=[...new Set(Array.isArray(body.units)?body.units.map(Number):[])].filter(unit=>bank.units.some(item=>item.id===unit));
 const selectedCategories=[...new Set(Array.isArray(body.categories)?body.categories.map(String):[])].filter(category=>categories.includes(category)).filter(category=>uniqueEntries(units,[category]).some(game==='word-search'?validWord:()=>true));
 if(!units.length)fail('Kamida bitta unit tanlang.');
 if(!selectedCategories.length)fail('Kamida bitta mavzu tanlang.');
 const duration=Number(body.duration);if(![60,120,180,300,420,600].includes(duration))fail('Vaqtni tanlang.');
 const source=uniqueEntries(units,selectedCategories).filter(game==='word-search'?validWord:()=>true);
 if(source.length<2)fail('Tanlangan mavzularda yetarli so‘z topilmadi.');
 const gridLimit=game==='word-search'?20:14,requestedGrid=Math.max(5,Math.min(gridLimit,Number(body.gridSize)||8)),requiredGrid=game==='word-search'?Math.max(...source.map(entry=>letters(entry.english).length),5):8,contentGrid=game==='word-search'?(source.length>18?20:source.length>10?18:source.length>6?8:6):8;
 return {game,units,categories:selectedCategories,duration,pairs:Math.max(2,Math.min(10,Number(body.pairs)||5)),gridSize:Math.min(gridLimit,Math.max(requestedGrid,requiredGrid,contentGrid)),clueMode:body.clueMode==='uzbek'?'uzbek':'english',venue:'classroom'};
}
function makePages(config){
 const pages={};
 for(const category of config.categories){
  const source=shuffle(uniqueEntries(config.units,[category]).filter(config.game==='word-search'?validWord:()=>true));
  pages[category]=pageEntries(source,config.game==='memory-match'?config.pairs:source.length).map(page=>page.map(entry=>entry.id));
 }
 return pages;
}
function placeSearch(entries,size){
 const ordered=shuffle(entries).sort((a,b)=>letters(b.english).length-letters(a.english).length);
 for(let attempt=0;attempt<180;attempt++){
  const grid=Array.from({length:size},()=>Array.from({length:size},()=>'')),placements={};let ok=true;
  for(const entry of ordered){const word=letters(entry.english);let placed=false;
   for(let tries=0;tries<700&&!placed;tries++){const [dr,dc]=directions[Math.floor(Math.random()*directions.length)],row=Math.floor(Math.random()*size),col=Math.floor(Math.random()*size),endRow=row+dr*(word.length-1),endCol=col+dc*(word.length-1);if(endRow<0||endRow>=size||endCol<0||endCol>=size)continue;let fits=true;for(let i=0;i<word.length;i++){const cell=grid[row+dr*i][col+dc*i];if(cell&&cell!==word[i]){fits=false;break}}if(!fits)continue;for(let i=0;i<word.length;i++)grid[row+dr*i][col+dc*i]=word[i];placements[entry.id]={start:[row,col],end:[endRow,endCol],word};placed=true}
   if(!placed){ok=false;break}
  }
  if(ok){for(let r=0;r<size;r++)for(let c=0;c<size;c++)if(!grid[r][c])grid[r][c]='ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random()*26)];return {grid,placements}}
 }
 return null;
}
function newMemoryBoard(ids,entries){const cards=shuffle(ids.flatMap(id=>{const entry=entries.find(item=>item.id===id);return [{id:`${id}:en`,pairId:id,type:'english',text:entry.english},{id:`${id}:uz`,pairId:id,type:'uzbek',text:entry.uzbek}]}));return {cards,matched:[],pending:[],revealed:[],mismatchUntil:0}}
function newSearchBoard(ids,entries,size){const page=ids.map(id=>entries.find(entry=>entry.id===id)).filter(Boolean);const board=placeSearch(page,size);if(!board)return null;return {...board,found:[]}}
function begin(r,now){r.status='countdown';r.startsAt=now+3000;r.deadline=r.startsAt+r.config.duration*1000}
function finish(r){r.status='finished';r.finishedAt=Date.now()}
function settle(r,now){if(r.status==='countdown'&&now>=r.startsAt)r.status='playing';if(r.status==='playing'&&now>=r.deadline)finish(r);for(const p of r.players){if(p.board?.mismatchUntil&&now>=p.board.mismatchUntil){p.board.pending=[];p.board.revealed=[];p.board.mismatchUntil=0}}}
function scoreRows(r){return r.players.filter(p=>!p.removed&&!p.spectator).map(p=>({id:p.id,name:p.name,animal:p.animal,profileImage:p.profileImage||null,score:p.score,found:p.found.length,accuracy:p.attempts?Math.round(p.foundAttempts/p.attempts*100):0,category:p.category,progress:Object.fromEntries(r.config.categories.map(category=>[category,p.progress.filter(id=>r.pages[category]?.flat().includes(id)).length])),connected:Date.now()-p.lastSeen<20000,ready:!!p.ready})).sort((a,b)=>b.found-a.found||b.accuracy-a.accuracy||b.score-a.score||a.id.localeCompare(b.id)).map((row,index)=>({...row,rank:index+1}));}
function cardView(p){return p.board?.cards?.map(card=>{const matched=p.board.matched.includes(card.pairId),revealed=matched||p.board.revealed.includes(card.id)||p.board.pending.includes(card.id);return {id:card.id,type:card.type,text:revealed?card.text:'',matched,revealed}})||[]}
function view(r,token,now){settle(r,now);const me=r.players.find(p=>p.token===token),rows=scoreRows(r),board=me?.board;const pageIds=r.pages[me?.category]?.[me?.page]||[];const entries=uniqueEntries(r.config.units,r.config.categories);return {id:r.id,revision:r.revision,code:r.code,status:r.status,game:r.config.game,config:r.config,host:r.owner===token,me:me?.id,spectator:!!me?.spectator,index:me?.page||0,serverTime:Date.now(),startsAt:r.startsAt,deadline:r.deadline,finishedAt:r.finishedAt||0,locked:r.locked,categories:r.config.categories.map(category=>({id:category,label:category,pages:r.pages[category].length,total:r.pages[category].flat().length,found:me?.progress.filter(id=>r.pages[category].flat().includes(id)).length||0})),current:{category:me?.category||r.config.categories[0],page:me?.page||0,ids:pageIds},players:rows,board:r.config.game==='memory-match'?cardView(me):board?{grid:board.grid,found:board.found.map(id=>board.placements[id]),targets:pageIds.map(id=>{const entry=entries.find(item=>item.id===id);const found=me.progress.includes(id);return {id,clue:r.config.clueMode==='uzbek'?entry.uzbek:entry.english,word:found?entry.english:undefined,found}})}:null,flipResult:me?.flipResult||null,selected:me?.board?.pending||[],error:undefined};}
export async function handleDestinationGames({path,request,body:b,token,read,mutate,id,fail}){
 const now=Date.now(),action=path[2]||'state';if(!['GET','POST'].includes(request.method))fail('Usul qo‘llanmaydi.',405);
 const profile=await read('learner:'+token)||{};const respond=r=>Response.json(view(r,token,Date.now()),{headers:{'Cache-Control':'no-store'}});
 async function limit(kind,max){await mutate(`destination-games-limit:${kind}:${token}`,old=>{const active=old&&old.at+60000>now,count=active?old.count+1:1;if(count>max)fail('Juda ko‘p urinish. Biroz kuting.',429);return {at:active?old.at:now,count}})}
 if(path[1]==='create'&&request.method==='POST'){await limit('create',5);const config=normalizeGameConfig(b,fail),entries=uniqueEntries(config.units,config.categories),pages=makePages(config);for(let attempt=0;attempt<100;attempt++){const code=String(Math.floor(Math.random()*10000)).padStart(4,'0'),room={id:id(),revision:1,code,owner:token,config,pages,status:'lobby',locked:false,startsAt:0,deadline:0,finishedAt:0,expires:now+7200000,players:[newPlayer(b.name,profile,token,id(),true,config)],reactions:[]};if(await read(prefix+code))continue;await mutate(prefix+code,()=>room);return respond(room)}fail('Bo‘sh xona kodi topilmadi.',503)}
 const code=path[1];if(!/^\d{4}$/.test(code||''))fail('To‘liq 4 xonali kod kiriting.');const r=await mutate(prefix+code,room=>{if(!room||room.expires<now||room.status==='closed')fail('Xona topilmadi yoki yopilgan.',404);const before=JSON.stringify(room);settle(room,now);let me=room.players.find(p=>p.token===token);if(me?.removed)fail('Siz xonadan chiqarilgansiz.',403);
  if(action==='join'&&request.method==='POST'&&!me){if(room.locked||room.status!=='lobby')fail('Xonaga kirish yopilgan.',409);if(room.players.filter(p=>!p.removed).length>=40)fail('Xona to‘la.');me=newPlayer(b.name,profile,token,id(),false,room.config);room.players.push(me)}
  if(!me)fail('Avval xonaga qo‘shiling.',403);me.lastSeen=now;
  if(request.method==='POST'){if(['start','lock','kick','close','page','flip','select','clear-flip','leave','rematch'].includes(action)&&room.owner!==token&&['page','flip','select','clear-flip'].includes(action)===false)fail('Faqat mezbon boshqaradi.',403);
   if(action==='ready'){if(room.status!=='lobby')fail('O‘yin boshlangan.',409);me.ready=!me.ready}
   else if(action==='lock')room.locked=!room.locked;
   else if(action==='kick'){const target=room.players.find(p=>p.id===b.playerId&&p.token!==room.owner);if(!target)fail('Ishtirokchi topilmadi.');target.removed=true}
   else if(action==='close')room.status='closed';
   else if(action==='leave'){me.removed=true;if(me.token===room.owner)room.status='closed'}
   else if(action==='start'){const active=room.players.filter(p=>!p.removed&&!p.spectator);if(room.status!=='lobby'||!active.length||active.some(p=>!p.ready))fail('Barcha o‘quvchilar tayyor bo‘lishi kerak.');for(const player of active)player.board=makeBoard(room,player);begin(room,now)}
   else if(action==='page'){if(!room.config.categories.includes(b.category)||!room.pages[b.category]?.[Number(b.page)])fail('Sahifa topilmadi.');me.category=b.category;me.page=Number(b.page);me.board=makeBoard(room,me);me.flipResult=null}
   else if(action==='clear-flip'){me.board.pending=[];me.board.revealed=[];me.board.mismatchUntil=0}
   else if(action==='flip'){if(room.config.game!=='memory-match'||room.status!=='playing')fail('O‘yin faol emas.',409);const card=me.board.cards.find(x=>x.id===b.cardId);if(!card||me.board.matched.includes(card.pairId)||me.board.pending.includes(card.id)||me.board.revealed.includes(card.id))fail('Karta tanlanmadi.');if(me.board.pending.length===0){me.board.pending=[card.id];me.flipResult=null}else{const first=me.board.cards.find(x=>x.id===me.board.pending[0]);me.attempts++;me.board.pending=[me.board.pending[0],card.id];me.board.revealed=[me.board.pending[0],card.id];if(first.pairId===card.pairId&&first.type!==card.type){if(!me.progress.includes(card.pairId)){me.progress.push(card.pairId);me.found.push(card.pairId);me.score+=100}me.board.matched.push(card.pairId);me.board.pending=[];me.board.revealed=[];me.foundAttempts++;me.flipResult={kind:'match',pairId:card.pairId}}else{me.board.mismatchUntil=now+850;me.flipResult={kind:'miss'}}}}
   else if(action==='select'){if(room.config.game!=='word-search'||room.status!=='playing')fail('O‘yin faol emas.',409);const start=Array.isArray(b.start)?b.start:[],end=Array.isArray(b.end)?b.end:[];const key=coordsKey(start,end);const match=Object.entries(me.board.placements).find(([entryId,place])=>coordsKey(place.start,place.end)===key||coordsKey(place.end,place.start)===key);me.attempts++;if(match&&!me.progress.includes(match[0])){me.progress.push(match[0]);me.found.push(match[0]);me.score+=100;me.foundAttempts++;me.board.found.push(match[0]);me.flipResult={kind:'word',word:match[1].word}}else me.flipResult={kind:'miss'}}
   else if(action==='rematch'){if(room.status!=='finished')fail('Avval o‘yinni tugating.');room.id=id();room.status='lobby';room.startsAt=0;room.deadline=0;room.finishedAt=0;room.locked=false;for(const player of room.players){player.ready=!!player.spectator;player.score=0;player.found=[];player.progress=[];player.attempts=0;player.foundAttempts=0;player.category=room.config.categories[0];player.page=0;player.board=makeBoard(room,player)}}
  }
  if(JSON.stringify(room)!==before)room.revision=(room.revision||0)+1;return room});return respond(r);
}
function coordsKey(a,b){return Array.isArray(a)&&Array.isArray(b)&&a.length===2&&b.length===2?`${a[0]},${a[1]}-${b[0]},${b[1]}`:''}
function makeBoard(room,player){const entries=uniqueEntries(room.config.units,room.config.categories),ids=room.pages[player.category]?.[player.page]||[];if(room.config.game==='memory-match'){const board=newMemoryBoard(ids,entries);board.matched=ids.filter(id=>player.progress.includes(id));return board}const board=newSearchBoard(ids,entries,room.config.gridSize);if(!board)throw new Error('Word Search jadvali yaratilmagan.');board.found=ids.filter(id=>player.progress.includes(id));return board}
function newPlayer(name,profile,token,playerId,spectator,config){return {id:playerId,token,name:cleanName(name,profile.name||'O‘quvchi'),animal:profileAnimal(name,skins.skins[profile.animal]?profile.animal:'panda'),profileImage:profile.profileImage||null,spectator,removed:false,ready:spectator,lastSeen:Date.now(),score:0,found:[],progress:[],attempts:0,foundAttempts:0,category:config.categories[0],page:0,board:null,flipResult:null}}
