import {spawn} from 'node:child_process';
import {createReadStream,createWriteStream} from 'node:fs';
import {mkdir,readFile,rename,rm,stat,statfs,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {pipeline} from 'node:stream/promises';
import {Transform} from 'node:stream';
import {fileURLToPath} from 'node:url';

const worker=fileURLToPath(new URL('../media-processing/render.py',import.meta.url));
const uuid=/^[0-9a-f-]{36}$/;
const limit=Number(process.env.DUBBING_MAX_BYTES)||500*1024*1024;
let activeFolder=null;

async function upload(req,path,max){
 let size=0;
 const temporary=path+'.'+randomUUID();
 try{
  await pipeline(req,new Transform({transform(chunk,_encoding,callback){
   size+=chunk.length;
   callback(size>max?Error('Fayl hajmi limitdan katta.'):null,chunk);
  }}),createWriteStream(temporary,{mode:0o600,flags:'wx'}));
  if(!size)throw Error('Fayl bo‘sh.');
  await rename(temporary,path);
 }finally{await rm(temporary,{force:true})}
}

export async function dubbing(req,res,api,directory){
 const url=new URL(req.url,'http://localhost');
 const reply=(status,data)=>{if(!res.destroyed){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))}};
 if(req.headers['sec-fetch-site']==='cross-site')return reply(403,{error:'So‘rov rad etildi.'});
 const auth=await api(new Request('http://localhost/api/auth/session',{headers:{Authorization:req.headers.authorization||''}}));
 if(!auth.ok)return reply(401,{error:'PandaPrep profiliga kiring.'});
 const {profileId}=await auth.json();
 if(!profileId)return reply(401,{error:'Profil topilmadi.'});
 const owner=createHash('sha256').update(profileId).digest('hex');
 const [, , , id, action]=url.pathname.split('/');
 const root=resolve(directory,'dubbing',owner);
 if(req.method==='POST'&&!id){
  const job=randomUUID();
  await mkdir(resolve(root,job),{recursive:true,mode:0o700});
  return reply(201,{id:job});
 }
 if(!uuid.test(id||''))return reply(404,{error:'Loyiha topilmadi.'});
 const folder=resolve(root,id);
 if(!await stat(folder).then(s=>s.isDirectory(),()=>false))return reply(404,{error:'Loyiha topilmadi.'});
 const path=name=>resolve(folder,name);
 const phase=()=>readFile(path('phase'),'utf8').catch(()=>'upload');
 if(req.method==='GET'&&!action){
  const current=await phase();
  if(['probing','rendering'].includes(current)&&activeFolder!==folder){
   return reply(200,{phase:'failed',error:'Render uzildi. Fayllarni tanlab, qayta urinib ko‘ring.'});
  }
  return reply(200,{phase:current,error:current==='failed'?await readFile(path('error'),'utf8').catch(()=>'Render xatosi.'):undefined});
 }
 if(req.method==='GET'&&action==='download'){
  const info=await stat(path('dub.mp4')).catch(()=>null);
  if(!info||await phase()!=='completed')return reply(404,{error:'MP4 hali tayyor emas.'});
  res.writeHead(200,{'Content-Type':'video/mp4','Content-Length':info.size,'Cache-Control':'private, no-store','Content-Disposition':'attachment; filename="pandaprep-uzbek.mp4"'});
  await pipeline(createReadStream(path('dub.mp4')),res);
  return;
 }
 if(req.method==='PUT'&&['video','voice'].includes(action)){
  if(await phase()!=='upload')return reply(409,{error:'Loyiha ishlov berishga yuborilgan.'});
  const max=action==='video'?limit:Math.min(limit,100*1024*1024);
  const length=Number(req.headers['content-length']);
  const {bavail,bsize}=await statfs(folder);
  if(length>max||bavail*bsize<max+limit)return reply(413,{error:'Fayl hajmi yoki disk limiti oshdi.'});
  await upload(req,path(action),max);
  return reply(200,{ok:true});
 }
 if(req.method==='POST'&&action==='render'){
  const start=Number(url.searchParams.get('start')),end=Number(url.searchParams.get('end')),gain=Number(url.searchParams.get('gain'));
  if(![start,end,gain].every(Number.isFinite)||start<0||end<=start||gain<0||gain>1)return reply(400,{error:'Oraliq yoki ovoz balandligini tekshiring.'});
  if(activeFolder)return reply(409,{error:'Server boshqa videoni render qilmoqda. Birozdan so‘ng qayta urinib ko‘ring.'});
  activeFolder=folder;
  try{
   await Promise.all([stat(path('video')),stat(path('voice'))]);
   await writeFile(path('phase'),'probing');
   const child=spawn(process.env.DUBBING_PYTHON||'python3',[worker,folder,String(start),String(end),String(gain)],{stdio:['ignore','ignore','pipe']});
   let failure='';
   child.stderr.on('data',chunk=>{if(failure.length<1000)failure+=chunk});
   let spawnFailed=false;
   child.on('error',()=>{spawnFailed=true});
   child.on('close',async code=>{
    try{
     if(code!==0||spawnFailed)await writeFile(path('error'),spawnFailed?'Python media worker ishga tushmadi.':(failure.trim().split('\n').at(-1)||'Render xatosi.'));
     await writeFile(path('phase'),code===0&&!spawnFailed?'completed':'failed');
    }catch(error){console.error('Dubbing status:',error.code)}finally{activeFolder=null}
   });
   return reply(202,{phase:'probing'});
  }catch(error){activeFolder=null;throw error}
 }
 return reply(404,{error:'Amal topilmadi.'});
}
