import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {makeAuthenticatedApi} from '../server/auth.mjs';
import {freshProfile} from '../server/core.mjs';

// Isolated API fixtures: this check never creates groups in the real local database.
const data=new Map();let queue=Promise.resolve();
const db={get:async key=>structuredClone(data.get(key)||null),keys:async prefix=>[...data.keys()].filter(key=>key.startsWith(prefix)),change(key,fn,initial=null){const job=queue.then(async()=>{const value=await fn(structuredClone(data.get(key)??initial));data.set(key,structuredClone(value));return structuredClone(value)});queue=job.catch(()=>{});return job}};
const handler=makeAuthenticatedApi(db),owner=crypto.randomUUID(),member=crypto.randomUUID(),third=crypto.randomUUID();
async function call(token,path,body){
  const response=await handler(new Request('http://127.0.0.1:5173/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));
  assert.equal(response.status,200,await response.clone().text());return response.json();
}
for(const [id,name] of [[owner,'Muhammad Ali'],[member,'Malika Karimova'],[third,'Azizbek Rahimov']]){
  await db.change('learner:'+id,()=>({...freshProfile(),xp:80}));await call(id,'profile',{name});
}
const first=(await call(owner,'groups/create',{name:'English Together',subject:'reading-writing',privacy:'invite'})).group;
const second=(await call(owner,'groups/create',{name:'SAT Math Club',subject:'sat-math',privacy:'invite'})).group;
await call(member,'groups/join',{code:first.code});await call(third,'groups/join',{code:first.code});await call(member,'groups/join',{code:second.code});
await call(member,`groups/${first.code}/messages`,{kind:'text',text:'Salom! Bugun yangi so‘zlarni birga takrorlaymizmi? 📚'});
await call(owner,`groups/${first.code}/messages`,{kind:'text',text:'Albatta! Men Destination B1’dan 10 ta so‘z tayyorladim.\nAvval tinglaymiz, keyin gap tuzamiz.'});
await call(third,`groups/${first.code}/messages`,{kind:'text',text:'Ajoyib fikr. “Challenge” so‘zi bilan qanday gap tuzish mumkin?'});
await call(owner,`groups/${second.code}/messages`,{kind:'formula',text:'3x + 7 = 22 → x = 5'});
const base=process.env.PANDAPREP_PREVIEW_URL||'http://127.0.0.1:5173';
const screenshots='/private/tmp/pandaprep-study-groups';await mkdir(screenshots,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
  const context=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'});
  await context.addInitScript(id=>{if(!localStorage.getItem('pandaprep-key'))localStorage.setItem('pandaprep-key',id)},owner);
  await context.route('**/api/**',async route=>{
    const req=route.request();const response=await handler(new Request(req.url(),{method:req.method(),headers:req.headers(),...(['GET','HEAD'].includes(req.method())?{}:{body:req.postData()})}));
    await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()});
  });
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base+'/#home');await page.locator('.english-home-features').waitFor();
  // Check idle colors: these were white-on-white until hovered.
  const primaryColors=await page.locator('.english-home-features .pss-primary').evaluateAll(buttons=>buttons.map(button=>{const css=getComputedStyle(button);return {color:css.color,bg:css.backgroundColor,image:css.backgroundImage}}));
  assert.equal(primaryColors[0].bg,'rgb(37, 99, 235)');assert.equal(primaryColors[0].color,'rgb(255, 255, 255)');
  assert.match(primaryColors[1].image,/linear-gradient/);assert.match(primaryColors[1].image,/124, 58, 237/);
  await page.screenshot({path:screenshots+'/home-buttons.png'});
  await page.goto(base+'/#groups');await page.locator('.sg-group-item').filter({hasText:'English Together'}).click();
  assert.equal(await page.locator('.sg-message').count(),3);
  assert.deepEqual(await page.locator('.sg-author-identity>strong').allTextContents(),['Malika Karimova','Muhammad Ali','Azizbek Rahimov']);
  assert.match(await page.locator('.sg-message.mine .sg-message-meta').innerText(),/Siz[\s\S]*Guruh egasi/);
  await page.getByRole('button',{name:'Suhbat fonini tanlash',exact:true}).click();
  assert.equal(await page.locator('.sg-theme-option').count(),6);
  for(const theme of ['midnight','aurora','lavender','paper','sunset','garden']){
    await page.locator(`.sg-theme-option:has([data-chat-theme="${theme}"])`).click();
    assert.equal(await page.locator('.sg-messages').getAttribute('data-chat-theme'),theme);
    assert.equal(await page.locator('.sg-theme-option[aria-pressed=true]').count(),1);
  }
  await page.locator('.sg-theme-option:has([data-chat-theme="lavender"])').click();
  await page.keyboard.press('Escape');assert.equal(await page.locator('dialog[open]').count(),0);
  await page.locator('.sg-group-item').filter({hasText:'SAT Math Club'}).click();
  assert.equal(await page.locator('.sg-messages').getAttribute('data-chat-theme'),'midnight','each chat has its own appearance');
  await page.locator('.sg-group-item').filter({hasText:'English Together'}).click();
  assert.equal(await page.locator('.sg-messages').getAttribute('data-chat-theme'),'lavender');
  await page.reload();await page.locator('.sg-group-item').filter({hasText:'English Together'}).click();
  assert.equal(await page.locator('.sg-messages').getAttribute('data-chat-theme'),'lavender','theme survives reload');
  await page.getByLabel('Xabar yozing',{exact:true}).fill('Har kimning ismi aniq ko‘rinyapti!');await page.keyboard.press('Enter');
  await page.locator('.sg-bubble').filter({hasText:'Har kimning ismi aniq ko‘rinyapti!'}).waitFor();
  assert.equal((await call(member,'groups/'+first.code)).messages.at(-1).senderName,'Muhammad Ali');
  await page.getByLabel('Guruhlarni qidirish',{exact:true}).fill('SAT Math');assert.equal(await page.locator('.sg-group-item').count(),1);
  await page.getByLabel('Guruhlarni qidirish',{exact:true}).fill('');
  for(const width of [320,360,390,430,768,1440]){
    await page.setViewportSize({width,height:850});
    for(const selector of ['.sg-header','.sg-messages','.sg-composer']){
      assert.ok(await page.locator(selector).evaluate(el=>el.scrollWidth<=el.clientWidth+1),`${selector} overflow at ${width}`);
    }
    assert.ok(await page.getByRole('button',{name:'Yuborish',exact:true}).isVisible());
    await page.screenshot({path:`${screenshots}/chat-${width}.png`});
    await page.getByRole('button',{name:'Suhbat fonini tanlash',exact:true}).click();
    const dialog=page.locator('.sg-appearance-dialog');
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),`picker horizontal overflow at ${width}`);
    const box=await dialog.boundingBox();assert.ok(box.y>=0&&box.y+box.height<=851,`picker fits viewport at ${width}`);
    if(width===390||width===1440)await page.screenshot({path:`${screenshots}/themes-${width}.png`});
    await dialog.getByRole('button',{name:'Tayyor',exact:true}).click();
  }
  // Another learner in the same browser gets their own wallpaper preferences.
  await page.evaluate(id=>localStorage.setItem('pandaprep-key',id),member);
  await page.reload();await page.locator('.sg-group-item').filter({hasText:'English Together'}).click();
  assert.equal(await page.locator('.sg-messages').getAttribute('data-chat-theme'),'midnight');
  assert.match(await page.locator('.sg-message.mine .sg-author-identity').innerText(),/Malika Karimova[\s\S]*Siz/);
  assert.deepEqual(errors,[]);
  console.log('PASS idle home button colors, named authors/roles, six themes, per-chat/per-account persistence, reload, sending, search, modal keyboard dismissal, 320–1440px layouts. Screenshots: '+screenshots);
}finally{await browser.close()}
