import {extraLogicSamples} from './logic-content';
export const satSources={
 structure:'https://satsuite.collegeboard.org/sat/whats-on-the-test/structure',
 rules:'https://satsuite.collegeboard.org/testing-rules/sat',
 calculator:'https://satsuite.collegeboard.org/in-school-assessments/calculator-policy',
 reading:'https://satsuite.collegeboard.org/sat/whats-on-the-test/reading-writing',
 math:'https://satsuite.collegeboard.org/sat/whats-on-the-test/math',
 bluebook:'https://bluebook.collegeboard.org/students/practice',
 officialPractice:'https://satsuite.collegeboard.org/practice/practice-tests'
};
export const satVerifiedOn='11.10.2026';
export const satSections=[
 {id:'rw',name:'Reading & Writing',label:'O‘qish va yozish',questions:54,minutes:64,moduleQuestions:27,moduleMinutes:32},
 {id:'math',name:'Math',label:'Matematika',questions:44,minutes:70,moduleQuestions:22,moduleMinutes:35}
] as const;
export const satRules=[
 {title:'Bluebook ichida topshiriladi',text:'Haqiqiy SAT raqamli Bluebook ilovasida o‘tkaziladi. Qurilmangni oldindan tayyorla va ilovadagi vositalarni sinab ko‘r.',source:satSources.bluebook},
 {title:'Modul tugasa, ortga yo‘l yo‘q',text:'Joriy modulda javoblarni ko‘rib chiqish mumkin. Keyingi modulga o‘tgach, oldingisiga qaytib bo‘lmaydi.',source:satSources.rules},
 {title:'Adaptivlik — modul bo‘yicha',text:'Har bo‘limning birinchi modulidagi natijang ikkinchi modulning qiyinligini belgilaydi.',source:satSources.structure},
 {title:'Javoblar ikki xil bo‘lishi mumkin',text:'Ko‘p savollar variantli. Math savollarining ayrimlarida sonli javobni o‘zing kiritasan.',source:satSources.structure},
 {title:'Kalkulyator faqat Math uchun',text:'Bluebook ichidagi Desmos yoki qoidalarga mos kalkulyator ishlatish mumkin. Reading & Writing’da mumkin emas. CAS funksiyali kalkulyatorlar taqiqlangan.',source:satSources.calculator},
 {title:'Tanaffus ham test qoidalarida',text:'Reading & Writing’dan keyin 10 daqiqa tanaffus bor. Telefon, aqlli soat, saytlar va AI vositalaridan testda ham, tanaffusda ham foydalanish mumkin emas.',source:satSources.rules},
 {title:'Vaqtni oxirigacha ishlat',text:'Haqiqiy SATning standart vaqt rejimida taymer tugashidan oldin testni topshirib ketib bo‘lmaydi. Bluebook mashqlarida esa ertaroq davom etish mumkin.',source:satSources.rules}
];

