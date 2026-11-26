import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {makePremiumApi} from '../server/premium.mjs';
import {PREMIUM_KEY,INITIAL_ASSETS,migratePremiumState} from '../server/premium-schema.mjs';
import {premiumDeploymentOptions} from '../server/premium-config.mjs';
import {makeBlobsDb} from '../server/netlify-db.mjs';
import {migratePremium} from '../server/migrations/001-premium-state.mjs';
import content from '../src/content.json' with {type:'json'};
globalThis.crypto??=webcrypto;
let checked=0,keyCounter=0;
const check=(value,message)=>{assert.ok(value,message);checked++;};
const equal=(actual,expected,message)=>{assert.equal(actual,expected,message);checked++;};
const hash=async id=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id))).toString('hex');
const owner='11111111-1111-4111-8111-111111111111',admin='22222222-2222-4222-8222-222222222222',other='33333333-3333-4333-8333-333333333333';
const context=(id,verified=true)=>({learnerId:id,account:verified?{name:'Test Account',email:id+'@example.test'}:null});
const key=()=>`operation_${++keyCounter}`;
function memoryDb(){const records=new Map();let queue=Promise.resolve();return {records,keys:async(prefix='')=>[...records.keys()].filter(k=>k.startsWith(prefix)),get:async k=>structuredClone(records.get(k)??null),change(k,fn,initial=null){const op=queue.then(async()=>{const next=await fn(structuredClone(records.get(k)??initial));if(next!=null)records.set(k,structuredClone(next));return structuredClone(next);});queue=op.catch(()=>{});return op;}};}
async function call(api,id,path='',body=undefined,options={}){const response=await api.handle(new Request((options.origin||'https://panda.test')+'/api/experience'+(path?'/'+path:''),{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...options.headers},...(body===undefined?{}:{body:JSON.stringify(body)})}),id===null?null:context(id,options.verified!==false));if(!response)return null;return {status:response.status,body:await response.json()};}
const db=memoryDb();let clock=Date.parse('2026-10-12T10:00:00Z');
for(const [id,name]of [[owner,'Scholar'],[admin,'Admin'],[other,'Other']])db.records.set('learner:'+id,{name,animal:'panda',xp:0,attempts:[],history:[],lessons:{},classCodes:[],ownedClasses:[]});
const api=makePremiumApi(db,{now:()=>clock,adminIds:[admin]});
let state=(await call(api,owner)).body;
equal(state.wallet.balance,0,'no hardcoded Stars');equal(state.subscription,null);equal(state.products.filter(p=>p.assetId&&p.available).length,INITIAL_ASSETS.filter(a=>a.status==='ready').length,'only verified Rive assets can be bought');equal(state.assets.length,INITIAL_ASSETS.length);check(state.telegramUrl.endsWith('muhammmadali_001'));check(/^[a-f0-9]{64}$/.test(state.profile.publicId));
equal((await call(api,null)).status,401);equal((await call(api,owner,'admin/grant',{targetPublicId:state.profile.publicId,kind:'stars',amount:100,reason:'forged role',idempotencyKey:key()})).status,403);
equal((await call(api,owner,'checkout',{kind:'stars',packageId:'stars-100',idempotencyKey:key()},{verified:false})).status,403);
equal((await call(api,owner,'purchase',{productId:'frame-orbit',idempotencyKey:key()})).status,409);
equal((await call(api,owner,'customize',{badge:'badge-starlight'})).status,403,'ownership authoritative');
equal((await call(api,owner,'purchase',{productId:'frame-orbit',idempotencyKey:key()},{headers:{Origin:'https://evil.test'}})).status,403,'same-origin enforcement');
equal((await call(api,owner,'purchase',{productId:'rive-crown',idempotencyKey:key()})).status,409,'unlicensed/unavailable asset not for sale');
const publicId=state.profile.publicId,grantKey=key(),grant={targetPublicId:publicId,kind:'stars',amount:100,reason:'Explicit test grant',idempotencyKey:grantKey};
equal((await call(api,admin,'admin/grant',grant)).status,200);equal((await call(api,admin,'admin/grant',grant)).status,200);equal((await call(api,owner)).body.wallet.balance,100,'idempotent audited credit');
equal((await call(api,admin,'admin/grant',{...grant,amount:101})).status,409,'idempotency collision rejected');
const purchaseKey=key(),purchase={productId:'frame-orbit',idempotencyKey:purchaseKey};
equal((await call(api,owner,'purchase',purchase)).status,200);equal((await call(api,owner,'purchase',purchase)).status,200);equal((await call(api,owner)).body.wallet.balance,70);
const race=await Promise.all([call(api,owner,'purchase',{productId:'frame-gold',idempotencyKey:key()}),call(api,owner,'purchase',{productId:'skin-celestial',idempotencyKey:key()})]);equal(race.filter(r=>r.status===200).length,1,'simultaneous spend cannot overdraw');equal((await call(api,owner)).body.wallet.balance,0);
equal((await call(api,owner,'customize',{frame:'frame-orbit'})).body.customization.frame,'frame-orbit');
equal((await call(api,owner,'customize',{frame:null})).body.customization.frame,null);equal((await call(api,owner,'customize/restore',{})).body.customization.frame,'frame-orbit');equal((await call(api,owner)).body.customization.frame,'frame-orbit','refresh persistence');
equal((await call(api,owner,'room',{decorations:['room-plant']})).status,403);
equal((await call(api,owner,'profile',{username:'scholar_panda'})).status,200);equal((await call(api,other,'profile',{username:'scholar_panda'})).status,409,'username uniqueness');

