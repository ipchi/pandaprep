import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {makeApi,freshProfile} from '../server/core.mjs';
import {makePremiumApi} from '../server/premium.mjs';

const owner=crypto.randomUUID(),records=new Map();let queue=Promise.resolve(),calls=[],errors=[];
records.set('learner:'+owner,{...freshProfile(),name:'Premium Scholar',animal:'panda',xp:640});
const db={keys:async(prefix='')=>[...records.keys()].filter(key=>key.startsWith(prefix)),get:async key=>structuredClone(records.get(key)||null),change(key,fn,initial=null){const next=queue.then(async()=>{const value=await fn(structuredClone(records.get(key)||initial));if(value!==null)records.set(key,structuredClone(value));return structuredClone(value)});queue=next.catch(()=>{});return next}};
const core=makeApi(db),context={learnerId:owner,account:{name:'Premium Scholar',email:'scholar@example.test'}};let premium=makePremiumApi(db,{adminIds:[owner]});
async function call(path='',body){const response=await premium.handle(new Request('https://panda.test/api/experience'+(path?'/'+path:''),{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}),context);assert.equal(response.status,200,await response.clone().text());return response.json()}
const requestedAssetIds=['diamond','tag-label','premium','crown','sobo','panda'];
const initial=await call();
assert.deepEqual(initial.assets.map(asset=>asset.id),requestedAssetIds,'the catalog contains only the six requested Rive sources');
assert.deepEqual(initial.products.filter(product=>product.assetId).map(product=>product.assetId),requestedAssetIds,'no unrequested animation product remains');
// These changes live only in the in-memory test database. Keep the pending flow
// deterministic even when an original Crown file is later shipped with the app.
await call('admin/asset',{id:'crown',status:'pending',localPath:null,reason:'UI pending asset fixture'});
await call('admin/grant',{targetPublicId:initial.profile.publicId,kind:'stars',amount:200,reason:'UI test fixture grant',idempotencyKey:'ui-fixture'});
// Keep commerce and the six-source Rive regression covered in an explicitly
// enabled test bundle while the public release hides these two features.
const enabledFeatures={name:'enabled-premium-fixture',setup(builder){builder.onLoad({filter:/\/feature-flags\.ts$/},()=>({loader:'ts',contents:`export const premiumFeatureFlags={starsShop:true,pandaPremium:true}; export function isPremiumRouteEnabled(route:string){const page=route.split('/')[0];return (page!=='shop'||premiumFeatureFlags.starsShop)&&(page!=='premium'||premiumFeatureFlags.pandaPremium)}`}))}};
const bundleOptions={bundle:true,write:false,format:'iife',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}};
const bundle=await build({...bundleOptions,entryPoints:['src/main.tsx'],plugins:[enabledFeatures]});
const dom=new JSDOM('<div id="root"></div>',{url:'https://panda.test/#profile',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,d=w.document;
w.localStorage.setItem('pandaprep-key',owner);w.scrollTo=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>null;
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});
w.Audio=function(){return {paused:true,volume:0,currentTime:0,pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()},addEventListener(){},removeAttribute(){},load(){}}};
w.fetch=async(path,options={})=>{const request=new Request(new URL(path,w.location.href),options);if(String(path).startsWith('/api/experience')){if(options.body)calls.push({path:String(path),body:JSON.parse(options.body)});return premium.handle(request,context)}return core(request)};
w.addEventListener('error',event=>errors.push(event.message));w.eval(bundle.outputFiles[0].text);
const tick=()=>new Promise(resolve=>setTimeout(resolve,15));
async function waitFor(predicate,label){for(let i=0;i<100&&!predicate();i++)await tick();assert.ok(predicate(),label)}
function button(text,scope=d){const match=[...scope.querySelectorAll('button')].find(item=>item.textContent.trim().startsWith(text)||item.getAttribute('aria-label')===text);assert.ok(match,'button '+text);return match}
async function click(text,scope=d){button(text,scope).click();await tick()}
async function input(element,value){assert.ok(element,'input exists');const proto=element.tagName==='SELECT'?w.HTMLSelectElement.prototype:element.tagName==='TEXTAREA'?w.HTMLTextAreaElement.prototype:w.HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(element,value);element.dispatchEvent(new w.Event(element.tagName==='SELECT'?'change':'input',{bubbles:true}));await tick()}
async function route(path){w.location.hash=path;await waitFor(()=>d.querySelector(`[data-premium-page="${path}"]`),'route '+path);await tick()}
function modal(){return d.querySelector('.pe-dialog')}
function productCard(name){const card=[...d.querySelectorAll('.pe-product')].find(item=>item.dataset.productId===initial.products.find(product=>product.name===name)?.id);assert.ok(card,name);return card}
async function openProduct(name){await route('shop');await click('Barchasi',d.querySelector('.pe-filter-chips'));await click('Ko‘rish',productCard(name));await waitFor(()=>modal(),'product modal')}