export type SampleItem={id:string;skill:string;title:string;passage?:string;prompt:string;options?:string[];correct:number;explanation:string};
// Original examples, informed by College Board's public skill descriptions.
// These are not copies of official questions and do not generate a SAT score.
export const satSamples:Record<'rw'|'math'|'drill',SampleItem[]>={
 rw:[
  {id:'rw-inference',skill:'Information and Ideas · Inference',title:'Matndan xulosa chiqarish',passage:'A city replaced several dark roofs with light-colored roofs. During the following summer, the rooms beneath the lighter roofs required less energy for cooling than similar rooms beneath dark roofs. The buildings were otherwise comparable in size and insulation.',prompt:'Which conclusion is best supported by the text?',options:['Light-colored roofs may reduce the energy needed to cool a building.','Dark roofs always make buildings unsafe.','Building size has no effect on cooling needs.','Light-colored roofs eliminate the need for insulation.'],correct:0,explanation:'Matn sovitish uchun kamroq energiya sarflanganini ko‘rsatadi. Qolgan variantlar matndan kuchliroq yoki aloqasiz da’vo qiladi.'},
  {id:'rw-grammar',skill:'Standard English Conventions · Boundaries',title:'Tinish belgisini tanlash',passage:'The museum expanded its evening hours last spring ___ attendance at its weekly lectures increased. The staff now plans to offer more evening events throughout the year.',prompt:'Which choice completes the text so that it conforms to the conventions of Standard English?',options:[',',';','no punctuation',': although'],correct:1,explanation:'Ikki mustaqil gapni nuqtali vergul bog‘laydi. Oddiy vergul comma splice xatosini hosil qiladi.'}
 ],
 math:[
  {id:'math-linear',skill:'Algebra · Linear equations',title:'Xizmat narxini hisoblash',prompt:'A bicycle rental service charges a $6 initial fee plus $4 per hour. The total cost of a rental was $30. For how many hours was the bicycle rented?',options:['4','6','8','9'],correct:1,explanation:'6 + 4h = 30. Demak, 4h = 24 va h = 6 soat.'},
  {id:'math-spr',skill:'Algebra · Student-produced response',title:'Sonli javobni kiritish',prompt:'The function f is defined by f(x) = 3x + 2. If f(a) = 44, what is the value of a?',correct:14,explanation:'3a + 2 = 44 → 3a = 42 → a = 14. Bu namunada variant tanlash o‘rniga javobni kiritasan.'}
 ],
 drill:[
  {id:'drill-percent',skill:'Problem-Solving and Data Analysis · Percentages',title:'Bir ko‘nikma, qisqa mashq',prompt:'A school club had 80 members. Its membership increased by 15%. How many members did the club have after the increase?',options:['88','92','95','100'],correct:1,explanation:'80 × 0.15 = 12. Yangi son: 80 + 12 = 92. Quick Drill faqat qisqa mashq; rasmiy SAT formati emas.'},
  {id:'drill-transition',skill:'Expression of Ideas · Transitions',title:'Fikrlar orasidagi bog‘lanish',passage:'The first prototype was inexpensive to build. ___ it broke after only two uses, so the team chose a stronger material for the next version. The new prototype cost more but lasted much longer.',prompt:'Which choice completes the text with the most logical transition?',options:['Similarly,','However,','For example,','Therefore,'],correct:1,explanation:'Arzon bo‘lish afzallik, tez sinish esa unga qarama-qarshi. However shu zidlikni bildiradi.'}
 ]
};
export const logicLevels=[
 {id:'easy',name:'Oson',description:'Javob tez keladi. To‘g‘risi hammi?',symbol:'01'},
 {id:'hard',name:'Qiyin',description:'Taxminni chetga sur. Dalilga qarab yur.',symbol:'02'},
 {id:'impossible',name:'Impossible',description:'Nomiga aldanma. Yechimi bor.',symbol:'03'}
] as const;
export type LogicLevel=typeof logicLevels[number]['id'];
export const logicSamples:Record<LogicLevel,SampleItem[]>={
 easy:[
  ...extraLogicSamples.easy,
  {id:'logic-race',skill:'Diqqat',title:'Ikkinchi o‘rin paradoksi',prompt:'Poygada ikkinchi o‘rindagi yuguruvchini quvib o‘tding. Hozir nechanchi o‘rindasan?',options:['Birinchi','Ikkinchi','Uchinchi','Aniqlab bo‘lmaydi'],correct:1,explanation:'Sen uning o‘rnini egallading: ikkinchi. Birinchi yuguruvchi hali oldinda.'},
  {id:'logic-printers',skill:'Parallel ishlash',title:'Printerlar majlisi',prompt:'5 ta bir xil printer 5 daqiqada jami 5 ta sahifa chiqaradi. Har biri bir xil tezlikda, mustaqil ishlaydi. 100 ta shunday printer jami 100 ta sahifani necha daqiqada chiqaradi?',options:['1','5','20','100'],correct:1,explanation:'Har printer 5 daqiqada 1 sahifa chiqaradi. 100 tasi bir vaqtda 100 sahifa chiqaradi: yana 5 daqiqa.'}
 ],
 hard:[
  ...extraLogicSamples.hard,
  {id:'logic-boxes',skill:'Cheklovlardan xulosa',title:'Yorliqlar yolg‘on gapirganda',prompt:'Uch qutida faqat olma, faqat apelsin yoki ikkalasi aralash bor. «Olma», «Apelsin», «Aralash» yorliqlarining BARCHASI xato. Bitta qutidan bitta mevani ko‘rib, uchalasini aniqlash uchun qaysi yorliqli qutini tanlaysan?',options:['«Olma»','«Apelsin»','«Aralash»','Istalganini'],correct:2,explanation:'«Aralash» aslida aralash emas. Olingan meva uning sof turini bildiradi; qolgan ikki quti xato yorliqlar orqali aniqlanadi.'},
  {id:'logic-one-truth',skill:'Bayonotlarni tekshirish',title:'Kim pechenyeni oldi?',prompt:'Ali, Vali va Sami orasidan aynan bittasi oxirgi pechenyeni oldi. Ali: «Vali oldi». Vali: «Men olmadim». Sami: «Ali olmadi». Aynan BITTA gap rost bo‘lsa, pechenyeni kim olgan?',options:['Ali','Vali','Sami','Ma’lumot yetarli emas'],correct:0,explanation:'Ali olgan bo‘lsa, faqat Valining gapi rost. Vali yoki Sami olgan deb qarasak, ikkita gap rost bo‘lib qoladi.'}
 ],
 impossible:[
  ...extraLogicSamples.impossible,
  {id:'logic-doors',skill:'Shartli ehtimollik',title:'Boshlovchi nimani biladi?',prompt:'3 eshikning birida sovrin bor. Sen bittasini tanlading. Sovrin joyini biladigan boshlovchi HAR DOIM qolgan eshiklardan sovrinsiz bittasini ochadi va almashtirishni taklif qiladi. Eshikni almashtirsang, yutish ehtimoli qancha?',options:['1/3','1/2','2/3','1'],correct:2,explanation:'Birinchi tanlov 1/3 ehtimol bilan to‘g‘ri. Dastlab xato tanlagan 2/3 holatda almashtirish seni sovringa olib boradi.'},
  {id:'logic-eggs',skill:'Eng yomon holat strategiyasi',title:'Ikki tuxum, yuz qavat',prompt:'100 qavatli binoda 2 ta bir xil tuxum bor. Noma’lum chegaradan balandroq qavatdan tashlansa sinadi, undan pastda sinmaydi; sinmagan tuxumni qayta ishlatish mumkin. Birinchi sinadigan qavatni (yoki hech qaysida sinmasligini) kafolatli aniqlash uchun eng yomon holatda eng kam nechta tashlash kerak?',options:['10','14','50','100'],correct:1,explanation:'Birinchi tuxumni 14, so‘ng 13, 12… qavat oralatib tashla. Sinishi bilan ikkinchisi yordamida oraliqni tekshir. 14+13+…+1=105 ≥100; 13 ta urinish esa faqat 91 qavatni qamraydi.'}
 ]
};
