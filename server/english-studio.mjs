import {parseVideoUrl,validateAnnotations,RULES} from '../src/shadowing/core.mjs';
import {makeSpeakingProvider} from './ai-speaking-provider.mjs';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
const reply=value=>Response.json(value,{headers:{'Cache-Control':'no-store'}});
const bounded=(v,min,max,fallback=0)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;
function sessionValue(value){
 if(!value||typeof value!=='object'||typeof value.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(value.id))fail('Dars ID noto‘g‘ri.');
 const source=value.source&&!value.source.uploaded?parseVideoUrl(value.source.url):null;
 const text=typeof value.text==='string'?value.text.slice(0,16000):'';
 const cues=Array.isArray(value.cues)?value.cues.slice(0,5000).map((c,i)=>{
  if(typeof c.text!=='string'||c.text.length>3000)fail('Subtitr matni juda uzun.');
  const start=c.start===null?null:bounded(c.start,0,86400,NaN),end=c.end===null?null:bounded(c.end,0,86400,NaN);
  if(start!==null&&!Number.isFinite(start)||end!==null&&!Number.isFinite(end)||start!==null&&end!==null&&end<=start)fail('Subtitr vaqti noto‘g‘ri.');
  return {source:['local-whisper-stt','browser-live-stt'].includes(c.source)?c.source:'import',timing:['segment-estimated','speech-estimated'].includes(c.timing)?c.timing:'imported',annotationMode:c.annotationMode==='automatic'?'automatic':'edited',id:String(c.id||'cue-'+i).slice(0,80),text:c.text,originalText:typeof c.originalText==='string'?c.originalText.slice(0,3000):c.text,start,end,annotations:validateAnnotations(c.text,c.annotations||[])};
 }):[];
 const loop=value.loop||{};
 return {id:value.id,originalText:typeof value.originalText==='string'?value.originalText.slice(0,16000):text,title:String(value.title||source?.provider||text.slice(0,60)||'English mashq').slice(0,120),mode:value.mode==='text'?'text':'video',source,text,cues,annotations:validateAnnotations(text,value.annotations||[]),position:bounded(value.position,0,86400),speed:bounded(value.speed,.25,2,1),offset:bounded(value.offset,-120,120),loop:{a:bounded(loop.a,0,86400),b:bounded(loop.b,0,86400),target:loop.target===null?null:Math.round(bounded(loop.target,1,10000,5)),gap:bounded(loop.gap,0,60),completed:Math.floor(bounded(loop.completed,0,10000))},selected:Array.isArray(value.selected)?[...new Set(value.selected.filter(x=>typeof x==='string'&&x.length<=80))].slice(0,5000):[],silent:value.silent!==false,colors:value.colors!==false};
}
export async function handleEnglishStudio({request,path,db,learnerId,speakingOptions={},now=Date.now}){
 const key='english-studio:v1:'+learnerId,configured=!!(speakingOptions.key||speakingOptions.geminiKey);
 if(path==='config'&&request.method==='GET')return reply({transcription:configured,videoTranscription:'browser-whisper',videoApiKeyRequired:false,maxAudioBytes:1000000,recordingStorage:'device-with-consent'});
 if(path==='library'&&request.method==='GET')return reply({sessions:[],events:[],vocabulary:{},...await db.get(key)});
 if(request.method!=='POST')fail('POST kerak.',405);
 const raw=await request.text();if(raw.length>(path==='transcribe'?1500000:1100000))fail('Ma’lumot juda katta.',413);
 let body;try{body=JSON.parse(raw)}catch{fail('So‘rov noto‘g‘ri.')}if(!body||typeof body!=='object')fail('So‘rov noto‘g‘ri.');
 if(path==='save'){
  let validated;try{validated=sessionValue(body.session)}catch(e){fail(e.message||'Dars ma’lumoti noto‘g‘ri.',e.status||400)}
  const session={...validated,updatedAt:now()};if(JSON.stringify(session).length>1000000)fail('Saqlanadigan dars juda katta.',413);
  await db.change(key,s=>({...s,events:s?.events||[],vocabulary:s?.vocabulary||{},sessions:[session,...(s?.sessions||[]).filter(x=>x.id!==session.id)].slice(0,24)}));return reply({session});
 }
 if(path==='delete'){await db.change(key,s=>({...s,sessions:(s?.sessions||[]).filter(x=>x.id!==body.id)}));return reply({ok:true})}
 if(path==='practice'){
  if(typeof body.id!=='string'||!/^[\w-]{1,100}$/.test(body.id))fail('Mashq ID noto‘g‘ri.');
  const event={id:body.id,at:now(),seconds:bounded(body.seconds,0,1800),repetitions:Math.floor(bounded(body.repetitions,0,100)),sentences:Math.floor(bounded(body.sentences,0,100)),completed:!!body.completed,rules:Array.isArray(body.rules)?[...new Set(body.rules.filter(id=>RULES.some(r=>r.id===id)))].slice(0,9):[],kind:body.kind==='vocabulary'?'vocabulary':'shadowing'};
  await db.change(key,s=>{s??={sessions:[],events:[],vocabulary:{}};if(s.events?.some(e=>e.id===event.id))return s;return {...s,events:[event,...s.events||[]].slice(0,1000)}});return reply({ok:true});
 }
 if(path==='vocabulary'){
  if(typeof body.wordId!=='string'||!/^b1-\d+-\d+$/.test(body.wordId)||typeof body.correct!=='boolean')fail('Lug‘at natijasi noto‘g‘ri.');
  await db.change(key,s=>{const previous=s?.vocabulary?.[body.wordId]||{};return {...s,sessions:s?.sessions||[],events:s?.events||[],vocabulary:{...s?.vocabulary,[body.wordId]:{attempts:Math.min(10000,(previous.attempts||0)+1),correct:Math.min(10000,(previous.correct||0)+Number(body.correct)),at:now()}}}});return reply({ok:true});
 }
 if(path==='transcribe'){
  if(!configured)fail('Transkripsiya xizmati sozlanmagan. SRT/VTT yoki matnni kiriting.',503);
  if(body.authorized!==true)fail('Faqat o‘zingizga tegishli yoki ruxsatli audio yuboring.');
  if(typeof body.audio!=='string'||body.audio.length>1333400||!/^[A-Za-z0-9+/]+={0,2}$/.test(body.audio)||!['audio/webm','audio/mp4','audio/mpeg','audio/ogg','audio/wav','video/mp4','video/webm'].includes(String(body.mimeType).split(';')[0]))fail('Audio formati noto‘g‘ri yoki 1 MB dan katta.');
  await db.change('english-studio:limit:'+learnerId,v=>{const active=v?.at>now()-60000,count=active?v.count+1:1;if(count>6)fail('Bir daqiqa kutib qayta urining.',429);return {at:active?v.at:now(),count}});
  const controller=new AbortController(),abort=()=>controller.abort();request.signal.addEventListener('abort',abort,{once:true});const timeout=setTimeout(abort,40000);
  try{const result=await makeSpeakingProvider(speakingOptions).transcribe({audio:body.audio,mimeType:body.mimeType,language:'en',signal:controller.signal});return reply({...result,wordTiming:false,notice:'STT matni; audio talaffuz bahosi va aniq so‘z vaqtlarini o‘z ichiga olmaydi.'})}finally{clearTimeout(timeout);request.signal.removeEventListener('abort',abort)}
 }
 fail('English Studio amali topilmadi.',404);
}
