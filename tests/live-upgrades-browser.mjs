import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
import {makeApi} from '../server/core.mjs';
import content from '../src/content.json' with {type:'json'};

const data=new Map();let queue=Promise.resolve();
const db={get:async key=>structuredClone(data.get(key)||null),change(key,fn,initial=null){const next=queue.then(()=>{const value=fn(structuredClone(data.get(key)||initial));if(value)data.set(key,value);return structuredClone(value)});queue=next.catch(()=>{});return next}};
const api=makeApi(db),host=crypto.randomUUID(),topic=content.questions[0].topic;
const server=createServer(async(req,res)=>{try{
 if(req.url.startsWith('/api/')){let body='';for await(const chunk of req)body+=chunk;const response=await api(new Request('http://127.0.0.1'+req.url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body}:{})}));res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());return}
 const file=req.url.split('?')[0]==='/'?'index.html':req.url.split('?')[0].slice(1),path=resolve('dist/client',file);assert.ok(path.startsWith(resolve('dist/client')+'/'));res.setHeader('Content-Type',{'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'}[extname(path)]||'application/octet-stream');res.end(await readFile(path));
}catch(error){res.statusCode=500;res.end(error.message)}});
let browser;
try{
 await new Promise((yes,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',yes)});const base='http://127.0.0.1:'+server.address().port;
 async function call(token,path,body){const response=await fetch(base+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});const result=await response.json();assert.equal(response.status,200,JSON.stringify(result));return result}
 async function room(gameMode){const {code}=await call(host,'rooms/create',{topics:[topic],count:4,gameMode});const tokens=[crypto.randomUUID(),crypto.randomUUID()];for(const [i,token] of tokens.entries())await call(token,`rooms/${code}/join`,{name:['Mohira','Sardor'][i],animal:['panda','fox'][i]});await call(host,`rooms/${code}/start`,{});return{code,tokens}}
 await mkdir('test-results/screenshots',{recursive:true});browser=await chromium.launch({headless:true});const errors=[];
 async function pageFor(token,code,width=390){const context=await browser.newContext({viewport:{width,height:844}});await context.addInitScript(token=>localStorage.setItem('pandaprep-key',token),token);await context.route('**/svgrepo.com/**',route=>route.abort());const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await page.goto(base+'/#room/'+code);await page.locator('.room-page').waitFor();return{page,context}}
 const kahoot=await room('kahoot'),phone=await pageFor(kahoot.tokens[0],kahoot.code),teacher=await pageFor(host,kahoot.code,1440);
 assert.equal((await call(host,`rooms/${kahoot.code}`)).seconds,20);
 await phone.page.locator('.answer').nth(0).click();await phone.page.locator('.live-answer-status .answer-wait-spinner').waitFor();assert.equal(await phone.page.locator('.correct-answer,.wrong-answer').count(),0);
 const changes=phone.page.getByRole('button',{name:/Qayta belgilash/});await changes.click();await phone.page.getByRole('button',{name:/Bekor qilish/}).click();assert.equal(await phone.page.locator('.answer-change-count').innerText(),'2/2');
 await changes.click();await phone.page.locator('.answer').nth(1).click();await phone.page.waitForFunction(()=>document.querySelector('.answer-change-count')?.textContent==='1/2');
 await changes.click();await phone.page.locator('.answer').nth(2).click();await phone.page.waitForFunction(()=>document.querySelector('.answer-change-count')?.textContent==='0/2');assert.equal(await changes.isDisabled(),true);assert.equal((await call(kahoot.tokens[0],`rooms/${kahoot.code}`)).changesLeft,0);
 assert.ok(await phone.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await phone.page.screenshot({path:'test-results/screenshots/live-answer-changes-mobile.png',fullPage:true});
 await teacher.page.getByRole('button',{name:'Skip time'}).click();await teacher.page.locator('.teacher-results .animated-leaderboard').waitFor();await teacher.page.getByRole('button',{name:'Keyingi savol',exact:true}).click();await teacher.page.waitForFunction(()=>document.querySelector('.live-question-top h1')?.textContent.startsWith('2-savol'));
 assert.equal((await call(host,`rooms/${kahoot.code}`)).round,1);await phone.context.close();await teacher.context.close();
 const quest=await room('gold-quest'),stored=data.get('room:'+quest.code);stored.players[0].score=1000;stored.players[1].score=2000;const correct=content.questions.find(q=>q.id===stored.ids[0]).correct;
 await call(quest.tokens[0],`rooms/${quest.code}/answer`,{round:0,chosen:correct});await call(quest.tokens[1],`rooms/${quest.code}/answer`,{round:0,chosen:correct});
 const chests=data.get('room:'+quest.code);chests.players[0].goldQuest.chests[0]={kind:'steal10',amount:100};chests.players[1].goldQuest.chests[0]={kind:'gold',amount:50};
 const goldPhone=await pageFor(quest.tokens[0],quest.code,360),goldHost=await pageFor(host,quest.code,1440);
 await goldPhone.page.locator('.gold-chest').first().waitFor();assert.equal(await goldPhone.page.locator('.gold-chest').count(),3);assert.ok(await goldPhone.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await goldPhone.page.screenshot({path:'test-results/screenshots/gold-chests-mobile.png',fullPage:true});
 await goldPhone.page.locator('.gold-chest').first().click();await goldPhone.page.locator('.gold-targets button').waitFor();assert.equal(await goldPhone.page.locator('.gold-reward-sticker').count(),1);await goldPhone.page.locator('.gold-targets button').click();await goldPhone.page.waitForFunction(()=>document.querySelector('.gold-balance strong')?.textContent.replace(/\D/g,'')==='1200');assert.equal((await call(quest.tokens[0],`rooms/${quest.code}`)).goldQuest.pendingTarget,false);
 await goldHost.page.waitForFunction(()=>document.querySelectorAll('.gold-feed-event').length>0);assert.equal(await goldHost.page.locator('.gold-ranking-scroll li').count(),2);await goldHost.page.screenshot({path:'test-results/screenshots/gold-host-live.png',fullPage:true});
 await call(quest.tokens[1],`rooms/${quest.code}/chest`,{round:0,index:0});await goldPhone.page.locator('.phone-answer-result').waitFor();await goldPhone.context.close();await goldHost.context.close();assert.deepEqual(errors,[]);
 console.log('PASS live browser upgrades: 20s, waiting spinner without spoilers, cancel + 2 changes, host skip, 3 chests, target stealing, gold updates, host stickers, mobile overflow.');
}finally{await browser?.close();if(server.listening)await new Promise(done=>server.close(done))}
