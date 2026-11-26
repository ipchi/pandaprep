import {createTeachingExercise,exerciseAction} from './panda-exercises.mjs';
import {pandaChat,pandaModes} from './panda-ai-provider.mjs';
import content from '../src/content.json' with {type:'json'};
import book from '../src/book-exercises.json' with {type:'json'};
const questions=new Map([...content.questions,...book.questions].map(q=>[q.id,q]));
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
export async function handlePandaAI({request,db,learnerId,options={},now=Date.now}){
 const key='panda-ai:v2:'+learnerId,profile=await db.get('learner:'+learnerId)||{},run=profile.run;
 const room=profile.roomCode?await db.get('room:'+profile.roomCode):null,duels=await db.get('duel:matchmaking:v1');
 const blocked=!!(run&&!run.complete&&(run.modules?.length||run.mode==='sprint'||run.assignmentId))||!!(room&&!['finished','lobby'].includes(room.status))||!!duels?.matches?.some(m=>m.status!=='finished'&&m.deadline>now()&&m.players.some(p=>p.token===learnerId));
 const attempts=profile.attempts||[],topics={};for(const a of attempts){const q=questions.get(a.qid);if(!q)continue;const t=topics[q.topic]??={topic:q.topic,title:content.topics.find(t=>t.id===q.topic)?.title||q.topic,total:0,wrong:0};t.total++;if(!a.correct)t.wrong++}
 const progress={xp:profile.xp||0,attempts:attempts.length,completed:(profile.history||[]).length,topics:Object.values(topics).sort((a,b)=>b.wrong-a.wrong).slice(0,5)};
 let current=run?.ids?.[run.index],q=questions.get(current);
 if(request.method==='GET'){let modelReady=null;if(options.localUrl){try{const r=await fetch(options.localUrl.replace(/\/$/,'')+'/api/tags',{signal:AbortSignal.timeout(1500)});const d=await r.json();modelReady=!!d.models?.some(m=>m.name===(options.localModel||'qwen3:4b'))}catch{modelReady=false}}const state=await db.get(key)||{threads:[]};return Response.json({...state,available:!!options.key&&!!options.model,engine:options.localUrl?'local-model':'rules',modelReady,blocked,progress,current:!blocked&&q?{id:q.id,prompt:q.prompt,image:q.book?.image}:null},{headers:{'Cache-Control':'no-store'}})}
 if(request.method!=='POST')fail('POST kerak.',405);
 const raw=await request.text();if(raw.length>1500000)fail('So‘rov juda katta.',413);let body;try{body=JSON.parse(raw)}catch{fail('So‘rov noto‘g‘ri.')}
 if(!body||typeof body!=='object')fail('So‘rov noto‘g‘ri.');
 if(body.action==='delete'){await db.change(key,s=>({...s,threads:(s?.threads||[]).filter(t=>t.id!==body.id)}));return Response.json({ok:true})}
 if(blocked)fail('Sinov yoki bellashuv tugagach Panda AI yordam beradi.',403);
 if(typeof body.action==='string'&&body.action.startsWith('exercise_'))return exerciseAction({db,learnerId,body,now});
 if(typeof body.message!=='string'||!body.message.trim()||body.message.length>4000||!pandaModes.includes(body.mode||'simple'))fail('Savol yoki rejim noto‘g‘ri.');
 if(body.image&&(!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(body.image)||body.image.length>1300000))fail('PNG, JPEG yoki WebP rasm yuboring (1 MB gacha).');
 const mode=body.mode||'simple',id=body.id||crypto.randomUUID(),requestId=crypto.randomUUID();
 const state=await db.get(key)||{threads:[]},thread=state.threads.find(t=>t.id===id);if(body.id&&!thread)fail('Suhbat topilmadi.',404);
 if(body.qid){q=questions.get(body.qid);if(!q||!(body.qid===current||attempts.some(a=>a.qid===body.qid)))fail('Bu misolga ruxsat yo‘q.',403)}else q=null;
 await db.change('panda-ai:guard:'+learnerId,s=>{const at=now();if(s?.busyUntil>at)fail('Oldingi javobni kuting.',409);const count=s?.at>at-60000?s.count+1:1;if(count>15)fail('Bir daqiqa kutib qayta urining.',429);return {at:s?.at>at-60000?s.at:at,count,requestId,busyUntil:at+55000}});
 const controller=new AbortController();request.signal.addEventListener('abort',()=>controller.abort(),{once:true});
 const stream=new ReadableStream({async start(out){const emit=value=>{if(!controller.signal.aborted)out.enqueue(new TextEncoder().encode(JSON.stringify(value)+'\n'))};let text='',source='local',graph,failed=false,cards=[];
  try{emit({type:'meta',id});for await(const event of pandaChat({message:body.message,history:thread?.messages||[],mode,image:body.image,context:{progress,question:q?{id:q.id,prompt:q.prompt,explanation:attempts.some(a=>a.qid===q.id)?q.explanation:undefined}:null},options,signal:controller.signal})){if(event.type==='delta')text+=event.text;if(event.type==='source')source=event.source;if(event.type==='graph')graph=event.graph;if(event.type==='error')failed=true;emit(event);if(text.length>14000){controller.abort();break}}
   if(!controller.signal.aborted&&!body.image&&(/mavzu|o.rgat|mashq|misol ber|tushuntir|challenge/i.test(body.message)||mode==='practice')){cards=await createTeachingExercise(db,learnerId,body.message,now);for(const card of cards)emit({type:'card',card})}
   if(text||cards.length){await db.change(key,s=>{s??={threads:[]};const t=s.threads.find(t=>t.id===id);if(thread&&!t)return s;const next={id,title:thread?.title||body.message.slice(0,60),updatedAt:now(),messages:[...(t?.messages||[]),{role:'user',content:body.message},{role:'assistant',content:text,source,graph,cards,incomplete:failed||controller.signal.aborted}].slice(-30)};return {threads:[next,...s.threads.filter(t=>t.id!==id)].slice(0,12)}});emit({type:'done'})}
  }catch{emit({type:'error',message:'Javobni olishda muammo. Qayta urining.'})}
  finally{await db.change('panda-ai:guard:'+learnerId,s=>s?.requestId===requestId?{...s,busyUntil:0}:s);if(!controller.signal.aborted)out.close()}
 },cancel(){controller.abort()}});
 return new Response(stream,{headers:{'Content-Type':'application/x-ndjson','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no'}});
}
