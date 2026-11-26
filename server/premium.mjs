import {PREMIUM_KEY,migratePremiumState,seasonFor,ACHIEVEMENT_DEFINITIONS,isRetiredRiveProduct} from './premium-schema.mjs';
import content from '../src/content.json' with {type:'json'};
import {visibleRankings} from './ranking-policy.mjs';
import {exercises as interactiveExercises} from './practice-catalog.mjs';

const DAY=86400000,MAX_STARS=Number.MAX_SAFE_INTEGER;
const questionMap=new Map(content.questions.map(q=>[q.id,q]));
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const json=value=>Response.json(value,{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const text=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):'';
const integer=(v,min=0,max=MAX_STARS)=>{if(!Number.isSafeInteger(v)||v<min||v>max)fail('Miqdor noto‘g‘ri.');return v;};
const required=(v,max=200)=>{const s=text(v,max);if(!s)fail('Majburiy maydonni to‘ldiring.');return s;};
const stable=value=>JSON.stringify(value,(_,v)=>plain(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),v=>v.toString(16).padStart(2,'0')).join('');
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(20)),v=>v.toString(16).padStart(2,'0')).join('');
const nextId=(s,prefix)=>`${prefix}_${++s.sequence}`;
const owns=(s,owner,id)=>!!s.inventory[owner]?.[id];
function publicUsername(s,publicId){const base='panda_'+publicId.slice(0,12);let candidate=base,suffix=0;while(Object.values(s.profiles).some(p=>p.username===candidate))candidate=base+'_'+(++suffix);return candidate;}
const wallet=(s,owner)=>s.wallets[owner]??={balance:0,earned:0,spent:0,debt:0,frozen:false};
const currentSubscription=(s,owner,at)=>Object.values(s.subscriptions).filter(x=>x.learnerId===owner&&x.status==='active'&&x.startAt<=at&&x.endAt>at).sort((a,b)=>b.endAt-a.endAt)[0]||null;
const entitlements=(s,owner,at)=>s.plans[currentSubscription(s,owner,at)?.planId]?.entitlements||[];
function ledger(s,owner,amount,type,description,at,reference,extra={}){const w=wallet(s,owner);s.ledger.push({id:nextId(s,'ledger'),learnerId:owner,type,amount,balanceAfter:w.balance,description,at,reference,...extra});}
function credit(s,owner,amount,type,description,at,reference){
 integer(amount);const w=wallet(s,owner),debtPaid=Math.min(w.debt,amount),grossNet=amount-debtPaid,net=type==='earned'?Math.min(grossNet,MAX_STARS-w.balance):grossNet,overflowAmount=grossNet-net;
 if(!Number.isSafeInteger(w.balance+net)||w.balance+net>MAX_STARS)fail('Hamyon chegarasi oshdi.',409);
 w.debt-=debtPaid;w.frozen=w.debt>0;w.balance+=net;if(type==='earned')w.earned+=amount;
 // Full wallets must not block profile access, purchases or academic progress.
 // Manual/provider credits still reject overflow rather than partially applying.
 ledger(s,owner,net,type,description,at,reference,{grossAmount:amount,debtPaid,...(overflowAmount?{overflowAmount}:{})});
}
function debit(s,owner,amount,type,description,at,reference){const w=wallet(s,owner);integer(amount);if(w.frozen)fail('Hamyonda qaytarilgan to‘lov majburiyati bor. Administrator bilan bog‘laning.',409);if(w.balance<amount)fail('Panda Stars yetarli emas.',409);w.balance-=amount;w.spent+=amount;ledger(s,owner,-amount,type,description,at,reference);}
function audit(s,actor,action,target,reason,at,details={}){s.audit.push({id:nextId(s,'audit'),actor,action,target,reason,at,details});}
function grantItem(s,owner,productId,source,at){if(!s.products[productId])fail('Sovg‘a topilmadi.',404);s.inventory[owner]??={};s.inventory[owner][productId]??={productId,source,acquiredAt:at};}
function learningFacts(profile,startsAt=0,endsAt=Infinity){
 const correct=new Set(),attempts=new Map(),mastered=new Map();
 for(const a of profile?.attempts||[]){const at=Date.parse(a.at);if(!(at>=startsAt&&at<endsAt)||!questionMap.has(a.qid))continue;const q=questionMap.get(a.qid),ok=a.correct===true&&a.chosen===q.correct;attempts.set(a.qid,{topic:q.topic,correct:ok});if(ok)correct.add(a.qid);}
 const practice=profile?.interactivePractice;
 for(const [id,review]of Object.entries(practice?.reviews||{})){const at=Number(review?.lastAt),exercise=interactiveExercises.find(item=>item.id===id);if(!exercise||!Number.isFinite(at)||at<startsAt||at>=endsAt)continue;correct.add(id);mastered.set(id,exercise);}
 const count=(predicate)=>[...mastered.values()].filter(predicate).length;
 const graphMaster=count(e=>e.subject==='sat'&&e.mode==='graph'),equationDetective=count(e=>e.subject==='sat'&&e.mode==='detective'),problemSolver=count(e=>e.subject==='sat'),arabicListener=count(e=>e.subject==='ar'&&['dictation','listening','memory'].includes(e.mode)),conversationStarter=count(e=>e.subject==='ar'&&e.mode==='conversation'),fluentSpeaker=count(e=>e.subject==='en'&&['speak','conversation','story','picture'].includes(e.mode)),grammarDetective=count(e=>e.subject==='en'&&e.skills.includes('grammar')),vocabularyExplorer=count(e=>e.subject==='en'&&e.skills.includes('vocabulary'));
 const history=(profile?.history||[]).filter(h=>h?.id&&Number.isFinite(Date.parse(h.at))&&Date.parse(h.at)>=startsAt&&Date.parse(h.at)<endsAt&&Number.isInteger(h.correct)&&Number.isInteger(h.total)&&h.total>0&&h.correct>=0&&h.correct<=h.total);
 const lessons=Object.entries(profile?.lessons||{}).filter(([,l])=>l?.awarded===true&&l.masteredAt>=startsAt&&l.masteredAt<endsAt&&l.history?.some(h=>h.independent===true));
 return {correct:correct.size,correctIds:[...correct].sort(),completedRuns:new Set(history.map(h=>h.id)).size,masteredTopics:lessons.length,lessonIds:lessons.map(([id])=>id).sort(),elite:lessons.length>=1&&correct.size>=50?1:0,graphMaster,equationDetective,problemSolver,arabicListener,conversationStarter,fluentSpeaker,grammarDetective,vocabularyExplorer,attempts:[...attempts.values()],history};
}
function reconcile(s,owner,profile,at,{founderCutoff=null}={}){
 const facts=learningFacts(profile),season=seasonFor(at);s.seasons[season.id]??=season;
 const active=s.seasons[season.id],monthly=learningFacts(profile,active.startsAt,active.endsAt),p=s.progress[owner]??={correctIds:[],lessonIds:[],seasons:{},claims:{}};
 const freshCorrect=facts.correctIds.filter(id=>!p.correctIds.includes(id)),freshLessons=facts.lessonIds.filter(id=>!p.lessonIds.includes(id));
 p.correctIds=[...new Set([...p.correctIds,...freshCorrect])];p.lessonIds=[...new Set([...p.lessonIds,...freshLessons])];
 if(freshCorrect.length)credit(s,owner,freshCorrect.length,'earned','Verified first correct answers',at,'learning:questions');
 if(freshLessons.length)credit(s,owner,freshLessons.length*25,'earned','Verified independent lesson mastery',at,'learning:mastery');
 p.seasons[active.id]={correct:monthly.correct,completedRuns:monthly.completedRuns,masteredTopics:monthly.masteredTopics,points:monthly.correct+monthly.completedRuns*5+monthly.masteredTopics*30};
 s.achievementUnlocks[owner]??={};
 for(const a of ACHIEVEMENT_DEFINITIONS)if(facts[a.metric]>=a.target&&!s.achievementUnlocks[owner][a.id]){s.achievementUnlocks[owner][a.id]={unlockedAt:at};if(a.reward)credit(s,owner,a.reward,'earned',a.name,at,'achievement:'+a.id);}
 if(founderCutoff&&s.profiles[owner]?.verifiedCreatedAt&&s.profiles[owner].verifiedCreatedAt<=founderCutoff)grantItem(s,owner,'badge-founder','historical-eligibility',at);
 return facts;
}
function validateCustomization(s,owner,changes,at){
 const current=s.customizations[owner]||{background:null,frame:null,badge:null,nameDecoration:null,skin:null,gifts:[]},result={...current};
 for(const slot of ['background','frame','badge','nameDecoration','skin'])if(Object.hasOwn(changes,slot)){
  const id=changes[slot];if(id===null||id===''){result[slot]=null;continue;}if(typeof id!=='string'||!owns(s,owner,id)||s.products[id]?.slot!==slot||isRetiredRiveProduct(s.products[id]))fail('Faqat o‘zingizga tegishli mos bezakni tanlang.',403);
  if(s.products[id].premiumOnly&&!entitlements(s,owner,at).includes('premium_cosmetics'))fail('Bu bezak uchun faol Premium kerak.',403);result[slot]=id;
 }
 if(Object.hasOwn(changes,'gifts')){if(!Array.isArray(changes.gifts)||changes.gifts.length>3||new Set(changes.gifts).size!==changes.gifts.length)fail('Ko‘pi bilan 3 ta sovg‘a tanlang.');for(const id of changes.gifts)if(!owns(s,owner,id)||s.products[id]?.slot!=='gift'||isRetiredRiveProduct(s.products[id]))fail('Sovg‘a sizning kolleksiyangizda yo‘q.',403);result.gifts=[...changes.gifts];}
 return result;
}
function cleanCosmetics(s,owner,at){const c={...(s.customizations[owner]||{background:null,frame:null,badge:null,nameDecoration:null,skin:null,gifts:[]})};for(const slot of ['background','frame','badge','nameDecoration','skin'])if(c[slot]&&(!owns(s,owner,c[slot])||!s.products[c[slot]]||isRetiredRiveProduct(s.products[c[slot]])||(s.products[c[slot]].premiumOnly&&!entitlements(s,owner,at).includes('premium_cosmetics'))))c[slot]=null;c.gifts=(c.gifts||[]).filter(id=>owns(s,owner,id)&&s.products[id]&&!isRetiredRiveProduct(s.products[id]));return c;}
function grantSubscription(s,owner,planId,days,at,source,paymentId=null){
 if(!s.plans[planId]||planId==='free')fail('Premium rejasini tanlang.');integer(days,1,3660);
 const previous=currentSubscription(s,owner,at),id=nextId(s,'subscription');
 s.subscriptions[id]={id,learnerId:owner,planId,status:'active',period:days>=365?'yearly':'monthly',startAt:at,endAt:Math.max(at,previous?.endAt||0)+days*DAY,cancelAtPeriodEnd:false,source,paymentId};return s.subscriptions[id];
}
function verifyPayment(s,payment,actor,externalReference,reason,at){
 if(!payment||payment.status!=='pending')fail('Tasdiqlash uchun kutilayotgan to‘lov topilmadi.',409);
 if(s.paymentReferences[externalReference])fail('Bu to‘lov raqami allaqachon ishlatilgan.',409);
 payment.status='verified';payment.verifiedAt=at;payment.externalReference=externalReference;s.paymentReferences[externalReference]=payment.id;
 if(payment.kind==='stars')credit(s,payment.learnerId,payment.stars,'purchase','Verified Panda Stars payment',at,payment.id);
 if(payment.kind==='subscription')grantSubscription(s,payment.learnerId,payment.planId,payment.days,at,'payment',payment.id);
 if(payment.kind==='donation'){const id=nextId(s,'donation');s.donations[id]={id,learnerId:payment.learnerId,paymentId:payment.id,amount:payment.amount,currency:payment.currency,at,status:'verified'};}
 if(payment.kind==='gift'){const id=nextId(s,'gift');s.gifts[id]={id,owner:payment.learnerId,recipient:payment.recipient||null,planId:payment.planId,days:payment.days,code:payment.giftCode,paymentId:payment.id,createdAt:at,expiresAt:at+180*DAY,status:'available',redeemedBy:null};delete payment.giftCode;}
 audit(s,actor,'payment.verify',payment.id,reason,at,{externalReference,kind:payment.kind});
}
function refundPayment(s,payment,actor,reason,at,status='refunded'){
 if(!payment||payment.status!=='verified')fail('Tasdiqlangan to‘lov topilmadi.',409);
 payment.status=status;payment.refundedAt=at;
 if(payment.kind==='stars'){const w=wallet(s,payment.learnerId),taken=Math.min(w.balance,payment.stars);w.balance-=taken;w.debt+=payment.stars-taken;w.frozen=w.debt>0;ledger(s,payment.learnerId,-taken,'refund','Verified payment reversal',at,payment.id,{debtCreated:payment.stars-taken});}
 for(const sub of Object.values(s.subscriptions))if(sub.paymentId===payment.id)sub.status='revoked';
 for(const gift of Object.values(s.gifts))if(gift.paymentId===payment.id){gift.status='revoked';for(const sub of Object.values(s.subscriptions))if(sub.source===`gift:${gift.id}`)sub.status='revoked';}
 for(const donation of Object.values(s.donations))if(donation.paymentId===payment.id)donation.status=status;
 audit(s,actor,'payment.'+status,payment.id,reason,at);
}
function publicPayment(payment){const {learnerId,giftCode,...p}=payment;return p;}
function supportBoard(s,at){
 const month=seasonFor(at).startsAt,rank=since=>{
  const totals={};for(const d of Object.values(s.donations))if(d.status==='verified'&&d.at>=since)totals[d.learnerId]=(totals[d.learnerId]||0)+d.amount;
  return Object.entries(totals).filter(([id])=>s.privacy[id]?.optIn&&['adult','guardian_verified'].includes(s.privacy[id]?.eligibility)).sort(([,a],[,b])=>b-a).slice(0,50).map(([id,amount],i)=>{const privacy=s.privacy[id],p=s.profiles[id];return {rank:i+1,publicId:privacy.anonymous?null:p.publicId,name:privacy.anonymous?'Anonymous Panda':p.name,username:privacy.anonymous?null:p.username,anonymous:privacy.anonymous,...(privacy.showAmount&&privacy.eligibility==='adult'?{amount,currency:'UZS'}:{})};});
 };
 return {monthly:rank(month),allTime:rank(0),rules:'Only verified voluntary donations count. Stars purchases and subscriptions do not. Public recognition requires eligible explicit opt-in. Amounts stay private by default.'};
}
export function makePremiumApi(db,{now=Date.now,adminIds=[],adminPublicIds=[],adminUsernames=[],adminNomination=null,starsCreditPublicIds=[],starsCreditNomination=null,telegramUsername='muhammmadali_001',paymentProvider=null,founderCutoff=null}={}){
 const telegramUrl=`https://t.me/${/^[a-zA-Z0-9_]{5,32}$/.test(telegramUsername)?telegramUsername:'muhammmadali_001'}`;
 async function directory(){
  const keys=db.keys?await db.keys('learner:'):[];
  return (await Promise.all(keys.map(async key=>{const id=key.slice(8),p=await db.get(key);return p?{learnerId:id,publicId:await hash(id),name:text(p.name,24)||'Panda',animal:p.animal||'panda'}:null;}))).filter(Boolean);
 }
 async function champions(profile){
  const codes=[...new Set([...(profile?.classCodes||[]),...(profile?.ownedClasses||[])])];
  const classes=await Promise.all(codes.map(c=>db.get('class:'+c)));
  return (await Promise.all(classes.filter(Boolean).map(async cl=>{const rows=await Promise.all((cl.members||[]).map(async m=>learningFacts(await db.get('learner:'+m.token))));const active=rows.filter(r=>r.attempts.length>0);const accuracy=active.length?active.reduce((sum,r)=>sum+r.attempts.filter(a=>a.correct).length/r.attempts.length,0)/active.length:0;const participation=rows.length?active.length/rows.length:0;return {code:cl.code,name:cl.name,members:rows.length,participation:Math.round(participation*100),accuracy:Math.round(accuracy*100),score:Math.round((accuracy*.7+participation*.3)*100),rules:'70% normalized answer-checked accuracy + 30% participation; purchases have no effect.'};}))).sort((a,b)=>b.score-a.score);
 }
 async function snapshot(s,owner,profile,at,isAdmin,adminDirectory=[],canSelfCredit=false){
  const w=wallet(s,owner),facts=learningFacts(profile),season=s.seasons[seasonFor(at).id]||seasonFor(at),p=s.progress[owner]?.seasons[season.id]||{correct:0,completedRuns:0,masteredTopics:0,points:0},claims=s.progress[owner]?.claims||{},subscription=currentSubscription(s,owner,at),rights=entitlements(s,owner,at),board=supportBoard(s,at);
  const analytics=rights.includes('advanced_reports')?{correct:facts.correct,completedRuns:facts.completedRuns,masteredTopics:facts.masteredTopics,accuracy:facts.attempts.length?Math.round(facts.attempts.filter(x=>x.correct).length/facts.attempts.length*100):0,topics:[...new Set(facts.attempts.map(x=>x.topic))].map(id=>{const rows=facts.attempts.filter(x=>x.topic===id);return {id,name:content.topics.find(t=>t.id===id)?.title||id,total:rows.length,correct:rows.filter(x=>x.correct).length,percent:Math.round(rows.filter(x=>x.correct).length/rows.length*100)};}),recommendations:[],...(rights.includes('extended_reports')?{lessonAnalysis:Object.entries(profile?.lessons||{}).map(([id,l])=>({id,masteredAt:l.masteredAt,reviewDue:l.reviewDue,history:l.history||[]})),history:facts.history.slice(0,100)}:{})}:null;
  if(analytics)analytics.recommendations=[...analytics.topics].sort((a,b)=>a.percent-b.percent).slice(0,3).map(t=>({topicId:t.id,title:t.name,reason:`${t.percent}% verified accuracy; practice this topic next.`}));
  const result={profile:{username:s.profiles[owner].username,publicId:s.profiles[owner].publicId,name:text(profile?.name,24)||'Panda',level:Math.floor((profile?.xp||0)/200)+1,masteredTopics:facts.masteredTopics,elite:!!facts.elite},wallet:{...w,canSelfCredit,maxBalance:MAX_STARS,ledger:s.ledger.filter(x=>x.learnerId===owner).slice(-200).reverse().map(({learnerId,...x})=>x),packages:Object.values(s.packages)},products:Object.values(s.products).filter(x=>x.visible&&!isRetiredRiveProduct(x)).map(x=>({...x,owned:owns(s,owner,x.id),available:!!x.available&&!x.earnedOnly&&(!x.assetId||s.assets[x.assetId]?.status==='ready')&&(!x.availableFrom||at>=x.availableFrom)&&(!x.availableUntil||at<x.availableUntil)})),inventory:Object.values(s.inventory[owner]||{}).filter(x=>x.productId!=='rive-panda-emotion'&&!isRetiredRiveProduct(s.products[x.productId])),customization:cleanCosmetics(s,owner,at),plans:Object.values(s.plans).filter(x=>x.available),subscription:subscription?((({learnerId,...x})=>({...x,entitlements:rights}))(subscription)):null,achievements:ACHIEVEMENT_DEFINITIONS.map(a=>({...a,unlocked:!!s.achievementUnlocks[owner]?.[a.id],unlockedAt:s.achievementUnlocks[owner]?.[a.id]?.unlockedAt||null,progress:Math.min(a.target,facts[a.metric])})),season:{...season,points:p.points,objectives:season.objectives.map(o=>({...o,progress:Math.min(o.target,p[o.metric]||0)})),tiers:season.tiers.map(t=>({...t,claimed:!!claims[season.id+':'+t.id]}))},progress:{correct:facts.correct,completedRuns:facts.completedRuns,masteredTopics:facts.masteredTopics,seasonPoints:p.points},supporters:{...board,mine:Object.values(s.donations).filter(d=>d.learnerId===owner).map(({learnerId,...d})=>d),privacy:s.privacy[owner]||{optIn:false,anonymous:false,showAmount:false,eligibility:'unverified'}},classChampions:await champions(profile),isAdmin,telegramUrl,paymentStatus:paymentProvider?'provider':'manual',orders:Object.values(s.payments).filter(x=>x.learnerId===owner).map(publicPayment).reverse(),gifts:{sent:Object.values(s.gifts).filter(g=>g.owner===owner).map(({owner,redeemedBy,...g})=>g),received:Object.values(s.gifts).filter(g=>g.redeemedBy===owner).map(({owner,code,redeemedBy,...g})=>g)},room:s.rooms[owner]||{decorations:[]},assets:Object.values(s.assets),analytics};
  if(isAdmin)result.admin={directory:adminDirectory.map(({learnerId,...p})=>p),products:Object.values(s.products).filter(x=>!isRetiredRiveProduct(x)),plans:Object.values(s.plans),packages:Object.values(s.packages),assets:Object.values(s.assets),seasons:Object.values(s.seasons),payments:Object.values(s.payments).map(p=>({...publicPayment(p),publicId:s.profiles[p.learnerId]?.publicId})),ledger:s.ledger.slice(-1000).reverse().map(({learnerId,...l})=>({...l,publicId:s.profiles[learnerId]?.publicId})),subscriptions:Object.values(s.subscriptions).map(({learnerId,...x})=>({...x,publicId:s.profiles[learnerId]?.publicId})),audit:s.audit.slice(-500).reverse().map(({actor,...x})=>({...x,actorPublicId:s.profiles[actor]?.publicId||actor}))};
  return result;
 }
 async function handle(request,context){
  const url=new URL(request.url);if(!/^\/api\/experience(?:\/|$)/.test(url.pathname))return null;
  const path=url.pathname.replace(/^\/api\/experience\/?/,'').replace(/\/$/,'');
  let rejectedActor=null;
  try{
   const at=now();
   if(path==='webhook'){
    if(request.method!=='POST')fail('POST kerak.',405);if(!paymentProvider?.verifyWebhook)fail('To‘lov provayderi sozlanmagan.',503);
    const event=await paymentProvider.verifyWebhook(request);if(!event||event.verified!==true||!event.id||!event.paymentId)fail('To‘lov tasdiqlanmadi.',403);
    await db.change(PREMIUM_KEY,value=>{const s=migratePremiumState(value,at);if(s.webhookEvents[event.id])return s;const p=s.payments[event.paymentId];if(!p||p.amount!==event.amount||p.currency!==event.currency)fail('To‘lov miqdori mos emas.',409);if(event.type==='verified')verifyPayment(s,p,'provider:'+paymentProvider.id,required(event.externalReference),`Verified provider event ${event.id}`,at);else if(['refunded','chargeback'].includes(event.type))refundPayment(s,p,'provider:'+paymentProvider.id,`Verified provider event ${event.id}`,at,event.type);else if(event.type==='failed'&&p.status==='pending')p.status='failed';else fail('To‘lov hodisasi noto‘g‘ri.');s.webhookEvents[event.id]={at,paymentId:p.id,type:event.type};return s;},null);return json({ok:true});
   }
   if(!context?.learnerId)fail('Avval akkauntga kiring.',401);
   const owner=context.learnerId,publicId=await hash(owner);
   rejectedActor=owner;
   let nominatedId=null;
   if(adminNomination&&url.origin===adminNomination.origin){
    const nominated=await db.change(PREMIUM_KEY,async value=>{
     const s=migratePremiumState(value,at);if(s.adminNomination?.checkedAt)return s;
     const entries=visibleRankings(Object.values(await db.get('leaderboard:global')||{}),await db.get('leaderboard:exclusions')).sort((a,b)=>b.xp-a.xp||b.correct-a.correct||a.id.localeCompare(b.id)),candidate=entries[adminNomination.rank-1];
     const matched=candidate?.animal===adminNomination.animal&&/^[a-f0-9]{64}$/.test(candidate?.id||'');
     s.adminNomination={...adminNomination,checkedAt:at,status:matched?'bound':'pending',publicId:matched?candidate.id:null,reason:matched?'Explicit user-selected ranking snapshot bound permanently':'Requested ranking snapshot did not match; administrator configuration is required'};
     audit(s,'configuration','admin.nomination',matched?candidate.id:'pending',s.adminNomination.reason,at,{rank:adminNomination.rank,animal:adminNomination.animal,requestedAt:adminNomination.requestedAt});return s;
    },null);nominatedId=nominated.adminNomination?.status==='bound'?nominated.adminNomination.publicId:null;
   }else{const existing=await db.get(PREMIUM_KEY);nominatedId=existing?.adminNomination?.status==='bound'?existing.adminNomination.publicId:null;}
   let starsNominationId=null;
   if(starsCreditNomination&&url.origin===starsCreditNomination.origin){
    const nominated=await db.change(PREMIUM_KEY,async value=>{
     const s=migratePremiumState(value,at);s.starsCreditNominations??={};if(s.starsCreditNominations[starsCreditNomination.key]?.checkedAt)return s;
     const entries=visibleRankings(Object.values(await db.get('leaderboard:global')||{}),await db.get('leaderboard:exclusions')).sort((a,b)=>b.xp-a.xp||b.correct-a.correct||a.id.localeCompare(b.id)),candidate=starsCreditNomination.publicId?entries.find(entry=>entry.id===starsCreditNomination.publicId):entries[starsCreditNomination.rank-1];
     const matched=/^[a-f0-9]{64}$/.test(candidate?.id||'')&&(!starsCreditNomination.name||candidate.name===starsCreditNomination.name)&&(!starsCreditNomination.animal||candidate.animal===starsCreditNomination.animal);
     const reason=matched?'Owner-selected Stars permission permanently bound to public profile ID':'Requested ranking snapshot was unavailable or mismatched; stable public ID configuration is required';
     s.starsCreditNominations[starsCreditNomination.key]={...starsCreditNomination,checkedAt:at,status:matched?'bound':'pending',publicId:matched?candidate.id:null,reason};
     audit(s,'configuration','wallet.self-credit.nomination',matched?candidate.id:'pending',reason,at,{key:starsCreditNomination.key,rank:starsCreditNomination.rank,requestedAt:starsCreditNomination.requestedAt});return s;
    },null);const nomination=nominated.starsCreditNominations?.[starsCreditNomination.key];starsNominationId=nomination?.status==='bound'?nomination.publicId:null;
   }else if(starsCreditNomination){const nomination=(await db.get(PREMIUM_KEY))?.starsCreditNominations?.[starsCreditNomination.key];starsNominationId=nomination?.status==='bound'?nomination.publicId:null;}
   const canSelfCredit=starsCreditPublicIds.includes(publicId)||publicId===starsNominationId;
   const isAdmin=(!!context.account&&adminIds.includes(owner))||adminPublicIds.includes(publicId)||publicId===nominatedId,profile=await db.get('learner:'+owner)||{},username=String(context.account?.username||profile.username||'').trim().toLowerCase(),adminByUsername=adminUsernames.includes(username),adminDirectory=(isAdmin||adminByUsername)?await directory():[];
   const effectiveAdmin=isAdmin||adminByUsername;
   if(path.startsWith('admin/')&&!effectiveAdmin)fail('Administrator ruxsati kerak.',403);
   if(path==='wallet/credit'&&!canSelfCredit)fail('Stars qo‘shish huquqi bu profilga berilmagan.',403);
   if(!['GET','POST'].includes(request.method))fail('GET yoki POST kerak.',405);
   let body={};
   if(request.method==='POST'){
    if((request.headers.get('origin')&&request.headers.get('origin')!==url.origin)||request.headers.get('sec-fetch-site')==='cross-site')fail('So‘rov shu saytdan yuborilsin.',403);
    const raw=await request.text();if(raw.length>30000)fail('So‘rov juda katta.',413);try{body=raw?JSON.parse(raw):{};}catch{fail('JSON noto‘g‘ri.');}if(!plain(body))fail('So‘rov maydonlari noto‘g‘ri.');
   }
   const financial=['purchase','wallet/credit','checkout','admin/payment/verify','admin/payment/refund','admin/payment/chargeback','admin/wallet/adjust','admin/grant','gifts/redeem'].includes(path),idempotencyKey=financial?required(body.idempotencyKey,100):null;
   if(financial&&!/^[A-Za-z0-9_-]{8,100}$/.test(idempotencyKey))fail('Idempotency kalitini tekshiring.');
   const fingerprint=financial?await hash(stable(body)):null,giftCode=path==='checkout'&&body.kind==='gift'?random():null;
   if(request.method==='POST')await db.change(PREMIUM_KEY,value=>{
    const s=migratePremiumState(value,at),operation=financial?`${owner}:${path}:${idempotencyKey}`:null;
    if(operation&&s.idempotency[operation]?.fingerprint===fingerprint)return s;
    const limitKey=owner+':'+(effectiveAdmin?'admin':path),recent=(s.rateLimits[limitKey]||[]).filter(t=>t>at-60000);
    if(recent.length>=40)fail('Bir oz kutib, qayta urinib ko‘ring.',429);
    s.rateLimits[limitKey]=[...recent,at];return s;
   },null);
   const targetPublicId=body.targetPublicId||body.publicId;
   let target=targetPublicId?adminDirectory.find(x=>x.publicId===targetPublicId)?.learnerId:null;
   if(!target&&effectiveAdmin&&targetPublicId){const saved=await db.get(PREMIUM_KEY);target=Object.entries(saved?.profiles||{}).find(([,p])=>p.publicId===targetPublicId)?.[0];}
   const state=await db.change(PREMIUM_KEY,async value=>{
    const s=migratePremiumState(value,at),learner=await db.get('learner:'+owner)||profile;
    s.profiles[owner]??={publicId,username:publicUsername(s,publicId),name:text(learner.name,24)||'Panda'};s.profiles[owner].name=text(learner.name,24)||'Panda';
    for(const sub of Object.values(s.subscriptions))if(sub.status==='active'&&sub.endAt<=at)sub.status='expired';
    for(const gift of Object.values(s.gifts))if(gift.status==='available'&&gift.expiresAt<=at)gift.status='expired';
    if(context.account?.createdAt)s.profiles[owner].verifiedCreatedAt=context.account.createdAt;
    wallet(s,owner);reconcile(s,owner,learner,at,{founderCutoff});
    if(request.method==='GET'){
     if(!['','bootstrap','catalog','wallet','profile','season','museum','room','supporters','champions','entitlements','analytics','admin'].includes(path))fail('Sahifa topilmadi.',404);if(path==='admin'&&!effectiveAdmin)fail('Administrator ruxsati kerak.',403);return s;
    }
    const operation=financial?`${owner}:${path}:${idempotencyKey}`:null;
    if(operation&&s.idempotency[operation]){if(s.idempotency[operation].fingerprint!==fingerprint)fail('Bu kalit boshqa so‘rov uchun ishlatilgan.',409);return s;}
    if(path==='purchase'){
     const product=s.products[body.productId];if(!product||isRetiredRiveProduct(product)||!product.visible||!product.available||product.earnedOnly||(product.assetId&&s.assets[product.assetId]?.status!=='ready')||(product.availableFrom&&at<product.availableFrom)||(product.availableUntil&&at>=product.availableUntil))fail('Bu buyum hozir sotuvda yo‘q.',409);
     if(owns(s,owner,product.id))fail('Bu buyum sizda bor.',409);if(product.premiumOnly&&!entitlements(s,owner,at).includes('premium_cosmetics'))fail('Faol Premium kerak.',403);
     debit(s,owner,product.price,'spend',product.name,at,product.id);grantItem(s,owner,product.id,'stars-purchase',at);
     if(body.equip===true){
      if(!['background','frame','badge','nameDecoration','skin','gift'].includes(product.slot))fail('Bu buyumni profilga taqib bo‘lmaydi.');
      const current=cleanCosmetics(s,owner,at),changes=product.slot==='gift'?{gifts:[...current.gifts.filter(id=>id!==product.id),product.id].slice(-3)}:{[product.slot]:product.id};
      const next=validateCustomization(s,owner,changes,at);s.previousCustomizations[owner]=structuredClone(current);s.customizations[owner]=next;
     }
    }else if(path==='wallet/credit'){
     if(Object.hasOwn(body,'targetPublicId')||Object.hasOwn(body,'publicId')||Object.hasOwn(body,'learnerId'))fail('Stars faqat o‘z hamyoningizga qo‘shiladi.',403);
     const amount=integer(body.amount,1);credit(s,owner,amount,'adjustment','Profilga berilgan Stars qo‘shish huquqi',at,'self-credit:'+publicId);
     audit(s,owner,'wallet.self-credit',publicId,'Owner-authorized self Stars credit',at,{amount});
    }else if(path==='customize'){
     const next=validateCustomization(s,owner,body,at);s.previousCustomizations[owner]=structuredClone(s.customizations[owner]||cleanCosmetics(s,owner,at));s.customizations[owner]=next;
    }else if(path==='customize/restore'){
     if(!s.previousCustomizations[owner])fail('Oldingi ko‘rinish saqlanmagan.',409);const next=validateCustomization(s,owner,s.previousCustomizations[owner],at),previous=structuredClone(s.customizations[owner]);s.customizations[owner]=next;s.previousCustomizations[owner]=previous;
    }else if(path==='profile'){
     const username=required(body.username,32).toLowerCase();if(!/^[a-z][a-z0-9_]{3,31}$/.test(username))fail('Username 4–32 ta lotin belgisi bo‘lsin.');if(Object.entries(s.profiles).some(([id,p])=>id!==owner&&p.username===username))fail('Bu username band.',409);s.profiles[owner].username=username;
    }else if(path==='room'){
     if(!Array.isArray(body.decorations)||body.decorations.length>12||new Set(body.decorations).size!==body.decorations.length)fail('Xona bezaklarini tekshiring.');for(const id of body.decorations)if(!owns(s,owner,id)||s.products[id]?.slot!=='room'||isRetiredRiveProduct(s.products[id]))fail('Xona bezagi sizga tegishli emas.',403);s.rooms[owner]={decorations:[...body.decorations]};
    }else if(path==='progress/claim'){
     // Reconciliation above reads exclusively answer-checked server records.
    }else if(path==='rewards/claim'){
     const season=s.seasons[seasonFor(at).id],tier=season.tiers.find(t=>t.id===body.tierId),progress=s.progress[owner];if(!season.available||at<season.startsAt||at>=season.endsAt||!tier)fail('Mukofot topilmadi.',404);const key=season.id+':'+tier.id;if(!progress.claims[key]){if(progress.seasons[season.id].points<tier.target)fail('Avval o‘quv maqsadini bajaring.',409);if(tier.premium&&!entitlements(s,owner,at).includes('premium_cosmetics'))fail('Premium kosmetik yo‘lak uchun faol Premium kerak.',403);const productId=tier.mystery?(['gift-study-star','gift-panda-scroll','room-plant'][parseInt(publicId.slice(0,8),16)%3]):tier.productId;grantItem(s,owner,productId,'season:'+season.id,at);progress.claims[key]={at,productId};}
    }else if(path==='checkout'){
     if(!context.account)fail('To‘lov so‘rovi uchun akkauntni tasdiqlang.',403);
     if(!['stars','subscription','donation','gift'].includes(body.kind))fail('To‘lov turini tanlang.');
     let order={id:nextId(s,'payment'),learnerId:owner,kind:body.kind,status:'pending',createdAt:at,provider:'telegram',currency:'UZS'};
     if(body.kind==='stars'){const pack=s.packages[body.packageId];if(!pack||pack.available===false)fail('Stars paketi topilmadi.',404);Object.assign(order,{packageId:pack.id,stars:pack.stars,amount:pack.price,currency:pack.currency});}
     if(['subscription','gift'].includes(body.kind)){const plan=s.plans[body.planId],period=body.period||'monthly';if(!plan?.available||plan.id==='free'||!['monthly','yearly'].includes(period))fail('Premium rejasini tanlang.');Object.assign(order,{planId:plan.id,period,days:period==='yearly'?365:30,amount:period==='yearly'?plan.yearlyPrice:plan.monthlyPrice,currency:plan.currency});if(body.kind==='gift'){const recipient=text(body.recipient,64);let boundRecipient=null;if(recipient){const found=Object.entries(s.profiles).find(([,p])=>p.publicId===recipient||p.username===recipient);if(!found)fail('Sovg‘a oluvchining saqlangan profili topilmadi.',404);if(found[0]===owner)fail('Sovg‘ani boshqa o‘yinchiga yuboring.');boundRecipient=found[1].publicId;}Object.assign(order,{recipient:boundRecipient,giftCode});}}
     if(body.kind==='donation')order.amount=integer(body.amount,1000,100_000_000);
     s.payments[order.id]=order;audit(s,owner,'checkout.pending',order.id,'User requested manual Telegram checkout',at,{kind:order.kind});
    }else if(path==='subscription/cancel'){
     const sub=currentSubscription(s,owner,at);if(!sub)fail('Faol Premium yo‘q.',409);sub.cancelAtPeriodEnd=true;audit(s,owner,'subscription.cancel',sub.id,'User requested cancellation at period end',at);
    }else if(path==='gifts/redeem'){
     if(!context.account)fail('Sovg‘ani olish uchun akkauntni tasdiqlang.',403);const code=required(body.code,40),gift=Object.values(s.gifts).find(g=>g.code===code);if(!gift||gift.status!=='available'||gift.expiresAt<=at)fail('Sovg‘a kodi yaroqsiz yoki muddati tugagan.',409);if(gift.owner===owner)fail('O‘z sovg‘angizni qabul qila olmaysiz.',403);if(gift.recipient&&!([publicId,s.profiles[owner].username].includes(gift.recipient)))fail('Bu sovg‘a boshqa o‘yinchiga yuborilgan.',403);gift.status='redeemed';gift.redeemedBy=owner;gift.redeemedAt=at;grantSubscription(s,owner,gift.planId,gift.days,at,'gift:'+gift.id,gift.paymentId);audit(s,owner,'gift.redeem',gift.id,'Verified eligible gift redemption',at);
    }else if(path==='supporters/privacy'){
     const previous=s.privacy[owner]||{eligibility:'unverified'};let eligibility=previous.eligibility;if(body.birthYear!==undefined){const year=integer(body.birthYear,new Date(at).getUTCFullYear()-120,new Date(at).getUTCFullYear()),age=new Date(at).getUTCFullYear()-year;eligibility=age>=18?'adult':previous.eligibility==='guardian_verified'?'guardian_verified':'minor';}
     if(body.optIn&&!context.account)fail('Ochiq ro‘yxat uchun tasdiqlangan akkaunt kerak.',403);if(body.optIn&&!['adult','guardian_verified'].includes(eligibility))fail('Ochiq ro‘yxat uchun yosh yoki ota-ona tasdig‘i kerak.',403);s.privacy[owner]={optIn:body.optIn===true,anonymous:body.anonymous===true,showAmount:body.showAmount===true&&eligibility==='adult',eligibility,consentedAt:at};
    }else if(path==='admin/payment/verify'){
     verifyPayment(s,s.payments[body.paymentId],owner,required(body.externalReference,160),required(body.reason,500),at);
    }else if(['admin/payment/refund','admin/payment/chargeback'].includes(path)){
     refundPayment(s,s.payments[body.paymentId],owner,required(body.reason,500),at,path.endsWith('chargeback')?'chargeback':'refunded');
    }else if(path==='admin/wallet/adjust'||path==='admin/grant'){
     if(!target)fail('Foydalanuvchi public ID orqali topilmadi.',404);const reason=required(body.reason,500);
     const targetProfile=adminDirectory.find(x=>x.learnerId===target);s.profiles[target]??={publicId:targetPublicId,username:publicUsername(s,targetPublicId),name:targetProfile?.name||'Panda'};
     if(path==='admin/grant'&&body.kind==='premium'){const sub=grantSubscription(s,target,required(body.planId),integer(body.days??30,1,3660),at,'admin-grant');audit(s,owner,'admin.premium.grant',s.profiles[target].publicId,reason,at,{subscriptionId:sub.id,planId:body.planId,days:body.days??30});}
     else {const amount=integer(body.amount,-MAX_STARS,MAX_STARS);if(path==='admin/grant'&&(body.kind!=='stars'||amount<=0))fail('Stars yoki Premium grant turini tanlang.');if(amount>=0)credit(s,target,amount,'adjustment',reason,at,'admin:'+owner);else debit(s,target,-amount,'adjustment',reason,at,'admin:'+owner);audit(s,owner,'wallet.adjust',s.profiles[target].publicId,reason,at,{amount});}
    }else if(path==='admin/product'){
     const id=required(body.id,64);if(!/^[a-z0-9_-]+$/.test(id))fail('Buyum ID noto‘g‘ri.');const prev=s.products[id]||{};
     const category=body.category??prev.category,slot=body.slot??prev.slot;if(!['frames','backgrounds','badges','skins','names','collectibles','rooms','seasonal','animations'].includes(category)||!['frame','background','badge','skin','nameDecoration','gift','room'].includes(slot))fail('Bezak turini tanlang.');
     const next={...prev,id,name:required(body.name??prev.name,80),description:required(body.description??prev.description,500),category,slot,price:integer(body.price??prev.price),rarity:body.rarity??prev.rarity??'common',icon:text(body.icon??prev.icon,30)||'star',colors:Array.isArray(body.colors)&&body.colors.length===2?body.colors:prev.colors||['#8b5cf6','#fbbf24'],available:body.available??prev.available??false,visible:body.visible??prev.visible??true,premiumOnly:body.premiumOnly??prev.premiumOnly??false,earnedOnly:body.earnedOnly??prev.earnedOnly??false,assetId:body.assetId??prev.assetId??null,availableFrom:body.availableFrom??prev.availableFrom??null,availableUntil:body.availableUntil??prev.availableUntil??null};
     if(isRetiredRiveProduct(next))fail('Bu Rive asset olib tashlangan.',409);if(next.assetId&&!s.assets[next.assetId])fail('Rive asset topilmadi.');if(next.available&&(next.assetId&&s.assets[next.assetId]?.status!=='ready'))fail('Tasdiqlanmagan Rive asset sotilmaydi.',409);if(next.availableFrom!==null)integer(next.availableFrom,0,8_000_000_000_000);if(next.availableUntil!==null)integer(next.availableUntil,0,8_000_000_000_000);if(next.availableFrom&&next.availableUntil&&next.availableUntil<=next.availableFrom)fail('Mavjudlik sanalarini tekshiring.');s.products[id]=next;audit(s,owner,'catalog.update',id,text(body.reason,500)||'Explicit catalog administration',at);
    }else if(path==='admin/plan'){
     const id=required(body.id,64),prev=s.plans[id];if(!prev)fail('Reja topilmadi.',404);const allowed=['advanced_reports','personalized_recommendations','premium_cosmetics','extended_reports'];if(body.entitlements!==undefined&&(!Array.isArray(body.entitlements)||body.entitlements.some(e=>!allowed.includes(e))))fail('Amaldagi imkoniyatlarni tanlang.');s.plans[id]={...prev,name:required(body.name??prev.name,80),monthlyPrice:integer(body.monthlyPrice??prev.monthlyPrice,0,100_000_000),yearlyPrice:integer(body.yearlyPrice??prev.yearlyPrice,0,1_000_000_000),available:body.available??prev.available,features:body.features??prev.features,entitlements:body.entitlements??prev.entitlements};if(id==='free'&&(s.plans[id].monthlyPrice||s.plans[id].yearlyPrice||s.plans[id].entitlements.length))fail('Bepul ta’lim rejasi o‘zgarmasin.');audit(s,owner,'plan.update',id,text(body.reason,500)||'Explicit plan administration',at);
    }else if(path==='admin/package'){
     const id=required(body.id,64),prev=s.packages[id];if(!prev)fail('Paket topilmadi.',404);s.packages[id]={...prev,stars:integer(body.stars??prev.stars,1),price:integer(body.price??prev.price,1,1_000_000_000),available:body.available??prev.available};audit(s,owner,'package.update',id,text(body.reason,500)||'Explicit package administration',at);
    }else if(path==='admin/asset'){
     const asset=s.assets[body.id];if(!asset)fail('Asset topilmadi.',404);const updated={...asset};for(const key of ['localPath','license','licenseEvidence','animation','stateMachine','artboard','attribution','status','reason'])if(Object.hasOwn(body,key))updated[key]=body[key];if(!['pending','ready','unavailable'].includes(updated.status))fail('Asset holati noto‘g‘ri.');if(updated.status==='ready'&&(!/^\/premium\/rive\/[a-zA-Z0-9_-]+\.riv$/.test(updated.localPath||'')||!['CC-BY-4.0','CC0-1.0','CC0'].includes(updated.license)||!text(updated.licenseEvidence)||(!text(updated.animation)&&!text(updated.stateMachine))||(updated.license==='CC-BY-4.0'&&!text(updated.attribution))))fail('Mahalliy .riv, tasdiqlangan tijoriy litsenziya, zarur muallif e’tirofi va animatsiya nomi kerak.');s.assets[body.id]=updated;audit(s,owner,'asset.update',asset.id,text(body.reason,500)||'Explicit asset registry administration',at);
    }else if(path==='admin/season'){
     const id=required(body.id,32),season=s.seasons[id];if(!season)fail('Oylik mavsum topilmadi.',404);if(body.name!==undefined)season.name=required(body.name,80);if(body.theme!==undefined)season.theme=text(body.theme,32);if(body.available!==undefined)season.available=body.available===true;
     if(body.tiers!==undefined){if(!Array.isArray(body.tiers)||body.tiers.length>20)fail('Mukofot yo‘laklarini tekshiring.');const ids=new Set();for(const t of body.tiers){if(!plain(t)||!t.id||ids.has(t.id)||(!t.mystery&&!s.products[t.productId]))fail('Mukofot noto‘g‘ri.');integer(t.target,1,100000);ids.add(t.id);}season.tiers=body.tiers.map(t=>({id:required(t.id,40),target:t.target,productId:t.mystery?null:t.productId,mystery:t.mystery===true,premium:t.premium===true}));}audit(s,owner,'season.update',id,text(body.reason,500)||'Explicit season administration',at);
    }else if(path==='admin/supporter'){
     if(!target)fail('Foydalanuvchi topilmadi.',404);const reason=required(body.reason,500),privacy=s.privacy[target]??={optIn:false,anonymous:false,showAmount:false,eligibility:'unverified'};if(body.guardianVerified===true)privacy.eligibility='guardian_verified';if(body.visible===false)privacy.optIn=false;if(body.donationAmount!==undefined){const donationAmount=integer(body.donationAmount,1000,100000000);privacy.optIn=true;privacy.showAmount=true;privacy.eligibility='guardian_verified';const id=nextId(s,'donation');s.donations[id]={id,learnerId:target,amount:donationAmount,currency:'UZS',at,status:'verified',source:'admin'};audit(s,owner,'supporter.donation.grant',targetPublicId,reason,at,{amount:donationAmount,currency:'UZS'});}audit(s,owner,'supporter.moderate',targetPublicId,reason,at,{guardianVerified:body.guardianVerified===true,hidden:body.visible===false});
    }else fail('Amal topilmadi.',404);
    if(operation)s.idempotency[operation]={fingerprint,at};return s;
   },null);
   const fresh=await db.get('learner:'+owner)||profile;
   const result=await snapshot(state,owner,fresh,at,effectiveAdmin,adminDirectory,canSelfCredit);
   if(path==='entitlements')return json({planId:result.subscription?.planId||'free',entitlements:result.subscription?.entitlements||[],expiresAt:result.subscription?.endAt||null});
   if(path==='analytics'&&!result.analytics)fail('Hisobot uchun faol Premium kerak.',403);
   return json(result);
  }catch(error){
   // Record declined financial/privileged attempts without storing body data,
   // passwords, gift codes or bearer credentials. Failed attempts retain rate counts.
   if(rejectedActor&&request.method==='POST'&&error.status&&error.status!==429&&(/^(?:admin\/|purchase$|wallet\/credit$|checkout$|gifts\/redeem$)/.test(path)))try{await db.change(PREMIUM_KEY,value=>{const s=migratePremiumState(value,now());audit(s,rejectedActor,'request.rejected',path,error.message,now(),{status:error.status});return s;},null);}catch{}
   return jsonError(error);
  }
 }
 return {handle};
}
function jsonError(error){return Response.json({error:error.status?error.message:'Premium xizmatida xatolik. Qayta urinib ko‘ring.'},{status:error.status||500,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
