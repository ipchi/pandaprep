export type Grade9Level='easy'|'medium'|'hard';
export type Grade9Question={id:string;subject:string;topic:string;prompt:string;answers:string[];level:Grade9Level;options?:string[]};
export type Grade9Subject={id:string;title:string;icon:string};
export type Grade9Topic={id:string;subject:string;title:string};

export const grade9Subjects:Grade9Subject[]=[
  {id:'english',title:'Ingliz tili',icon:'EN'},
  {id:'russian',title:'Rus tili',icon:'RU'},
  {id:'chemistry',title:'Kimyo',icon:'K'},
  {id:'biology',title:'Biologiya',icon:'B'},
  {id:'uzbek',title:'Ona tili',icon:'O'},
  {id:'literature',title:'Adabiyot',icon:'A'},
  {id:'math',title:'Matematika',icon:'M'},
  {id:'physics',title:'Fizika',icon:'F'},
  {id:'history',title:'Tarix',icon:'T'},
  {id:'geography',title:'Geografiya',icon:'G'},
];

const rows:Array<[string,string,string,Grade9Level,string,string?]>=[
  // Ingliz tili
  ['english','Tenses','By next June, she ___ school.','medium','will have finished','will finish / will have finished / finished / has finish'],
  ['english','Tenses','When I arrived, they ___ dinner.','easy','were having','have / were having / had / are having'],
  ['english','Passive voice','The first telephone ___ by Alexander Graham Bell.','easy','was invented','invented / was invented / is inventing / has invent'],
  ['english','Passive voice','The results ___ tomorrow.','medium','will be announced','announce / announced / will announce / will be announced'],
  ['english','Conditionals','If I had more time, I ___ another language.','medium','would learn','learn / will learn / would learn / learned'],
  ['english','Conditionals','If water reaches 100°C, it ___.','easy','boils','boiled / boils / will boil / would boil'],
  ['english','Reported speech','Ali said, “I am tired.” → Ali said that he ___.','medium','was tired','is tired / was tired / has tired / tired'],
  ['english','Reported speech','“Do you like science?” she asked me. → She asked me if I ___ science.','hard','liked','like / liked / will like / am liking'],
  ['english','Modal verbs','You ___ wear a helmet when riding a motorcycle.','easy','must','might / must / could / would'],
  ['english','Modal verbs','He ___ be at home; the lights are on.','medium','must','must / should not / cannot / used to'],
  ['english','Relative clauses','The scientist ___ discovered radium was Marie Curie.','easy','who','which / where / who / whose'],
  ['english','Relative clauses','This is the school ___ my mother studied.','medium','where','who / whose / where / which person'],
  ['english','Gerund and infinitive','I enjoy ___ historical novels.','easy','reading','read / to readed / reading / reads'],
  ['english','Gerund and infinitive','She decided ___ for the competition.','medium','to prepare','prepare / preparing / to prepare / prepared'],
  ['english','Word formation','The noun form of “develop” is ___.','easy','development','developerly / developing / development / developed'],
  ['english','Word formation','Choose the adjective: “This discovery is very ___.”','medium','important','importance / importantly / important / import'],

  // Rus tili
  ['russian','Сложное предложение','Найдите союз в предложении: «Я остался дома, потому что шёл дождь».','easy','потому что','остался / дома / потому что / дождь'],
  ['russian','Сложное предложение','Сколько грамматических основ в предложении «Солнце взошло, и птицы запели»?','medium','2','1 / 2 / 3 / 4'],
  ['russian','Причастие','Укажите причастие.','easy','прочитанная','читать / прочитанная / чтение / читатель'],
  ['russian','Причастие','В словосочетании «цветущий сад» причастие — ___.','easy','цветущий','сад / цветущий / цвет / цвести'],
  ['russian','Деепричастие','Укажите деепричастие.','easy','улыбаясь','улыбка / улыбчивый / улыбаясь / улыбнулся'],
  ['russian','Деепричастие','Деепричастие обозначает ___.','medium','добавочное действие','предмет / признак предмета / добавочное действие / количество'],
  ['russian','Наречие','В предложении «Он говорил тихо» наречие — ___.','easy','тихо','он / говорил / тихо / говорить'],
  ['russian','Наречие','Какая часть речи отвечает на вопрос «как?» и обозначает признак действия?','easy','наречие','существительное / наречие / местоимение / союз'],
  ['russian','Прямая речь','Какой знак ставится перед прямой речью после слов автора?','medium','двоеточие','точка / двоеточие / точка с запятой / скобки'],
  ['russian','Прямая речь','Выберите правильную схему: Автор сказал: «Я вернусь».','medium','А: «П».','А, «П». / А: «П». / «А»: П. / А — П:'],
  ['russian','Лексика','Синоним к слову «смелый» — ___.','easy','храбрый','робкий / храбрый / медленный / тихий'],
  ['russian','Лексика','Антоним к слову «искренний» — ___.','medium','лживый','честный / открытый / лживый / добрый'],
  ['russian','Орфография','В каком слове пишется НН?','hard','стеклянный','юный / ветреный / стеклянный / румяный'],
  ['russian','Орфография','Выберите правильное написание.','medium','не был','небыл / не был / нибыл / ни был никогда'],
  ['russian','Пунктуация','Какой знак нужен: «Если будет тепло ___ мы пойдём в парк»?','medium','запятая','запятая / двоеточие / тире / знак не нужен'],
  ['russian','Пунктуация','Обращение в предложении обычно ___.','easy','выделяется запятыми','пишется слитно / выделяется запятыми / заключается в скобки / не выделяется'],

  // Kimyo
  ['chemistry','Atom tuzilishi','Atom yadrosi qanday zarrachalardan tuzilgan?','easy','proton va neytron','elektron va proton / proton va neytron / faqat elektron / ion va molekula'],
  ['chemistry','Atom tuzilishi','Tartib raqami 8 bo‘lgan element qaysi?','easy','kislorod','azot / uglerod / kislorod / neon'],
  ['chemistry','Davriy qonun','Bir davrdagi elementlarda chapdan o‘ngga atom radiusi odatda qanday o‘zgaradi?','hard','kamayadi','ortadi / kamayadi / o‘zgarmaydi / avval ortib, keyin kamayadi'],
  ['chemistry','Davriy qonun','Ishqoriy metallar davriy jadvalning qaysi guruhida?','easy','1-guruh','1-guruh / 2-guruh / 16-guruh / 18-guruh'],
  ['chemistry','Kimyoviy bog‘lanish','NaCl dagi bog‘lanish turi qaysi?','easy','ion bog‘lanish','kovalent qutbsiz / ion bog‘lanish / metall bog‘lanish / vodorod bog‘lanish'],
  ['chemistry','Kimyoviy bog‘lanish','Bir xil nometall atomlari orasida ko‘pincha qanday bog‘ hosil bo‘ladi?','medium','kovalent qutbsiz','ion / metall / kovalent qutbsiz / koordinatsion'],
  ['chemistry','Oksidlar','CO₂ qanday oksid?','easy','kislotali oksid','asosli oksid / kislotali oksid / amfoter oksid / befarq oksid'],
  ['chemistry','Oksidlar','Qaysi modda asosli oksid?','medium','CaO','SO₃ / CO₂ / CaO / P₂O₅'],
  ['chemistry','Kislota va asoslar','Kislotalar eritmasida lakmus qanday rangga kiradi?','easy','qizil','ko‘k / qizil / yashil / sariq'],
  ['chemistry','Kislota va asoslar','Neytrallanish reaksiyasi natijasida nima hosil bo‘ladi?','medium','tuz va suv','metall va gaz / tuz va suv / faqat kislota / oksid va vodorod'],
  ['chemistry','Redoks reaksiyalar','Oksidlanish jarayonida zarracha nima qiladi?','medium','elektron beradi','elektron qabul qiladi / elektron beradi / proton qabul qiladi / neytron beradi'],
  ['chemistry','Redoks reaksiyalar','Kislorodning ko‘p birikmalardagi oksidlanish darajasi nechaga teng?','easy','-2','+2 / -2 / 0 / -1'],
  ['chemistry','Metallar','Metallarning umumiy fizik xossasi qaysi?','easy','elektr tokini o‘tkazadi','mo‘rt bo‘ladi / elektr tokini o‘tkazadi / suvda doim eriydi / rangsiz gaz bo‘ladi'],
  ['chemistry','Metallar','Temirning kimyoviy belgisi qaysi?','easy','Fe','Te / Ir / Fe / F'],
  ['chemistry','Organik birikmalar','Metanning formulasi qaysi?','easy','CH₄','C₂H₆ / CH₄ / CO₂ / CH₃OH'],
  ['chemistry','Organik birikmalar','Etanol qaysi sinfga mansub?','medium','spirtlar','alkanlar / spirtlar / kislotalar / tuzlar'],

  // Biologiya
  ['biology','Hujayra','Hujayraning irsiy axboroti asosan qayerda saqlanadi?','easy','yadroda','ribosomada / vakuolada / yadroda / hujayra devorida'],
  ['biology','Hujayra','Oqsil sintezi qaysi organoidda amalga oshadi?','medium','ribosomada','mitoxondriyada / ribosomada / lizosomada / sentriolada'],
  ['biology','Mitoz va meyoz','Mitoz natijasida nechta qiz hujayra hosil bo‘ladi?','easy','2','1 / 2 / 3 / 4'],
  ['biology','Mitoz va meyoz','Meyoz natijasida xromosomalar soni qanday o‘zgaradi?','medium','ikki baravar kamayadi','ikki baravar ortadi / ikki baravar kamayadi / o‘zgarmaydi / yo‘qoladi'],
  ['biology','Genetika','Genetikaning asoschisi kim?','easy','Gregor Mendel','Charlz Darvin / Gregor Mendel / Lui Paster / Robert Guk'],
  ['biology','Genetika','Organizmning tashqi va ichki belgilar yig‘indisi nima deyiladi?','medium','fenotip','genotip / fenotip / allel / gameta'],
  ['biology','Evolyutsiya','Tabiiy tanlanish nazariyasini kim asoslagan?','easy','Charlz Darvin','Karl Linney / Charlz Darvin / Mendel / Pavlov'],
  ['biology','Evolyutsiya','Moslanishning biologik ahamiyati nimada?','medium','yashab qolish va ko‘payishga yordam beradi','faqat tana rangini o‘zgartiradi / yashab qolish va ko‘payishga yordam beradi / xromosomani yo‘qotadi / oziqlanishni to‘xtatadi'],
  ['biology','Odam anatomiyasi','Qonni butun tana bo‘ylab haydaydigan organ qaysi?','easy','yurak','o‘pka / yurak / jigar / buyrak'],
  ['biology','Odam anatomiyasi','Gaz almashinuvi o‘pkaning qaysi qismida kechadi?','medium','alveolalarda','bronxlarda / traxeyada / alveolalarda / plevrada'],
  ['biology','Fotosintez','Fotosintez qaysi organoidda amalga oshadi?','easy','xloroplastda','yadroda / xloroplastda / mitoxondriyada / ribosomada'],
  ['biology','Fotosintez','Fotosintezda atmosferaga qaysi gaz ajraladi?','easy','kislorod','azot / karbonat angidrid / kislorod / vodorod'],
  ['biology','Ekologiya','Oziq zanjirining birinchi bo‘g‘inini odatda nima tashkil qiladi?','easy','produtsentlar','konsumentlar / redutsentlar / produtsentlar / parazitlar'],
  ['biology','Ekologiya','Ekotizimdagi organik qoldiqlarni parchalovchilar nima deyiladi?','medium','redutsentlar','produtsentlar / konsumentlar / redutsentlar / yirtqichlar'],
  ['biology','Virus va bakteriyalar','Viruslar faqat qayerda ko‘paya oladi?','medium','tirik hujayra ichida','suvda / tuproqda / tirik hujayra ichida / havoda'],
  ['biology','Virus va bakteriyalar','Bakteriya hujayrasida shakllangan yadro bormi?','easy','yo‘q','ha / yo‘q / faqat yoshida / faqat bo‘linishda'],

  // Ona tili
  ['uzbek','Qo‘shma gap','“Bahor keldi va gullar ochildi” qanday gap?','easy','bog‘langan qo‘shma gap','sodda gap / bog‘langan qo‘shma gap / atov gap / so‘z-gap'],
  ['uzbek','Qo‘shma gap','Qo‘shma gap nechta grammatik asosdan tuziladi?','easy','ikki yoki undan ortiq','faqat bitta / ikki yoki undan ortiq / asossiz / faqat uchta'],
  ['uzbek','Ergash gap','“Agar vaqtim bo‘lsa, kitob o‘qiyman” gapidagi ergash gapni toping.','medium','Agar vaqtim bo‘lsa','kitob o‘qiyman / Agar vaqtim bo‘lsa / vaqtim / o‘qiyman'],
  ['uzbek','Ergash gap','Ergash gap bosh gapga nima orqali bog‘lanishi mumkin?','medium','ergashtiruvchi bog‘lovchi orqali','faqat undov orqali / ergashtiruvchi bog‘lovchi orqali / nuqta orqali / alohida yozilmaydi'],
  ['uzbek','Ko‘chirma gap','Muallif gapidan keyin kelgan ko‘chirma gap oldidan qaysi belgi qo‘yiladi?','easy','ikki nuqta','vergul / ikki nuqta / nuqtali vergul / qavs'],
  ['uzbek','Ko‘chirma gap','Ko‘chirma gap odatda qaysi tinish belgisi ichida yoziladi?','easy','qo‘shtirnoq','qavs / tire / qo‘shtirnoq / nuqta'],
  ['uzbek','Uyushiq bo‘laklar','“Bog‘da olma, o‘rik va shaftoli pishdi” gapida uyushiq bo‘laklar qaysi?','easy','olma, o‘rik va shaftoli','bog‘da / pishdi / olma, o‘rik va shaftoli / bog‘da pishdi'],
  ['uzbek','Uyushiq bo‘laklar','Uyushiq bo‘laklar gapda qanday vazifani bajaradi?','medium','bir xil sintaktik vazifani','har xil sintaktik vazifani / bir xil sintaktik vazifani / hech qanday vazifani / faqat kesim vazifasini'],
  ['uzbek','Ajratilgan bo‘laklar','Ajratilgan bo‘laklar og‘zaki nutqda nima bilan ajratiladi?','easy','ohang bilan','faqat tezlik bilan / ohang bilan / talaffuz qilinmaydi / urg‘usiz'],
  ['uzbek','Ajratilgan bo‘laklar','Yozuvda ajratilgan bo‘lak ko‘pincha qaysi belgi bilan ajratiladi?','medium','vergul','nuqta / vergul / so‘roq belgisi / qo‘shtirnoq'],
  ['uzbek','Undalma va kirish so‘z','“Aziz do‘stlar, darsni boshlaymiz” gapida undalma qaysi?','easy','Aziz do‘stlar','darsni / boshlaymiz / Aziz do‘stlar / do‘stlar darsni'],
  ['uzbek','Undalma va kirish so‘z','“Menimcha” so‘zi gapda qanday birlik bo‘lib keladi?','medium','kirish so‘z','ega / undalma / kirish so‘z / kesim'],
  ['uzbek','Uslubiyat','Ilmiy uslubning asosiy belgisi qaysi?','medium','aniqlik va mantiqiylik','hissiy bo‘yoqdorlik / aniqlik va mantiqiylik / faqat dialog / qofiyadorlik'],
  ['uzbek','Uslubiyat','Ariza va tarjimai hol qaysi uslubga mansub?','easy','rasmiy uslub','badiiy uslub / so‘zlashuv uslubi / rasmiy uslub / publitsistik uslub'],
  ['uzbek','Imlo','Qaysi qatorda so‘z to‘g‘ri yozilgan?','easy','muvaffaqiyat','muvafaqiyat / muvaffaqiyat / muvoffaqiyat / muvaffaqqiyat'],
  ['uzbek','Imlo','“Har bir” birikmasi qanday yoziladi?','easy','ajratib','qo‘shib / ajratib / chiziqcha bilan / tutuq belgisi bilan'],

  // Adabiyot
  ['literature','Alisher Navoiy','“Xamsa” asarining muallifi kim?','easy','Alisher Navoiy','Bobur / Alisher Navoiy / Furqat / Muqimiy'],
  ['literature','Alisher Navoiy','Navoiy “Xamsa”si nechta dostondan iborat?','medium','5','3 / 4 / 5 / 7'],
  ['literature','Zahiriddin Muhammad Bobur','“Boburnoma” qaysi janrga yaqin?','medium','tarixiy-memuar asar','g‘azal / tarixiy-memuar asar / masal / drama'],
  ['literature','Zahiriddin Muhammad Bobur','Bobur qaysi sulolaga asos solgan?','easy','Boburiylar sulolasiga','Temuriylar sulolasiga / Boburiylar sulolasiga / Somoniylar sulolasiga / Shayboniylar sulolasiga'],
  ['literature','Abdulla Qodiriy','“O‘tkan kunlar” romanining muallifi kim?','easy','Abdulla Qodiriy','Cho‘lpon / Oybek / Abdulla Qodiriy / Hamza'],
  ['literature','Abdulla Qodiriy','“O‘tkan kunlar”dagi bosh qahramonlardan biri kim?','easy','Otabek','Yo‘lchi / Otabek / Qoravoy / Mirzo Ulug‘bek'],
  ['literature','Cho‘lpon','“Kecha va kunduz” asarining muallifi kim?','easy','Cho‘lpon','Fitrat / Cho‘lpon / Qodiriy / G‘afur G‘ulom'],
  ['literature','Cho‘lpon','Cho‘lpon ijodida yetakchi g‘oyalardan biri qaysi?','medium','ozodlik va ma’rifat','faqat tabiat tasviri / ozodlik va ma’rifat / texnika taraqqiyoti / hazil-mutoyiba'],
  ['literature','Oybek','“Navoiy” romanini kim yozgan?','easy','Oybek','Oybek / Hamid Olimjon / Abdulla Oripov / Erkin Vohidov'],
  ['literature','Oybek','“Qutlug‘ qon” romanining bosh qahramoni kim?','medium','Yo‘lchi','Otabek / Yo‘lchi / Anvar / Zebi'],
  ['literature','G‘afur G‘ulom','“Shum bola” asarining janri qaysi?','medium','qissa','roman / qissa / g‘azal / tragediya'],
  ['literature','G‘afur G‘ulom','“Sen yetim emassan” she’rining muallifi kim?','easy','G‘afur G‘ulom','Hamid Olimjon / G‘afur G‘ulom / Zulfiya / Uyg‘un'],
  ['literature','She’riy san’atlar','Jonlantirish san’ati nimani anglatadi?','medium','jonsiz narsaga inson xususiyatini berish','qarama-qarshi qo‘yish / jonsiz narsaga inson xususiyatini berish / so‘zni takrorlash / tarixiy voqeani sanash'],
  ['literature','She’riy san’atlar','Tashbeh nima?','easy','o‘xshatish','mubolag‘a / o‘xshatish / kinoya / savol'],
  ['literature','Adabiy janrlar','G‘azal asosan qaysi adabiy turga mansub?','easy','lirika','epos / lirika / drama / publitsistika'],
  ['literature','Adabiy janrlar','Sahna uchun yozilgan asar qaysi turga mansub?','easy','drama','lirika / drama / ocherk / doston'],

  // Matematika
  ['math','Kvadrat tenglama','x² − 5x + 6 = 0 tenglamaning ildizlari qaysi?','medium','2 va 3','1 va 6 / 2 va 3 / -2 va -3 / 0 va 5'],
  ['math','Kvadrat tenglama','ax²+bx+c=0 tenglamaning diskriminanti formulasi qaysi?','easy','b²-4ac','b²+4ac / b²-4ac / 2a-b / a²-c'],
  ['math','Kvadrat funksiya','y=x²−4 funksiyaning Oy o‘qi bilan kesishish nuqtasi qaysi?','easy','(0; -4)','(0; 4) / (4; 0) / (0; -4) / (-4; 0)'],
  ['math','Kvadrat funksiya','y=x² parabolasining uchi qayerda?','easy','(0; 0)','(1; 0) / (0; 1) / (0; 0) / (-1; 1)'],
  ['math','Tengsizliklar','2x−6>0 tengsizlikning yechimi qaysi?','easy','x>3','x<3 / x>3 / x≥6 / x<6'],
  ['math','Tengsizliklar','x²<9 tengsizlikning yechimi qaysi?','hard','-3<x<3','x>3 / x<-3 / -3<x<3 / x≤9'],
  ['math','Progressiyalar','2, 5, 8, 11 ketma-ketligining ayirmasi nechaga teng?','easy','3','2 / 3 / 5 / 8'],
  ['math','Progressiyalar','Geometrik progressiyada keyingi had oldingi hadni nimaga ko‘paytirish orqali topiladi?','easy','maxrajga','ayirmaga / maxrajga / indeksga / yig‘indiga'],
  ['math','Trigonometrik nisbatlar','To‘g‘ri burchakli uchburchakda sin α nimaga teng?','medium','qarshi katet/gipotenuza','yondosh katet/gipotenuza / qarshi katet/gipotenuza / gipotenuza/qarshi katet / katetlar ko‘paytmasi'],
  ['math','Trigonometrik nisbatlar','sin 30° ning qiymati qaysi?','easy','1/2','0 / 1/2 / √2/2 / 1'],
  ['math','Uchburchaklar','Pifagor teoremasi formulasi qaysi?','easy','a²+b²=c²','a+b=c / a²-b²=c² / a²+b²=c² / ab=c'],
  ['math','Uchburchaklar','Uchburchak ichki burchaklari yig‘indisi nechaga teng?','easy','180°','90° / 180° / 270° / 360°'],
  ['math','Aylana','Aylana uzunligi formulasi qaysi?','easy','2πr','πr² / 2πr / πd² / r²'],
  ['math','Aylana','Doira yuzi formulasi qaysi?','easy','πr²','2πr / πr² / πd / 2r²'],
  ['math','Koordinatalar','(0;0) nuqta qanday ataladi?','easy','koordinatalar boshi','abssissa / ordinata / koordinatalar boshi / birlik nuqta'],
  ['math','Koordinatalar','A(2;3) nuqtaning abssissasi nechaga teng?','easy','2','2 / 3 / 5 / -2'],

  // Fizika
  ['physics','Mexanik harakat','Tezlik formulasi qaysi?','easy','v=s/t','v=t/s / v=s/t / v=st² / v=s+t'],
  ['physics','Mexanik harakat','Tezlanishning SI birligi qaysi?','easy','m/s²','m/s / m/s² / N / J'],
  ['physics','Nyuton qonunlari','Kuchning SI birligi qaysi?','easy','nyuton','joule / watt / nyuton / pascal'],
  ['physics','Nyuton qonunlari','F=ma formula qaysi qonunni ifodalaydi?','easy','Nyutonning ikkinchi qonuni','Nyutonning birinchi qonuni / Nyutonning ikkinchi qonuni / Arximed qonuni / Om qonuni'],
  ['physics','Ish va energiya','Mexanik ish formulasi qaysi?','easy','A=Fs','A=F/s / A=Fs / A=mv / A=Pt²'],
  ['physics','Ish va energiya','Kinetik energiya nimaga bog‘liq?','medium','massa va tezlikka','faqat balandlikka / massa va tezlikka / faqat vaqtga / bosim va hajmga'],
  ['physics','Impuls','Jism impulsi formulasi qaysi?','easy','p=mv','p=m/v / p=mv / p=Ft² / p=mgh'],
  ['physics','Impuls','Yopiq sistemada jismlar impulslarining yig‘indisi qanday bo‘ladi?','medium','saqlanadi','nol bo‘ladi / saqlanadi / doim ortadi / doim kamayadi'],
  ['physics','Tebranish va to‘lqin','Chastotaning SI birligi qaysi?','easy','gers','sekund / metr / gers / desibel'],
  ['physics','Tebranish va to‘lqin','T=1/f formula nimani bog‘laydi?','medium','davr va chastotani','tezlik va yo‘lni / davr va chastotani / kuch va massani / tok va kuchlanishni'],
  ['physics','Elektr toki','Tok kuchining SI birligi qaysi?','easy','amper','volt / amper / om / kulon'],
  ['physics','Elektr toki','Om qonuni formulasi qaysi?','easy','I=U/R','I=UR / I=U/R / I=R/U / I=Ut'],
  ['physics','Elektr quvvati','Elektr quvvati formulasi qaysi?','medium','P=UI','P=U/I / P=UI / P=IR / P=U+I'],
  ['physics','Elektr quvvati','Quvvatning SI birligi qaysi?','easy','vatt','joule / vatt / amper / tesla'],
  ['physics','Optika','Yorug‘lik qaytishida tushish burchagi nimaga teng?','easy','qaytish burchagiga','sinish burchagiga / qaytish burchagiga / 90° ga / 0° ga'],
  ['physics','Optika','Yig‘uvchi linza qanday linza?','medium','qavariq','botiq / qavariq / tekis / ko‘zguli'],

  // Tarix
  ['history','Temuriylar davri','Amir Temur davlatining poytaxti qaysi shahar edi?','easy','Samarqand','Buxoro / Samarqand / Xiva / Toshkent'],
  ['history','Temuriylar davri','Mirzo Ulug‘bek rasadxonasi qayerda qurilgan?','easy','Samarqandda','Hirotda / Samarqandda / Buxoroda / Termizda'],
  ['history','Shayboniylar davri','Muhammad Shayboniyxon Movarounnahrda qaysi sulolaga asos soldi?','easy','Shayboniylar','Temuriylar / Shayboniylar / Ashtarxoniylar / Mang‘itlar'],
  ['history','Shayboniylar davri','Shayboniylar davlatining muhim markazlaridan biri qaysi edi?','medium','Buxoro','Qo‘qon / Buxoro / Nukus / Andijon'],
  ['history','Buxoro amirligi','Buxoro amirligida hukmdor qanday atalgan?','easy','amir','xon / amir / sulton / beklarbegi'],
  ['history','Buxoro amirligi','Mang‘itlar sulolasi qaysi davlatni boshqargan?','easy','Buxoro amirligini','Xiva xonligini / Buxoro amirligini / Qo‘qon xonligini / Turk xoqonligini'],
  ['history','Xiva xonligi','Xiva xonligining poytaxti qaysi shahar edi?','easy','Xiva','Urganch / Xiva / Nukus / Buxoro'],
  ['history','Xiva xonligi','Xivadagi mashhur me’moriy majmua qaysi?','medium','Ichan qal’a','Registon / Ichan qal’a / Poi Kalon / Shohi Zinda'],
  ['history','Qo‘qon xonligi','Qo‘qon xonligining poytaxti qaysi shahar edi?','easy','Qo‘qon','Marg‘ilon / Qo‘qon / Namangan / Andijon'],
  ['history','Qo‘qon xonligi','Qo‘qon xonligi asosan qaysi vodiyda joylashgan edi?','easy','Farg‘ona vodiysida','Zarafshon vodiysida / Farg‘ona vodiysida / Surxon vodiysida / Qashqadaryo vodiysida'],
  ['history','Sanoat inqilobi','Sanoat inqilobi dastlab qaysi davlatda boshlandi?','easy','Buyuk Britaniya','Fransiya / Germaniya / Buyuk Britaniya / AQSH'],
  ['history','Sanoat inqilobi','Bug‘ mashinasini takomillashtirgan ixtirochi kim?','medium','Jeyms Uatt','Tomas Edison / Jeyms Uatt / Aleksandr Bell / Maykl Faradey'],
  ['history','Fransuz inqilobi','Buyuk Fransuz inqilobi qachon boshlandi?','medium','1789-yilda','1776-yilda / 1789-yilda / 1815-yilda / 1848-yilda'],
  ['history','Fransuz inqilobi','Inqilobning mashhur shiori qaysi edi?','easy','Ozodlik, tenglik, birodarlik','Tinchlik va yer / Ozodlik, tenglik, birodarlik / Hammasi davlat uchun / Bilim kuchdir'],
  ['history','Birinchi jahon urushi','Birinchi jahon urushi qachon boshlandi?','easy','1914-yilda','1905-yilda / 1914-yilda / 1918-yilda / 1939-yilda'],
  ['history','Birinchi jahon urushi','Birinchi jahon urushi qachon tugadi?','easy','1918-yilda','1916-yilda / 1917-yilda / 1918-yilda / 1920-yilda'],

  // Geografiya
  ['geography','O‘zbekiston geografik o‘rni','O‘zbekiston qaysi materikda joylashgan?','easy','Yevrosiyo','Afrika / Yevrosiyo / Janubiy Amerika / Avstraliya'],
  ['geography','O‘zbekiston geografik o‘rni','O‘zbekiston nechta davlat bilan chegaradosh?','medium','5','4 / 5 / 6 / 7'],
  ['geography','Relyef va foydali qazilmalar','O‘zbekistonning eng baland nuqtasi qaysi?','hard','Hazrati Sulton cho‘qqisi','Beshtor cho‘qqisi / Hazrati Sulton cho‘qqisi / Chotqol cho‘qqisi / Nurota cho‘qqisi'],
  ['geography','Relyef va foydali qazilmalar','Muruntov konidan asosan nima qazib olinadi?','easy','oltin','neft / oltin / ko‘mir / tuz'],
  ['geography','Iqlim','O‘zbekiston iqlimi qanday?','easy','keskin kontinental','dengiz iqlimi / musson iqlimi / keskin kontinental / ekvatorial'],
  ['geography','Iqlim','Yillik yog‘in eng ko‘p qayerlarda tushadi?','medium','tog‘li hududlarda','cho‘llarda / tog‘li hududlarda / tekislik markazida / Orol tubida'],
  ['geography','Ichki suvlar','Amudaryo va Sirdaryo qaysi dengiz havzasiga mansub?','easy','Orol dengizi','Kaspiy dengizi / Orol dengizi / Qora dengiz / O‘rta dengiz'],
  ['geography','Ichki suvlar','O‘zbekiston hududidagi eng yirik ko‘llardan biri qaysi?','easy','Aydarko‘l','Baykal / Aydarko‘l / Viktoriya / Balxash'],
  ['geography','Aholi geografiyasi','Aholi zichligi nimani bildiradi?','medium','1 km² ga to‘g‘ri keladigan aholi sonini','shaharlar sonini / 1 km² ga to‘g‘ri keladigan aholi sonini / tug‘ilish sonini / davlat maydonini'],
  ['geography','Aholi geografiyasi','Urbanizatsiya nima?','medium','shaharlar va shahar aholisi ulushining ortishi','qishloq xo‘jaligining rivoji / shaharlar va shahar aholisi ulushining ortishi / tog‘larning yemirilishi / iqlimning sovishi'],
  ['geography','Sanoat','Yoqilg‘i-energetika majmuasiga qaysi tarmoq kiradi?','easy','elektr energetikasi','to‘qimachilik / elektr energetikasi / ipakchilik / bog‘dorchilik'],
  ['geography','Sanoat','Olmaliq shahri qaysi sanoat tarmog‘i bilan mashhur?','medium','rangli metallurgiya','oziq-ovqat sanoati / rangli metallurgiya / yog‘ochsozlik / kemasozlik'],
  ['geography','Qishloq xo‘jaligi','Sug‘orma dehqonchilikda asosiy tabiiy resurs qaysi?','easy','suv','ko‘mir / suv / oltin / marmar'],
  ['geography','Qishloq xo‘jaligi','Paxtachilik qishloq xo‘jaligining qaysi tarmog‘iga kiradi?','easy','dehqonchilik','chorvachilik / dehqonchilik / baliqchilik / o‘rmonchilik'],
  ['geography','Jahon xo‘jaligi','Eksport nima?','easy','tovar va xizmatlarni chetga sotish','chet eldan tovar olish / tovar va xizmatlarni chetga sotish / ichki savdo / aholi ko‘chishi'],
  ['geography','Jahon xo‘jaligi','Import nima?','easy','chet eldan tovar va xizmatlar olib kirish','tovarni chetga sotish / chet eldan tovar va xizmatlar olib kirish / mahsulot ishlab chiqarish / tranzit tashish'],

  // Har bir fan uchun qo‘shimcha 9-sinf mavzulari
  ['english','Question tags','You are a pupil, ___?','easy','aren’t you','are you / aren’t you / do you / don’t you'],
  ['english','Question tags','She can swim, ___?','medium','can’t she','isn’t she / doesn’t she / can’t she / won’t she'],
  ['english','Articles','I saw ___ eagle in the mountains.','easy','an','a / an / the / no article'],
  ['english','Articles','The sun rises in ___ east.','medium','the','a / an / the / no article'],

  ['russian','Виды глагола','Какой вид у глагола «прочитать»?','medium','совершенный','совершенный / несовершенный / возвратный / безличный'],
  ['russian','Виды глагола','Укажите глагол несовершенного вида.','easy','решать','решить / решить бы / решать / решив'],
  ['russian','Односоставные предложения','«Смеркается» — это какое предложение?','hard','безличное','назывное / определённо-личное / безличное / двусоставное'],
  ['russian','Односоставные предложения','«Люблю грозу в начале мая» — предложение ___.','medium','определённо-личное','безличное / определённо-личное / назывное / неопределённо-личное'],

  ['chemistry','Elektrolitik dissotsiatsiya','Suvda ionlarga ajraladigan moddalar nima deyiladi?','medium','elektrolitlar','katalizatorlar / elektrolitlar / izotoplar / indikatorlar'],
  ['chemistry','Elektrolitik dissotsiatsiya','NaOH eritmada qaysi anionni hosil qiladi?','medium','OH−','H+ / OH− / Na− / O2−'],
  ['chemistry','Reaksiya tezligi','Harorat oshsa, ko‘pchilik reaksiyalarning tezligi qanday o‘zgaradi?','easy','ortadi','kamayadi / ortadi / o‘zgarmaydi / nol bo‘ladi'],
  ['chemistry','Reaksiya tezligi','Reaksiya tezligini oshirib, o‘zi sarflanmaydigan modda nima?','easy','katalizator','erituvchi / indikator / katalizator / elektrolit'],

  ['biology','Nuklein kislotalar','DNKning asosiy vazifasi nima?','easy','irsiy axborotni saqlash','energiya ishlab chiqarish / irsiy axborotni saqlash / ovqat hazm qilish / gaz almashish'],
  ['biology','Nuklein kislotalar','RNK tarkibida timin o‘rniga qaysi asos uchraydi?','medium','uratsil','guanin / sitozin / uratsil / adenin'],
  ['biology','Biotexnologiya','Mikroorganizmlardan mahsulot olishda foydalaniladigan soha qaysi?','medium','biotexnologiya','sistematika / biotexnologiya / embriologiya / anatomiya'],
  ['biology','Biotexnologiya','Xamir achitishda qaysi organizmlardan foydalaniladi?','easy','achitqi zamburug‘laridan','viruslardan / achitqi zamburug‘laridan / suvo‘tlardan / sodda hayvonlardan'],

  ['uzbek','Gap bo‘laklari','Gapning bosh bo‘laklari qaysilar?','easy','ega va kesim','aniqlovchi va hol / ega va kesim / to‘ldiruvchi va hol / undalma va kirish so‘z'],
  ['uzbek','Gap bo‘laklari','“O‘quvchilar kitob o‘qidilar” gapida ega qaysi?','easy','O‘quvchilar','kitob / o‘qidilar / O‘quvchilar / kitob o‘qidilar'],
  ['uzbek','Matn va uning turlari','Voqea-hodisalar izchil bayon qilingan matn turi qaysi?','medium','hikoya matni','tasviriy matn / hikoya matni / muhokama matni / e’lon'],
  ['uzbek','Matn va uning turlari','Fikr dalillar bilan asoslanadigan matn turi qaysi?','medium','muhokama matni','hikoya matni / tasviriy matn / muhokama matni / dialog'],

  ['literature','Abdulla Oripov','O‘zbekiston davlat madhiyasi matni muallifi kim?','easy','Abdulla Oripov','Erkin Vohidov / Abdulla Oripov / Zulfiya / Muhammad Yusuf'],
  ['literature','Abdulla Oripov','“Jannatga yo‘l” asarining muallifi kim?','medium','Abdulla Oripov','Oybek / Abdulla Oripov / Cho‘lpon / Fitrat'],
  ['literature','Erkin Vohidov','“O‘zbegim” qasidasining muallifi kim?','easy','Erkin Vohidov','Erkin Vohidov / Hamid Olimjon / G‘afur G‘ulom / Usmon Nosir'],
  ['literature','Erkin Vohidov','“Ruhlar isyoni” qanday asar?','medium','doston','roman / doston / hikoya / komediya'],

  ['math','Ehtimollik','Tanga bir marta tashlanganda gerb tushish ehtimoli nechaga teng?','easy','1/2','0 / 1/4 / 1/2 / 1'],
  ['math','Ehtimollik','Oddiy kubikda 6 tushish ehtimoli nechaga teng?','easy','1/6','1/2 / 1/3 / 1/6 / 1'],
  ['math','Statistika','Arifmetik o‘rta qanday topiladi?','easy','qiymatlar yig‘indisini ularning soniga bo‘lib','eng katta qiymatni olib / qiymatlar yig‘indisini ularning soniga bo‘lib / o‘rta qiymatni tanlab / qiymatlarni ko‘paytirib'],
  ['math','Statistika','2, 4, 4, 7 sonlarining modasi qaysi?','medium','4','2 / 4 / 5 / 7'],

  ['physics','Magnit maydon','Tokli o‘tkazgich atrofida nima hosil bo‘ladi?','easy','magnit maydon','faqat issiqlik / magnit maydon / vakuum / tovush to‘lqini'],
  ['physics','Magnit maydon','Magnitning bir xil qutblari qanday ta’sirlashadi?','easy','itarishadi','tortishadi / itarishadi / ta’sirlashmaydi / eriydi'],
  ['physics','Atom fizikasi','Atom yadrosi qanday zaryadlangan?','easy','musbat','manfiy / musbat / neytral / o‘zgaruvchan'],
  ['physics','Atom fizikasi','Elektronning zaryadi qanday?','easy','manfiy','musbat / manfiy / zaryadsiz / ikki musbat'],

  ['history','Jadidchilik','Jadidlarning asosiy maqsadlaridan biri nima edi?','medium','ma’rifat va yangi usul maktablarini rivojlantirish','xonliklarni tiklash / ma’rifat va yangi usul maktablarini rivojlantirish / savdoni to‘xtatish / yozuvni bekor qilish'],
  ['history','Jadidchilik','“Padarkush” dramasining muallifi kim?','medium','Mahmudxo‘ja Behbudiy','Abdulla Qodiriy / Mahmudxo‘ja Behbudiy / Munavvarqori / Cho‘lpon'],
  ['history','O‘zbekiston mustaqilligi','O‘zbekiston mustaqilligi qachon e’lon qilingan?','easy','1991-yil 31-avgust','1990-yil 21-mart / 1991-yil 31-avgust / 1992-yil 8-dekabr / 1991-yil 1-yanvar'],
  ['history','O‘zbekiston mustaqilligi','O‘zbekiston Konstitutsiyasi qachon qabul qilingan?','easy','1992-yil 8-dekabr','1991-yil 31-avgust / 1992-yil 8-dekabr / 1993-yil 2-iyul / 1990-yil 20-iyun'],

  ['geography','Transport','Eng katta hajmdagi yuklarni uzoq masofaga arzon tashuvchi transport turi qaysi?','medium','dengiz transporti','havo transporti / avtomobil transporti / dengiz transporti / quvur transporti'],
  ['geography','Transport','Neft va gazni uzluksiz tashishda qaysi transport qulay?','easy','quvur transporti','temiryo‘l / quvur transporti / havo transporti / avtomobil transporti'],
  ['geography','Ekologik muammolar','Orol dengizi muammosining asosiy sabablaridan biri qaysi?','medium','daryo suvlarining sug‘orishga ko‘p olinishi','yog‘inning ko‘payishi / daryo suvlarining sug‘orishga ko‘p olinishi / zilzilalar / vulqonlar'],
  ['geography','Ekologik muammolar','Cho‘llanish nimani anglatadi?','medium','yerlarning qurg‘oqchil va unumsiz holga kelishini','muzliklarning ko‘payishini / yerlarning qurg‘oqchil va unumsiz holga kelishini / shaharlarning kengayishini / daryolarning chuqurlashishini'],
];

