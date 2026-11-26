# SAT sinovi: audit, reja va yakuniy o‘zgarishlar

Tekshirilgan sana: 11 oktabr 2026.

## Qisqa audit

- Oldingi sahifada 98 savol, 4 modul va 32/35 daqiqalik modul vaqtlari to‘g‘ri edi. Biroq jami 2 soat 14 daqiqalik test vaqti va tanaffusning alohidaligi yaqqol ko‘rsatilmagan edi.
- «12 daqiqalik SAT sprint» mashqning nomi edi. Bu qisqa mashq bilan haqiqiy imtihon o‘rtasidagi farqni chalkashtirardi.
- Faqat to‘liq sinov va sprint kartalari bor edi. Alohida bo‘lim mashqlari, qoidalar, yechib ko‘riladigan namunalar va mantiqiy mashqlar yetishmasdi.
- Adaptiv emasligi sahifa oxiridagi kichik izohda aytilardi. Barcha mavjud savollar variantli ekanligi boshlashdan oldin tushuntirilmagan edi.
- Vizual iyerarxiya boshqa sahifalardan farqlanmasdi; asosiy qarorlar va rasmiy manbalar yetarlicha ajratilmagan edi.

## Tuzilma va dizayn rejasi

1. To‘q binafsha hero: bitta asosiy CTA va tayyorgarlik yo‘li.
2. College Board formati: umumiy vaqt, bo‘limlar, modullar, tanaffus va manba.
3. Oltita aniq rejim: to‘liq vaqtli mashq, R&W, Math, Quick Drill, zaif mavzular/xatolar va rasmiy Bluebook mashqi.
4. Uch turdagi yechiladigan SAT uslubidagi original namunalar.
5. Ochiladigan «SAT qoidalari» bloki, har bandga rasmiy havola.
6. SATdan alohida «Mantiqiy savollar»: Oson, Qiyin va Impossible, har birida 16 savol, har sessiyada tasodifiy 8 savol.

Mavjud krem, lavanda va yashil rang yo‘nalishi saqlandi. Katta sarlavhalar, yaxshilangan kontrast, yumshoq gradientlar, ko‘proq bo‘shliq, umumiy kartalar va mobil ustunlar yaratildi. Yangi CSS faqat SAT ekraniga tegishli. Mavjud `#exam` yo‘li, Provider, API, modul taymerlari va natija mexanizmi qayta ishlatiladi.

## Tekshirilgan faktlar va rasmiy manbalar

