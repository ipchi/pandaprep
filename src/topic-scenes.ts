export type TopicScene={title:string;life:string;teach:string;hint:string;challenge:string;answer:string;formula:string;slider:string;kind:string};
const rows:[string,string,string,string,string,string,string,string,string][]=[
['Daraja va ildiz','8×8 katakli bog‘','Daraja takroriy ko‘paytiradi. Ildiz — teskari amal.','Avval kvadratni hisobla.','3² + √16 = ?','13','a² · √a','Kvadrat tomoni','grid'],
['Foiz','80 000 so‘mlik chegirma','Foiz — har 100 tadan bir qism.','25% — narxning choragi.','200 000 so‘mga 15% chegirma. Yangi narx?','170000','qism / jami × 100','Chegirma','shop'],
['O‘sish turlari','Jamg‘arma va urug‘lar','Linear bir xil qo‘shadi; exponential ko‘payadi.','Har safar 2 baravar bo‘lsa, ko‘payadi.','2, 4, 8, 16, ?','32','y = a·bˣ','Kun','growth'],
['Proporsiya','Limonad: 2 stakan suv : 1 sirop','Nisbat saqlansa, mazasi o‘zgarmaydi.','Ikkala miqdorni bir xil ko‘paytir.','8 stakan suvga qancha sirop?','4','a/b = c/d','Stakan','juice'],
['Tezlik va birliklar','Velosipedchi 2 soatda 30 km','Tezlik — masofani vaqtga bo‘lish.','Masofani soatga bo‘l.','3 soatda 180 km: tezlik?','60','v = d/t','Soat','bike'],
['Ifodalar','Savatdagi noma’lum olma','Noma’lum miqdorni x bilan belgila.','Bir xil hadlarni jamla.','2x + 3x + 4 ni soddalashtir.','5x + 4','ifoda = sonlar + o‘zgaruvchi','Olma','apples'],
['Tenglamalar','Teng pallali tarozi','Tenglikni saqlash uchun ikkala tomonga bir amal.','x+3=7: ikkala tomondan 3 ayir.','3x + 6 = 21. x = ?','5','a=b ⇒ a±c=b±c','Kubik','balance'],
['Qadamli tenglamalar','Bir xil sovg‘a qutilari','Avval qavsni och yoki ikkala tomonni bo‘l.','Qadamlarni teskari tartibda yech.','2(x + 3) = 14. x = ?','4','2(x+3)=14','Qadam','steps'],
['Tenglamalar sistemasi','Kino chiptalari narxi','Juftlik ikkala tenglamani ham qanoatlantiradi.','Kesishgan nuqtani tekshir.','x+y=10, x−y=2. x=?','6','ikkita tenglama → bitta juftlik','Kesishma','system'],
['Tengsizliklar','Lift: ko‘pi bilan 8 kishi','≤ belgisi 8 ni ham ichiga oladi.','Chegara nuqtasi yopiq bo‘ladi.','2x + 1 < 9. x < ?','4','x ≤ a','Sig‘im','elevator'],
['Matnli masalalar','Daftar худалidi','Vaziyatni o‘zgaruvchi bilan tenglamaga aylantir.','Noma’lumni x deb ol.','4 ruchka 20 000 so‘m. Bittasi?','5000','miqdor × birlik narxi = jami','Daftar','story'],
['To‘g‘ri chiziqlar','Taksi: boshlanish + har km','Slope — har qadamdagi o‘zgarish; intercept — boshlanish.','Grafik qayerdan boshlanishiga qara.','10 000 + 3 000/km. 4 km narx?','22000','y = mx + b','Masofa','taxi'],
['Chiziqli model','Internet: oylik to‘lov + GB','Intercept doimiy haq; slope har GB narxi.','GB sonini slope ga ko‘paytir.','y=5000x+20000. 3 GB?','35000','y = mx + b','GB','phone'],
['Funksiyalar','Kiritish-chiqarish mashinasi','Har bir input yagona output oladi.','Avval ko‘paytir, keyin qo‘sh.','f(x)=2x+3. f(4)=?','11','input → qoida → output','Input','machine'],
['Kvadrat funksiya','Basketbol to‘pi parvozi','Parabola cho‘qqisi eng yuqori yoki past nuqta.','Cho‘qqi vaqtini top.','h(t)=−t²+4t. Eng yuqori payt?','2','y = ax² + bx + c','Otish kuchi','ball'],
['Sintetik bo‘lish','Ko‘phad konveyeri','Koeffitsiyentlarni navbat bilan pastga tushir.','Ko‘paytir, so‘ng qo‘sh.','(x²−3x+2) ÷ (x−1) qoldiq?','0','koeffitsiyentlarni ketma-ket tushir','Qadam','division'],
['Kompleks sonlar','Real va mavhum koordinata tekisligi','i² = −1. Kompleks son ikki o‘qli tekislikda.','Haqiqiy va mavhum qismlarni alohida jamla.','(2+3i)+(4−i): haqiqiy qism?','6','a + bi','Mavhum qism','complex'],
['Absolyut qiymat','Uydan masofa','Absolyut qiymat — nol dan masofa.','Yo‘nalish emas, masofani top.','|−5| = ?','5','|x| = masofa','Qadam','distance'],
['Burchaklar','Ochilib-yopiladigan eshik','Burchak ikki nur orasidagi ochilish.','To‘g‘ri burchak 90°.','To‘g‘ri chiziqda biri 65°. Ikkinchisi?','115','qo‘shni burchaklar yig‘indisi 180°','Ochilish','door'],
['Uchburchaklar','Uy tomining tayanchi','Ichki burchaklar yig‘indisi 180°.','Ma’lum burchaklarni 180° dan ayir.','50° va 60° bo‘lsa uchinchisi?','70','a²+b²=c²','Burchak','triangle'],
['Aylanalar','Pizza va g‘ildirak','Radius markazdan chetgacha; diameter ikki radius.','Diametr = 2r.','Radius 4. Yuzasi necha π birlik?','16','A = πr²','Radius','circle'],
['Trigonometriya','Devorga suyangan narvon','Sinus — qarshi katetning gipotenuzaga nisbati.','Eng uzun tomon — gipotenuza.','Qarshi 6, gipotenuza 10. sin θ?','0.6','sin θ = qarshi / gipotenuza','Ө өнцөг','ladder'],
['Ma’lumotlarni o‘qish','Do‘konning haftalik savdosi','Jadval va diagrammadan qiymatlarni o‘qi.','Ustun balandligi sonni bildiradi.','10, 15, 12 ta sharbat jami?','37','jami = qiymatlar yig‘indisi','Savdo','chart'],
['Ehtimollik','Rangli sharlar solingan qop','Ehtimollik = qulay holat / jami holat.','Barcha sharlarni sanab chiq.','4 yashil, 6 sariq. Sariq ehtimoli (%)?','60','P = qulay / jami','Sharlar','probability'],
['Statistika I','Sinf test ballari','Medianani topish uchun qiymatlarni tartibla.','O‘rtadagi qiymatni ol.','4, 6, 8, 10, 12 medianasi?','8','mean, median, mode, range','Ball','statistics'],
['Statistika II','Ikki sinf natijalarining tarqalishi','O‘rtacha bir xil bo‘lsa ham tarqalish farq qiladi.','Eng katta va eng kichigini ayir.','A: 4,5,6. B: 1,5,9. Katta range?','B','range = max − min','Tarqalish','scatter'],
['Hajm','Kubik to‘ldiriladigan akvarium','Hajm — ichki sig‘im.','Uzunlik × kenglik × balandlik.','5×4×3 qutining hajmi?','60','V = lwh','Suv sathi','aquarium']
];
export const topicScenes:Record<string,TopicScene>=Object.fromEntries(rows.map((r,i)=>['m'+String(i+1).padStart(2,'0'),{title:r[0],life:r[1],teach:r[2],hint:r[3],challenge:r[4],answer:r[5],formula:r[6],slider:r[7],kind:r[8]}]));
export function topicSceneEffect(id:string,n:number){const v=Math.max(1,Math.min(10,n));switch(id){
 case'm01':return `Tomon ${v} bo‘ldi: ${v} qator × ${v} ustun = ${v*v} katak. Tomon bittaga oshsa, ikki yo‘nalishdagi kataklar ham ko‘payadi.`;
 case'm02':return `Slider har qadamda chegirmani 5% oshiradi. Hozir 80 000 so‘mdan ${v*5}% (${(80000*v/20).toLocaleString('uz-UZ')} so‘m) ayriladi; yangi narx ${(80000-80000*v/20).toLocaleString('uz-UZ')} so‘m.`;
 case'm03':return `Kun ${v}: yashil chiziq har kuni bir xil qo‘shadi, binafsha chiziq esa oldingi miqdorni ko‘paytiradi. Shu sabab binafsha o‘sish tezlashadi.`;
 case'm04':return `${v} ta retsept to‘plami tanlandi: ${v} stakan suv va ${Math.ceil(v/2)} qoshiq sirop. Ikkalasini bir xil ko‘paytiramiz, shunda 2:1 nisbat saqlanadi.`;
 case'm05':return `${v} soat yurilsa, 3 km/soat tezlikda masofa ${v*3} km bo‘ladi. Har qo‘shimcha soat yo‘lga yana 3 km qo‘shadi.`;
 case'm06':return `Savatdagi noma’lum son x = ${v}. Unga 3 ta olma qo‘shilsa, jami ${v+3} ta: x + 3.`;
 case'm07':return `Ikkala palladan ${v} tadan bir xil kubik olindi. Teng miqdor ayirilgani uchun tarozi teng qoladi; faqat bir tomondan olish esa tenglikni buzadi.`;
 case'm08':return `Yoritilgan karta keyingi amalni ko‘rsatadi: qavsni ochish → 6 ni ayirish → 2 ga bo‘lish. Amallar x ni yolg‘iz qoldirish uchun teskari tartibda bajariladi.`;
 case'm09':return `Chiziqlar ${v} qiymatga mos ravishda siljidi; sariq nuqta — ikkalasiga ham mos juftlik. Kesishish koordinatasi har ikki tenglamani qanoatlantiradi.`;
 case'm10':return `${v} kishi liftga kirdi. Sig‘im 8: 8 gacha mumkin, 8 dan oshsa tengsizlik buziladi. “Ko‘pi bilan” belgisi ≤ bo‘ladi.`;
 case'm11':return `Bir ruchka ${v} ming so‘m bo‘lsa, 4 ta ruchka ${v*4} ming so‘m turadi. Narxni o‘zgartirsang, jami 4 baravar o‘zgaradi.`;
 case'm12':return `Taksi ${v} km yurdi: 10 000 so‘m boshlang‘ich haq + ${v} × 3 000 = ${(10000+v*3000).toLocaleString('uz-UZ')} so‘m. Har km chiziqqa bir xil qiyalik qo‘shadi.`;
 case'm13':return `${v} GB ishlatildi. 20 000 so‘m asosiy haq ustiga har GB uchun 5 000 so‘m qo‘shiladi: jami ${(20000+v*5000).toLocaleString('uz-UZ')} so‘m.`;
 case'm14':return `Mashina x = ${v} ni qabul qiladi: avval 2 ga ko‘paytiradi, keyin 3 qo‘shadi. Natija 2 × ${v} + 3 = ${v*2+3}.`;
 case'm15':return `Otish kuchi ${v} ga o‘zgardi. Kuch oshganda parabolaning cho‘qqisi balandroq ko‘tariladi; kvadrat had trayektoriyani egadi.`;
 case'm16':return `Jadvaldagi faol qadam ${v%3===1?'pastga tushirish':v%3===2?'ko‘paytirish':'qo‘shish'}. Har ustun oldingi natijadan foydalanadi, shuning uchun tartib muhim.`;
 case'm17':return `Nuqta (${v}, ${v}) ga ko‘chdi: gorizontal ${v} — haqiqiy qism, yuqoriga ${v} — mavhum qism. Nuqtaning joyi a + bi ni ko‘rsatadi.`;
 case'm18':return `Nuqta 0 dan ${v} birlik uzoqlashdi. −${v} va +${v} qarama-qarshi tomonda, ammo ikkalasining masofasi |x| = ${v}.`;
 case'm19':return `Eshik ${v*11+5}° ochildi. Slider oshgani sayin eshik uchi uzoqroq buriladi; burchak — devor va eshik orasidagi ochilish.`;
 case'm20':return `Tom uchlari siljidi va uchburchak shakli o‘zgardi. Shakli qanday bo‘lishidan qat’i nazar, ichki burchaklar yig‘indisi 180°.`;
 case'm21':return `Radius r = ${v} sm. Yuzani topishda radius o‘ziga ko‘paytiriladi: A = π × ${v}² = ${v*v}π sm². Radius ikki baravar bo‘lsa, yuza to‘rt baravar bo‘ladi.`;
 case'm22':return `Narvon burchagi o‘zgardi, devordagi balandlik ham o‘zgaryapti. Narvon uzunligi gipotenuza; sin θ = balandlik / narvon uzunligi.`;
 case'm23':return `Slider ustunlardagi sotuv sonlarini o‘zgartiradi. Baland ustun — ko‘proq sotuv; jami topish uchun barcha kunlarni qo‘sh.`;
 case'm24':return `Qopda ${v} yashil, ${10-v} pushti shar bor. Yashil chiqish ehtimoli ${v}/10 = ${v*10}%; jami sharlar soni 10 ta.`;
 case'm25':return `Ballar tartiblangan. Median — o‘rtadagi qiymat; to‘plam o‘zgarsa, o‘rtadagi qiymat ham yangilanadi.`;
 case'm26':return `Slider tarqalishni o‘zgartiradi: nuqtalar yoyilsa range kattalashadi. Alohida uzoq nuqta — outlier bo‘lishi mumkin.`;
 default:return `Suv sathi ${v*10}% ga ko‘tarildi. Idish o‘lchamlari bir xil bo‘lsa, ko‘proq suv — kattaroq hajm egallaydi.`;
}}
