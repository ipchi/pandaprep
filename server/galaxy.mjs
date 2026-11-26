// Server-authoritative classroom expedition. The browser sends destinations, never scores.
export const islands=[{x:0,z:0,r:6},{x:-13,z:0,r:5},{x:13,z:0,r:5},{x:0,z:-13,r:5}];
export const chests=[{x:-15,z:-2},{x:-12,z:3},{x:15,z:-2},{x:12,z:3},{x:-2,z:-15},{x:3,z:-12}];
export const colors=['#61e8bd','#b59aff','#ffb36a','#71caff'];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function walkable(x,z){return islands.some(i=>Math.hypot(x-i.x,z-i.z)<i.r-.35)||(Math.abs(z)<1.3&&Math.abs(x)<13)||(Math.abs(x)<1.3&&z<=0&&z>-13)}
export function guards(elapsed){return islands.slice(1).map((i,n)=>({x:i.x+Math.cos(elapsed*(n+1)*.45)*2.8,z:i.z+Math.sin(elapsed*(n+1)*.45)*2.8}))}
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
export function tickGalaxy(r,now){
 if(r.status!=='playing')return;
 const wall=Math.max(0,(now-r.tick)/1000),elapsed=Math.min(2,wall,r.remaining);r.tick=now;r.remaining=Math.max(0,r.remaining-wall);
 // Small substeps prevent crossing patrols or cutting corners through empty space.
 for(let step=0;step<Math.ceil(elapsed/.05);step++){
  const dt=elapsed/Math.ceil(elapsed/.05),time=r.duration-r.remaining-elapsed+step*dt;
  for(const p of r.players){
   if(now-p.seen>6000)continue;
   if(distance(p,p.target)<.1&&p.waypoints?.length)p.target=p.waypoints.shift();
   const d=distance(p,p.target),speed=p.boostUntil>now?7:4;
   if(d>.05){const amount=Math.min(d,speed*dt),x=p.x+(p.target.x-p.x)/d*amount,z=p.z+(p.target.z-p.z)/d*amount;if(walkable(x,z)){p.x=x;p.z=z}else p.target={x:p.x,z:p.z}}
   if(now>p.invincibleUntil&&guards(time).some(g=>distance(p,g)<1)){
    if(p.shield){p.shield=false;p.notice='Qalqon patrul zarbasini qaytardi!'}else{p.bag=Math.floor(p.bag/2);p.x=0;p.z=2;p.target={x:0,z:2};p.waypoints=[];p.notice='Patrul ushladi! Xaltadagi oltinning yarmi yo‘qoldi.'}p.invincibleUntil=now+3500;
   }
  }
 }
 if(r.remaining<=0){r.status='finished';r.players.forEach(p=>{p.target={x:p.x,z:p.z};p.notice='Ekspeditsiya tugadi. Faqat bankdagi oltin hisoblandi.'})}
}
export function galaxyView(r,token,now){
 const me=r.players.find(p=>p.token===token);
 return {code:r.code,id:r.id,revision:r.revision,status:r.status,host:r.owner===token,me:me?.id||null,remaining:Math.ceil(r.remaining),elapsed:r.duration-r.remaining,capacity:40,players:r.players.map(({token:_,seen,...p})=>({...p,connected:now-seen<6000})),chests:chests.map((c,i)=>({...c,id:i,readyIn:Math.max(0,Math.ceil(((r.cooldowns[i]||0)-now)/1000))})),teams:colors.map((color,team)=>({color,team,score:r.players.filter(p=>p.team===team).reduce((n,p)=>n+p.bank,0)})),serverNow:now};
}
export async function handleGalaxy({path,request,body,token,read,mutate,id,now=Date.now()}){
 const action=path[2]||'state',code=path[1];
 if(code==='create'&&request.method==='POST'){
  for(let i=0;i<8;i++){
   const c=String(100000+Math.floor(Math.random()*900000)),uid=id();
   const r=await mutate('galaxy:'+c,old=>old&&old.expires>now?old:{id:uid,code:c,owner:token,status:'lobby',players:[],duration:180,remaining:180,tick:now,revision:1,cooldowns:{},expires:now+7200000});
   if(r.id===uid)return Response.json(galaxyView(r,token,now),{headers:{'Cache-Control':'no-store'}});
  }fail('Xona yaratilmadi. Qayta urining.',503);
 }
 if(!/^\d{6}$/.test(code||''))fail('6 xonali xona kodini kiriting.');
 if(request.method!=='POST')fail('POST talab qilinadi.',405);
 if(!['state','join','start','pause','resume','finish','move','open','power','bank','rematch','leave','claim'].includes(action))fail('Amal topilmadi.',404);
 const r=await mutate('galaxy:'+code,r=>{
  if(!r||r.expires<now)fail('Xona topilmadi yoki muddati tugagan.',404);
  const host=r.owner===token;let p=r.players.find(p=>p.token===token);
  if(!host&&!p&&action!=='join')fail('Avval xonaga ulaning.',403);
  tickGalaxy(r,now);
  if(action==='claim'&&(!p||r.status!=='finished'))fail('Mukofot raund tugagach olinadi.',409);
  if(action==='join'){
   if(host)fail('Boshlovchi kuzatuvchi. O‘yinchi boshqa qurilmadan kirsin.');
   if(!p){if(r.status!=='lobby')fail('O‘yin boshlangan. Keyingi raundni kuting.',409);if(r.players.length>=40)fail('Xona to‘ldi.',409);
    const name=String(body.name||'').trim().slice(0,24);if(name.length<2)fail('Ism kamida 2 belgi bo‘lsin.');
    const counts=colors.map((_,t)=>r.players.filter(p=>p.team===t).length),team=counts.indexOf(Math.min(...counts));
    p={id:id(),token,name,team,x:0,z:2,target:{x:0,z:2},bank:0,bag:0,shield:true,boosts:2,boostUntil:0,invincibleUntil:0,opened:0,seq:0,notice:'Xazina izlashga tayyor!',seen:now};r.players.push(p);
   }
  }
  if(['start','pause','resume','finish','rematch'].includes(action)){
   if(!host)fail('Faqat boshlovchi boshqaradi.',403);
   if(action==='start'){if(r.status!=='lobby'||r.players.length<2)fail('Kamida 2 o‘yinchi kerak.',409);r.status='playing';r.tick=now;r.startedAt=now}
   if(action==='pause'&&r.status==='playing')r.status='paused';
   if(action==='resume'&&r.status==='paused'){r.status='playing';r.tick=now}
   if(action==='finish')r.status='finished';
   if(action==='rematch'){if(r.status!=='finished')fail('Avval raundni yakunlang.',409);r.round=(r.round||0)+1;r.status='lobby';r.remaining=180;r.cooldowns={};r.players.forEach(p=>Object.assign(p,{x:0,z:2,target:{x:0,z:2},waypoints:[],bank:0,bag:0,shield:true,boosts:2,boostUntil:0,invincibleUntil:0,opened:0,seq:0,notice:'Yangi raund!'}))}
  }
  if(['move','open','power','bank'].includes(action)){
   if(!p)fail('O‘yinchi sifatida ulaning.',403);if(r.status!=='playing')fail('O‘yin faol emas.',409);
   if(!Number.isSafeInteger(body.seq)||body.seq<=p.seq)fail('Takroriy amal.',409);p.seq=body.seq;
   if(action==='move'){const {x,z}=body;if(!Number.isFinite(x)||!Number.isFinite(z)||!walkable(x,z))fail('Yo‘l yoki orolni tanlang.');
    const area=v=>v.x<-6?1:v.x>6?2:v.z<-6?3:0,from=area(p),to=area({x,z});
    // Align with the bridge centre before travelling between islands.
    const route=[];if(from!==to){if(from)route.push({x:islands[from].x,z:islands[from].z});route.push({x:0,z:0});if(to)route.push({x:islands[to].x,z:islands[to].z})}route.push({x,z});p.target=route.shift();p.waypoints=route;
   }
   if(action==='power'){if(!p.boosts||p.boostUntil>now)fail('Tezlanish mavjud emas.',409);p.boosts--;p.boostUntil=now+4000;p.notice='4 soniya turbo!'}
   if(action==='bank'){if(Math.hypot(p.x,p.z)>3)fail('Oltinni markazdagi portalga olib keling.');if(!p.bag)fail('Xalta bo‘sh. Avval sandiq toping.');p.bank+=p.bag;p.notice=`${p.bag} oltin jamoa bankiga qo‘shildi!`;p.bag=0}
   if(action==='open'){
    const c=chests[body.chest];if(!c||!Number.isInteger(body.chest)||distance(p,c)>2)fail('Sandiqqa yaqinroq boring.');
    if(r.cooldowns[body.chest]>now)fail('Bu sandiq ochilgan. Boshqasini toping.',409);
    if(!['safe','risk'].includes(body.choice))fail('Mukofot turini tanlang.');r.cooldowns[body.chest]=now+18000;p.opened++;
    if(body.choice==='safe'){p.bag+=40;p.notice='+40 oltin! Portalda saqlab qo‘ying.'}
    else {const roll=Math.random();if(roll<.5){p.bag+=100;p.notice='JACKPOT! +100 oltin!'}else if(roll<.75){p.shield=true;p.boosts=Math.min(5,p.boosts+1);p.bag+=20;p.notice='Qalqon + turbo +20 oltin!'}else{p.bag=Math.floor(p.bag/2);p.notice='Tuzoq! Xaltadagi oltinning yarmi yo‘qoldi.'}}
   }
  }
  if(action==='leave'){if(r.status!=='lobby')fail('Faol raundda o‘yinchini olib bo‘lmaydi.',409);r.players=r.players.filter(q=>q.token!==token)}
  if(p)p.seen=now;r.revision++;return r;
 });
 let prizes;
 if(action==='claim'){
  const p=r.players.find(p=>p.token===token),key=r.id+':'+(r.round||0);
  const collection=await mutate('galaxy-prizes:'+token,c=>{c??={claims:[],badges:[],gold:0};if(!c.claims.includes(key)){const badges=['Explorer',...(p.bank>=120?['Treasure Keeper']:[]),...(p.opened>=3?['Chest Hunter']:[])];c.claims.push(key);c.badges=[...new Set([...c.badges,...badges])];c.gold+=p.bank}return c});prizes={badges:collection.badges,gold:collection.gold};
 }
 return Response.json({...galaxyView(r,token,now),...(prizes?{prizes}:{})},{headers:{'Cache-Control':'no-store'}});
}