await waitFor(()=>d.querySelector('.pe-profile-hero'),'profile hero loads');
assert.match(d.querySelector('.pe-name-line').textContent,/Premium Scholar/);assert.match(d.querySelector('.pe-balance').textContent,/200/);
await click('Profilni bezash');await waitFor(()=>modal(),'customizer');assert.equal(modal().getAttribute('role'),'dialog');assert.equal(modal().getAttribute('aria-modal'),'true');await tick();assert.ok(modal().contains(d.activeElement),'dialog moves keyboard focus');
d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await waitFor(()=>!modal(),'Escape closes modal');assert.ok(d.activeElement.textContent.includes('Profilni bezash'),'focus restored');

await route('shop');assert.equal(d.querySelectorAll('.pe-product').length,requestedAssetIds.length,'the shop opens directly on exactly the six requested animations');
await openProduct('Starlight');await click('Xaridni tasdiqlash',modal());await waitFor(()=>modal()?.textContent.includes('Profilga taqish'),'purchase changes ownership');
assert.equal((await call()).wallet.balance,175);await click('Profilga taqish',modal());await waitFor(()=>!modal(),'equip success');assert.equal((await call()).customization.badge,'badge-starlight');
await route('profile');assert.equal(d.querySelector('.pe-featured-badge').dataset.productId,'badge-starlight');
await click('Profilni bezash');await waitFor(()=>modal(),'customizer persistence');assert.ok(modal().querySelector('button.pe-option[aria-pressed=true]')?.dataset.productId==='badge-starlight');await click('Oddiy ko‘rinish',modal());await click('Ko‘rinishni saqlash',modal());await waitFor(()=>!modal(),'customization save');assert.equal((await call()).customization.badge,null);
await click('Profilni bezash');await waitFor(()=>modal(),'restore');await click('Oldingi ko‘rinish',modal());await waitFor(()=>!modal(),'restore completes');assert.equal((await call()).customization.badge,'badge-starlight');

await openProduct('Crown');assert.match(modal().textContent,/Hozircha xarid qilinmaydi/);assert.equal([...modal().querySelectorAll('button')].some(item=>item.textContent.includes('Xaridni tasdiqlash')),false,'pending animation cannot be purchased');assert.ok(modal().querySelector('.pe-asset-status[data-asset-id="crown"]'),'pending exact asset has a neutral unavailable state');assert.equal(modal().querySelector('.pe-art-diamond'),null,'no substitute badge illustration');await click('Yopish',modal());

await route('wallet');assert.equal(d.querySelector('.pe-self-credit'),null,'self-credit form is hidden without server permission');await click('Buyurtma berish');await waitFor(()=>modal(),'Stars checkout');await click('Buyurtma yaratish',modal());await waitFor(()=>modal()?.textContent.includes('Buyurtma qabul qilindi'),'pending order visible');let state=await call();assert.equal(state.wallet.balance,175);assert.equal(state.orders[0].status,'pending');assert.ok(modal().querySelector('a[href="https://t.me/muhammmadali_001"]'),'specified Telegram connected');await click('Yopish',modal());
await call('admin/payment/verify',{paymentId:state.orders[0].id,externalReference:'ui-stars-receipt',reason:'Verified UI test payment',idempotencyKey:'ui-stars-confirm'});
await route('premium-admin');await click('Yangilash');await waitFor(()=>d.querySelector('.pe-balance')?.textContent.includes('275'),'server-confirmed balance appears');