// Purchase intent is never payment verification.
let orderResponse=await call(api,owner,'checkout',{kind:'stars',packageId:'stars-100',stars:99999,amount:1,idempotencyKey:key()});equal(orderResponse.status,200);let order=orderResponse.body.orders[0];equal(order.stars,100);equal(order.amount,19000);equal(orderResponse.body.wallet.balance,0,'client success does not credit');
equal((await call(api,owner,'admin/payment/verify',{paymentId:order.id,externalReference:'receipt-A',reason:'forged',idempotencyKey:key()})).status,403);
let verifyKey=key(),verify={paymentId:order.id,externalReference:'receipt-A',reason:'Verified external receipt',idempotencyKey:verifyKey};equal((await call(api,admin,'admin/payment/verify',verify)).status,200);equal((await call(api,admin,'admin/payment/verify',verify)).status,200);equal((await call(api,owner)).body.wallet.balance,100);
const secondOrder=(await call(api,other,'checkout',{kind:'stars',packageId:'stars-100',idempotencyKey:key()})).body.orders[0];equal((await call(api,admin,'admin/payment/verify',{paymentId:secondOrder.id,externalReference:'receipt-A',reason:'Duplicate receipt',idempotencyKey:key()})).status,409,'receipt uniqueness across users');
equal((await call(api,owner,'purchase',{productId:'background-aurora',idempotencyKey:key()})).status,200);equal((await call(api,owner,'purchase',{productId:'room-plant',idempotencyKey:key()})).status,200);
equal((await call(api,owner,'room',{decorations:['room-plant']})).body.room.decorations[0],'room-plant');
equal((await call(api,admin,'admin/payment/refund',{paymentId:order.id,reason:'External payment reversed',idempotencyKey:key()})).status,200);
state=(await call(api,owner)).body;equal(state.wallet.balance,0,'refund preserves nonnegative balance');equal(state.wallet.debt,65);equal(state.wallet.frozen,true);equal((await call(api,owner,'purchase',{productId:'badge-starlight',idempotencyKey:key()})).status,409,'debt freezes spending');
equal((await call(api,admin,'admin/grant',{targetPublicId:publicId,kind:'stars',amount:70,reason:'Resolve prior debt',idempotencyKey:key()})).status,200);state=(await call(api,owner)).body;equal(state.wallet.balance,5);equal(state.wallet.debt,0);equal(state.wallet.frozen,false);
const persisted=db.records.get(PREMIUM_KEY);check(persisted.audit.some(x=>x.action==='payment.refunded'),'auditable refund');check(!JSON.stringify(state.wallet).includes(owner),'no private identity in wallet');

// Learning-only rewards, free mystery, real mastery and academic separation.
const learner=db.records.get('learner:'+owner),beforeXP=learner.xp;
learner.attempts=content.questions.slice(0,60).map(q=>({qid:q.id,chosen:q.correct,correct:true,at:new Date(clock).toISOString()}));
learner.attempts.push({qid:content.questions[61].id,chosen:(content.questions[61].correct+1)%4,correct:true,at:new Date(clock).toISOString()});
learner.history=[{id:'real-session',correct:60,total:61,at:new Date(clock).toISOString(),title:'Practice',earned:1200}];learner.lessons={m13:{awarded:true,masteredAt:clock,history:[{independent:true,at:new Date(clock).toISOString()}]}};
state=(await call(api,owner,'progress/claim',{})).body;equal(state.progress.correct,60,'answer is rechecked against bank');equal(state.profile.elite,true);equal(state.wallet.balance,120,'unique correct answers + mastery + achieved academic badges');
equal((await call(api,owner,'progress/claim',{})).body.wallet.balance,120,'repeated learning claim earns nothing twice');equal(db.records.get('learner:'+owner).xp,beforeXP,'economic operations cannot change XP');
equal((await call(api,owner,'rewards/claim',{tierId:'mystery'})).status,200);const itemCount=(await call(api,owner)).body.inventory.length;equal((await call(api,owner,'rewards/claim',{tierId:'mystery'})).body.inventory.length,itemCount,'free mystery only once');
equal((await call(api,owner,'rewards/claim',{tierId:'observatory'})).status,403);
equal((await call(api,owner,'analytics')).status,403);
const premiumOrder=(await call(api,owner,'checkout',{kind:'subscription',planId:'pro-plus',period:'monthly',idempotencyKey:key()})).body.orders[0];equal((await call(api,owner)).body.subscription,null);
equal((await call(api,admin,'admin/payment/verify',{paymentId:premiumOrder.id,externalReference:'premium-A',reason:'Verified subscription receipt',idempotencyKey:key()})).status,200);
state=(await call(api,owner)).body;equal(state.subscription.planId,'pro-plus');check(state.analytics.lessonAnalysis.length===1);equal((await call(api,owner,'rewards/claim',{tierId:'observatory'})).status,200);equal((await call(api,owner,'customize',{background:'season-background'})).status,200);
equal((await call(api,owner,'subscription/cancel',{})).body.subscription.cancelAtPeriodEnd,true);clock+=31*86400000;state=(await call(api,owner)).body;equal(state.subscription,null,'expiry enforced on server');equal(state.customization.background,null,'premium cosmetic entitlement expires');equal((await call(api,owner,'analytics')).status,403);check(Object.values(db.records.get(PREMIUM_KEY).subscriptions).some(x=>x.status==='expired'));