const slug=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const baseQuestions:Grade9Question[]=rows.map(([subject,topic,prompt,level,answer,rawOptions],index)=>({
  id:`g9-${subject}-${slug(topic)}-${index}`,
  subject,
  topic,
  prompt,
  answers:[answer],
  level,
  options:rawOptions?.split(' / '),
}));

const subjectTasks:Record<string,string[]>={
  english:['Fill in the gap','Choose the correct grammar form','Complete the English sentence','Grammar challenge','Use the rule in context'],
  russian:['Вставьте правильную форму','Выберите верный вариант','Дополните предложение','Грамматический разбор','Примените правило'],
  chemistry:['Modda va xossani aniqlang','Kimyoviy formula sinovi','Reaksiya mazmunini toping','Laboratoriya bilimini qo‘llang','Kimyoviy qonunni eslang'],
  biology:['Biologik jarayonni aniqlang','Organizm tuzilishini eslang','Hujayra va irsiyat sinovi','Hayotiy vaziyatni tahlil qiling','Biologik tushunchani toping'],
  uzbek:['Gapni tahlil qiling','Til qoidasini qo‘llang','To‘g‘ri shaklni tanlang','Imlo va punktuatsiya sinovi','Sintaktik vazifani aniqlang'],
  literature:['Muallif va asarni toping','Qahramon yoki obrazni aniqlang','Janrni eslang','Badiiy g‘oyani tahlil qiling','Adabiy faktni belgilang'],
  math:['Tenglama va ifodani yeching','Mos formulani tanlang','Hisoblash yo‘lini aniqlang','Geometrik xossani qo‘llang','Matematik mantiq sinovi'],
  physics:['Fizik qonunni aniqlang','Formula va kattalikni bog‘lang','O‘lchov birligini toping','Tajriba holatini tahlil qiling','Fizik hodisani izohlang'],
  history:['Sana va voqeani bog‘lang','Tarixiy shaxsni aniqlang','Sabab va natijani toping','Davrni eslang','Tarixiy faktni tekshiring'],
  geography:['Xarita bilimini qo‘llang','Hudud va resursni bog‘lang','Tabiiy jarayonni aniqlang','Aholi va xo‘jalikni tahlil qiling','Geografik faktni toping'],
};
const roundLabels=['Asosiy bosqich','Tezkor raund','Jamoa sinovi','Sirli katak','Final savoli'];
const trueFalseLabels:Record<string,[string,string]>={
  english:['True','False'],
  russian:['Верно','Неверно'],
};