await route('premium');await click('Premium olish');await waitFor(()=>modal(),'subscription checkout');await click('Buyurtma yaratish',modal());await waitFor(()=>modal()?.textContent.includes('Buyurtma qabul qilindi'),'subscription pending');state=await call();assert.equal(state.subscription,null,'pending cannot activate membership');await click('Yopish',modal());
await call('admin/payment/verify',{paymentId:state.orders[0].id,externalReference:'ui-pro-receipt',reason:'Verified UI subscription',idempotencyKey:'ui-pro-confirm'});
await route('premium-admin');await click('Yangilash');await waitFor(()=>d.querySelector('.pe-balance')?.textContent.includes('275'),'refresh');await route('premium');await waitFor(()=>d.querySelector('.pe-bill-manage'),'verified subscription visible');assert.match(d.querySelector('.pe-bill-manage').textContent,/Panda Pro/);

await openProduct('Little Garden');await click('Xaridni tasdiqlash',modal());await waitFor(()=>modal()?.textContent.includes('Xonaga qo‘yish'),'room cosmetic ownership');await click('Xonaga qo‘yish',modal());await waitFor(()=>!modal(),'room equip');await route('panda-room');assert.equal(d.querySelectorAll('.pe-room-object').length,1);assert.deepEqual((await call()).room.decorations,['room-plant']);
await route('supporters');assert.match(d.querySelector('.pe-empty h3').textContent,/Yaxshilik/);assert.equal((await call()).supporters.allTime.length,0,'ordinary purchases excluded from supporters');await click('Maxfiylikni boshqarish');await waitFor(()=>modal(),'privacy modal');assert.equal(modal().querySelector('input[type=checkbox]').checked,false,'public recognition opt-in only');await click('Yopish',modal());
await route('museum');assert.equal(d.querySelectorAll('.pe-achievement').length,13);const museum=await call();assert.equal(museum.progress.correct,0,'spending cannot alter mastery');for(const id of ['graph-master','equation-detective','problem-solver','arabic-listener','conversation-starter','fluent-speaker','grammar-detective','vocabulary-explorer'])assert.ok(museum.achievements.some(a=>a.id===id),'interactive achievement lives in the existing achievement museum: '+id);

// Approve metadata for the existing requested Crown only in this test database.
// This exercises the real server purchase/equip path without inventing a catalog
// entry or asserting that a downloadable production .riv file already exists.
const readyAnimation=initial.products.find(product=>product.assetId==='crown');assert.ok(readyAnimation);
await call('admin/asset',{id:'crown',status:'ready',localPath:'/premium/rive/ui-crown-fixture.riv',license:'CC0-1.0',licenseEvidence:'Controlled in-memory UI test fixture',animation:'UI fixture',stateMachine:null,artboard:'UI fixture',reason:'UI ready asset fixture'});
await call('admin/product',{...readyAnimation,available:true,reason:'UI ready product fixture'});
await route('premium-admin');await click('Yangilash');await click('Animatsiyalar',d.querySelector('.pe-admin-nav'));await waitFor(()=>[...d.querySelectorAll('.pe-admin-record')].some(record=>record.textContent.includes('/premium/rive/ui-crown-fixture.riv')),'approved fixture refresh');
await openProduct(readyAnimation.name);await click('Xaridni tasdiqlash',modal());await waitFor(()=>!modal()&&d.querySelector('.pe-name-animation'),'Rive purchase opens the equipped profile');
assert.equal(w.location.hash,'#profile');assert.equal((await call()).customization.badge,readyAnimation.id,'Stars purchase equips the Rive badge atomically');
assert.equal(d.querySelector('.pe-name-line .pe-name-animation').dataset.productId,readyAnimation.id,'the animated decoration is placed beside the name');assert.equal(d.querySelector('.pe-name-animation .premium-rive').dataset.assetId,readyAnimation.assetId,'profile uses the original Rive renderer');
assert.equal(d.querySelector('.pe-featured-badge'),null,'the Rive badge occupies the name line');assert.ok(calls.some(call=>call.path.endsWith('/purchase')&&call.body.productId===readyAnimation.id&&call.body.equip===true),'Rive purchase requests atomic equip');
await click('Profilni bezash');await waitFor(()=>modal(),'Rive customization preview');assert.equal(modal().querySelector('.pe-name-animation').dataset.productId,readyAnimation.id);await click('Oddiy ko‘rinish',modal());await click('Ko‘rinishni saqlash',modal());await waitFor(()=>!modal()&&!d.querySelector('.pe-name-animation'),'Rive badge can be removed');
await click('Profilni bezash');await waitFor(()=>modal(),'Rive restore');await click('Oldingi ko‘rinish',modal());await waitFor(()=>!modal()&&d.querySelector('.pe-name-animation'),'Rive badge restores persistently');