// Voluntary contributions only, privacy off by default, refunds remove ranking.
const donation=(await call(api,other,'checkout',{kind:'donation',amount:25000,idempotencyKey:key()})).body.orders[0];equal((await call(api,admin,'admin/payment/verify',{paymentId:donation.id,externalReference:'donation-A',reason:'Verified voluntary donation',idempotencyKey:key()})).status,200);equal((await call(api,owner)).body.supporters.allTime.length,0,'private by default');
equal((await call(api,other,'supporters/privacy',{optIn:true,birthYear:2012})).status,403,'minor cannot publish spending');equal((await call(api,other,'supporters/privacy',{optIn:true,anonymous:true,birthYear:2000})).status,200);let supporters=(await call(api,owner)).body.supporters;equal(supporters.allTime.length,1);equal(supporters.allTime[0].name,'Anonymous Panda');equal(supporters.allTime[0].amount,undefined);equal(supporters.allTime[0].publicId,null);
equal((await call(api,admin,'admin/payment/refund',{paymentId:donation.id,reason:'Voluntary donation refunded',idempotencyKey:key()})).status,200);equal((await call(api,owner)).body.supporters.allTime.length,0);

// Confirmed fixed-duration gifts, eligible redemption, single-use and reversal.
const giftOrder=(await call(api,owner,'checkout',{kind:'gift',planId:'pro',period:'monthly',idempotencyKey:key()})).body.orders[0];equal((await call(api,owner)).body.gifts.sent.length,0,'unpaid intent creates no gift');equal((await call(api,admin,'admin/payment/verify',{paymentId:giftOrder.id,externalReference:'gift-A',reason:'Gift payment verified',idempotencyKey:key()})).status,200);
const gift=(await call(api,owner)).body.gifts.sent[0];check(/^[a-f0-9]{40}$/.test(gift.code));equal((await call(api,owner,'gifts/redeem',{code:gift.code,idempotencyKey:key()})).status,403);equal((await call(api,other,'gifts/redeem',{code:gift.code,idempotencyKey:key()},{verified:false})).status,403);
const redeem={code:gift.code,idempotencyKey:key()};equal((await call(api,other,'gifts/redeem',redeem)).status,200);equal((await call(api,other,'gifts/redeem',redeem)).status,200);equal((await call(api,admin,'gifts/redeem',{code:gift.code,idempotencyKey:key()})).status,409);equal((await call(api,other)).body.subscription.planId,'pro');equal((await call(api,admin,'admin/payment/refund',{paymentId:giftOrder.id,reason:'Gift payment reversal',idempotencyKey:key()})).status,200);equal((await call(api,other)).body.subscription,null);
equal((await call(api,admin,'admin/asset',{id:'crown',status:'ready',localPath:'https://invented.example/a.riv',license:'unknown',animation:'Animation'})).status,400,'asset URL cannot be invented');
equal((await call(api,admin,'admin/asset',{id:'crown',status:'ready',localPath:'/premium/rive/crown.riv',license:'noncommercial',licenseEvidence:'Restricted license',animation:'Animation'})).status,400,'noncommercial animation cannot become purchasable');
equal((await call(api,admin,'admin/product',{id:'rive-crown',available:true})).status,409);
const adminSnapshot=(await call(api,admin)).body;check(adminSnapshot.admin.directory.every(p=>p.publicId&&!('learnerId'in p)));check(adminSnapshot.admin.audit.length>0);equal((await call(api,owner,'admin')).status,403);

