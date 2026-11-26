export const presenceLifetime=70000;
export function onlinePresence(value,now=Date.now()){
 return Object.values(value?.clients||{}).some(at=>Number.isFinite(at)&&at>now-presenceLifetime&&at<=now);
}
export async function updatePresence(db,publicId,{clientId,active},now=Date.now()){
 if(typeof clientId!=='string'||!/^[a-f0-9-]{36}$/.test(clientId)||typeof active!=='boolean')throw Object.assign(new Error('Onlayn holat so‘rovi noto‘g‘ri.'),{status:400});
 return db.change('presence:'+publicId,value=>{
  const clients=Object.fromEntries(Object.entries(value?.clients||{}).filter(([,at])=>Number.isFinite(at)&&at>now-presenceLifetime&&at<=now));
  if(active)clients[clientId]=now;else delete clients[clientId];
  return {clients:Object.fromEntries(Object.entries(clients).sort((a,b)=>b[1]-a[1]).slice(0,30))};
 });
}
