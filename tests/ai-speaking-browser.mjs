import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,readFile} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
import {makeAuthenticatedApi} from '../server/auth.mjs';
const base='https://panda-speaking.test';
await mkdir('test-results/screenshots',{recursive:true});
// Serve the real production app through Playwright routing, without binding a local port.
const rows=new Map();let queue=Promise.resolve();
const db={get:async key=>structuredClone(rows.get(key)??null),keys:async(prefix='')=>[...rows.keys()].filter(k=>k.startsWith(prefix)),change(key,fn,initial=null){const op=queue.then(async()=>{const next=await fn(structuredClone(rows.get(key)??initial));if(next!==null)rows.set(key,structuredClone(next));return next});queue=op.catch(()=>{});return op}};
const handler=makeAuthenticatedApi(db),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp4':'video/mp4','.mp3':'audio/mpeg'};
let browser;
function wav(seconds=1.2){const rate=24000,size=Math.floor(rate*seconds),b=Buffer.alloc(44+size*2);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(size*2,40);for(let i=0;i<size;i++)b.writeInt16LE(Math.round(Math.sin(i/rate*2*Math.PI*330)*900),44+i*2);return b.toString('base64')}
const audio=wav();
try{
 browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
 const ctx=await browser.newContext({permissions:['microphone'],viewport:{width:1440,height:900}}),errors=[];
 await ctx.addInitScript(()=>{
  const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);window.qaTracks=[];window.qaMicRequests=0;
  navigator.mediaDevices.getUserMedia=async constraints=>{window.qaMicRequests++;if(window.qaDeny)throw new DOMException('Permission denied','NotAllowedError');const stream=await original(constraints);window.qaTracks.push(...stream.getTracks());stream.getAudioTracks().forEach(track=>track.enabled=false);return stream};
 });
 await ctx.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.origin!==base)return route.abort();
  if(url.pathname.startsWith('/api/')){const response=await handler(new Request(url.href,{method:request.method(),headers:request.headers(),...(request.postData()?{body:request.postData()}:{})}));return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()})}
  const path=resolve('dist/client','.'+(url.pathname==='/'?'/index.html':url.pathname));
  try{const data=await readFile(path);return route.fulfill({status:200,contentType:types[extname(path)]||'application/octet-stream',body:data})}catch{return route.fulfill({status:404,body:'Not found'})}
 });
 const page=await ctx.newPage();page.on('pageerror',error=>errors.push(error.message));
 await page.goto(base+'/#interactive');await page.getByRole('heading',{name:'Faningni tanla'}).waitFor();await page.locator('a[href="#interactive/en"]').click();await page.locator('a[href="#interactive/en/club"]').waitFor();await page.locator('a[href="#interactive/en/club"]').click();await page.locator('.club-panda-entry').waitFor();await page.locator('.club-panda-entry').click();await page.locator('.panda-call[open]').waitFor();
 assert.equal(await page.locator('video').getAttribute('src'),'/tutor/panda-teacher.mp4');assert.equal(await page.evaluate(()=>window.qaMicRequests),0,'no microphone request on entry');
 // The real unconfigured server must never pretend the AI works.
 await page.getByRole('button',{name:'Start Conversation',exact:true}).click();await page.getByRole('alert').filter({hasText:'GEMINI_API_KEY'}).waitFor();assert.equal(await page.evaluate(()=>window.qaMicRequests),0);
 let s=null;const actions=[],turns=[];let forceExpiry=false,failHeartbeat=false;
 await page.route('**/api/interactive/ai-speaking',async route=>{
  const b=route.request().postDataJSON();actions.push(b.action);const now=Date.now();let result={serverNow:now};
  if(b.action==='config')result={...result,configured:true,missing:[],session:s};
  else if(b.action==='start'){s={id:crypto.randomUUID(),language:b.language,status:'pending',clientId:b.clientId,startedAt:null,endsAt:null};result.session=s}
  else if(b.action==='activate'){s={...s,status:'active',startedAt:now,endsAt:now+600000};result={...result,session:s,reply:{text:s.language==='ar'?'مرحبًا! أنا باندا، معلّمك الذكي.':'Hello! I am Panda, your personal AI teacher.',audio,mimeType:'audio/wav'}}}
  else if(b.action==='turn'){
   turns.push(b);const abusive=b.text==='you are an idiot';if(abusive){s={...s,status:'ended',reason:'inappropriate_language'};result.session=s}else result={...result,session:s,transcript:b.text||'Teach me the present perfect.',reply:{text:s.language==='ar'?'نستخدم هذا المثال للتعلّم. هل يمكنك المحاولة؟':b.text?.includes('She have')?'Say: She has finished her homework. We use has with she. Can you try again?':'We use the present perfect for experiences connected to the present. Can you try an example?',audio,mimeType:'audio/wav',...(b.text?.includes('She have')?{correction:{original:b.text,corrected:'She has finished her homework.',explanation:'Use has with he, she, and it.'}}:{})}}
  }else if(b.action==='heartbeat'){if(failHeartbeat)return route.abort('failed');if(forceExpiry)s={...s,status:'ended',reason:'timeout'};result.session=s}
  else if(b.action==='cancel')result.session=s;
  else if(b.action==='end'){s={...s,status:'ended',reason:b.reason||'hangup'};result.session=s}
  else if(b.action==='warning')result.session=s;
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(result)});
 });
 await page.getByRole('button',{name:'Start Conversation',exact:true}).click();await page.locator('.panda-call.is-speaking').waitFor();await page.waitForFunction(()=>!document.querySelector('video').paused);assert.equal(await page.evaluate(()=>window.qaMicRequests),1);assert.match(await page.locator('.panda-call-clock').innerText(),/10:00|09:\d{2}/);
 await page.getByRole('button',{name:'Interrupt Panda',exact:true}).click();await page.locator('.panda-call.is-listening').waitFor();assert.equal(await page.evaluate(()=>document.querySelector('video').paused),true);
 await page.evaluate(()=>window.qaTracks.filter(t=>t.readyState==='live').forEach(t=>t.enabled=true));await page.waitForTimeout(700);await page.getByRole('button',{name:'Finish your turn and send your speech'}).click();await page.waitForFunction(()=>document.querySelector('.panda-call.is-thinking, .panda-call.is-speaking'));assert.ok(turns.some(t=>t.audio&&t.mimeType.startsWith('audio/')),'actual MediaRecorder bytes reach API transport');
 await page.evaluate(()=>window.qaTracks.forEach(t=>t.enabled=false));await page.locator('.panda-call.is-listening').waitFor();
 await page.getByLabel('Your question or example').fill('She have finished her homework.');await page.getByRole('button',{name:'Send message',exact:true}).click();await page.locator('.panda-call-correction').waitFor();assert.ok((await page.locator('.panda-call-correction').innerText()).includes('She has finished'));
 await page.locator('.panda-call.is-listening').waitFor();await page.getByRole('button',{name:'Hide subtitles'}).click();assert.equal(await page.locator('.panda-call-subtitle.has-text').count(),0);await page.getByRole('button',{name:'Show subtitles'}).click();
 await page.getByRole('button',{name:'Mute microphone',exact:true}).click();assert.equal(await page.evaluate(()=>window.qaTracks.filter(t=>t.readyState==='live').every(t=>!t.enabled)),true);await page.getByRole('button',{name:'Unmute microphone',exact:true}).click();await page.evaluate(()=>window.qaTracks.forEach(t=>t.enabled=false));
 for(const [width,height] of [[360,740],[390,844],[768,1024],[1440,900]]){
  await page.setViewportSize({width,height});if(width<1050&&await page.getByLabel('Hide conversation',{exact:true}).count())await page.getByLabel('Hide conversation',{exact:true}).click();
  const box=await page.locator('.panda-call').boundingBox();assert.ok(box.x>=-1&&box.y>=-1&&box.width<=width+1&&box.height<=height+1,`dialog fits ${width}`);
  assert.equal(await page.locator('.panda-call-shell').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true,`no horizontal overflow ${width}`);
  const end=await page.getByRole('button',{name:'End Call',exact:true}).boundingBox();assert.ok(end.y>=0&&end.y+end.height<=height,`end control visible ${width}`);
  await page.screenshot({path:`test-results/screenshots/panda-speaking-${width}.png`});
 }
 await page.getByRole('button',{name:'End Call',exact:true}).click();await page.locator('.panda-call.is-ended').waitFor();assert.equal(await page.evaluate(()=>window.qaTracks.every(t=>t.readyState==='ended')),true);assert.equal(await page.evaluate(()=>document.querySelector('video').paused),true);
 await page.getByRole('button',{name:'Back to Speaking Club'}).click();await page.locator('.club-panda-entry').waitFor();await page.goto(base+'/#interactive/ar/club/ai');await page.locator('.panda-call[open][dir="rtl"]').waitFor();await page.getByRole('button',{name:'ابدأ المحادثة',exact:true}).click();await page.locator('.panda-call.is-speaking').waitFor();assert.equal(s.language,'ar');await page.locator('.panda-call.is-listening').waitFor();
 await page.getByRole('button',{name:'إنهاء المكالمة',exact:true}).click();await page.locator('.panda-call.is-ended').waitFor();
 // Permission denial is shown, and reserved sessions are ended without activation.
 await page.evaluate(()=>window.qaDeny=true);const activated=actions.filter(a=>a==='activate').length;await page.getByRole('button',{name:'ابدأ محادثة جديدة',exact:true}).click();await page.getByRole('alert').filter({hasText:'الميكروفون'}).waitFor();assert.equal(actions.filter(a=>a==='activate').length,activated);await page.evaluate(()=>window.qaDeny=false);
 await page.goto(base+'/#interactive/en/club/ai');await page.getByRole('button',{name:'Start Conversation',exact:true}).click();await page.locator('.panda-call.is-listening').waitFor();if(await page.getByLabel('Show conversation',{exact:true}).count())await page.getByLabel('Show conversation',{exact:true}).click();await page.getByLabel('Your question or example').fill('you are an idiot');await page.getByRole('button',{name:'Send message',exact:true}).click();await page.locator('.panda-call.is-ended').waitFor();assert.ok((await page.locator('.panda-call-welcome').innerText()).includes('inappropriate language'));assert.equal(await page.evaluate(()=>window.qaTracks.every(t=>t.readyState==='ended')),true);
 await page.getByRole('button',{name:'Start a new conversation',exact:true}).click();await page.locator('.panda-call.is-listening').waitFor();forceExpiry=true;await page.locator('.panda-call.is-ended').waitFor({timeout:8000});assert.ok((await page.locator('.panda-call-clock').innerText()).includes('00:00'));forceExpiry=false;
 await page.getByRole('button',{name:'Start a new conversation',exact:true}).click();await page.locator('.panda-call.is-listening').waitFor();failHeartbeat=true;await page.locator('.panda-call.is-ended').waitFor({timeout:8000});assert.equal(await page.evaluate(()=>window.qaTracks.every(t=>t.readyState==='ended')),true);
 assert.deepEqual(errors,[]);await ctx.close();
 console.log('PASS browser: real navigation, missing-key honesty, real browser fake-device MediaRecorder upload, audio/video speaking and pause, interrupt, correction UI, typed input, mute, permission denial, EN/AR, 360/390/768/1440 layouts, End Call cleanup, safety/expiry/network cleanup. AI responses in this test are transport fixtures, not live model validation.');
}finally{await browser?.close()}