// Provider signature/amount verification and webhook replay.
const providerDb=memoryDb();providerDb.records.set('learner:'+owner,{name:'Provider',attempts:[],history:[]});
const providerApi=makePremiumApi(providerDb,{now:()=>clock,paymentProvider:{id:'test',async verifyWebhook(request){const b=await request.json();return request.headers.get('X-Signature')==='trusted'?{...b,verified:true}:null;}}});
const providerOrder=(await call(providerApi,owner,'checkout',{kind:'stars',packageId:'stars-100',idempotencyKey:key()})).body.orders[0];
const event={id:'provider-event-1',paymentId:providerOrder.id,externalReference:'provider-ref-1',amount:19000,currency:'UZS',type:'verified'};
equal((await call(providerApi,null,'webhook',event)).status,403);equal((await call(providerApi,null,'webhook',{...event,amount:1},{headers:{'X-Signature':'trusted'}})).status,409);equal((await call(providerApi,null,'webhook',event,{headers:{'X-Signature':'trusted'}})).status,200);equal((await call(providerApi,null,'webhook',event,{headers:{'X-Signature':'trusted'}})).status,200);equal((await call(providerApi,owner)).body.wallet.balance,100);
equal((await call(api,null,'webhook',event)).status,503,'no configured provider means no credit');

// Actual optimistic compare-and-swap retries, independent API instances.
const records=new Map(),etags=new Map();let retries=0,raceGate=false,arrivals=0,releaseGate;const gate=new Promise(resolve=>releaseGate=resolve);
const store={async get(k){return structuredClone(records.get(k)??null);},async getWithMetadata(k){const data=records.get(k);return data?{data:structuredClone(data),etag:String(etags.get(k))}:null;},async setJSON(k,value,options){if(raceGate&&value.ledger?.some(l=>l.type==='spend')){arrivals++;if(arrivals===2){raceGate=false;releaseGate();}await gate;}await new Promise(resolve=>setImmediate(resolve));if((options.onlyIfNew&&records.has(k))||(options.onlyIfMatch&&options.onlyIfMatch!==String(etags.get(k)))){retries++;return {modified:false};}records.set(k,structuredClone(value));etags.set(k,(etags.get(k)||0)+1);return {modified:true};},async *list({prefix}){yield {blobs:[...records.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))};}};
const casDb=makeBlobsDb(store);records.set('learner:'+owner,{name:'Concurrent',attempts:[],history:[]});const casPublic=await hash(owner),casA=makePremiumApi(casDb,{now:()=>clock,adminPublicIds:[casPublic]}),casB=makePremiumApi(casDb,{now:()=>clock,adminPublicIds:[casPublic]});
equal((await call(casA,owner,'admin/grant',{targetPublicId:casPublic,kind:'stars',amount:70,reason:'CAS seed',idempotencyKey:key()},{verified:false})).status,200);
raceGate=true;const casRace=await Promise.all([call(casA,owner,'purchase',{productId:'frame-gold',idempotencyKey:key()}),call(casB,owner,'purchase',{productId:'skin-celestial',idempotencyKey:key()})]);equal(casRace.filter(x=>x.status===200).length,1);check(retries>0,'datastore callback genuinely retried');check((await call(casA,owner)).body.wallet.balance>=0);const initialVersion=(await migratePremium(casDb)).version;equal((await migratePremium(casDb)).version,initialVersion,'migration idempotent');

// Explicit one-time user nomination permanently binds public identity, never rank.
const nominationDb=memoryDb(),nomPublic=await hash(owner),replacementPublic=await hash(other);nominationDb.records.set('learner:'+owner,{name:'Wolf',animal:'wolf',attempts:[],history:[]});nominationDb.records.set('learner:'+other,{name:'Replacement',animal:'wolf',attempts:[],history:[]});
const entries=Object.fromEntries(Array.from({length:34},(_,i)=>{const id=i===33?nomPublic:String(i).padStart(64,'0');return [id,{id,name:'Rank '+(i+1),animal:i===33?'wolf':'panda',xp:1000-i,correct:0}];}));nominationDb.records.set('leaderboard:global',entries);
const nomination=makePremiumApi(nominationDb,{now:()=>clock,adminNomination:{rank:34,animal:'wolf',origin:'https://aliuzb.netlify.app',requestedAt:'2026-10-12T10:42Z'}});
equal((await call(nomination,owner,'',undefined,{verified:false,origin:'https://elsewhere.test'})).body.isAdmin,false,'no nomination on wrong origin');equal((await call(nomination,owner,'',undefined,{verified:false,origin:'https://aliuzb.netlify.app'})).body.isAdmin,true);
delete entries[nomPublic];entries[replacementPublic]={id:replacementPublic,name:'New rank 34',animal:'wolf',xp:967,correct:0};nominationDb.records.set('leaderboard:global',entries);
equal((await call(nomination,owner,'',undefined,{verified:false,origin:'https://aliuzb.netlify.app'})).body.isAdmin,true,'admin remains bound after rank/avatar changes');equal((await call(nomination,other,'',undefined,{verified:false,origin:'https://aliuzb.netlify.app'})).body.isAdmin,false,'new rank owner never inherits privilege');
const mismatchDb=memoryDb();mismatchDb.records.set('learner:'+owner,{name:'Mismatch',attempts:[],history:[]});const mismatch=makePremiumApi(mismatchDb,{now:()=>clock,adminNomination:{rank:34,animal:'wolf',origin:'https://aliuzb.netlify.app',requestedAt:'2026-10-12T10:42Z'}});equal((await call(mismatch,owner,'',undefined,{verified:false,origin:'https://aliuzb.netlify.app'})).body.isAdmin,false);mismatchDb.records.set('leaderboard:global',entries);equal((await call(mismatch,other,'',undefined,{verified:false,origin:'https://aliuzb.netlify.app'})).body.isAdmin,false,'mismatch frozen pending, no later auto-promotion');equal(mismatchDb.records.get(PREMIUM_KEY).adminNomination.status,'pending');

