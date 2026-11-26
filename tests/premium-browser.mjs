import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

// Run outside a process-restricted sandbox: node tests/premium-browser.mjs.
// Optional PREMIUM_PREVIEW_URL uses an already running local development server.
const port=4389,base=process.env.PREMIUM_PREVIEW_URL||`http://127.0.0.1:${port}`,output=process.env.PREMIUM_SCREENSHOT_DIR||'/private/tmp/pandaprep-premium-screenshots';
let browser,server;
try{
 try{browser=await chromium.launch({headless:true})}catch(error){throw new Error('Responsive visual verification NOT completed: Chromium could not launch. Run this script in an environment permitting browser processes. '+error.message.split('\n')[0])}
 if(!process.env.PREMIUM_PREVIEW_URL){server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:'pipe'});server.on('error',()=>{});let ready=false;for(let i=0;i<80;i++){try{ready=(await fetch(base)).ok}catch{}if(ready)break;await new Promise(resolve=>setTimeout(resolve,150))}assert.ok(ready,'local Vite preview started')}
 await mkdir(output,{recursive:true});
 const routes=['profile','wallet','museum','season','panda-room','supporters'];let screenshots=0;
 for(const width of [360,390,768,1440])for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(theme=>{localStorage.setItem('pandaprep-preferences',JSON.stringify({theme,language:'uz'}))},theme);
  for(const route of routes){
   await page.goto(base+'/#'+route);await page.locator(`[data-premium-page="${route}"] .pe-page-body`).waitFor();
   await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
   const layout=await page.evaluate(()=>({documentWidth:document.documentElement.scrollWidth,viewport:innerWidth,premiumWidth:document.querySelector('.premium-experience').getBoundingClientRect().width}));
   assert.ok(layout.documentWidth<=layout.viewport+1,`${route} ${width}px ${theme}: horizontal overflow (${layout.documentWidth})`);
   assert.ok(layout.premiumWidth<=layout.viewport+1,`${route} fits viewport`);
   await page.screenshot({path:`${output}/${route}-${width}-${theme}.png`,fullPage:true});screenshots++;
  }
  for(const hiddenRoute of ['shop','shop/animations','premium','premium/plans']){
   await page.goto(base+'/#'+hiddenRoute);await page.waitForURL('**/#home');await page.locator('.dashboard').waitFor();
   assert.equal(await page.locator('a[href="#shop"],a[href="#premium"],.boutique-entry,.header-boutique-link').count(),0,'shop and Premium stay hidden on desktop/mobile and direct routes');
  }
  await page.goto(base+'/#profile');await page.getByRole('button',{name:'Profilni bezash'}).click();
  await page.getByRole('dialog').waitFor();await page.waitForFunction(()=>document.querySelector('[role=dialog]')?.contains(document.activeElement));assert.ok(await page.evaluate(()=>document.querySelector('[role=dialog]').contains(document.activeElement)),'dialog keyboard focus');
  await page.keyboard.press('Escape');await page.getByRole('dialog').waitFor({state:'hidden'});
  assert.deepEqual(errors,[],`browser errors at ${width}px ${theme}`);await context.close();
 }
 console.log(`PASS Premium responsive previews: ${screenshots} screenshots, four viewport widths, light/dark themes, no horizontal overflow and accessible dialogs. Output: ${output}`);
}finally{await browser?.close();server?.kill('SIGTERM')}
