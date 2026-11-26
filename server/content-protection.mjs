import bookContent from '../src/book-exercises.json' with {type:'json'};
import {bookQuizSeeds} from '../src/book-quiz-seeds.mjs';

const PRIVATE_HEADERS = {'Cache-Control':'no-store','CDN-Cache-Control':'no-store','Netlify-CDN-Cache-Control':'no-store','Pragma':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Vary':'Authorization, Cookie'};
const encoder = new TextEncoder();
const fail = (message,status=403) => {throw Object.assign(new Error(message),{status})};
const random = () => Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))),v=>v.toString(16).padStart(2,'0')).join('');
const encode = value => btoa(String.fromCharCode(...value)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
const decode = value => Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const json = (value,extra={}) => Response.json(value,{headers:{...PRIVATE_HEADERS,...extra}});
const types = {pdf:'application/pdf',webp:'image/webp',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',json:'application/json',mp4:'video/mp4',m4v:'video/mp4',webm:'video/webm'};
export const contentCookie = '__Secure-pp-content';

export function contentDeploymentOptions(env={}) {
 const plans=String(env.PANDAPREP_BOOK_PLAN_IDS||'').split(',').map(v=>v.trim()).filter(Boolean);
 return {premiumPlanIds:plans};
}

// This is a storage key, never a filesystem path, URL or caller-selected bucket.
export function privateContentKey(path) {
 if(typeof path!=='string'||path.length>240||!/^books\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:pdf|webp|png|jpe?g|json|mp4|m4v|webm)$/.test(path))fail('Fayl topilmadi.',404);
 return path;
}

export function contentRequestToken(request) {
 const header=request.headers.get('authorization');
 if(header)return header.replace(/^Bearer /,'');
 if(!new URL(request.url).pathname.startsWith('/api/content/'))return '';
 const cookies=request.headers.get('cookie')||'';
 return cookies.split(';').map(v=>v.trim()).find(v=>v.startsWith(contentCookie+'='))?.slice(contentCookie.length+1)||cookies.split(';').map(v=>v.trim()).find(v=>v.startsWith('pp-content-local='))?.slice(17)||'';
}

export function makeContentProtection(db,{now=Date.now,readAsset=null,premiumPlanIds=[],ttlSeconds=120}={}) {
 const ttl=Math.max(30,Math.min(180,ttlSeconds));
 async function audit(context,action,status,resource='books') {
  const user=context?.learnerId?await digest(context.learnerId):null;
  const sid=context?.token?await digest(context.token):null;
  const day=new Date(now()).toISOString().slice(0,10);
  // One bounded daily record; retain the latest 14 day keys. Never store credentials or query strings.
  await db.change('content:audit:'+day,value=>[...(value||[]),{at:now(),user,session:sid?.slice(0,16)||null,action,status,resource}].slice(-2000));
  if(db.keys&&(await db.get('content:audit-prune'))?.day!==day){
   const claim=random(),job=await db.change('content:audit-prune',previous=>previous?.day===day?previous:{day,claim});
   if(job.claim===claim)for(const key of await db.keys('content:audit:'))if(key.slice(-10)<new Date(now()-14*86400000).toISOString().slice(0,10)&&(await db.get(key))?.length)await db.change(key,()=>[]);
  }
 }
 async function authorize(context,scope='books') {
  if(!context?.account||!context.session||context.session.revoked||context.session.expiresAt<=now())fail('Kitob uchun akkauntingizga kiring.',401);
  if(scope==='reports'){
   const state=await db.get('premium:state:v1');
   const allowed=Object.values(state?.subscriptions||{}).some(s=>s.learnerId===context.learnerId&&s.status==='active'&&s.startAt<=now()&&s.endAt>now()&&state.plans?.[s.planId]?.entitlements?.some(e=>['advanced_reports','extended_reports'].includes(e)));
   if(!allowed)fail('Hisobot uchun faol Premium kerak.',403);
   return;
  }
  if(premiumPlanIds.length){
   const state=await db.get('premium:state:v1');
   const active=Object.values(state?.subscriptions||{}).some(s=>s.learnerId===context.learnerId&&s.status==='active'&&s.startAt<=now()&&s.endAt>now()&&premiumPlanIds.includes(s.planId));
   if(!active)fail('Bu kitob uchun faol Premium rejasi kerak.',403);
  }
 }
 async function limit(context,bucket,maximum,windowMs=60000) {
  const sid=await digest(context.token);
  await db.change('content:limit:'+sid+':'+bucket,value=>{
   const active=value?.until>now(),count=active?value.count+1:1;
   if(count>maximum)fail('Juda ko‘p so‘rov. Biroz kutib qayta urining.',429);
   return {count,until:active?value.until:now()+windowMs};
  });
 }
 async function signingKey(){
  const value=await db.change('content:signing:v1',previous=>previous||{secret:random()});
  return crypto.subtle.importKey('raw',encoder.encode(value.secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
 }
 async function sign(context,scope='books'){
  const payload=encode(encoder.encode(JSON.stringify({v:1,scope,sid:await digest(context.token),exp:Math.floor(now()/1000)+ttl})));
  return payload+'.'+encode(new Uint8Array(await crypto.subtle.sign('HMAC',await signingKey(),encoder.encode(payload))));
 }
 async function verify(grant,context){
  if(typeof grant!=='string'||grant.length>1000)fail('Havola yaroqsiz yoki muddati tugagan.',403);
  try{
   const parts=grant.split('.');if(parts.length!==2)throw Error();
   if(!await crypto.subtle.verify('HMAC',await signingKey(),decode(parts[1]),encoder.encode(parts[0])))throw Error();
   const value=JSON.parse(new TextDecoder().decode(decode(parts[0])));
   if(value.v!==1||value.scope!=='books'||!Number.isInteger(value.exp)||value.exp<=Math.floor(now()/1000)||value.exp>Math.floor(now()/1000)+180||value.sid!==await digest(context.token))throw Error();
  }catch{fail('Havola yaroqsiz yoki muddati tugagan.',403)}
 }
 async function watermark(context){
  const id=async text=>encode(new Uint8Array(await crypto.subtle.sign('HMAC',await signingKey(),encoder.encode(text)))).slice(0,12);
  return {user:await id('user:'+context.learnerId),session:await id('session:'+await digest(context.token)),issuedAt:new Date(now()).toISOString()};
 }
 async function guard(request,context,path){
  if(path==='book/explain'||path==='book/translate-explain'||path==='book-ocr'){await authorize(context);return}
  if(!/^(?:run\/|classes\/)/.test(path))return;
  const profile=await db.get('learner:'+context.learnerId);
  let body={};if(request.method==='POST')try{body=await request.clone().json()}catch{}
  if(body.source==='book'||String(body.qid||'').startsWith('book-')||(body.mode==='mistakes'&&profile?.mistakes?.some(id=>id.startsWith('book-')))||(path.startsWith('run/')&&profile?.run?.ids?.some(id=>id.startsWith('book-'))))await authorize(context);
 }
 async function handle(request,context){
  const url=new URL(request.url),path=url.pathname.slice('/api/content/'.length);
  try{
   const scope=path==='session'?(url.searchParams.get('scope')||'books'):'books';
   if(!['books','reports'].includes(scope))fail('Kontent turi topilmadi.',400);
   await authorize(context,scope);
   if(request.headers.get('sec-fetch-site')==='cross-site')fail('So‘rov shu saytdan yuborilsin.',403);
   if(!['GET','HEAD'].includes(request.method))fail('GET so‘rovi kerak.',405);
   await limit(context,'minute',240);await limit(context,'hour',2400,3600000);
   if(path==='session'){
    await limit(context,'session',20);
    const secure=url.protocol==='https:',cookieName=secure?contentCookie:'pp-content-local';
    const cookie=`${cookieName}=${context.token}; Path=/api/content/; HttpOnly; SameSite=Strict${secure?'; Secure':''}`;
    await audit(context,'session',200);
    return json({grant:await sign(context,scope),expiresAt:now()+ttl*1000,watermark:await watermark(context)},{'Set-Cookie':cookie});
   }
   if(path==='catalog'){
    await limit(context,'catalog',20);
    const profile=await db.get('learner:'+context.learnerId),answered=new Set([...(profile?.attempts||[]),...(profile?.run?.answers||[])].map(a=>a.qid));
    const questions=bookContent.questions.map(q=>{
     const {correct,explanation,book,...publicQuestion}=q;
     const {accepted,range,...publicBook}=book;
     return {...publicQuestion,book:publicBook,correct:answered.has(q.id)?correct:-1,explanation:answered.has(q.id)?explanation:''};
    });
    await audit(context,'catalog',200);return json({questions,seeds:bookQuizSeeds});
   }
   if(!path.startsWith('file/'))fail('Kontent topilmadi.',404);
   const key=privateContentKey(path.slice(5));
   await verify(url.searchParams.get('grant'),context);
   if(!readAsset)fail('Maxfiy fayl ombori sozlanmagan.',503);
   const asset=await readAsset(key);if(!asset)fail('Fayl topilmadi.',404);
   const size=asset.size;if(!Number.isSafeInteger(size)||size<0)fail('Faylni o‘qib bo‘lmadi.',503);
   const headers={...PRIVATE_HEADERS,'Content-Type':types[key.split('.').pop()]||'application/octet-stream','Content-Disposition':`inline; filename="${key.split('/').pop()}"`,'Accept-Ranges':'bytes','Cross-Origin-Resource-Policy':'same-origin'};
   let start=0,end=size-1,status=200;
   const range=request.headers.get('range');
   if(!range&&size>8*1024*1024&&request.method!=='HEAD')return Response.json({error:'Katta faylni himoyalangan ko‘ruvchida bo‘laklab oching.'},{status:413,headers:PRIVATE_HEADERS});
   if(range){
    const match=/^bytes=(\d*)-(\d*)$/.exec(range);
    if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{...headers,'Content-Range':`bytes */${size}`}});
    start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));end=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start)return new Response(null,{status:416,headers:{...headers,'Content-Range':`bytes */${size}`}});
    if(end-start+1>2*1024*1024)return Response.json({error:'Faylni kichikroq bo‘laklarda so‘rang.'},{status:413,headers:PRIVATE_HEADERS});
    status=206;headers['Content-Range']=`bytes ${start}-${end}/${size}`;
   }
   headers['Content-Length']=String(Math.max(0,end-start+1));
   await audit(context,'file',status,key);
   const body=request.method==='HEAD'?null:await asset.read(start,end);
   return new Response(body,{status,headers});
  }catch(e){
   try{await audit(context,'denied',e.status||500,path.startsWith('file/')?'books':path==='catalog'?'catalog':'session')}catch{}
   return Response.json({error:e.status?e.message:'Kontentni yuklab bo‘lmadi.'},{status:e.status||500,headers:{...PRIVATE_HEADERS,...(e.status===429?{'Retry-After':'60'}:{})}});
  }
 }
 return {handle,guard,authorize,audit};
}