// Rank 44 receives only its own Stars credit capability, permanently bound once.
const starsDb=memoryDb(),starsPublic=await hash(owner),starsOtherPublic=await hash(other),starsNomination=premiumDeploymentOptions().starsCreditNomination,starsOrigin={verified:false,origin:starsNomination.origin};
for(const [id,name]of [[owner,'Stars owner'],[other,'Next rank 44']])starsDb.records.set('learner:'+id,{name,animal:'panda',xp:7,attempts:[],history:[]});
const starsEntries=Object.fromEntries(Array.from({length:45},(_,i)=>{const id=i===43?starsPublic:String(i+100).padStart(64,'0');return [id,{id,name:i===43?'Stars owner':'Rank '+(i+1),animal:'panda',xp:1000-i,correct:0}];}));
// This earlier removed row must not shift the owner-requested visible rank.
const excludedId='f'.repeat(64);starsEntries[excludedId]={id:excludedId,name:'Removed',xp:9000,correct:0};starsDb.records.set('leaderboard:global',starsEntries);starsDb.records.set('leaderboard:exclusions',{removed:excludedId});
const starsApi=makePremiumApi(starsDb,{now:()=>clock,starsCreditNomination:starsNomination});
equal((await call(starsApi,owner)).body.wallet.canSelfCredit,false,'no binding on another origin');
let starsState=(await call(starsApi,owner,'',undefined,starsOrigin)).body;
equal(starsState.wallet.canSelfCredit,true,'visible rank 44 bound to stable public identity');equal(starsState.isAdmin,false,'Stars owner does not become an administrator');equal(starsState.wallet.maxBalance,Number.MAX_SAFE_INTEGER);
const selfKey=key(),selfCredit={amount:2_000_000_000,idempotencyKey:selfKey};
equal((await call(starsApi,owner,'wallet/credit',selfCredit,starsOrigin)).status,200);equal((await call(starsApi,owner,'wallet/credit',selfCredit,starsOrigin)).body.wallet.balance,2_000_000_000,'unrestricted Stars amount and idempotent retry');
equal((await call(starsApi,owner,'wallet/credit',{...selfCredit,amount:3},starsOrigin)).status,409,'self-credit idempotency collision');
equal((await call(starsApi,owner,'admin/grant',{targetPublicId:starsOtherPublic,kind:'stars',amount:10,reason:'Attempt privilege escalation',idempotencyKey:key()},starsOrigin)).status,403);
equal((await call(starsApi,owner,'wallet/credit',{amount:10,targetPublicId:starsOtherPublic,idempotencyKey:key()},starsOrigin)).status,403,'cannot mint into another wallet');
equal((await call(starsApi,other,'wallet/credit',{amount:10,idempotencyKey:key()},starsOrigin)).status,403,'another learner cannot mint');
equal((await call(starsApi,owner,'wallet/credit',{amount:10,idempotencyKey:key()},{...starsOrigin,headers:{Origin:'https://evil.test'}})).status,403,'self-credit protected against cross-origin requests');
for(const amount of [0,-1,1.5,'10',Number.MAX_SAFE_INTEGER+1])equal((await call(starsApi,owner,'wallet/credit',{amount,idempotencyKey:key()},starsOrigin)).status,400,'self-credit requires positive safe integer');
const duplicate={amount:77,idempotencyKey:key()},starsRace=await Promise.all([call(starsApi,owner,'wallet/credit',duplicate,starsOrigin),call(starsApi,owner,'wallet/credit',duplicate,starsOrigin)]);
equal(starsRace.filter(x=>x.status===200).length,2);equal((await call(starsApi,owner,'',undefined,starsOrigin)).body.wallet.balance,2_000_000_077,'concurrent duplicate credit applied once');
const starsPersisted=starsDb.records.get(PREMIUM_KEY);check(starsPersisted.audit.some(a=>a.action==='wallet.self-credit'),'self-credit audited');equal(starsPersisted.ledger.filter(l=>l.reference==='self-credit:'+starsPublic).length,2);equal(starsDb.records.get('learner:'+owner).xp,7,'Stars credit cannot increase academic rank');
delete starsEntries[starsPublic];starsEntries[starsOtherPublic]={id:starsOtherPublic,name:'Next rank 44',animal:'panda',xp:957,correct:0};starsDb.records.set('leaderboard:global',starsEntries);
equal((await call(starsApi,owner,'',undefined,starsOrigin)).body.wallet.canSelfCredit,true,'Stars permission remains after ranking changes');equal((await call(starsApi,other,'',undefined,starsOrigin)).body.wallet.canSelfCredit,false,'replacement at rank 44 never inherits Stars capability');
const pendingStarsDb=memoryDb();pendingStarsDb.records.set('learner:'+owner,{name:'No ranking',attempts:[],history:[]});const pendingStarsApi=makePremiumApi(pendingStarsDb,{now:()=>clock,starsCreditNomination:starsNomination});
equal((await call(pendingStarsApi,owner,'',undefined,starsOrigin)).body.wallet.canSelfCredit,false);pendingStarsDb.records.set('leaderboard:global',starsEntries);equal((await call(pendingStarsApi,other,'',undefined,starsOrigin)).body.wallet.canSelfCredit,false,'missing snapshot freezes nomination instead of promoting a future rank owner');
equal(pendingStarsDb.records.get(PREMIUM_KEY).starsCreditNominations[starsNomination.key].status,'pending');
const configuredStarsApi=makePremiumApi(pendingStarsDb,{now:()=>clock,starsCreditPublicIds:[starsPublic]});equal((await call(configuredStarsApi,owner)).body.wallet.canSelfCredit,true,'explicit stable ID can resolve unavailable nomination');
const overflowDb=memoryDb();overflowDb.records.set('learner:'+owner,{name:'Overflow',attempts:[],history:[]});const overflowApi=makePremiumApi(overflowDb,{now:()=>clock,starsCreditPublicIds:[starsPublic]});
equal((await call(overflowApi,owner,'wallet/credit',{amount:Number.MAX_SAFE_INTEGER,idempotencyKey:key()})).status,200);equal((await call(overflowApi,owner,'wallet/credit',{amount:1,idempotencyKey:key()})).status,409,'numeric overflow cannot corrupt a balance');equal((await call(overflowApi,owner)).body.wallet.balance,Number.MAX_SAFE_INTEGER);
const edgeQuestion=content.questions[0];overflowDb.records.get('learner:'+owner).attempts=[{qid:edgeQuestion.id,correct:true,chosen:edgeQuestion.correct,at:new Date(clock).toISOString()}];
const fullWalletLearning=await call(overflowApi,owner);equal(fullWalletLearning.status,200,'new learning reward cannot lock a full wallet out of profile access');equal(fullWalletLearning.body.wallet.balance,Number.MAX_SAFE_INTEGER);equal(fullWalletLearning.body.progress.correct,1);
const cappedCredit=overflowDb.records.get(PREMIUM_KEY).ledger.find(l=>l.reference==='learning:questions');equal(cappedCredit.amount,0);equal(cappedCredit.overflowAmount,1,'uncredited learning overflow recorded');
const fullWalletPurchase=await call(overflowApi,owner,'purchase',{productId:'frame-orbit',idempotencyKey:key()});equal(fullWalletPurchase.status,200,'a full wallet can spend after learning reconciliation');equal(fullWalletPurchase.body.wallet.balance,Number.MAX_SAFE_INTEGER-30);