const rotate=<T,>(items:T[],offset:number)=>items.map((_,index)=>items[(index+offset)%items.length]);

export const grade9Questions:Grade9Question[]=baseQuestions.flatMap((question,questionIndex)=>Array.from({length:25},(_,variant)=>{
  const task=subjectTasks[question.subject][variant%subjectTasks[question.subject].length];
  const round=roundLabels[Math.floor(variant/5)];
  const mode=variant%5;
  const id=`${question.id}-v${variant+1}`;
  if(mode===1)return {...question,id,prompt:`${task} · ${round}. ${question.prompt} Javobni o‘zingiz yozing.`,options:undefined};
  if(mode===2&&question.options?.length){
    const candidate=question.options[(variant+questionIndex)%question.options.length];
    const labels=trueFalseLabels[question.subject]||['To‘g‘ri','Noto‘g‘ri'];
    const correct=candidate===question.answers[0];
    return {...question,id,prompt:`${task} · ${round}. ${question.prompt} Taklif qilingan javob: “${candidate}”. Bu javob to‘g‘rimi?`,answers:[correct?labels[0]:labels[1]],options:[...labels]};
  }
  const options=question.options?rotate(question.options,variant+questionIndex):undefined;
  return {...question,id,prompt:`${task} · ${round}. ${question.prompt}`,options};
}));

export const grade9Topics:Grade9Topic[]=grade9Subjects.flatMap(subject=>{
  const titles=[...new Set(grade9Questions.filter(question=>question.subject===subject.id).map(question=>question.topic))];
  return titles.map(title=>({id:`g9:${subject.id}:${title}`,subject:subject.id,title}));
});

export const grade9QuestionsByTopic=new Map(grade9Topics.map(topic=>[
  topic.id,
  grade9Questions.filter(question=>question.subject===topic.subject&&question.topic===topic.title),
]));