premium=makePremiumApi(db,{adminIds:[owner],starsCreditPublicIds:[initial.profile.publicId]});await route('premium-admin');await click('Yangilash');await route('wallet');await waitFor(()=>d.querySelector('.pe-self-credit'),'authorized account gets Stars self-credit form');
const creditForm=d.querySelector('.pe-self-credit-form'),creditInput=creditForm.querySelector('input');await input(creditInput,'0');assert.equal(button('Stars qo‘shish',creditForm).disabled,true,'zero credit disabled');await input(creditInput,'9007199254740992');assert.equal(button('Stars qo‘shish',creditForm).disabled,true,'unsafe integer disabled');
const balanceBefore=(await call()).wallet.balance;await input(creditInput,'1000000');await click('Stars qo‘shish',creditForm);await waitFor(()=>Number(d.querySelector('.pe-wallet-card>strong').textContent.replace(/\D/g,''))===balanceBefore+1000000,'server-confirmed self credit updates the visible wallet');
assert.equal((await call()).wallet.balance,balanceBefore+1000000);assert.ok(calls.some(call=>call.path.endsWith('/wallet/credit')&&call.body.amount===1000000&&!('targetPublicId' in call.body)),'credit targets only the current account');
const paidStars=(await call()).orders.find(order=>order.kind==='stars'&&order.status==='verified');assert.ok(paidStars,'verified Stars payment for debt regression');
await call('admin/wallet/adjust',{targetPublicId:initial.profile.publicId,amount:-(await call()).wallet.balance,reason:'Spend available balance before refund UI regression',idempotencyKey:'ui-debt-spend'});await call('admin/payment/refund',{paymentId:paidStars.id,reason:'Refund creates debt for authorized self-credit UI regression',idempotencyKey:'ui-debt-refund'});
assert.equal((await call()).wallet.frozen,true);await route('premium-admin');await click('Yangilash');await route('wallet');await waitFor(()=>d.querySelector('.pe-note.error')?.textContent.includes('vaqtincha cheklangan'),'frozen wallet warning appears');
const frozenCreditForm=d.querySelector('.pe-self-credit-form');await input(frozenCreditForm.querySelector('input'),'150');assert.equal(button('Stars qo‘shish',frozenCreditForm).disabled,false,'authorized frozen wallet can still add Stars to repay debt');await click('Stars qo‘shish',frozenCreditForm);await waitFor(()=>Number(d.querySelector('.pe-wallet-card>strong').textContent.replace(/\D/g,''))===50,'credit pays 100 Stars debt and leaves 50 Stars');
const recoveredWallet=(await call()).wallet;assert.equal(recoveredWallet.debt,0);assert.equal(recoveredWallet.frozen,false);assert.equal(recoveredWallet.balance,50);assert.equal(d.querySelector('.pe-note.error'),null,'wallet restriction clears after debt repayment');
assert.ok(calls.filter(item=>['purchase','checkout','admin/grant','wallet/credit'].some(path=>item.path.endsWith('/'+path))).every(item=>typeof item.body.idempotencyKey==='string'),'mutations carry idempotency keys');assert.deepEqual(errors,[]);dom.window.close();
console.log('PASS Premium UI: exactly six requested animation products, actual-server purchase/equip/restore with isolated approved fixture, Rive badge beside profile name, authorized Stars self credit, Stars and subscription pending/verified flows, room persistence, privacy and accessible dialogs');