// Retire the unrequested substituted Panda without losing financial history.
const retiredState=migratePremiumState(null,clock),retiredProduct='rive-panda-emotion';
retiredState.sequence=4;
retiredState.assets['panda-emotion']={id:'panda-emotion',name:'Panda Emotion Animation',status:'ready',localPath:'/premium/rive/panda-emotion.riv'};
retiredState.products[retiredProduct]={id:retiredProduct,name:'Panda Emotion Animation',description:'Old substituted asset',price:999,category:'animations',slot:'badge',available:true,visible:true,assetId:'panda-emotion'};
const customProduct={id:'custom-panda-label',name:'Custom Panda label',description:'Keep administrator work',category:'badges',slot:'badge',price:9,available:true,visible:true};
const retiredAlias={...customProduct,id:'custom-retired-alias',assetId:'panda-emotion'};
retiredState.products[customProduct.id]=structuredClone(customProduct);retiredState.products[retiredAlias.id]=structuredClone(retiredAlias);
retiredState.wallets[owner]={balance:63,earned:0,spent:137,debt:0,frozen:false};retiredState.wallets[other]={balance:0,earned:0,spent:40,debt:75,frozen:true};retiredState.wallets[admin]={balance:Number.MAX_SAFE_INTEGER,earned:0,spent:32,debt:0,frozen:false};
retiredState.inventory[owner]={[retiredProduct]:{productId:retiredProduct,source:'stars-purchase',acquiredAt:clock-1000},'frame-orbit':{productId:'frame-orbit',source:'test',acquiredAt:clock},[customProduct.id]:{productId:customProduct.id,source:'test',acquiredAt:clock},[retiredAlias.id]:{productId:retiredAlias.id,source:'test',acquiredAt:clock}};
retiredState.customizations[owner]={frame:'frame-orbit',badge:retiredProduct,nameDecoration:null,gifts:[]};retiredState.previousCustomizations[owner]={frame:'frame-orbit',badge:retiredProduct,gifts:[]};
retiredState.customizations[other]={badge:retiredAlias.id,gifts:[]};retiredState.customizations[admin]={badge:customProduct.id,gifts:[]};
const unrelatedCustomization=structuredClone(retiredState.customizations[admin]),storedOwnership=structuredClone(retiredState.inventory[owner]);
const originalPurchases=[{id:'ledger_1',learnerId:owner,type:'spend',amount:-137,balanceAfter:63,at:clock-1000,reference:retiredProduct},{id:'ledger_2',learnerId:other,type:'spend',amount:-40,balanceAfter:0,at:clock-1000,reference:retiredProduct},{id:'ledger_3',learnerId:admin,type:'spend',amount:-32,balanceAfter:0,at:clock-1000,reference:retiredProduct}];
retiredState.ledger=structuredClone(originalPurchases);
const retired=migratePremiumState(retiredState,clock);
equal(retired.assets['panda-emotion'],undefined,'unrequested asset removed from persisted registry');equal(retired.products[retiredProduct],undefined,'unrequested product removed from persisted catalog');
equal(retired.customizations[owner].badge,null);equal(retired.previousCustomizations[owner].badge,null,'restoring customization cannot revive a removed asset');equal(retired.customizations[owner].frame,'frame-orbit');equal(retired.customizations[other].badge,null,'aliases of a removed asset cannot stay equipped');
assert.deepEqual(retired.inventory[owner],storedOwnership,'historical ownership is retained');assert.deepEqual(retired.ledger.slice(0,3),originalPurchases,'original debits are unchanged');assert.deepEqual(retired.products[customProduct.id],customProduct,'other custom products are preserved');assert.deepEqual(retired.products[retiredAlias.id],retiredAlias,'alias definition retained without a playable retired asset');assert.deepEqual(retired.customizations[admin],unrelatedCustomization,'unrelated profile equipment is preserved');
equal(retired.wallets[owner].balance,200,'refund uses the actual 137 Stars debit, not today’s price');equal(retired.wallets[owner].spent,137,'spending history retained');equal(retired.wallets[other].debt,35,'refund first resolves payment reversal debt');equal(retired.wallets[other].balance,0);equal(retired.wallets[other].frozen,true);
equal(retired.wallets[admin].balance,Number.MAX_SAFE_INTEGER,'retirement cannot overflow a full Stars wallet');equal(retired.ledger.find(l=>l.reversalOf==='ledger_3').overflowAmount,32,'overflow accounted for without blocking profile access');
equal(retired.ledger.filter(l=>l.reference==='retired-product:'+retiredProduct).length,3);equal(retired.audit.filter(a=>a.action==='catalog.retire').length,1);
const afterRetirement=structuredClone(retired);assert.deepEqual(migratePremiumState(retired,clock+1),afterRetirement,'migration retry never refunds twice or rewrites unrelated data');
const retiredDb=memoryDb();for(const id of [owner,admin])retiredDb.records.set('learner:'+id,{name:'Retirement test',attempts:[],history:[]});retiredDb.records.set(PREMIUM_KEY,retired);const retiredApi=makePremiumApi(retiredDb,{now:()=>clock,adminIds:[admin]});
const retirementSnapshot=await call(retiredApi,owner);equal(retirementSnapshot.status,200);check(!retirementSnapshot.body.products.some(p=>p.id===retiredProduct||p.assetId==='panda-emotion'),'removed Rive and aliases absent from shop');check(!retirementSnapshot.body.inventory.some(p=>p.productId===retiredProduct||p.productId===retiredAlias.id),'retired ownership hidden from active collection');check(retirementSnapshot.body.products.some(p=>p.id===customProduct.id),'unrelated custom Panda remains available');
equal((await call(retiredApi,owner,'purchase',{productId:retiredProduct,idempotencyKey:key()})).status,409);equal((await call(retiredApi,owner,'purchase',{productId:retiredAlias.id,idempotencyKey:key()})).status,409);equal((await call(retiredApi,owner,'customize',{badge:retiredProduct})).status,403);equal((await call(retiredApi,owner,'customize',{badge:retiredAlias.id})).status,403);
equal((await call(retiredApi,owner,'customize/restore',{})).body.customization.badge,null);
equal((await call(retiredApi,admin,'admin/product',{...customProduct,id:retiredProduct})).status,409,'a retired built-in cannot be recreated through catalog administration');equal((await call(retiredApi,admin,'admin/asset',{id:'panda-emotion',status:'ready'})).status,404);
equal((await call(retiredApi,owner)).body.wallet.balance,200,'reads and rejected requests never duplicate the refund');assert.deepEqual(retiredDb.records.get(PREMIUM_KEY).inventory[owner],storedOwnership,'API preserves historical ownership');

