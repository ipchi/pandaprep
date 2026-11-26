import mathContent from '../src/content.json' with {type:'json'};
import languageContent from '../src/language-content.json' with {type:'json'};

const aliases={
 m01:['daraja','darajalar','ildiz','kvadrat ildiz','exponent','radical'],m02:['foiz','foizlar','percent','chegirma'],m03:['o‘sish','osish','linear growth','exponential'],m04:['proporsiya','nisbat','proportion'],m05:['tezlik','birlik tezligi','rate'],m06:['ifoda','algebraik ifoda','expression'],m07:['tenglama','tenglik','equation'],m08:['tenglamani yechish','qadamli tenglama'],m09:['sistema','tenglamalar sistemasi','system of equations'],m10:['tengsizlik','inequality'],m11:['matnli masala','word problem','real-world'],m12:['to‘g‘ri chiziq','togri chiziq','line'],m13:['chiziqli model','linear model'],m14:['funksiya','function'],m15:['kvadrat tenglama','kvadrat funksiya','quadratic'],m16:['ko‘phad','sintetik bo‘lish','polynomial division'],m17:['kompleks son','complex number'],m18:['absolyut qiymat','absolute value'],m19:['burchak','angle'],m20:['uchburchak','triangle'],m21:['aylana','doira','circle'],m22:['trigonometriya','sinus','kosinus','trigonometry'],m23:['ma’lumotlar','data'],m24:['ehtimollik','probability'],m25:['o‘rtacha','mediana','average','median'],m26:['statistika','so‘rovnoma','statistics'],m27:['hajm','volume'],
 'en-g-perfect-past':['present perfect','past simple','hozirgi tugallangan','o‘tgan zamon'],
};
const localExercises={
 m01:{question:'2² + √9 nechaga teng?',answer:'7',explain:'2² = 2×2 = 4, √9 = 3. So‘ng 4+3=7.',next:{question:'3² + √16 nechaga teng?',answer:'13',explain:'3² = 9, √16 = 4. So‘ng 9+4=13.'}},
 m02:{question:'200 000 so‘mlik narsaga 10% chegirma berildi. Yangi narx qancha?',answer:'180000',explain:'10% of 200 000 = 20 000 so‘m chegirma. 200 000−20 000=180 000 so‘m.',next:{question:'80 000 so‘mlik kiyimga 25% chegirma berildi. Yangi narx qancha?',answer:'60000',explain:'25% — to‘rtdan bir. 80 000÷4=20 000 so‘m chegirma; 80 000−20 000=60 000.'}},
 m03:{question:'3, 6, 9, 12, ... Keyingi son nima?',answer:'15',explain:'Har safar 3 qo‘shilgan: 12+3=15.'},
 m04:{question:'Limonadga 2 stakan suv va 1 stakan sirop kerak. 8 stakan suvga necha stakan sirop kerak?',answer:'4',explain:'Suv 2 dan 8 ga 4 baravar oshdi. Nisbatni saqlash uchun sirop ham 1×4=4 stakan bo‘ladi.',next:{question:'Suv va sirop nisbati 3:2. 12 stakan suvga qancha sirop kerak?',answer:'8',explain:'3 stakan suvga 2 stakan sirop kerak. Suv 12 bo‘lishi uchun 3×4 qilamiz, demak sirop ham 2×4=8 stakan.'}},
 m05:{question:'Velosipedchi 2 soatda 30 km yursa, tezligi soatiga necha km?',answer:'15',explain:'Tezlik = masofa ÷ vaqt = 30÷2 = 15 km/soat.'},
 m06:{question:'2x + 3x + 4 ifodasini soddalashtir.',answer:'5x+4',explain:'2x va 3x bir xil x hadlari, shuning uchun koeffitsiyentlarini qo‘shamiz: 2+3=5. 4 esa alohida qoladi.'},
 m07:{question:'Tarozi teng: x + 3 = 8. x nechaga teng?',answer:'5',explain:'Ikki tomondan 3 ayirsak, x=8−3=5.',next:{question:'2x + 4 = 14. x ni top.',answer:'5',explain:'Ikkala tomondan 4 ayiramiz: 2x=10. Keyin 2 ga bo‘lamiz: x=5.'}},
 m09:{question:'x+y=10 va x−y=2. x ni top.',answer:'6',explain:'Ikki tenglamani qo‘shamiz: 2x=12, demak x=6.'},
 m10:{question:'2x + 1 < 9. x nechadan kichik?',answer:'4',explain:'Ikki tomondan 1 ayirib, 2x<8 olamiz. Keyin 2 ga bo‘lamiz: x<4.'},
 m11:{question:'4 ta ruchka 20 000 so‘m. Bitta ruchka qancha turadi?',answer:'5000',explain:'Bir ruchka narxi jami narxni soniga bo‘lish bilan topiladi: 20 000÷4=5 000 so‘m.'},
 m14:{question:'f(x)=2x+3 bo‘lsa, f(4) ni top.',answer:'11',explain:'x o‘rniga 4 qo‘yamiz: 2×4+3=8+3=11.',next:{question:'g(x)=3x−2 bo‘lsa, g(5) ni top.',answer:'13',explain:'x o‘rniga 5 qo‘yamiz: 3×5−2=15−2=13.'}},
 m18:{question:'|−5| nechaga teng?',answer:'5',explain:'Absolyut qiymat noldan masofa. −5 noldan 5 birlik uzoqda.'},
 m20:{question:'Uchburchakning ikki burchagi 60° va 70°. Uchinchi burchagi necha gradus?',answer:'50',explain:'Uchburchak burchaklari yig‘indisi 180°. 180−60−70=50°.'},
 m24:{question:'Qopda 10 ta shar bor, 2 tasi qizil. Qizil shar olish ehtimoli necha foiz?',answer:'20%',explain:'2 ta qulay sharni jami 10 taga bo‘lamiz: 2/10=0.2=20%.'},
 m25:{question:'4, 6, 8 sonlarining o‘rtacha qiymatini top.',answer:'6',explain:'Yig‘amiz: 4+6+8=18. Uchta son bor, 18÷3=6.'},
 fraction:{question:'Pitsa 4 teng bo‘lakka bo‘lindi. 2 bo‘lagini yesak, kasrni qisqartirib yoz.',answer:'1/2',explain:'2/4 kasrining surat va maxrajini 2 ga bo‘lamiz: 2/4 = 1/2. Bu pitsaning yarmi.'},
 arithmetic:{question:'18 ta konfetni 3 bolaga teng bo‘lib bersak, har biri nechtadan oladi?',answer:'6',explain:'Teng taqsimlash — bo‘lish: 18÷3=6 ta konfet.'},
};
const allLocalExercises=Object.values(localExercises).flatMap(x=>[x,...(x.next?[x.next]:[])]);
const tidy=s=>String(s||'').toLocaleLowerCase('uz-Latn').replace(/[ʻʼ’`]/g,"'").replace(/\s+/g,' ').trim();
const fmt=n=>new Intl.NumberFormat('uz-UZ',{maximumFractionDigits:2}).format(n);
function equivalentAnswer(input,expected){
 const normalize=x=>tidy(x).replace(/\s/g,'').replace(/[$%]/g,'').replace(/,/g,'.').replace(/^x[<>=]/,'').replace(/x=/g,'');
 const a=normalize(input),b=normalize(expected);if(a===b)return true;
 const numeric=x=>{if(!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:\/[-+]?(?:\d+(?:\.\d*)?|\.\d+))?$/.test(x))return NaN;const z=x.split('/').map(Number);return z.length===2&&z[1]!==0?z[0]/z[1]:z[0]};
 const n=numeric(a),m=numeric(b);return Number.isFinite(n)&&Number.isFinite(m)&&Math.abs(n-m)<1e-8;
}
const asksExplain=s=>/(tushuntir|o'rgat|orgat|nima\s+(degani|bu)|qanday\s+(ishlaydi|yechiladi)|mavzu|misol\s+(ber|bilan)|explain|teach)/i.test(s);
function topicFor(text){
 const q=tidy(text);let best=null,score=0;
 if(/arab tili|arabic|arabcha/.test(q))return languageContent.topics.find(t=>t.curriculum==='ar');
 if(/ingliz tili|english language|inglizcha/.test(q))return languageContent.topics.find(t=>t.curriculum==='en');
 for(const t of [...mathContent.topics,...languageContent.topics]){
  const terms=[t.id,t.title,t.subtitle,...(aliases[t.id]||[])].map(tidy).filter(x=>x.length>2);
  const hits=terms.filter(term=>q.includes(term));const n=hits.reduce((a,b)=>a+b.length,0);
  if(n>score){score=n;best=t;}
 }
 if(best)return best;
 if(/kasr|surat|maxraj|fraction/.test(q))return {id:'fraction',title:'Kasrlar',subtitle:'Butunning teng bo‘laklari'};
 if(/arifmetik|qo.shish|ayirish|ko.paytirish|bo.lish|addition|multiplication/.test(q))return {id:'arithmetic',title:'Asosiy amallar',subtitle:'Qo‘shish, ayirish, ko‘paytirish va bo‘lish'};
 return null;
}
function topicResponse(text,context={},history=[]){
 if(!asksExplain(text))return null;
 const normalized=tidy(text);
 if(/ingliz tili|english language|inglizcha/.test(normalized))return '🐼 **Ingliz tilidan qaysi mavzuni o‘rganamiz?**\n\n1. Zamonlar — Present Simple, Past Simple, Present Perfect\n2. Artikllar — a, an, the\n3. So‘z boyligi va so‘z konteksti\n4. Gap tuzish va so‘z tartibi\n5. Matnni o‘qib tushunish\n\nMavzu nomini yoz. Avval eng oddiy qoidadan, keyin qisqa misoldan boshlayman.';
 if(/arab tili|arabic|arabcha/.test(normalized))return '🐼 **Arab tilidan qaysi mavzuni o‘rganamiz?**\n\n1. Ismiy jumla — mubtada va xabar\n2. Sifat va otning moslashuvi\n3. Izofa — egalik birikmasi\n4. Tasniya va ko‘plik\n5. Fe’llar va zamonlar\n\nMavzu nomini yoz. Avval sodda qoida va qisqa misoldan boshlayman.';
 if(/mantiq|topishmoq|jumboq/.test(normalized))return '🐼 **Mantiqiy savolni yechishning oson yo‘li**\n\n1. Shartda aniq nima deyilganini ajrat.\n2. Sonlar va ortiqcha chalg‘ituvchi ma’lumotni tekshir.\n3. Javobni topgach, uni shartga qayta qo‘yib ko‘r.\n\nMasalan, “tovuq ikki oyog‘ida 12 kg, bir oyog‘ida qancha?” deyilsa, oyoqlar soni vaznni o‘zgartirmaydi.\n\n**Sinab ko‘r:** 1 kg temir og‘irmi yoki 1 kg paxta? Javobni va sababini yoz.';
 const topic=topicFor(text);if(!topic)return null;
 const langTopic=languageContent.topics.find(t=>t.id===topic.id);
 if(langTopic){
  const example=langTopic.examples?.[0],mistake=langTopic.mistake;
  return `🐼 **${langTopic.title} — eng sodda tushuncha**\n\n${langTopic.rule}\n\n${example?`**Misol:** “${example.target}”\n${example.meaning?`Ma’nosi: ${example.meaning}\n`:''}${example.reason}`:''}${mistake?`\n\n**Ko‘p uchraydigan xato:** “${mistake.wrong}”. To‘g‘risi: “${mistake.correct}”, chunki ${mistake.reason}`:''}\n\n**Endi o‘zing sinab ko‘r:** ${langTopic.examples?.[1]?.target||'Shu qoidaga mos bitta yangi gap tuz.'} Javobingni yubor, birga tekshiramiz.`;
 }
 const baseExercise=localExercises[topic.id],repeated=baseExercise&&history.some(x=>x.role==='assistant'&&x.content?.includes(baseExercise.question)),localExercise=repeated&&baseExercise.next?baseExercise.next:baseExercise;
 const question=localExercise?null:(mathContent.questions.filter(x=>x.topic===topic.id&&x.difficulty==='easy').sort((a,b)=>a.prompt.length-b.prompt.length)[0]||mathContent.questions.find(x=>x.topic===topic.id));
 const exp=question?.explanation||topic.subtitle||topic.title;
 const options=question?.options||[];
 const exercise=localExercise?.question||(question?`${question.prompt}${options.length?`\n${options.map((v,i)=>`${'ABCD'[i]}. ${v}`).join(' · ')}`:''}`:'');
 const simpler={fraction:'Kasr butunning teng bo‘laklarini bildiradi. Pizza 4 teng bo‘lakka bo‘linsa, 1 bo‘lak 1/4; 2 bo‘lak esa 2/4 — bu pizzaning yarmi.',arithmetic:'Qo‘shish miqdorlarni birlashtiradi, ayirish farqni topadi, ko‘paytirish teng guruhlarni qisqa yozadi, bo‘lish esa teng taqsimlaydi.',m01:'Daraja — bir sonni o‘ziga qayta-qayta ko‘paytirish. Masalan, 2³ = 2×2×2. Ildiz esa shu amalning teskarisi.',m02:'Foiz “har 100 tadan nechta” degani. 100 so‘mning 10 foizi 10 so‘m. Avval 1 foizni topamiz, keyin kerakli foiz soniga ko‘paytiramiz.',m04:'Proporsiya — ikki nisbat teng bo‘lishi. Retseptda suv va sirop nisbati 2:1 bo‘lsa, hammasini ikki baravar qilsak 4:2 bo‘ladi; ta’m nisbati o‘zgarmaydi.',m05:'Tezlikni topish uchun masofani vaqtga bo‘lamiz. 30 km ni 2 soatda yursak, 30÷2 = 15 km/soat.',m07:'Tenglama — tarozi kabi: chap va o‘ng tomon teng. Noma’lumni yolg‘iz qoldirish uchun ikki tomonga ham bir xil amal qilamiz; shunda tenglik buzilmaydi.',m11:'Matnli masalada avval nimani topish kerakligini belgila. Uni x deb atab, gapdagi ma’lumotlardan tenglama tuzamiz. Oxirida javobni savol shartiga qayta qo‘yib tekshiramiz.',m14:'Funksiyani “kirish-chiqish mashinasi” deb tasavvur qil. Sonni kiritasan, qoida ishlaydi va bitta natija chiqadi. Masalan, f(x)=2x+3 bo‘lsa, x=4 kiritganda avval 4×2, keyin 3 qo‘shiladi.',m18:'Absolyut qiymat — sonning noldan masofasi. Masofa manfiy bo‘lmaydi: |−5|=5.',m24:'Ehtimollik — qulay natijalar sonining barcha mumkin bo‘lgan natijalar soniga nisbati. Masalan, 10 shar ichida 2 qizil bo‘lsa, qizil chiqish ehtimoli 2/10 = 20%.',m25:'O‘rtacha qiymat uchun sonlarni qo‘shib, nechta son bo‘lsa shunga bo‘lamiz. Mediana esa tartiblangan ro‘yxatning o‘rtasidagi qiymat.'};
 const intro=simpler[topic.id]||`${topic.title}: ${exp}`;
 return `🐼 **${topic.subtitle||topic.title} — sodda tushuntirish**\n\n${intro}\n\n${exp!==intro?`**Qoidani misolda ko‘ramiz:** ${exp}\n\n`:''}${exercise?`**Endi sen urinib ko‘r:**\n${exercise}\nJavobni hozir aytmayman. Qaysi qadamdan boshlashni yoz, men tekshiraman.`:`**Tekshiruv:** Shu qoidani o‘z so‘zing bilan bitta jumlada aytib ko‘r.`}`;
}

export function localTutorReply({message,mode='simple',history=[],context={}}){
 const q=tidy(message);
 if(/^(salom|assalomu alaykum|hello|hi)[!. ]*$/.test(q))return '🐼 Salom! Qaysi mavzuni birga o‘rganamiz? Foiz, kasr, tenglama yoki mantiqiy savoldan tanla.';
 if(/ronaldo|messi/.test(q)&&/kim|who|haqida/.test(q))return '🐼 Men PandaPrep’ning o‘quv yordamchisiman. Keling, darsga qaytamiz: qaysi mavzu yoki mantiqiy savolni ko‘rib chiqamiz?';
 if(/tovuq/.test(q)&&/(oyoq|oyog)/.test(q)&&/(kg|kilo|og'ir|ogir)/.test(q)){
  const amount=q.match(/(\d+(?:[,.]\d+)?)\s*(?:kg|kilo)/)?.[1];
  if(amount)return `🐼 **Javob: ${amount.replace(',','.')} kg.** Tovuq bir yoki ikki oyog‘ida turgani vaznini o‘zgartirmaydi. Oyoqlar soni boshqa, og‘irlik esa tovuqning jami massasidir.`;
 }
 if(/(temir|paxta|jun|tosh).*(og'ir|ogir|kg).*(og'ir|ogir|kg)/.test(q)&&/1\s*kg|bir\s*kilo|kilogram/.test(q))return '🐼 **Ikkalasi teng — 1 kg.** Temir zichroq, paxta esa ko‘proq joy egallaydi, lekin berilgan og‘irlik bir xil.';
 if(/xo.ro/.test(q)&&/(tuxum|egg)/.test(q))return '🐼 **Xo‘roz tuxum qo‘ymaydi.** Tuxum qo‘yadigan tovuq — urg‘ochi qush; “xo‘roz” so‘zi savoldagi chalg‘ituvchi joy.';
 if(/ikkinchi\s*o.rin|2.?o.rin|ikkinchi\s*bo.lib/.test(q)&&/(quvib|o.zib|poyga)/.test(q))return '🐼 **Ikkinchi o‘rinda bo‘lasan.** Ikkinchi yuguruvchini quvib o‘tsang, aynan uning o‘rnini egallaysan; birinchidan hali o‘tmagansan.';
 if(/3\s*(?:ota|kishi|odam).*(2\s*(?:ota|kishi|odam))|ikki\s*ota.*ikki\s*o.g.il/.test(q)&&/(olma|avlod|uchta)/.test(q))return '🐼 **Ular uch kishi bo‘lishi mumkin:** bobo, uning o‘g‘li va nabirasi. O‘rtadagi odam bir vaqtning o‘zida ham o‘g‘il, ham ota.';
 if(/har\s*oy|oylarda|oyda/.test(q)&&/(28\s*kun|necha\s*kun)/.test(q))return '🐼 **12 ta oyda ham kamida 28 kun bor.** Topishmoq “aynan 28 kun” demayapti; barcha oylarda 28-kun keladi.';
 if(/\?/.test(message)&&/(keyin|navbatdagi|davom)/.test(q)){
  const nums=[...message.matchAll(/-?\d+/g)].map(x=>Number(x[0]));
  if(nums.length>=3&&nums.length<=7){const ds=nums.slice(1).map((x,i)=>x-nums[i]);
   if(ds.every(x=>x===ds[0]))return `🐼 **Keyingi son: ${nums.at(-1)+ds[0]}.** Har safar ${ds[0]>=0?'':'−'}${Math.abs(ds[0])} qo‘shilyapti (${nums.join(', ')}), demak shu qoidani davom ettiramiz.`;
   if(nums.slice(1).every((x,i)=>nums[i]!==0&&x/nums[i]===nums[1]/nums[0])){const ratio=nums[1]/nums[0];return `🐼 **Keyingi son: ${nums.at(-1)*ratio}.** Har safar ${ratio} ga ko‘paytirilmoqda (${nums.join(', ')}).`}
   const fib=nums.slice(2).every((x,i)=>x===nums[i]+nums[i+1]);if(fib)return `🐼 **Keyingi son: ${nums.at(-1)+nums.at(-2)}.** Har bir yangi son oldingi ikkita sonning yig‘indisi (${nums.join(', ')}).`;
   const second=ds.slice(1).map((x,i)=>x-ds[i]);if(second.length>=2&&second.every(x=>x===second[0])){const nextDiff=ds.at(-1)+second[0],next=nums.at(-1)+nextDiff;return `🐼 **Eng sodda qoida bo‘yicha keyingi son: ${next}.** Qo‘shilayotgan farqlar ${ds.join(', ')}; har safar farq ${second[0]} taga oshadi, demak keyingi safar ${nextDiff} qo‘shiladi.`;}
   if(ds.length>=4&&ds.every((x,i)=>x===ds[i%2])){const next=nums.at(-1)+ds[ds.length%2];return `🐼 **Keyingi son: ${next}.** Farqlar navbat bilan ${ds[0]} va ${ds[1]} bo‘lib takrorlanyapti.`;}
  }
 }
 const nums=[...q.matchAll(/\d+(?:[.,]\d+)?/g)].map(x=>Number(x[0].replace(',','.')));
 if(nums.length>=2&&/chegirma/.test(q)&&/%/.test(q)){const [price,percent]=nums;if(percent<=100){const discount=price*percent/100,total=price-discount;return `🐼 **Chegirmadan keyingi narx: ${fmt(total)} so‘m.**\n\nAvval chegirma miqdorini topamiz: ${fmt(price)} × ${fmt(percent)} ÷ 100 = ${fmt(discount)} so‘m. So‘ng uni dastlabki narxdan ayiramiz: ${fmt(price)} − ${fmt(discount)} = ${fmt(total)} so‘m.`;}}
 if(nums.length>=2&&/(ta|dona|ruchka|olma|kitob|qalam)/.test(q)&&/(bittasi|har biri|donas[iy]|necha|qancha)/.test(q)&&/narx|so'm|som|so‘m|turadi/.test(q)){
  const quantity=Number(q.match(/(\d+)\s*(?:(?:ta|dona)\s*)?(?:ruchka|olma|kitob|qalam)/)?.[1]||q.match(/(\d+)\s*(?:ta|dona)\b/)?.[1]),amountText=q.match(/(\d[\d\s]*)\s*(?:so'm|so‘m|som)\b/)?.[1],total=amountText?Number(amountText.replace(/\s/g,'')):NaN;
  if(quantity>0&&Number.isFinite(total)&&total>=quantity){const each=total/quantity;return `🐼 Har birining narxini topish uchun jami narxni buyumlar soniga bo‘lamiz: ${fmt(total)} ÷ ${fmt(quantity)} = **${fmt(each)} so‘m**.`;}
 }
 if(nums.length>=2&&/(teng|taqsim|bo.lib)/.test(q)){
  const total=nums[0],countMatch=q.match(/(\d+)\s*(?:bolaga|bolaga|kishiga|odamga|nafar|guruhga)/),count=Number(countMatch?.[1]||nums[1]);
  if(count>0&&total>=count)return `🐼 Teng taqsimlashda jami miqdorni odamlar soniga bo‘lamiz: ${fmt(total)} ÷ ${fmt(count)} = **${fmt(total/count)} tadan**.`;
 }
 if(nums.length>=2&&/(km|kilometr|masofa)/.test(q)&&/(soat|vaqt)/.test(q)&&/(tezlik|soatiga|har soat)/.test(q)){const speed=nums[0]/nums[1];return `🐼 Tezlik = masofa ÷ vaqt. ${fmt(nums[0])} km ÷ ${fmt(nums[1])} soat = **${fmt(speed)} km/soat**. Tekshiruv: ${fmt(speed)} km/soat × ${fmt(nums[1])} soat = ${fmt(nums[0])} km.`;}
 const lastTutor=[...history].reverse().find(x=>x.role==='assistant'&&x.content);
 if(lastTutor){const exercise=allLocalExercises.find(x=>lastTutor.content.includes(x.question));if(exercise){if(equivalentAnswer(message,exercise.answer)){const nextExercise=exercise.next;return `🐼 **To‘g‘ri!** ${exercise.explain}${nextExercise?"\n\nMana keyingi, biroz qiyinroq misol:":""}${nextExercise?`\n\n**Keyingi misol:** ${nextExercise.question}\nJavobni yoz, birga tekshiramiz.`:""}`;}return `🐼 Hali to‘g‘ri emas, lekin urinib ko‘rganing yaxshi. ${exercise.explain}\n\nEndi sababini ko‘rdingmi? Yana bir marta urinib ko‘r.`;}}
 if(lastTutor&&/Endi o‘zing sinab ko‘r|Endi sen urinib ko‘r/.test(lastTutor.content)){
  const exercise=[...mathContent.questions].find(x=>lastTutor.content.includes(x.prompt));
  if(exercise){
   const choice=message.trim().match(/^([a-d])\.?$/i);
   const picked=choice?exercise.options?.findIndex(x=>x===exercise.options['ABCD'.indexOf(choice[1].toUpperCase())]):exercise.options?.findIndex(x=>tidy(x)===q);
   if(Number.isInteger(picked)&&picked>=0){const correct=picked===exercise.correct;return correct?`🐼 **To‘g‘ri tanlading!** ${exercise.explanation}\n\nYangi savolga o‘tamizmi yoki shu qadamni yana bir misolda ko‘ramizmi?`:`🐼 Hali bu javob to‘g‘ri kelmadi. **Nega:** ${exercise.explanation}\n\nEndi yana bir marta o‘yla: savoldagi qaysi qoida muhim?`;}
  }
 }
 if(asksExplain(message)){const answer=topicResponse(message,context,history);if(answer){const stats=context.progress?.topics?.find(t=>t.topic===topicFor(message)?.id||tidy(t.title)===tidy(topicFor(message)?.title));if(stats?.wrong>=2)return answer.replace('🐼 **',`🐼 Avval bu mavzuda ${stats.wrong} marta xato qilgansan, shuning uchun eng sodda bosqichdan boshlaymiz.\n\n**`);return answer;}}
 if(/mantiq|topishmoq|jumboq|logic|riddle/.test(q))return '🐼 Savolingni ko‘rdim. Bu topishmoq uchun lokal bilimlarimdan ishonchli javob topolmadim, shuning uchun taxmin qilib yubormayman. Yangi topishmoqlarni menga bosqichma-bosqich o‘rgatib qo‘shishimiz mumkin.';
 if(/tushunmadim|boshqa usul|yana tushuntir/.test(q)){const prev=[...history].reverse().find(x=>x.role==='assistant'&&x.content);return prev?`🐼 Boshqa usulni ko‘rib chiqaylik. Bu safar avval kichikroq qismdan boshlaymiz. ${prev.content.slice(0,350)}\n\nQaysi qadamda to‘xtab qolding?`:'🐼 Qaysi mavzu yoki qadam qiyin bo‘ldi? Uni boshqa sodda misol bilan ko‘rsataman.';}
 const answerNumber=Number(q.replace(',','.'));
 if(Number.isFinite(answerNumber)&&history.length>=2){
  const prompt=[...history].reverse().find(x=>x.role==='user'&&/\d*\s*x\s*[+-]\s*\d+\s*=\s*\d+/i.test(x.content||''))?.content;
  const assistant=[...history].reverse().find(x=>x.role==='assistant'&&/Sening navbating/.test(x.content||''))?.content;
  const previousLine=prompt?.match(/(\d*)\s*x\s*([+-])\s*(\d+(?:[.,]\d+)?)\s*=\s*(\d+(?:[.,]\d+)?)/i);
  if(previousLine&&assistant){const k=Number(previousLine[1]||1),c=Number(previousLine[3].replace(',','.')),rhs=Number(previousLine[4].replace(',','.')),next=previousLine[2]==='+'?rhs-c:rhs+c;if(Math.abs(answerNumber-next)<1e-9)return `🐼 **To‘g‘ri!** ${rhs} ${previousLine[2]==='+'?'−':'+'} ${c} = ${next}. Endi $${k}x=${next}$. Ikkala tomonni ${k} ga bo‘lamiz, chunki x ${k} marta olingan. **${k}x ni ${k} ga bo‘lsak, x yolg‘iz qoladi.** Endi ${next} ÷ ${k} ni hisobla — x nechaga teng?`;return `🐼 Bu javob mos kelmadi. O‘ng tomonda ${rhs} ${previousLine[2]==='+'?'−':'+'} ${c} ni hisoblash kerak. Bu amal x yonidagi qo‘shimcha ${c} ni bekor qiladi. Yana bir urinib ko‘r: ${rhs} ${previousLine[2]==='+'?'−':'+'} ${c} = ?`;}
 }
 const line=message.match(/(?:^|\s)(\d*)\s*x\s*([+-])\s*(\d+(?:[.,]\d+)?)\s*=\s*(\d+(?:[.,]\d+)?)/i);
 if(line&&mode==='simple'&&!/(to'liq|batafsil|javobini ayt|yechib ber|full solution)/i.test(q)){
  const c=Number(line[3].replace(',','.')),side=line[2]==='+'?'qo‘shilgan':'ayirilgan';
  return `🐼 **Maqsad:** $x$ ni yolg‘iz qoldirish. Buni tarozidek tasavvur qilamiz: tenglikni saqlash uchun ikki tomonga bir xil amal qilamiz.\n\nAvval $x$ ga ${side} ${c} ni bekor qilaylik. Ikkala tomondan ${line[2]==='+'?'ayiramiz':'qo‘shamiz'}: $${line[1]||1}x = ${line[4]} ${line[2]==='+'?'−':'+'} ${c}$.\n\n**Sening navbating:** o‘ng tomondagi amalni hisobla. Natija nechchi? Javobingni yoz, keyin keyingi qadamni ko‘rsataman.`;
 }
 return null;
}
