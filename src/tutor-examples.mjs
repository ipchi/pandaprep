// Authored examples for the current concept, separate from assessment answers.
// Numbers are computed from the model, not copied from a student's question.
const costScenes=[
 {id:'skates',title:'Konkida uchish',item:'maydonga kirish to‘lovi',unit:'soat',each:'har soat uchun'},
 {id:'gym',title:'Sport zalidagi mashg‘ulot',item:'ro‘yxatdan o‘tish to‘lovi',unit:'mashg‘ulot',each:'har mashg‘ulot uchun'},
 {id:'cake',title:'Tort buyurtmasi',item:'yetkazish to‘lovi',unit:'bo‘lak',each:'har bir bo‘lak uchun'},
 {id:'photos',title:'Suratlarni chiqarish',item:'albom muqovasi narxi',unit:'surat',each:'har bir surat uchun'},
 {id:'parcel',title:'Posilkani jo‘natish',item:'qadoqlash narxi',unit:'kg',each:'har kilogramm uchun'},
 {id:'art',title:'Rasm chizish to‘plami',item:'qutining narxi',unit:'qalam',each:'har bir qalam uchun'},
];
const growthScenes=[
 {id:'savings',title:'Jamg‘arma',unit:'hafta',output:'ming so‘m',story:'Har hafta bir xil miqdorda pul jamg‘arasan.'},
 {id:'reading',title:'Kitob mutolaasi',unit:'kun',output:'bet',story:'Har kuni bir xil miqdorda yangi bet o‘qiysan.'},
 {id:'tickets',title:'Konsert chiptalari',unit:'chipta',output:'ming so‘m',story:'Bir xil narxdagi chiptalar uchun tushum har sotuvda bir xil oshadi.'},
 {id:'stairs',title:'Zinapoyaga chiqish',unit:'pog‘ona',output:'sm',story:'Har bir pog‘onaning balandligi bir xil.'},
 {id:'chairs',title:'Zaldagi stullar',unit:'qator',output:'stul',story:'Har yangi qatorga bir xil sondagi stul qo‘shiladi.'},
 {id:'crates',title:'Hosilni joylash',unit:'yashik',output:'kg',story:'Har bir yashikka bir xil og‘irlikdagi meva joylanadi.'},
];
const rateScenes=[
 {id:'printer',title:'Printer tezligi',unit:'daqiqa',output:'varaq',story:'Printer kuzatilgan vaqt davomida bir xil tezlikda chop etmoqda.'},
 {id:'bicycle',title:'Velosiped safari',unit:'daqiqa',output:'metr',story:'Velosipedchi shu qisqa yo‘lakda o‘zgarmas tezlikda yurmoqda.'},
 {id:'tap',title:'Idishni to‘ldirish',unit:'daqiqa',output:'litr',story:'Jo‘mrakdan har daqiqada bir xil miqdorda suv oqadi.'},
 {id:'packing',title:'Buyurtmalarni tayyorlash',unit:'soat',output:'buyurtma',story:'Ustaxona shu davrda har soatda bir xil sondagi buyurtmani tayyorlaydi.'},
 {id:'beads',title:'Munchoq terish',unit:'qator',output:'munchoq',story:'Har yangi qatorga bir xil sondagi munchoq teriladi.'},
 {id:'tiles',title:'Plitka yotqizish',unit:'yo‘lak',output:'plitka',story:'Bir xil uzunlikdagi har yo‘lakka teng sondagi plitka kerak.'},
];
const modelScenes=[
 {id:'parking',title:'Avtoturargoh jadvali',unit:'soat',output:'ming so‘m',story:'Avtoturargoh narxi boshlang‘ich to‘lov va soatbay to‘lovdan iborat.'},
 {id:'candles-order',title:'Sham buyurtmalari',unit:'sham',output:'ming so‘m',story:'Sovg‘a qutisi bir marta, shamlar esa donalab hisoblanadi.'},
 {id:'bus',title:'Avtobusdagi odamlar',unit:'bekat',output:'kishi',story:'Bu misolda hech kim tushmaydi va har bekatda bir xil sondagi kishi minadi.'},
 {id:'game-score',title:'O‘yindagi ballar',unit:'bosqich',output:'ball',story:'Boshlang‘ich bonus bor. Har tugallangan bosqich teng ball beradi.'},
 {id:'stamps',title:'Markalar kolleksiyasi',unit:'hafta',output:'marka',story:'Dastlab bir nechta marka bor. Har hafta teng sondagi yangi marka qo‘shiladi.'},
 {id:'distance',title:'Yetkazib berish yo‘li',unit:'soat',output:'km',story:'Kuryer kuzatuv boshlanguncha ham yo‘l yurgan va keyin o‘zgarmas tezlikda davom etgan.'},
];
const decreasingScenes=[
 {id:'battery',title:'Telefon quvvati',unit:'daqiqa',output:'%',start:[70,90],rate:[2,4],story:'Shu qisqa o‘yin davomida quvvat har daqiqada bir xil foiz punktiga kamaymoqda.'},
 {id:'fuel',title:'Bakdagi yoqilg‘i',unit:'10 km',output:'litr',start:[40,60],rate:[1,3],story:'Bu modelda har 10 km yo‘l bir xil miqdorda yoqilg‘i sarflaydi.'},
 {id:'candle',title:'Yonayotgan sham',unit:'soat',output:'sm',start:[20,30],rate:[1,2],story:'Bu modelda sham har soatda bir xil uzunlikka qisqaradi.'},
 {id:'flour',title:'Nonvoyxonadagi un',unit:'partiya',output:'kg',start:[50,80],rate:[2,5],story:'Har partiya non uchun bir xil miqdorda un sarflanadi.'},
 {id:'flowers',title:'Gullarni sug‘orish',unit:'tuvak',output:'litr',start:[30,50],rate:[1,3],story:'Har tuvakka teng miqdorda suv quyilgani uchun idishdagi suv kamayadi.'},
 {id:'ribbon',title:'Sovg‘a lentasi',unit:'sovg‘a',output:'metr',start:[25,40],rate:[1,2],story:'Har bir sovg‘a uchun teng uzunlikdagi lenta kesiladi.'},
];
export const exampleKinds=['slope','rate','intercept','evaluate','table','reverse','transfer'];
const banks={slope:growthScenes,rate:rateScenes,intercept:costScenes,evaluate:costScenes,table:modelScenes,reverse:costScenes,transfer:decreasingScenes};
const offsets={slope:0,rate:0,intercept:1,evaluate:2,table:0,reverse:3,transfer:0};
const format=n=>new Intl.NumberFormat('uz-UZ').format(n);
function hash(text){let h=2166136261;for(const c of text){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
export function exampleKind({skill,conceptType,stage,prompt}){
 if(stage==='transfer')return 'transfer';
 if(exampleKinds.includes(conceptType))return conceptType;
 // Existing saved sessions predate conceptType. Recognize only our authored templates.
 if(skill==='slope'&&prompt?.includes('rate of change of y with respect to x'))return 'rate';
 if(skill==='evaluate'&&prompt?.startsWith('A print shop charges'))return 'reverse';
 return {slope:'slope',intercept:'intercept',evaluate:'evaluate',model:'table'}[skill]||'slope';
}
export function createTutorExample(context,ordinal=0){
 const kind=exampleKind(context),bank=banks[kind],variant=(ordinal+offsets[kind])%bank.length,scene=bank[variant];
 let seed=hash(`${context.questionId||context.skill}:${kind}:${ordinal}`);
 const integer=(min,max)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return min+seed%(max-min+1)};
 let m=integer(2,6),b=integer(6,16),x=integer(2,6),story,steps,focus,result;
 const cost=['intercept','evaluate','reverse'].includes(kind);if(cost){m*=1000;b*=1000;}
 const y=m*x+b,unit=cost?'so‘m':scene.output;let data;
 if(kind==='intercept'){
  story=`${scene.title}: ${scene.item} ${format(b)} so‘m, ${scene.each} esa ${format(m)} so‘m. Hali xizmatdan foydalanmasang, boshlang‘ich to‘lov qancha?`;
  result=b;steps=[`Miqdor x = 0. Takrorlanuvchi qism: ${format(m)} × 0 = 0.`,`Jami: 0 + ${format(b)} = ${format(b)} so‘m.`];focus='b — x = 0 dagi qiymat. U har birlik uchun qayta to‘lanmaydi.';
 }else if(kind==='evaluate'){
  story=`${scene.title}: ${scene.item} ${format(b)} so‘m. ${scene.each} ${format(m)} so‘m. ${x} ${scene.unit} uchun jami qancha?`;
  result=y;steps=[`Miqdor uchun: ${format(m)} × ${x} = ${format(m*x)} so‘m.`,`Boshlang‘ich to‘lov bilan: ${format(m*x)} + ${format(b)} = ${format(y)} so‘m.`];focus='Qiymat topish: avval x ni m ga ko‘paytir, keyin b ni bir marta qo‘sh.';
 }else if(kind==='reverse'){
  story=`${scene.title}: ${scene.item} ${format(b)} so‘m, ${scene.each} ${format(m)} so‘m. Jami ${format(y)} so‘m to‘landing. Miqdor necha ${scene.unit}?`;
  result=x;steps=[`Bir martalik qismni ayir: ${format(y)} − ${format(b)} = ${format(m*x)} so‘m.`,`Qolganini birlik narxiga bo‘l: ${format(m*x)} / ${format(m)} = ${x}.`];focus='Noma’lum x ni topish uchun qo‘shish va ko‘paytirish amallarini teskari tartibda bajaramiz.';
 }else if(kind==='slope'){
  story=`${scene.story} Boshlang‘ich qiymat ${b} ${unit}, har ${scene.unit} esa yana ${m} ${unit} qo‘shadi. ${x} va ${x+1} birlikni solishtir.`;
  result=m;data=[{x,y},{x:x+1,y:y+m}];steps=[`${x} birlikda ${y} ${unit}; ${x+1} birlikda ${y+m} ${unit}.`,`Farq: ${y+m} − ${y} = ${m} ${unit}. Miqdor faqat 1 birlikka oshdi.`];focus=`m = ${m} ${unit} / ${scene.unit} — har qo‘shimcha birlikdagi o‘zgarish. b tezlikni o‘zgartirmaydi.`;
 }else if(kind==='rate'||kind==='table'){
  const x1=integer(1,2),dx=integer(3,5),x2=x1+dx,y1=m*x1+b,y2=m*x2+b;data=[{x:x1,y:y1},{x:x2,y:y2}];
  story=`${scene.story} ${x1} ${scene.unit} uchun ${y1} ${unit}, ${x2} ${scene.unit} uchun ${y2} ${unit} kuzatildi. ${kind==='rate'?'Bir birlikdagi o‘zgarishni topamiz.':'Bu ikki kuzatuvdan model tuzamiz.'}`;
  result=kind==='rate'?m:b;steps=[`O‘zgarish: Δy = ${y2} − ${y1} = ${y2-y1}; Δx = ${x2} − ${x1} = ${dx}.`,`Tezlik m = ${y2-y1} / ${dx} = ${m} ${unit} / ${scene.unit}.`];
  if(kind==='table')steps.push(`Boshlanish b = ${y1} − ${m} × ${x1} = ${b}. Model y = ${m}x + ${b}.`);
  focus=kind==='rate'?'Faqat y lar farqi yetmaydi: nechta birlik o‘tilganiga ham bo‘lamiz.':'Ikki kuzatuvdan avval m, keyin b topiladi. Model ikkala qiymatga ham mos kelishi kerak.';
 }else{
  b=integer(...scene.start);m=-integer(...scene.rate);result=b+m*x;data=[{x:0,y:b},{x,y:result}];
  story=`${scene.story} Boshida ${b} ${unit} bor. Har ${scene.unit} ${-m} ${unit} sarflanadi. ${x} birlikdan keyin qancha qoladi?`;
  steps=[`Sarflangan miqdor: ${-m} × ${x} = ${-m*x} ${unit}.`,`Qolgan: ${b} − ${-m*x} = ${result} ${unit}.`];focus=`Kamayishda m manfiy: m = ${m}. Model y = ${b} − ${-m}x; x oshgan sari y kamayadi.`;
 }
 return {id:`${kind}:${scene.id}:${ordinal}:${seed}`,kind,sceneId:scene.id,title:scene.title,story,steps,focus,model:{m,b,x,unit:unit||scene.output},result,...(data?{data}:{} )};
}
export class TutorExamplePicker{
 constructor(storage){this.storage=storage;this.counts={};this.lastScene=null;try{const saved=JSON.parse(storage?.getItem('pandaprep-tutor-examples-v1')||'{}');for(const kind of exampleKinds)if(Number.isSafeInteger(saved?.counts?.[kind])&&saved.counts[kind]>=0)this.counts[kind]=saved.counts[kind]%1000000;this.lastScene=typeof saved?.lastScene==='string'?saved.lastScene:null}catch{}}
 next(context){const kind=exampleKind(context);let count=this.counts[kind]||0,example=createTutorExample(context,count);if(example.sceneId===this.lastScene)example=createTutorExample(context,++count);this.counts[kind]=count+1;this.lastScene=example.sceneId;try{this.storage?.setItem('pandaprep-tutor-examples-v1',JSON.stringify({counts:this.counts,lastScene:this.lastScene}))}catch{}return example;}
}