- [SAT tuzilishi](https://satsuite.collegeboard.org/sat/whats-on-the-test/structure): Reading and Writing — 54 savol, 64 daqiqa, ikki 32 daqiqalik modul. Math — 44 savol, 70 daqiqa, ikki 35 daqiqalik modul. Jami 98 savol va 134 daqiqa. Bo‘limlar orasida alohida 10 daqiqalik tanaffus. Ikkinchi modul birinchi moduldagi natijaga qarab moslashadi. Ko‘p savollar variantli, ayrim Math savollari sonli javob talab qiladi.
- [SAT Testing Rules](https://satsuite.collegeboard.org/testing-rules/sat): SAT Bluebook’da bajariladi; tark etilgan modulga qaytib bo‘lmaydi. Test va tanaffuslarda telefon, aqlli soat, boshqa saytlar va AI vositalaridan foydalanish mumkin emas. Standart real testda belgilangan vaqt tugashidan oldin topshirib ketish mumkin emas. Tasdiqlangan moslashtirishlar uchun istisnolar bo‘lishi mumkin. Qoidalar 29 sentabr 2026 da yangilangan.
- [Kalkulyator qoidalari](https://satsuite.collegeboard.org/in-school-assessments/calculator-policy): kalkulyator faqat Math’da; Bluebook ichidagi Desmos yoki qoidalarga mos non-CAS qurilma. CAS funksiyali kalkulyatorlar taqiqlangan.
- [Bluebook mashqi](https://bluebook.collegeboard.org/students/practice), [rasmiy to‘liq mashqlar](https://satsuite.collegeboard.org/practice/practice-tests): haqiqiy muhit va adaptiv mashq uchun rasmiy yo‘nalish. Mashqda ertaroq davom etish mumkin.
- [R&W ko‘nikmalari](https://satsuite.collegeboard.org/sat/whats-on-the-test/reading-writing), [Math ko‘nikmalari](https://satsuite.collegeboard.org/sat/whats-on-the-test/math): original namunalar shu ko‘nikma kategoriyalariga mos tuzilgan. Rasmiy test savollari ko‘chirilmagan.

## Kontent va ishchi funksiyalar

Yangilangan Uzbek matnlari `src/ExamPage.tsx`da. Tekshirilgan raqamlar, manbalar, qoidalar va barcha savollar, javoblari hamda tushuntirishlari `src/sat-content.ts`da saqlanadi.

SAT namunalari: matndan xulosa, tinish belgilari, chiziqli tenglama, sonli javob, foiz va transition. Jami 6 ta. Mantiqiy savollar: jami 48 ta original savol, har darajada 16 tadan. Diqqat, hisoblash, kombinatorika, ehtimollik, strategiya va toza hazil birlashtirilgan. Har ochishda 8 savol; saqlanadigan aralash navbat barcha savollar tugamaguncha takrorlanishni oldini oladi. Bank tugaganda yangi aralash sikl boshlanadi.

Namuna yoki mantiqiy savolga javob berish profil XPsi, xatolar daftari va SAT mashq tarixini o‘zgartirmaydi. Tushuntirish javob tekshirilgandan so‘ng ochiladi. Namunalar tablari klaviatura bilan boshqariladi. Mantiqiy mashq 8 savolli katta markaziy panelda bajariladi. Ovoz sozlamasi hisobga olinadi; javobdan keyin tasodifiy reaksiya, qo‘shimcha «Kulib olaylik» tugmasida mushuk kulgisi bor.

## Muhim chegaralar va kelajakdagi qayta tekshiruv

PandaPrep mashqi adaptiv emas va hozir barcha test savollari variantli. Yakunda R&W va Math alohida 200–800, to‘liq sinov jami 400–1600 bo‘lgan mahalliy mashq shkalasida ko‘rsatiladi. Formula: 200 + 600 × (to‘g‘ri javob / bo‘lim savollari), 10 ballgacha yaxlitlash. Bu rasmiy SAT bali, validatsiyalangan taxmin yoki bashorat emas. [College Board scoring](https://satsuite.collegeboard.org/scores/what-scores-mean/how-scores-calculated) haqiqiy baholashda adaptiv modul, savol qiyinligi va IRT ishlatilishini tushuntiradi. PandaPrepda barcha savollar baholanadi; rasmiy SATdagi baholanmaydigan pretest savollari simulyatsiya qilinmagan. Bitta bo‘lim natijasida topshirilmagan bo‘lim va jami ball «—» bilan ko‘rsatiladi. Quick Drill’dan SAT shkalasi hisoblanmaydi.

134 daqiqa standart test vaqtidir; rasmiy maxsus sharoitlar alohida vaqt va tanaffus berishi mumkin. Kalkulyator siyosati, tasdiqlangan qurilmalar, Bluebook talablari va test qoidalarini har yangi test mavsumida hamda imtihondan oldin qayta tekshirish kerak.

## Qo‘shimcha tuzatish: modullar, natija va katta mantiqiy savollar paneli

R&W va Math tugmalari avval 10 savolli oddiy mashqni ochardi. Endi R&W 27+27 savol, 32+32 daqiqa; Math 22+22 savol, 35+35 daqiqa. Javob tanlash, bayroq va modul ichida qaytish ishlaydi, lekin to‘g‘ri/xato yoki ovoz sinov davomida ochilmaydi. Quick Drill ham yakungacha tekshirilmaydi. Oddiy yakka mashqning tushuntirish va ovozlari saqlandi.

Dizayn yangidan tuzildi: violet hero, yirik 1600 maqsad kartasi, mavjud panda maskoti, kuchliroq matn kontrasti, katta asosiy sinov kartasi va 6/3/3 ustunli rejimlar. Mantiqiy savollar 1120 px kenglikdagi markaziy dialogda ochiladi; daraja va rivojlanish uchun yon panel, katta savol va javob variantlari bor. Mobil ekranlarda dialog butun ekran bo‘ylab ochiladi. Umumiy modalda CSS reset olib tashlagan `margin:auto` qayta tiklandi, burchakda ochilish sababi tuzatildi.

## Tekshiruv

`tests/logic.mjs` 48 savol, brauzer qayta ochilgandagi navbat, takrorlanmaslik va localStorage bo‘lmagan holatni tekshiradi. `tests/sat-exam.mjs` modul sonlari, vaqtlar, chegara, tanaffus, to‘liq/aralash/javobsiz javoblarda scoring va takroriy mukofotga yo‘l qo‘ymaslikni tekshiradi. `tests/sat.mjs` haqiqiy React ekranini va API’ni birga tekshiradi: rejimlarning to‘g‘ri bankni ochishi, 12 daqiqalik taymer, mavjud sinovga qaytish, 98 savol va 32/32/35/35 daqiqalik modullar, 48 ta mantiqiy savol, takrorlanmaydigan 8 savolli sessiyalar va kulgi ovozi, MC/sonli demo javoblari, klaviatura tablari va profilga ta’sir qilmaslik. Mavjud integratsion testlar modul chegarasi, 10 daqiqalik tanaffus va boshqa ekranlarni tekshiradi.

Localhost porti bu muhitda `EPERM` bilan bloklandi. Chrome’ning xavfsizlik siyosati `file://` ko‘rishni ham rad etdi. Shu sabab yangi SAT ekranining haqiqiy brauzerda desktop/mobile ko‘rinishi bu muhitda tasdiqlanmagan. Responsive CSS yozildi; ruxsatli terminalda `npm run test:browser` 360/390/768/1440 px ko‘rinishlar va overflow’ni tekshiradi.
