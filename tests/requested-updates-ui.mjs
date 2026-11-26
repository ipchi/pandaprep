import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {makeAuthenticatedApi} from '../server/auth.mjs';
import {freshProfile} from '../server/core.mjs';

const data=new Map();let queue=Promise.resolve();
const db={get:async key=>structuredClone(data.get(key)||null),keys:async prefix=>[...data.keys()].filter(key=>key.startsWith(prefix)),change(key,fn,initial=null){const job=queue.then(async()=>{const next=await fn(structuredClone(data.get(key)??initial));data.set(key,structuredClone(next));return structuredClone(next)});queue=job.catch(()=>{});return job}};
let ownerSession='';const handler=makeAuthenticatedApi(db),owner=crypto.randomUUID(),second=crypto.randomUUID(),third=crypto.randomUUID();
async function request(token,path,body){const result=await handler(new Request('https://panda.test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+(ownerSession&&token===owner?ownerSession:token),'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));assert.equal(result.status,200,await result.clone().text());return result.json()}
for(const [token,name] of [[owner,'Owner'],[second,'Member'],[third,'Third']]){
 await db.change('learner:'+token,()=>({...freshProfile(),xp:10}));
 await request(token,'profile',{name});
}
ownerSession='pp_'+'d'.repeat(64);await db.change('identity:'+owner,()=>({sub:'124',email:'ui@example.test',name:'Owner'}));await db.change('session:'+createHash('sha256').update(ownerSession).digest('hex'),()=>({learnerId:owner,expiresAt:Date.now()+3600000,revoked:false}));
const bundle=await build({entryPoints:['src/main.tsx'],bundle:true,write:false,format:'iife',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
const errors=[],translations=[],explanations=[];let copied='';
const dom=new JSDOM('<div id="root"></div>',{url:'https://panda.test/#groups',pretendToBeVisual:true,runScripts:'outside-only'}),w=dom.window,d=w.document;
w.localStorage.setItem('pandaprep-session',ownerSession);w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
w.HTMLElement.prototype.setPointerCapture=()=>{};w.HTMLElement.prototype.hasPointerCapture=()=>true;w.HTMLElement.prototype.releasePointerCapture=()=>{};
w.HTMLCanvasElement.prototype.getContext=()=>null;w.ResizeObserver=class{observe(){}disconnect(){}};
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
w.Audio=function(){return {pause(){},play(){return Promise.resolve()},load(){},addEventListener(){},removeAttribute(){}}};
Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async text=>{copied=text}}});
const words=[{text:'Average',x:.1,y:.1,width:.11,height:.03},{text:'speed',x:.22,y:.1,width:.09,height:.03},{text:'in',x:.32,y:.1,width:.03,height:.03},{text:'miles',x:.36,y:.1,width:.09,height:.03}];
w.fetch=(path,options={})=>{
 if(path.startsWith('/api/content/file/books/panda-math/text/'))return Promise.resolve(Response.json({words}));
 if(path==='/api/book/translate'){translations.push(JSON.parse(options.body).text);return Promise.resolve(Response.json({translation:'Millarda o‘rtacha tezlik'}))}
 if(path==='/api/book/translate-explain'){explanations.push(JSON.parse(options.body));return Promise.resolve(Response.json({explanation:'Masofani vaqtga bo‘lish o‘rtacha tezlikni beradi.'}))}
 return handler(new Request(new URL(path,w.location.href),options));
};
w.addEventListener('error',event=>errors.push(event.message));w.eval(bundle.outputFiles[0].text);
const tick=()=>new Promise(resolve=>setTimeout(resolve,30));
async function waitFor(predicate,label){for(let n=0;n<180&&!predicate();n++)await tick();assert.ok(predicate(),label)}
async function click(label,root=d){const button=[...root.querySelectorAll('button')].find(button=>button.textContent.trim()===label||button.getAttribute('aria-label')===label||button.querySelector('h3')?.textContent===label);assert.ok(button,'button: '+label);assert.equal(button.disabled,false,label);button.click();await tick()}
async function input(element,value){assert.ok(element);const proto=element.tagName==='TEXTAREA'?w.HTMLTextAreaElement.prototype:w.HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(element,value);element.dispatchEvent(new w.Event('input',{bubbles:true}));await tick()}
async function route(name){w.location.hash=name;await tick()}
function pointer(element,type,x,y){const event=new w.MouseEvent(type,{bubbles:true,clientX:x,clientY:y,button:0});Object.defineProperty(event,'pointerId',{value:1});element.dispatchEvent(event)}