// An unavailable Premium API must not remove boutique navigation or fabricate a wallet.
const offlineDom=new JSDOM('<div id="root"></div>',{url:'https://panda.test/#shop',runScripts:'outside-only',pretendToBeVisual:true}),ow=offlineDom.window,od=ow.document;
ow.localStorage.setItem('pandaprep-key',owner);ow.scrollTo=()=>{};ow.HTMLCanvasElement.prototype.getContext=()=>null;ow.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});ow.Audio=w.Audio;
ow.fetch=(path,options={})=>String(path).startsWith('/api/experience')?Promise.resolve(Response.json({error:'Premium server unavailable'},{status:503})):core(new Request(new URL(path,ow.location.href),options));
ow.eval(bundle.outputFiles[0].text);
for(let i=0;i<100&&!od.querySelector('.pe-reference-grid');i++)await tick();
assert.ok(od.querySelector('.pe-tabs a[href="#shop"]'),'boutique tab survives API failure');
assert.ok(od.querySelector('.header-boutique-link[href="#shop"]'),'persistent topbar boutique link');
assert.ok(od.querySelector('.mobile-bottom-nav a[href="#shop"]'),'boutique discoverable in mobile navigation');
assert.equal(od.querySelectorAll('.pe-reference-grid .pe-product').length,requestedAssetIds.length,'only the six requested source cards remain visible');
assert.deepEqual([...od.querySelectorAll('.pe-reference-grid .pe-product')].map(card=>card.dataset.assetId),requestedAssetIds);
assert.equal(od.querySelector('.pe-balance'),null,'offline source gallery never fabricates a balance');
assert.equal([...od.querySelectorAll('.pe-reference-grid button')].some(button=>/Xarid|Profilga|Stars/.test(button.textContent)),false,'no checkout/equip without authoritative state');
const shippedReadyAssets=initial.assets.filter(asset=>asset.status==='ready');
assert.equal(!!od.querySelector('.pe-reference-grid .premium-rive'),shippedReadyAssets.length>0,'offline previews render only when an original file is actually shipped');
assert.deepEqual([...od.querySelectorAll('.pe-reference-grid a')].map(link=>link.href),initial.assets.map(asset=>asset.sourceUrl),'only supplied original source links');
ow.location.hash='home';for(let i=0;i<100&&!od.querySelector('.boutique-entry');i++)await tick();assert.ok(od.querySelector('.boutique-entry a[href="#shop"]'),'home highlights boutique discovery');
offlineDom.window.close();console.log('PASS Boutique visibility: permanent desktop/mobile navigation and exact source cards on API failure, no fake balance or purchasable substitute');