// Ready bundled Rive assets migrate into existing states and equip atomically.
const readyRive=INITIAL_ASSETS.find(a=>a.status==='ready');
if(readyRive){
 const migrated=migratePremiumState(null,clock),readyProductId='rive-'+readyRive.id;
 migrated.assets[readyRive.id]={...migrated.assets[readyRive.id],status:'pending',localPath:null};migrated.products[readyProductId].available=false;migrated.products[readyProductId].price=137;
 migrated.wallets[owner]={balance:200,earned:0,spent:0,debt:0,frozen:false};migrated.inventory[owner]={'frame-orbit':{productId:'frame-orbit',source:'test',acquiredAt:clock}};
 const updated=migratePremiumState(migrated,clock);equal(updated.assets[readyRive.id].status,'ready');equal(updated.products[readyProductId].available,true);equal(updated.products[readyProductId].price,137,'existing custom price preserved');equal(updated.wallets[owner].balance,200,'migration preserves balances');check(updated.inventory[owner]['frame-orbit']);
 const adminHeld=structuredClone(updated);adminHeld.assets[readyRive.id].status='pending';adminHeld.assets[readyRive.id].localPath=null;adminHeld.products[readyProductId].available=false;adminHeld.audit.push({action:'asset.update',target:readyRive.id});
 equal(migratePremiumState(adminHeld,clock).assets[readyRive.id].status,'pending','explicit admin asset decision preserved');equal(adminHeld.products[readyProductId].available,false);
 const removed=structuredClone(updated);delete removed.assets[readyRive.id];delete removed.products[readyProductId];equal(migratePremiumState(removed,clock).products[readyProductId].available,true,'new ready product added to old wallets');
 const riveDb=memoryDb();riveDb.records.set('learner:'+owner,{name:'Animated learner',attempts:[],history:[]});riveDb.records.set(PREMIUM_KEY,updated);const riveApi=makePremiumApi(riveDb,{now:()=>clock});
 const buyEquip={productId:readyProductId,equip:true,idempotencyKey:key()},bought=await call(riveApi,owner,'purchase',buyEquip);equal(bought.status,200);equal(bought.body.wallet.balance,63);equal(bought.body.customization.badge,readyProductId,'Rive purchase immediately appears in profile header');equal((await call(riveApi,owner,'purchase',buyEquip)).body.wallet.balance,63,'equip retry does not spend twice');equal((await call(riveApi,owner)).body.customization.badge,readyProductId,'profile animation persists across refresh');
 equal((await call(riveApi,owner,'customize/restore',{})).body.customization.badge,null,'previous customization can be restored');
 const failedEquip=await call(riveApi,owner,'purchase',{productId:'room-plant',equip:true,idempotencyKey:key()});equal(failedEquip.status,400);equal((await call(riveApi,owner)).body.wallet.balance,63,'invalid equip rolls back debit');check(!(await call(riveApi,owner)).body.inventory.some(x=>x.productId==='room-plant'),'invalid equip rolls back inventory');
}

// Invalid codes are throttled too; rejected transactions cannot reset the limiter.
const rateDb=memoryDb();rateDb.records.set('learner:'+owner,{name:'Rate',attempts:[],history:[]});const rateApi=makePremiumApi(rateDb,{now:()=>clock});
for(let i=0;i<40;i++)equal((await call(rateApi,owner,'gifts/redeem',{code:'bad-code',idempotencyKey:key()})).status,409);
equal((await call(rateApi,owner,'gifts/redeem',{code:'bad-code',idempotencyKey:key()})).status,429,'failed gift guesses retain rate counts');check(rateDb.records.get(PREMIUM_KEY).audit.every(a=>!JSON.stringify(a).includes('bad-code')),'secrets excluded from declined-request audit');
console.log(`Premium economy: ${checked} assertions passed (including actual CAS retries).`);