await waitFor(()=>d.querySelector('.sg-create-small'),'group screen loads');await click('Guruh yaratish');
await waitFor(()=>d.querySelectorAll('.sg-directory-list>button').length===2,'all ranking users are available in creation');
const memberButton=[...d.querySelectorAll('.sg-directory-list>button')].find(button=>button.textContent.includes('Member'));memberButton.click();
await input(d.querySelector('.sg-form>label input'),'UI study group');await click('Guruhni yaratish');
await waitFor(()=>d.querySelector('.sg-head-title strong')?.textContent==='UI study group','group creation includes selected ranking user');
let groups=await request(owner,'groups'),code=groups.groups[0].code;assert.equal(groups.groups[0].members.length,2);
await click('Suhbat fonini tanlash');
assert.equal(d.querySelectorAll('.sg-theme-option').length,6);
d.querySelector('.sg-theme-preview[data-chat-theme="lavender"]').closest('button').click();await tick();
assert.equal(d.querySelector('.sg-messages').dataset.chatTheme,'lavender');
assert.equal(d.querySelectorAll('.sg-theme-option[aria-pressed=true]').length,1);
assert.equal(JSON.parse(w.localStorage.getItem('pandaprep:chat-appearance:v1:'+owner))['group:'+code],'lavender');
await click('Tayyor');
await route('home');await waitFor(()=>d.querySelector('.dashboard'),'leave groups');await route('groups');
await waitFor(()=>d.querySelector('.sg-group-item'),'return to groups');d.querySelector('.sg-group-item').click();await tick();
assert.equal(d.querySelector('.sg-messages').dataset.chatTheme,'lavender','appearance persists after unmounting');
await input(d.querySelector('.sg-composer textarea'),'Original message');await click('Yuborish');await waitFor(()=>d.querySelector('.sg-message'),'message appears');
assert.equal(d.querySelector('.sg-author-identity>strong').textContent,'Owner');
assert.ok(d.querySelector('.sg-author-identity').textContent.includes('Siz'));
assert.ok(d.querySelector('.sg-author-identity').textContent.includes('Guruh egasi'));
assert.ok(d.querySelector('.sg-author-avatar').textContent);
const article=d.querySelector('.sg-message');pointer(article,'pointerdown',20,20);await new Promise(resolve=>setTimeout(resolve,530));pointer(article,'pointerup',20,20);
await waitFor(()=>d.querySelector('.sg-message-menu'),'holding a message opens the action menu');
await click('Nusxalash',d.querySelector('.sg-message-menu'));assert.equal(copied,'Original message');
await click('Xabar amallari');await click('Tahrirlash',d.querySelector('.sg-message-menu'));await input(d.querySelector('.sg-composer textarea'),'Edited message');await click('Yuborish');
await waitFor(()=>d.querySelector('.sg-bubble')?.textContent==='Edited message','edited message is delivered');
assert.equal((await request(second,'groups/'+code)).messages[0].text,'Edited message');
await click('Xabar amallari');await click('❤️ reaksiya');await waitFor(()=>d.querySelector('.sg-reaction'),'reaction appears');
await click('Xabar amallari');await click('Saqlash',d.querySelector('.sg-message-menu'));await click('Saqlangan xabarlar');await waitFor(()=>d.querySelector('.sg-saved-list')?.textContent.includes('Edited message'),'saved messages can be reopened');await click('Yopish',d.querySelector('.sg-dialog'));
await click('Guruh ma’lumoti');await click('Ishtirokchi qo‘shish');
await waitFor(()=>d.querySelector('.sg-directory-list button:not(:disabled)'),'member picker loads');
const thirdButton=[...d.querySelectorAll('.sg-dialog .sg-directory-list>button')].find(button=>button.textContent.includes('Third'));assert.ok(thirdButton);thirdButton.click();await tick();await click('1 ta ishtirokchini qo‘shish');
await waitFor(()=>d.querySelector('.sg-members')?.textContent.includes('Third'),'invited ranking user appears in members');
assert.equal((await request(third,'groups')).groups[0].code,code);
await click('Guruhdan chiqish');await waitFor(()=>d.querySelector('dialog[open]'),'leave confirmation');await click('Guruhdan chiqish',d.querySelector('dialog[open]'));
await waitFor(()=>!d.querySelector('.sg-group-item'),'group is removed after leaving');assert.equal((await request(second,'groups/'+code)).members.find(member=>member.id===second).role,'owner');

