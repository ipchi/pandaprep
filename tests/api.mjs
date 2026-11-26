import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
const bundle=await build({entryPoints:['src/store.tsx'],bundle:true,write:false,format:'iife',globalName:'client',platform:'browser'});
function environment(session){const dom=new JSDOM('',{url:'https://panda.test',runScripts:'outside-only'}),w=dom.window;w.Request=globalThis.Request;w.Response=globalThis.Response;if(session)w.localStorage.setItem('pandaprep-session',session);w.eval(bundle.outputFiles[0].text+'\nwindow.client=client;');return {dom,w,client:w.client}}
const guest=environment();let requests=0;guest.w.fetch=()=>{requests++;throw new Error('offline')};
await assert.rejects(guest.client.api('profile'),/oflayn saqlash/);assert.equal(guest.client.isLocalMode(),true);assert.equal(requests,1);
await assert.rejects(guest.client.api('rooms/create',{}),/Telefonlardan kod bilan ulanish/);assert.equal(requests,2);
await assert.rejects(guest.client.api('auth/config'),/Kirish serveriga/);assert.equal(requests,3);
const signed=environment('pp_'+'a'.repeat(64));let expired=0;signed.w.addEventListener('pandaprep-session-expired',()=>expired++);
signed.w.fetch=()=>{throw new Error('offline')};await assert.rejects(signed.client.api('profile'),/Akkauntingiz va darajangiz saqlangan/);assert.equal(signed.client.isLocalMode(),false);assert.equal(signed.w.localStorage.getItem('pandaprep-key'),null);assert.equal(signed.w.localStorage.getItem('pandaprep-session'),'pp_'+'a'.repeat(64));assert.equal(expired,0);
const session='pp_'+'a'.repeat(64),expiredSession=environment(session);let expiredCount=0;expiredSession.w.addEventListener('pandaprep-session-expired',()=>expiredCount++);expiredSession.w.fetch=async()=>Response.json({error:'Expired'},{status:401});await assert.rejects(expiredSession.client.api('profile'),/Expired/);assert.equal(expiredCount,1);
const online=environment(session);online.w.fetch=async(path,options)=>{assert.equal(options.cache,'no-store');assert.match(options.headers.Authorization,/Bearer pp_/);return Response.json({ok:true})};assert.equal((await online.client.api('profile')).ok,true);
const unavailableRanking=environment(session);
for(const response of [()=>{throw new Error('offline')},async()=>new Response('<html>Static site</html>',{headers:{'Content-Type':'text/html'}}),async()=>Response.json({error:'Unavailable'},{status:503}),async()=>Response.json({error:'Not found'},{status:404})]){
 unavailableRanking.w.fetch=response;await assert.rejects(unavailableRanking.client.api('rankings?page=2'),/Akkauntingiz va darajangiz saqlangan/);
 assert.equal(unavailableRanking.w.localStorage.getItem('pandaprep-session'),session,'failed global rankings do not switch the signed identity');assert.equal(unavailableRanking.client.isLocalMode(),false);
}
for(const env of [guest,signed,expiredSession,online,unavailableRanking])env.dom.window.close();console.log('PASS guest API fallback, clear unsupported-offline-storage feedback, online-only global rankings without identity resets, signed session preservation, auth errors and request headers');
