import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,rm} from 'node:fs/promises';
const port=5194,base='http://127.0.0.1:'+port;
const storage=new URL('../test-results/browser-state/',import.meta.url).pathname;
await mkdir(new URL('../test-results/screenshots/',import.meta.url),{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:new URL('../',import.meta.url),env:{...process.env,PANDAPREP_DATA_DIR:storage},stdio:'pipe'});
let serverError='';server.stderr.on('data',chunk=>serverError+=chunk.toString());
let browser;
try{
 for(let attempt=0;attempt<80;attempt++){try{const r=await fetch(base);if(r.ok)break}catch{}if(server.exitCode!==null)throw new Error(serverError||'Server stopped');await new Promise(r=>setTimeout(r,250));if(attempt===79)throw new Error('Server unavailable')}
 browser=await chromium.launch({headless:true});const errors=[];
 const hostContext=await browser.newContext(),guestContext=await browser.newContext();
 const host=await hostContext.newPage(),guest=await guestContext.newPage();
 for(const page of [host,guest])page.on('pageerror',e=>errors.push(e.message));
 await host.goto(base);await host.getByRole('heading',{name:/Bilimingni oshir/}).waitFor();
 for(const width of [360,390,768,1440]){
  await host.setViewportSize({width,height:850});
  for(const route of ['home','topics/board','live','avatar','exam','tutor']){
   await host.goto(base+'/#'+route);await host.locator(route==='tutor'?'.tutor-home':'main .page').waitFor();
   assert.ok(await host.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`Overflow at ${width}, ${route}`);
   await host.screenshot({path:`test-results/screenshots/${route.replaceAll('/','-')}-${width}.png`,fullPage:true});
   if(route==='exam'){
    await host.getByRole('button',{name:'O‘ylab ko‘ramiz',exact:true}).first().click();const modal=host.locator('dialog.sat-logic-modal[open]');await modal.waitFor();const box=await modal.boundingBox();assert.ok(box.width>=(width<=600?width-1:Math.min(1120,width-56)-1));assert.ok(Math.abs(box.x-(width-box.width)/2)<2);assert.ok(box.y>=0);assert.ok(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+1));await host.screenshot({path:`test-results/screenshots/logic-${width}.png`});await modal.getByRole('button',{name:'Yopish',exact:true}).click();
   }
  }
 }
 // The actual Library topic, lesson controls and responsive workspace.
 await host.goto(base+'/#tutor');await host.locator('.tutor-home').waitFor();await host.screenshot({path:'test-results/screenshots/tutor-home.png',fullPage:true});await host.getByRole('button',{name:'Panda bilan boshlash',exact:true}).click();await host.locator('.tutor-page').waitFor();await host.getByRole('button',{name:'Hayotiy misoldan boshlash'}).click();await host.locator('.taxi-scene').waitFor();
 for(const width of [360,390,768,1440]){
  await host.setViewportSize({width,height:850});assert.ok(await host.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`Tutor overflow at ${width}`);
  await host.screenshot({path:`test-results/screenshots/tutor-story-${width}.png`,fullPage:true});
 }
 const distance=host.locator('.tutor-slider input').first();await distance.focus();await host.keyboard.press('ArrowRight');assert.ok((await host.locator('.taxi-receipt output').innerText()).replace(/\s/g,'').includes('23000'));
 await host.locator('.tutor-important-actions').getByRole('button',{name:/Boshqacha tushuntir/}).click();await host.locator('.tutor-graph').waitFor();await host.screenshot({path:'test-results/screenshots/tutor-graph-mobile.png',fullPage:true});await host.reload();await host.locator('.tutor-graph').waitFor();assert.ok(host.url().includes('#tutor/m13'));
 await host.locator('.tutor-important-actions').getByRole('button',{name:/Tushundimmi/}).click();await host.locator('.tutor-question').waitFor();await host.screenshot({path:'test-results/screenshots/tutor-question-mobile.png',fullPage:true});
 await host.goto(base+'/#live');await host.getByRole('button',{name:'Doska uchun mavzu tanlash'}).click();await host.locator('.topic-tile').first().click();await host.getByRole('button',{name:'Jamoalarni tayyorlash'}).click();assert.ok(host.url().includes('#board/setup/'));assert.equal(await host.locator('dialog[open]').count(),0);
 await host.getByRole('button',{name:'Doska o‘yinini boshlash'}).click();await host.locator('.board-grid').waitFor();assert.equal(await host.locator('.board-tile').count(),16);await host.getByRole('button',{name:'Doska',exact:true}).click();await host.locator('.scratch-panel:visible').waitFor();const paper=await host.locator('.scratch-paper').boundingBox();await host.mouse.move(paper.x+30,paper.y+30);await host.mouse.down();await host.mouse.move(paper.x+100,paper.y+90,{steps:10});await host.mouse.up();assert.equal(await host.getByRole('button',{name:'Doskani tozalash'}).isEnabled(),true);await host.getByRole('button',{name:'Doskani yopish'}).click();await host.screenshot({path:'test-results/screenshots/board-1440.png',fullPage:true});
 await host.goto(base+'/#live');await host.getByRole('button',{name:'Mavzu tanlab xona yaratish'}).click();await host.locator('.topic-tile').first().click();await host.getByRole('button',{name:'Xona yaratish'}).click();await host.getByRole('button',{name:'Kahoot uslubida'}).click();await host.locator('.room-code').waitFor();
 const code=(await host.locator('.room-code').innerText()).replace(/\D/g,'');assert.equal(code.length,6);assert.equal(await host.locator('.lobby-player').count(),0);
 await guest.setViewportSize({width:390,height:850});await guest.goto(base+'/#live');await guest.getByLabel('O‘yindagi isming').fill('Browser participant');await guest.getByLabel('Xona kodi').fill(code);await guest.getByRole('radio',{name:'Pingvin',exact:true}).check();await guest.getByRole('button',{name:'Ulanish',exact:true}).click();await guest.locator('.lobby-player').waitFor();
 await host.locator('.lobby-player .animal-penguin').waitFor();const spectatorContext=await browser.newContext(),spectator=await spectatorContext.newPage();await spectator.goto(base+'/#live/'+code);await spectator.getByRole('radio',{name:'Pingvin',exact:true}).waitFor();await spectator.waitForFunction(()=>document.querySelector('input[name=join-skin][value=penguin]')?.disabled);assert.equal(await spectator.locator('.join-skin-choice.taken .join-skin-taken').innerText(),'Band');await spectatorContext.close();await guest.getByRole('button',{name:'Xursand reaksiyasini yuborish'}).click();await host.locator('.reaction-bubble').waitFor();assert.ok((await host.locator('.reaction-bubble').innerText()).includes('Browser participant'));
 await host.getByRole('button',{name:'O‘yinni boshlash'}).click();await guest.locator('.answer').first().waitFor();await guest.locator('.answer').first().click();await host.locator('.round-explanation').waitFor();
 await guest.screenshot({path:'test-results/screenshots/live-mobile-390.png',fullPage:true});assert.deepEqual(errors,[]);
 console.log('PASS rendered mobile/desktop routes, overflow, 16-cell board, two-browser real lobby, shared reaction and synchronized answer');
}finally{await browser?.close();server.kill('SIGTERM');await new Promise(resolve=>server.exitCode!==null?resolve():server.once('exit',resolve));await rm(storage,{recursive:true,force:true})}