await route('topics/math/m05');await waitFor(()=>d.querySelector('.book-all-exercises-note'),'book topic opens');assert.ok(d.querySelector('.book-all-exercises-note').textContent.includes('30'));await click('Yakka mashq');
await waitFor(()=>d.querySelector('.book-question-image'),'actual scanned question renders');assert.equal(d.querySelector('.book-question-source').textContent,'36-bet · 1-misol');
// Move this isolated fixture to the converted, written Rates exercise.
const stored=data.get('learner:'+owner);stored.run.index=25;data.set('learner:'+owner,stored);w.dispatchEvent(new w.Event('online'));await tick();await tick();
await waitFor(()=>d.querySelector('.book-question-source')?.textContent==='40-bet · 26-misol','converted written exercise renders');
assert.equal(d.querySelector('.answer-grid'),null,'written exercise has no choice buttons');assert.equal(d.querySelector('.book-original-page'),null,'uncropped source choices cannot be opened during a written exercise');assert.ok(new URL(d.querySelector('.book-question-image').src).pathname.endsWith('-written.webp'));
await input(d.querySelector('#solo-written-answer'),'8');await click('Javobni tekshirish');await waitFor(()=>d.querySelector('.answer-feedback.success'),'written answer is graded');assert.ok(d.querySelector('.book-solution'),'solution is available after checking');

await route('sat-panda-math');await waitFor(()=>d.querySelector('.panda-math-toolbar'),'PDF + board route');assert.ok(!d.body.textContent.includes('Dumaloq belgilash'));await click('Kitobdan belgilash');
await waitFor(()=>d.querySelector('.book-rectangle-layer'),'rectangle selection is on the book');const layer=d.querySelector('.book-rectangle-layer');layer.getBoundingClientRect=()=>({left:0,top:0,width:600,height:800});
pointer(layer,'pointerdown',30,40);pointer(layer,'pointermove',300,240);pointer(layer,'pointerup',300,240);
await waitFor(()=>d.querySelector('.book-translation p')?.textContent.includes('Millarda o‘rtacha tezlik'),'rectangle translates the full selected phrase');assert.equal(translations.at(-1),'Average speed in miles');
await waitFor(()=>d.querySelector('.book-translation p')?.textContent.includes('Masofani vaqtga bo‘lish o‘rtacha tezlikni beradi.'),'selected phrase includes its explanation');assert.deepEqual(explanations.at(-1),{text:'Average speed in miles',translation:'Millarda o‘rtacha tezlik'});
await route('sat-mastery');await waitFor(()=>d.querySelector('.mastery-rank-art img'),'supplied rank artwork renders');assert.ok(d.querySelector('.mastery-rank-art img').src.endsWith('/ranks/asos.png'));d.querySelector('.rank-gallery-trigger').click();await waitFor(()=>d.querySelectorAll('.rank-gallery-art img').length===6,'all six supplied ranks are displayed');
assert.deepEqual(errors,[]);dom.window.close();

// A temporary connection failure must not replace a signed learner with a guest.
const learner=crypto.randomUUID();await request(learner,'profile',{name:'Saved rank'});
const signed=await request(learner,'auth/password/set',{username:'ui_saved_rank',newPassword:'SafePassword123!',confirmPassword:'SafePassword123!'});
const recoveryDom=new JSDOM('<div id="root"></div>',{url:'https://panda.test/#home',pretendToBeVisual:true,runScripts:'outside-only'}),rw=recoveryDom.window;rw.localStorage.setItem('pandaprep-session',signed.token);rw.scrollTo=()=>{};rw.HTMLCanvasElement.prototype.getContext=()=>null;rw.fetch=()=>Promise.reject(new Error('Temporary outage'));rw.eval(bundle.outputFiles[0].text);await new Promise(resolve=>setTimeout(resolve,180));
assert.equal(rw.localStorage.getItem('pandaprep-session'),signed.token);assert.equal(rw.localStorage.getItem('pandaprep-key'),null);assert.ok(rw.document.body.textContent.includes('Akkauntingiz va darajangiz saqlangan'));
rw.fetch=(path,options={})=>handler(new Request(new URL(path,rw.location.href),options));rw.dispatchEvent(new rw.Event('online'));for(let n=0;n<80&&!rw.document.querySelector('.dashboard');n++)await tick();assert.ok(rw.document.querySelector('.dashboard'));assert.equal(rw.localStorage.getItem('pandaprep-session'),signed.token);recoveryDom.window.close();
console.log('PASS requested UI: ranking member picker, message hold/copy/edit/react/save, saved list, add/leave/owner transfer, complete book topic, hidden-image written choices, grading/reveal, PDF rectangle phrase translation, supplied rank gallery and signed-account recovery after a temporary outage.');
