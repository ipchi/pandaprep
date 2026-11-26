import riveRegistry from '../src/premium-rive-assets.json' with {type:'json'};
export const PREMIUM_KEY='premium:state:v1';
export const PREMIUM_VERSION=1;
const RETIRED_RIVE_ASSET='panda-emotion',RETIRED_RIVE_PRODUCT='rive-panda-emotion';
export const isRetiredRiveProduct=product=>product?.id===RETIRED_RIVE_PRODUCT||product?.assetId===RETIRED_RIVE_ASSET;
const product=(id,name,description,price,category,rarity,icon,slot,colors,extra={})=>({id,name,description,price,category,rarity,icon,slot,colors,available:true,visible:true,premiumOnly:false,...extra});
export const INITIAL_PRODUCTS=[
 product('frame-orbit','Lunar Orbit','A refined silver orbit around your avatar.',30,'frames','rare','orbit','frame',['#94a3b8','#e2e8f0']),
 product('frame-gold','Golden Scholar','A warm gold frame celebrating your style.',70,'frames','epic','crown','frame',['#d8a848','#fff1ba']),
 product('background-aurora','Midnight Aurora','Quiet violet and cyan lights for your profile.',45,'backgrounds','rare','sparkles','background',['#312e81','#0891b2']),
 product('background-dawn','Panda Dawn','Soft peach and lavender light.',30,'backgrounds','rare','sun','background',['#f7bda2','#c4b5fd']),
 product('badge-starlight','Starlight','A timeless illustrated star emblem.',25,'badges','rare','star','badge',['#d7a84a','#f8e6ac']),
 product('badge-founder','Founder','Reserved for accounts with verified historical eligibility.',0,'badges','legendary','gem','badge',['#7c3aed','#fbbf24'],{available:false,earnedOnly:true}),
 product('skin-celestial','Celestial Panda','A moonlit cosmetic accent for your Panda.',60,'skins','epic','moon','skin',['#6366f1','#38bdf8']),
 product('name-gold','Golden Signature','A gentle gold accent for your display name.',35,'names','rare','pen','nameDecoration',['#ba8b32','#fde68a']),
 product('gift-study-star','Study Star','An earned collectible for your profile showcase.',0,'collectibles','rare','star','gift',['#fbbf24','#fef3c7'],{available:false,earnedOnly:true}),
 product('gift-panda-scroll','Panda Scroll','A keepsake from your learning season.',0,'collectibles','epic','scroll','gift',['#a78bfa','#ddd6fe'],{available:false,earnedOnly:true}),
 product('room-plant','Little Garden','A calm green corner in your Panda Room.',20,'rooms','common','sprout','room',['#34d399','#d1fae5']),
 product('room-books','Scholar Library','A personal shelf full of possibilities.',40,'rooms','rare','book','room',['#a78bfa','#e9d5ff']),
 product('room-lamp','Moon Lamp','A soft light for your study space.',35,'rooms','rare','moon','room',['#e2e8f0','#fef3c7']),
 product('season-frame','Season Laurel','Earned through this month’s learning objectives.',0,'seasonal','epic','award','frame',['#22d3ee','#a5f3fc'],{available:false,earnedOnly:true}),
 product('season-background','Season Observatory','The Premium cosmetic reward for real learning.',0,'seasonal','legendary','telescope','background',['#172554','#8b5cf6'],{available:false,earnedOnly:true,premiumOnly:true}),
];
export const INITIAL_ASSETS=riveRegistry.filter(asset=>asset.id!==RETIRED_RIVE_ASSET).map(asset=>{
 const license=asset.license.verified?asset.license.id:null,attribution=asset.license.attributionRequired&&asset.author?`${asset.name} by ${asset.author}, ${asset.license.id}; ${asset.sourceUrl}`:null;
 const ready=asset.status==='ready'&&asset.license.verified&&asset.license.commercialUse===true&&['CC-BY-4.0','CC0-1.0','CC0'].includes(license)&&/^\/premium\/rive\/[a-zA-Z0-9_-]+\.riv$/.test(asset.localPath||'')&&!!asset.license.evidence&&!!(asset.animation||asset.stateMachine)&&(license!=='CC-BY-4.0'||!!attribution);
 return {...asset,license,licenseEvidence:asset.license.evidence,status:ready?'ready':'pending',attribution};
});
const riveProduct=asset=>({id:'rive-'+asset.id,name:asset.name,description:asset.status==='ready'?'Animated Rive collectible for your profile header.':'Curated animated profile collectible. Asset licensing is being verified.',price:120,category:'animations',rarity:'legendary',icon:asset.id==='crown'?'crown':'gem',slot:'badge',colors:['#8b5cf6','#fbbf24'],assetId:asset.id,available:asset.status==='ready',visible:true,premiumOnly:false});
export const INITIAL_PLANS=[
 {id:'free',name:'Panda Free',monthlyPrice:0,yearlyPrice:0,currency:'UZS',available:true,features:['Core SAT preparation','Mathematics and interactive lessons','Panda AI Tutor','Academic achievements'],entitlements:[]},
 {id:'pro',name:'Panda Pro',monthlyPrice:49000,yearlyPrice:490000,currency:'UZS',available:true,features:['Personal learning recommendations','Detailed performance reports','Premium season cosmetics'],entitlements:['advanced_reports','personalized_recommendations','premium_cosmetics']},
 {id:'pro-plus',name:'Panda Pro+',monthlyPrice:79000,yearlyPrice:790000,currency:'UZS',available:true,features:['Everything in Pro','Extended topic and lesson analysis','Exportable learning reports'],entitlements:['advanced_reports','personalized_recommendations','premium_cosmetics','extended_reports']},
];
export const INITIAL_PACKAGES=[{id:'stars-100',name:'100 Panda Stars',stars:100,price:19000,currency:'UZS'},{id:'stars-300',name:'300 Panda Stars',stars:300,price:49000,currency:'UZS'},{id:'stars-700',name:'700 Panda Stars',stars:700,price:99000,currency:'UZS'}];
export const ACHIEVEMENT_DEFINITIONS=[
 {id:'first-step',name:'First Step',description:'Complete your first answer-checked practice.',icon:'footprints',metric:'completedRuns',target:1,reward:5},
 {id:'careful-thinker',name:'Careful Thinker',description:'Solve 25 different questions correctly.',icon:'brain',metric:'correct',target:25,reward:10},
 {id:'century',name:'Century Scholar',description:'Solve 100 different questions correctly.',icon:'award',metric:'correct',target:100,reward:20},
 {id:'mastery',name:'Independent Mastery',description:'Master an interactive lesson independently.',icon:'gem',metric:'masteredTopics',target:1,reward:15},
 {id:'elite',name:'Academy Elite',description:'Master a lesson and correctly solve 50 different questions.',icon:'graduation-cap',metric:'elite',target:1,reward:0},
 {id:'graph-master',name:'Graph Master',description:'Independently solve three different SAT graph challenges.',icon:'chart',metric:'graphMaster',target:3,reward:10},
 {id:'equation-detective',name:'Equation Detective',description:'Correctly explain three different mathematical mistakes.',icon:'search',metric:'equationDetective',target:3,reward:10},
 {id:'problem-solver',name:'Problem Solver',description:'Correctly solve ten different interactive SAT Math challenges.',icon:'calculator',metric:'problemSolver',target:10,reward:15},
 {id:'arabic-listener',name:'Arabic Listener',description:'Independently understand three different Arabic audio challenges.',icon:'headphones',metric:'arabicListener',target:3,reward:10},
 {id:'conversation-starter',name:'Conversation Starter',description:'Meet the rubric on three distinct Arabic conversation tasks.',icon:'messages',metric:'conversationStarter',target:3,reward:10},
 {id:'fluent-speaker',name:'Fluent Speaker',description:'Meet the rubric on three distinct English speaking prompts.',icon:'mic',metric:'fluentSpeaker',target:3,reward:10},
 {id:'grammar-detective',name:'Grammar Detective',description:'Correctly fix three different English grammar challenges.',icon:'spell-check',metric:'grammarDetective',target:3,reward:10},
 {id:'vocabulary-explorer',name:'Vocabulary Explorer',description:'Independently master three different English vocabulary challenges.',icon:'book-open',metric:'vocabularyExplorer',target:3,reward:10},
];
export function seasonFor(timestamp){const d=new Date(timestamp),year=d.getUTCFullYear(),month=d.getUTCMonth(),id=`${year}-${String(month+1).padStart(2,'0')}`;return {id,name:'Panda Learning Season',startsAt:Date.UTC(year,month,1),endsAt:Date.UTC(year,month+1,1),theme:'observatory',available:true,objectives:[{id:'solve',name:'Solve different questions correctly',metric:'correct',target:30},{id:'complete',name:'Complete learning sessions',metric:'completedRuns',target:5},{id:'master',name:'Master an interactive lesson',metric:'masteredTopics',target:1}],tiers:[{id:'first-light',target:10,productId:'gift-study-star',premium:false},{id:'laurel',target:30,productId:'season-frame',premium:false},{id:'mystery',target:50,productId:null,premium:false,mystery:true},{id:'observatory',target:70,productId:'season-background',premium:true}]};}
function retireUnrequestedRive(s,timestamp){
 // Retire this specific substituted asset. Historical inventory and debits stay
 // intact; no unrelated administrator-created products are overwritten.
 const removed=!!s.products[RETIRED_RIVE_PRODUCT]||!!s.assets[RETIRED_RIVE_ASSET];
 const retiredId=id=>id===RETIRED_RIVE_PRODUCT||isRetiredRiveProduct(s.products[id]);
 for(const collection of [s.customizations,s.previousCustomizations])for(const customization of Object.values(collection||{})){
  for(const slot of ['background','frame','badge','nameDecoration','skin'])if(retiredId(customization[slot]))customization[slot]=null;
  if(Array.isArray(customization.gifts))customization.gifts=customization.gifts.filter(id=>!retiredId(id));
 }
 for(const room of Object.values(s.rooms||{}))if(Array.isArray(room.decorations))room.decorations=room.decorations.filter(id=>!retiredId(id));
 // Refund the amount actually charged, including any former custom price.
 // Each reversal references its original debit so transaction retries are safe.
 for(const purchase of s.ledger.filter(entry=>entry.type==='spend'&&entry.reference===RETIRED_RIVE_PRODUCT&&Number.isSafeInteger(entry.amount)&&entry.amount<0)){
  if(s.ledger.some(entry=>entry.type==='refund'&&entry.reference==='retired-product:'+RETIRED_RIVE_PRODUCT&&entry.reversalOf===purchase.id))continue;
  const amount=-purchase.amount,w=s.wallets[purchase.learnerId]??={balance:0,earned:0,spent:0,debt:0,frozen:false},debtPaid=Math.min(w.debt,amount),net=Math.min(amount-debtPaid,Number.MAX_SAFE_INTEGER-w.balance),overflowAmount=amount-debtPaid-net;
  w.debt-=debtPaid;w.frozen=w.debt>0;w.balance+=net;
  s.ledger.push({id:'ledger_'+(++s.sequence),learnerId:purchase.learnerId,type:'refund',amount:net,grossAmount:amount,debtPaid,balanceAfter:w.balance,description:'Removed unrequested Rive collectible',at:timestamp,reference:'retired-product:'+RETIRED_RIVE_PRODUCT,reversalOf:purchase.id,...(overflowAmount?{overflowAmount}:{})});
 }
 delete s.products[RETIRED_RIVE_PRODUCT];delete s.assets[RETIRED_RIVE_ASSET];
 if(removed)s.audit.push({id:'audit_'+(++s.sequence),actor:'configuration',action:'catalog.retire',target:RETIRED_RIVE_PRODUCT,reason:'User requested only the six supplied Rive Marketplace assets',at:timestamp,details:{assetId:RETIRED_RIVE_ASSET}});
}
export function migratePremiumState(previous,timestamp){
 if(previous&&previous.version!==PREMIUM_VERSION)throw Object.assign(new Error('Unsupported Premium schema version.'),{status:503});
 if(previous){
  // Ship newly verified built-ins to existing wallets without replacing purchases,
  // prices, customizations or explicit administrator catalog/asset decisions.
  previous.assets??={};previous.products??={};
  for(const asset of INITIAL_ASSETS){
   const saved=previous.assets[asset.id],assetManaged=previous.audit?.some(entry=>entry.action==='asset.update'&&entry.target===asset.id),productId='rive-'+asset.id;
   const upgraded=!assetManaged&&asset.status==='ready'&&saved&&['pending','asset-pending'].includes(saved.status)&&!saved.localPath;
   if(!saved||upgraded)previous.assets[asset.id]=structuredClone(asset);
   if(!previous.products[productId])previous.products[productId]=riveProduct(asset);
   else if(upgraded&&!previous.audit?.some(entry=>entry.action==='catalog.update'&&entry.target===productId))previous.products[productId]={...previous.products[productId],available:true,description:riveProduct(asset).description};
  }
  retireUnrequestedRive(previous,timestamp);
  return previous;
 }
 const products=Object.fromEntries(INITIAL_PRODUCTS.map(p=>[p.id,{...p}]));
 for(const asset of INITIAL_ASSETS)products['rive-'+asset.id]=riveProduct(asset);
 const season=seasonFor(timestamp);
 return {version:PREMIUM_VERSION,migratedAt:timestamp,sequence:0,profiles:{},wallets:{},ledger:[],products,assets:Object.fromEntries(INITIAL_ASSETS.map(x=>[x.id,structuredClone(x)])),packages:Object.fromEntries(INITIAL_PACKAGES.map(x=>[x.id,{...x}])),plans:Object.fromEntries(INITIAL_PLANS.map(x=>[x.id,structuredClone(x)])),inventory:{},customizations:{},previousCustomizations:{},rooms:{},subscriptions:{},payments:{},paymentReferences:{},webhookEvents:{},donations:{},privacy:{},seasons:{[season.id]:season},progress:{},achievementUnlocks:{},gifts:{},idempotency:{},rateLimits:{},audit:[]};
}