// Exercise the release flags without a test override. Render PremiumExperience
// directly as well as through App so a future routing refactor cannot reopen a
// disabled commerce page or its offline source gallery.
const publicBundle=await build({...bundleOptions,stdin:{contents:`import {createElement} from 'react'; import {createRoot} from 'react-dom/client'; import PremiumExperience from './src/PremiumExperience'; import {Provider} from './src/store'; import {PreferencesProvider} from './src/preferences'; const root=createRoot(document.getElementById('root')); globalThis.renderPremiumRoute=route=>root.render(createElement(PreferencesProvider,null,createElement(Provider,null,createElement(PremiumExperience,{route})))); globalThis.renderPremiumRoute('shop');`,resolveDir:process.cwd(),loader:'tsx'}});
const publicDom=new JSDOM('<div id="root"></div>',{url:'https://panda.test/#profile',runScripts:'outside-only',pretendToBeVisual:true}),pw=publicDom.window,pd=pw.document;
const publicCalls=[],publicErrors=[];let publicExperienceReads=0;
pw.localStorage.setItem('pandaprep-key',owner);pw.scrollTo=()=>{};pw.HTMLCanvasElement.prototype.getContext=()=>null;
pw.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});pw.Audio=w.Audio;
pw.fetch=(path,options={})=>{const request=new Request(new URL(path,pw.location.href),options);if(String(path).startsWith('/api/experience')){publicExperienceReads++;if(options.body)publicCalls.push({path:String(path),body:JSON.parse(options.body)});return premium.handle(request,context)}return core(request)};
pw.addEventListener('error',event=>publicErrors.push(event.message));pw.eval(publicBundle.outputFiles[0].text);
async function publicRoute(page){pw.renderPremiumRoute(page);await waitFor(()=>pd.querySelector(`[data-premium-page="${page}"]`),'release route '+page);await tick()}
function assertNoCommerceLinks(){assert.equal(pd.querySelector('a[href="#shop"],a[href="#premium"]'),null,'disabled commerce links absent')}
await waitFor(()=>pd.querySelector('[data-feature-unavailable]'),'direct shop component blocked');
assertNoCommerceLinks();assert.equal(pd.querySelector('.pe-reference-grid,.pe-product-grid'),null,'disabled shop has no offline gallery');assert.equal(publicExperienceReads,0,'disabled direct shop does not load economy');
await publicRoute('premium');assert.ok(pd.querySelector('[data-feature-unavailable]'),'direct Premium component blocked');assert.equal(pd.querySelector('.pe-plan-grid,.pe-gift-card'),null);assert.equal(publicExperienceReads,0,'disabled direct Premium does not load economy');
await publicRoute('profile');await waitFor(()=>pd.querySelector('.pe-profile-hero'),'release profile remains available');assertNoCommerceLinks();assert.equal(pd.querySelector('.pe-member-mini'),null,'Premium upsell removed from profile');
assert.ok(pd.querySelector('.pe-name-animation'),'existing owned Rive decoration remains beside name');
pd.querySelector('.pe-collection-item').click();await waitFor(()=>pd.querySelector('.pe-dialog'),'owned cosmetic remains viewable');
const ownedDialog=pd.querySelector('.pe-dialog');assert.match(ownedDialog.textContent,/Sizning kolleksiyangizda/);assert.equal([...ownedDialog.querySelectorAll('button')].some(item=>/Xaridni tasdiqlash|Stars qo‘shish/.test(item.textContent)),false,'owned cosmetic preview exposes no purchase');
await click('Profilga taqish',ownedDialog);await waitFor(()=>!pd.querySelector('.pe-dialog'),'owned cosmetic can still be equipped');
await click('Profilni bezash',pd);await waitFor(()=>pd.querySelector('.pe-dialog'),'release customizer remains available');
await click('Ramka',pd.querySelector('.pe-dialog'));assertNoCommerceLinks();assert.ok(pd.querySelector('.pe-dialog a[href="#season"]'),'empty collection points to available learning rewards');await click('Yopish',pd.querySelector('.pe-dialog'));
await publicRoute('wallet');await waitFor(()=>pd.querySelector('.pe-wallet-card'),'wallet remains available');assertNoCommerceLinks();assert.equal(pd.querySelector('.pe-wallet-packages'),null,'Stars package sales hidden');assert.ok(pd.querySelector('.pe-self-credit'),'existing authorized balance controls preserved');assert.match(pd.querySelector('.pe-wallet-card>strong').textContent,/50/);
for(const page of ['panda-room','museum','season','supporters']){await publicRoute(page);assertNoCommerceLinks();assert.equal(pd.querySelector('[data-feature-unavailable]'),null,'existing page remains available: '+page)}
assert.ok([...pd.querySelectorAll('button')].some(item=>item.textContent.includes('Telegramda kelishish')),'existing voluntary support remains available');
assert.equal(publicCalls.some(item=>item.path.endsWith('/checkout')||item.path.endsWith('/purchase')||item.path.endsWith('/gifts/redeem')),false,'disabled commerce produces no purchase/enrollment request');
assert.deepEqual(publicErrors,[]);publicDom.window.close();console.log('PASS Hidden commerce release: direct shop/Premium unavailable without API calls; internal navigation, checkout packages and upsells hidden; wallet, owned Rive cosmetics, equip/customizer and learning pages preserved');
