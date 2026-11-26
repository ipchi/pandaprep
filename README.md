# PandaPrep

I HATE HIPPO: `/#games/i-hate-hippo`, [o‘yin hisoboti](docs/I_HATE_HIPPO.md). LingoLoot Mastery olib tashlangan; eski `#mastery` havolalari bosh sahifaga qaytadi.

SAT tayyorgarligi uchun mavjud loyihaning yangilangan versiyasi. Math bo‘limi siz yuborgan College Panda kitobining 27 bobiga mos. Reading & Writing uchun 9 yo‘nalish bor. Mavzu bo‘yicha yakka mashqda kitobning 435 ta asl asosiy misoli bet va misol raqami bilan beriladi; Rates bo‘limida 30 ta. 90 ta misolda javob yoziladi, 15 ta variantli misolning yozma ko‘rinishida rasmdagi variantlar ham yashiriladi. Boshqa rejimlar uchun original savollar banki saqlangan.

## Ishga tushirish

Node.js 22 talab qilinadi. ZIP ochilgach, `lingoloot` papkasida:

```sh
npm ci
npm run dev -- --port 5173
```

Brauzer: http://localhost:5173. Vite bilan birga haqiqiy `/api` server ham ishlaydi. Do‘stlar bir Wi-Fi orqali kompyuterning mahalliy IP manzilidagi `:5173` saytni ochadi. Har bir o‘quvchi alohida qurilma yoki brauzer profilidan kiradi. Xona 6 xonali kod bilan yaratiladi; soxta foydalanuvchilar qo‘shilmaydi.

Panda AI lokal modelini ishlatish uchun shu papkada ikkinchi terminalni oching:

```sh
node scripts/panda-model.mjs
```

Oldingi to‘liq Localhost ZIP ichidagi `.data/panda-model/` papkasida model va uning lokal ishga tushirish fayllari bor. Yangi ixcham Live-STT web ZIP model og‘irliklarini qo‘shmaydi; alohida lokal Panda AI uchun yuqoridagi model sozlash skriptidan foydalaning. Video Whisper STT uchun bu model va API kaliti kerak emas. Batafsil: [Panda AI o‘qituvchi](docs/PANDA_INTERACTIVE_TEACHER.md).

Production uchun:

```sh
npm run build
npm start
```

`PORT=8080 npm start` boshqa portni tanlaydi. Natijalar, xonalar va sinflar `.data/state.json` faylida saqlanadi. Kirish shart emas: har bir brauzerda mehmon profili avtomatik yaratiladi. Sozlamalarda ism, dark mode va uz/ru/en interfeys tili saqlanadi. Umumiy reyting serverda saqlangan barcha profillar, jumladan mehmonlar uchun XP bo‘yicha hisoblanadi. Avval saqlangan profillar birinchi reyting so‘rovida avtomatik qo‘shiladi; yakka mashq va jonli o‘yin yakunidagi XP reytingda yangilanadi. Profil va mashq natijalari server mavjud bo‘lsa serverda, serverga ulanmasa shu qurilmada saqlanadi. Mehmon profili boshqa qurilmaga avtomatik ko‘chmaydi; umumiy reyting, xona va sinflar uchun server talab qilinadi. Umumiy reytingga ulanib bo‘lmasa qayta urinish xabari chiqadi.

Faqat statik fayllar ochilganda yakka mashq va doska oflayn ishlaydi, natijalar IndexedDB’da saqlanadi. Kod bilan ko‘p qurilmali o‘yin hamda sinflar uchun API server kerak. Oflayn natijalar serverga avtomatik ko‘chirilmaydi. `.openai/hosting.json` faqat statik frontend katalogini ko‘rsatadi; jonli multiplayer uchun Node server yoki D1 bilan `server/worker.mjs` ham joylashtirilishi kerak. D1 jadvali `server/schema.sql`da.

Stars do‘koni va Panda Premium vaqtincha yashirilgan: menyu, yuqori panel, mobil menyu va bosh sahifadagi havolalar ko‘rinmaydi. `#shop` va `#premium` havolalari bosh sahifaga qaytadi. Sozlama `src/feature-flags.ts`da.

## O‘yinlar

Ismida `madi` (jumladan `Madina`) qatnashgan profillar avtomatik Begemot avatarini oladi. Katta-kichik harf farq qilmaydi. Avatar tanlash shu ism bilan qulflanadi; ism o‘zgartirilganda oldingi avatar qaytadi. Bu qoida server va oflayn mashqlarda ham ishlaydi. Ismga bog‘langan Begemotlar jonli xonada bir xil skin bilan qo‘shilishi mumkin; xona 40 kishigacha qoladi.

Sayt egasi so‘ragan “Umar prime Muymun” / Maymun yozuvi reytingdan chiqariladi. Birinchi reyting so‘rovida yagona mos yozuvning ommaviy IDsi serverda saqlanadi; keyingi ism o‘zgarishi uni reytingga qaytarmaydi. Profilning XPsi va mashq tarixi saqlanadi. Keyinroq bir xil nom bilan yaratilgan boshqa profilga qoida qo‘llanmaydi.

- Yakka mashq: mavzu → savollar → sodda tushuntirishlar → yakuniy foiz. “Yakka mashq”ni qayta bosganda tugallanmagan eski test o‘rniga yangi savollar to‘plami boshlanadi; sahifani yangilash esa joriy testni davom ettiradi. Har bir savol tepasidagi “Doska” tugmasi yarim ekranli yozish doskasini ochadi: kompyuterda o‘ng tomonda, telefon va planshetda pastki yarmida. Qalam, ranglar, o‘chirg‘ich, qaytarish va tozalash bor; yopib ochganda yozuv qoladi, yangi savolda doska tozalanadi.
- Kahoot uslubi: mavzu → haqiqiy xona → kod orqali ulanish → taymer, sinxron javoblar, reyting va foiz. Standart savol 1000 ballgacha, yuqori vaznli savol 2000 ballgacha; server to‘g‘ri javob va tezlikni hisoblaydi. Reaksiyalar barcha haqiqiy ishtirokchilarga yuboriladi, tez-tez yuborish cheklangan.
- Kod bilan ulanish ekranida skin tanlash mumkin. Tanlov profilga saqlanadi va haqiqiy xona, o‘yin hamda yakuniy reytingda ishlatiladi. Har bir xonada skin yagona: bandlari ulanish ekranida o‘chiriladi, bir vaqtda qo‘shilish serverda tekshiriladi. Profilning skini band bo‘lsa, bo‘sh skin avtomatik tanlanadi va bu haqida xabar ko‘rsatiladi; kimdir tanlovni ulanishdan oldin band qilsa ham bo‘sh skin qayta tanlanadi. 40 ta tayyor 3D hayvon skini bilan bir xonaga 40 tagacha o‘yinchi qo‘shiladi; boshqa xonada shu skinni tanlash mumkin. Har o‘yinchi alohida telefon yoki brauzer profilidan kirsin: bir xil profilning tablari bitta o‘yinchi hisoblanadi. O‘yin barcha ishtirokchilar qo‘shilgandan keyin boshlanadi.
- Baamboozle uslubi: mavzu → jamoa sozlamalari → aynan 16 katak. Rejim ikkinchi marta so‘ralmaydi. Savollar 100/150/200/250 ball. Syurprizlar yoqilganda 12 savol va 4 yashirin hodisa: bonus, minus, ball almashish, ×2, o‘g‘irlash, boshqa jamoaga ball berish, nolga tushish va boshqa tasodifiy effektlar. Kam savolli R&W mavzusida savollar aylantirib ishlatiladi. 2–4 jamoa, bitta katta sensor ekran. Foiz faqat savol javoblaridan hisoblanadi; bonuslar unga ta’sir qilmaydi. Baam/Boom bomba katagida siz tanlagan mushuk kulgisi yangraydi. Kichik “Doska” tugmasi yarim ekranli yozish doskasini ochadi: qalam, ranglar, o‘chirg‘ich, qaytarish va tozalash. Kompyuterda yonma-yon, telefonda pastki yarim ekranda ochiladi.
- Savollar har bir mavzu bo‘yicha alohida aralashtirib beriladi. Mavzudagi savollar tugamaguncha avval ko‘rsatilgan savol qayta tanlanmaydi; tugagach yangi tartibda aylanish boshlanadi. Bitta test ichida savol takrorlanmaydi, yangi yakka test avvalgi test bilan bir xil savoldan boshlanmaydi. Savollar aylanishi profil bilan saqlanadi, sahifani yoki serverni qayta ochishda yo‘qolmaydi. Xatolarni qayta ishlash ataylab noto‘g‘ri javob berilgan savollarni takrorlaydi.
- Shaxsiy mashq: zaif mavzulardan 70%, boshqa yo‘nalishlardan 30% savol tanlanadi.
- Xatolar daftari: har bir savol yonida “Doska” tugmasi bor. Tanlangan savol, matn va javob variantlari doskaning tepasida ko‘rinadi; pastida qalam, ranglar, o‘chirg‘ich, qaytarish va tozalash bilan yechish mumkin. Har bir misolning doskasi alohida saqlanadi: boshqa misolga o‘tib qaytishda va sahifani qayta ochganda yozuv qoladi. “Doskani tozalash” faqat tanlangan misolni tozalaydi. XP, ketma-ketlik va hayvon avatarlarining bezaklari saqlanadi.
- To‘liq 98 savollik vaqtli SAT mashqi: 4 modul va tanaffus. Savollar bankdan tanlanadi; rasmiy adaptiv SAT simulyatsiyasi emas. Natija haqiqiy aniqlik va XP bilan beriladi; tasdiqlanmagan SAT ball diapazoni chiqarilmaydi.
- O‘qituvchi sinf kodi yaratadi, vazifa beradi va haqiqiy o‘quvchilarning mavzular bo‘yicha natijalarini ko‘radi.

Norov Muhammadali — 14 yoshli yosh dasturchi. Sayt Umida Zoirovna o‘quvchilari uchun tayyorlangan.

## Savol natijalari va bayram

Natijalar server savolni yopgandan keyin ochiladi: to‘g‘ri javob → shaxsiy javob va tushuntirish → haqiqiy ball hisob-kitobi → harakatlanuvchi reyting. Boshlovchi animatsiya davomida ham keyingi savolga o‘ta oladi. Avtomatik rejimdagi mavjud 5 soniyalik o‘tish saqlangan.

Ball qoidasi o‘zgarmagan: standart savol uchun `M = 1000`, qiyin savol uchun `M = 2000`. Noto‘g‘ri va javobsiz savol 0 ball. To‘g‘ri javob dastlabki 500 ms ichida `M`, keyin `round(M × (1 − min(1, elapsed / questionDuration) / 2))`. Ketma-ketlik reytingga qo‘shimcha ball bermaydi. Avvalgi XP mukofoti alohida saqlanadi: to‘g‘ri javoblar × 20 + eng yaxshi ketma-ketlik × 5.

Server barcha mijozlarga bir xil doimiy ommaviy ishtirokchi IDsi, joriy ball va oldingi reytingni beradi. Savol yopilganda ballni qo‘shishdan oldingi reyting serverda saqlanadi. Eski saqlangan xonalarda u joriy balldan shu savolning tasdiqlangan ballini ayirish orqali tiklanadi; o‘yin boshlanganidan keyin ishtirokchilar ro‘yxati va skinlar o‘zgarmaydi. React qatorni ishtirokchi IDsi bilan bog‘laydi va joyini CSS transform orqali almashtiradi. Ball faqat serverdagi yopish tranzaksiyasida qo‘shiladi. Mijoz faqat tasvirni animatsiya qiladi.

Teng ballar mavjud shaxsiy o‘rin hisobiga mos musobaqa tartibida: **1, 1, 3**. Bir xil ball olganlar bir xil o‘rinda, ko‘rsatish tartibi esa xonaga ulanish tartibida. Reyting va podium tenglikni yozuv bilan bildiradi. Kuchli uchlikdagi uchta haqiqiy ishtirokchi ko‘rsatiladi; qolgan teng natijalar umumiy reytingda turadi.

Reyting animatsiyasi 2,7 soniya: avvalgi tartib, balllarni ochish, sonlarni oshirish, qatorlarning siljishi va qisqa ta’kidlash. Oxirgi savol reytingidan so‘ng podium ekranga ko‘ringanda taxminan 5,2 soniyada 3 → 2 → 1 tartibida ochiladi. 2-o‘rin chapda, 1-o‘rin markazda, 3-o‘rin o‘ngda. Bir yoki ikki o‘yinchida bo‘sh joyga soxta ishtirokchi qo‘shilmaydi. Yakka mashqda faqat o‘z avataring va haqiqiy XP mukofoting ko‘rsatiladi.

Natijada haqiqiy o‘rin, jami ball, to‘g‘ri javoblar, aniqlik, eng yaxshi ketma-ketlik, xatolarni ko‘rish, shu mavzularni mashq qilish va qayta o‘ynash mavjud. “Mukammal mashq” barcha javoblar to‘g‘ri bo‘lganda, “Kuchli yakun” kamida 3 savolning oxirgi 3 tasi to‘g‘ri bo‘lganda beriladi. Oddiy o‘yin XPsi SAT baliga aylantirilmaydi. SAT formatidagi to‘liq mashqda R&W va Math uchun /800, jami /1600 mahalliy mashq shkalasi beriladi; bu rasmiy SAT bali yoki validatsiyalangan bashorat emas. Alohida bo‘limlar 27+27 va 22+22 savoldan iborat, javoblar sinov yakunida ochiladi.

Ovoz mavjud afzallikka va boshlovchi uchun ovozsiz rejimga bo‘ysunadi; javob ovozlari tanlangan kliplardan, reyting ko‘tarilishi va podium ohanglari lokal sintezdan olinadi. `prefers-reduced-motion` va animatsiyani o‘tkazish tugmalari darhol statik yakuniy natijani beradi. Ekran o‘quvchisi animatsiyadagi har bir sonni e’lon qilmaydi. Har bir odamning natijasi katta xonalarda ham reyting tepasida alohida ko‘rinadi.

Server `revision`si eski kelgan javoblarni rad etishga yordam beradi. Animatsiya yozuvi shu brauzerda saqlanadi: yangilash yoki qayta ochish animatsiya/tovushni takrorlamaydi. Saqlash bloklansa, statik ko‘rinish tanlanadi. Ekran almashtirilganda animation frame bekor qilinadi; yakuniy ball serverda qoladi. Xona yakunidagi profil mukofoti mavjud `room:<code>` tarix yozuvi bilan bir marta qo‘shiladi.

Har savol serverda yopilgach, savol va javob tugmalari alohida **butun ekranli natija** bilan almashtiriladi. **O‘quvchi telefonida** faqat o‘z javobi, olgan balli, haqiqiy hisob-kitob va yechim chiqadi. **Ustoz doskasida** animatsiyali umumiy reyting, sinf aniqligi, to‘g‘ri/xato/javobsiz sonlari va ochiladigan javoblar taqsimoti chiqadi. Ajratish server tasdiqlagan `room.host` roliga asoslanadi. Yangi sahna binafsha fon, qaymoq rang yumaloq kartalar, oltin/mint/coral o‘rinlar va katta hayvon avatarlaridan foydalanadi; taxalluslar yuqori kontrastda.

Yon menyu, yuqori panel va mobil menyu shu paytda yashiriladi; keyingi savolda qaytadi. Hostning keyingi savol tugmasi pastda doim ko‘rinadi; auto rejimdagi mavjud 5 soniyali o‘tish saqlangan. Oxirgi reyting animatsiyasi tugagach, **ustoz ekranida nishonlash avtomatik** ochiladi. Podiumda yumshoq tutun orasidan 3 → 2 → 1 ketma-ketligida faqat haqiqiy ishtirokchilar chiqadi. Qolgan ishtirokchilar haqiqiy o‘rin va ballari bilan podium tagida avatarlar sifatida turadi; 40 kishilik xona ham sig‘adi. Telefonda shaxsiy yakuniy o‘rin, ball, aniqlik, ketma-ketlik va mashq amallari chiqadi. Teng ball qoidalari o‘zgarmaydi. Skip, reduced motion va qayta ochish statik natijani beradi; tutun hamda konfetti to‘xtaydi. Yakuniy savol va doskadagi to‘liq reyting ochiladigan tafsilotlarda saqlanadi.

Rive 2.20 fayli umumiy kesh uchun bir marta ushlab turiladi: metadata tekshiruvi yoki reaksiya komponenti yopilganda boshqa canvaslar ishlatayotgan fayl o‘chmaydi. Har canvas faqat bir marta tozalanadi; kechikkan yuklanish va dekorativ xatolar natija ekranini buzmaydi. `tests/reactions.mjs` sog‘lom, kechikkan, yuklanishi xato, chizish xato va cleanup xato holatlarni haqiqiy API + React oqimida tekshiradi. Boshlovchi o‘z taklifini ochsa boshlovchi ekraniga qaytadi; allaqachon qo‘shilgan o‘quvchi o‘yin boshlanganidan keyin ham o‘z ballariga qayta ulanadi.

Reytingdagi ko‘k onlayn belgi 25 soniyalik heartbeat bilan yangilanadi va uzilgan ulanish 70 soniyada eskiradi. Belgining kattaligi 20 px, tashqi chiziq yoki soyasi yo‘q. Jonli xonalardagi o‘yin holati mavjud 350 ms polling bilan ishlaydi. Ulanishi uzilgan ishtirokchi reytingda qoladi; muddati tugagan savolga javob bermagan bo‘lsa 0 ball oladi. Mehmon profil boshqa brauzerga yoki qurilmaga avtomatik ko‘chmaydi. Ko‘p qurilmali o‘yin va sinflar uchun frontend bilan birga API ham joylashtirilishi kerak.

## Tekshiruv

```sh
npm test
npm run build
npm run test:browser
```

Netlify uchun to‘liq va alohida statik paketlar: `npm run build`, `node scripts/build-netlify.mjs` va `python3 scripts/package-netlify.py`. Kahoot backend’i Netlify Functions + Netlify Blobs uchun moslandi; kuchli izchil o‘qish va ETag bilan shartli yozish orqali bir vaqtdagi so‘rovlar tekshiriladi. To‘liq ZIP’ni Git orqali yoki Netlify CLI `deploy --build --prod` bilan joylashtiring; Netlify Drop build bajarmaydi va jonli serverni o‘rnatmaydi. To‘liq ZIP tekshirilgan package-lock.json, Node 22 sozlamasi va kerakli Blobs dependency bilan chiqariladi. [Yuklash yo‘riqnomasi](deploy/NETLIFY-YUKLASH.md).

Kod orqali ulanishda boshlovchi va o‘yinchi bir xil sayt manzilidan kirishi kerak. Xonadagi taklif havolasi aynan shu saytni ochib, kodni avtomatik to‘ldiradi. Jonli xona so‘rovlari tarmoq uzilishidan keyin serverga qayta urinadi; ular oflayn xonaga o‘tmaydi. `npm test` bu qayta ulanishni, statik hostingdagi xatoni va Netlify’dagi mustaqil server so‘rovlari orasida xona saqlanishini ham tekshiradi.

`tests/results.mjs` haqiqiy API natijalari va boshqariladigan animatsiya vaqtini tekshiradi: bir savolda 3 pog‘ona ko‘tarilish, bir nechta o‘rin almashishi, avatar/ism/ballning bog‘lanishi, tengliklar, javobsiz savol, eski/takroriy so‘rov, mukofotning bir martaligi, ekran almashtirishda bekor qilish, qayta ochish, skip, reduced motion, 40 odam, uzun ism va bir/ikki ishtirokchili podium. `tests/results-browser.mjs` production fayllari bilan desktop/mobile ko‘rinish, fokus, overflow va screenshotlarni tekshiradi.

Integration testlari API, ikki alohida profilning birgalikdagi o‘yini, reaksiyalar, barcha doska syurprizlari, 16 katak, turli ballar, SAT modullari, vazifalar va React yo‘llarini tekshiradi. Test o‘quvchilari faqat testning xotirasida yashaydi; saytga kiritilmaydi.

Brauzer testi Playwright Chromium va server ochishga ruxsat berilgan oddiy terminalni talab qiladi. Ish muhiti localhost portini ochish hamda Chromiumni ishga tushirishni blokladi; ulangan Chrome ham mahalliy `file://` previewga xavfsizlik siyosati bilan kirishni rad etdi. Shu sabab yangi natijalar ekranining desktop/mobile screenshotlari bu muhitda olinmagan. `npm run test:browser` ruxsatli mahalliy muhitda screenshotlarni `test-results/screenshots/`ga saqlaydi.

## Manbalar

Hayvon skinlari Microsoft’ning bepul [Fluent Emoji — 3D](https://github.com/microsoft/fluentui-emoji) to‘plamidan olindi (MIT). 40 ta hayvon, jumladan bo‘ri, arslon, tulki va panda mavjud. Tayyor PNG tasvirlar internetdan yuklanadi; tarmoq bo‘lmasa shu hayvonning emojisi ko‘rinadi. Manba va litsenziya: [animals/README.md](public/animals/README.md).

[Asset credits](ASSET_CREDITS.md). Reaksiya komponenti foydalanuvchi ko‘rsatgan Rive kolleksiyasini yuklaydi va fayldagi emoji artboardlarini tanlaydi. Runtime yoki `.riv` yuklanmasa, Unicode reaksiyasi ishlaydi. Tuzatilgan umumiy Rive fayli Chrome’da yuklanib, savol yopilgach natijaga o‘tishi xatosiz tekshirildi. Javob va doska tovushlari tanlangan tashqi kliplardan olinadi; reyting ko‘tarilishi va podium tovushlari lokal sintez qilinadi. Tashqi doska ovozi mavjud bo‘lmasa oddiy lokal ovoz ishlaydi.


## Yangilangan SAT ekrani

`#exam` sahifasi premium dizayn bilan qayta tuzildi. Rasmiy Digital SAT: 98 savol, R&W 64 daqiqa, Math 70 daqiqa, jami 2 soat 14 daqiqa va alohida 10 daqiqalik tanaffus. Quick Drill — 12 daqiqalik qisqa ko‘nikma mashqi. Oltita rejim, manbali qoidalar, 6 ta yechiladigan SAT uslubidagi original namuna va 3 darajali 48 ta mantiqiy savol (har safar 8 tadan, bank tugamaguncha takrorlanmaydi) mavjud. PandaPrepning to‘liq sinovi adaptiv emas, barcha mavjud savollari variantli; bu boshlashdan oldin aytiladi. Rasmiy adaptiv mashq uchun Bluebook havolasi bor.

Audit, dizayn rejasi, faktlar, manbalar va cheklovlar: [SAT ekranini yangilash](docs/SAT_SCREEN_REDESIGN.md). Kontent: `src/sat-content.ts`. Logic va demolar XP yoki mashq tarixiga ta’sir qilmaydi. `tests/sat.mjs` rejimlar, javoblar, klaviatura tablari va mavjud API oqimini tekshiradi. Localhost va file-preview bloklangani sabab yangi SAT ekranining haqiqiy brauzer screenshotlari olinmadi; `npm run test:browser` ruxsatli muhitda tekshiradi.

## Ovozlar

29 ta oddiy javob ovozi har tur bo‘yicha takrorlanmasdan navbatlanadi; qayta ochilganda ham navbat saqlanadi. Ketma-ket uchinchi xatoda foydalanuvchi tanlagan Are You Crazy ijro etiladi. To‘g‘ri javob va javobsiz savol ketma-ketlikni uzadi. Bomba ovozi bilan jami 31 ta tashqi klip bor. Ovozlarni o‘chirish va boshlovchining ovozsiz rejimi saqlandi. `tests/sounds.mjs` navbat, reload va xato ketma-ketligini tekshiradi.



## Panda Tutor va Quiz Master

Menyudagi **Panda AI Tutor** → `#tutor` → `#tutor/m13`. Mavjud Chiziqli modellar mavzusi taksi misoli, boshqariladigan grafik va buyumlar orqali o‘rganiladi. Uch asosiy tugma ishlaydi; diagnostika, 6 savolli baholash, xatoga mos boshqa usul, mustaqil yangi vaziyat, XP, xatolar daftari va takrorlash saqlanadi. Generativ AI yo‘q: yozilgan, tekshirilgan dars mexanizmi ishlaydi. 35 ta qolgan mavzuning eski mashqlari saqlangan; interaktiv darslari tayyor deb ko‘rsatilmaydi. [Audit, arxitektura, qamrov va fayllar](docs/PANDA_TUTOR.md).

Aynan Quiz Master original MP3 lokal `public/audio` ichida. Logic (uch daraja), yakka mashq, Quick Drill, jonli quiz va jamoaviy doska uchun singleton player; 25% boshlang‘ich balandlik, loop, fade, pauza, saqlanadigan ON/OFF/volume, effekt vaqtida pastlash va chiqishda to‘xtash bor. Haqiqiy SAT formatidagi mashqlar boshida musiqa OFF. Fayl quiz-start/join yoki musiqa tugmasi bosilmaguncha yuklanmaydi. Browser autoplay bloklasa ▶ bilan boshlanadi. Mobil Safari volume uchun Web Audio gain ishlatiladi; audio saqlanadi va Node preview byte-range beradi. [Trek va litsenziya](public/audio/README.md).

`npm test` yangi dars va musiqa holatlarini ham tekshiradi. Browser/real-device vizual va audio tekshiruvi mahalliy port/Chromium cheklovi sabab bu muhitda bajarilmadi. Mahalliy ishga tushirish: `npm run dev`, so‘ng `http://localhost:5173/#tutor`.

### Panda AI Tutor and book assignments

The dedicated Tutor studio is at `#tutor`; its complete Linear Models lesson is at `#tutor/m13`.
The original `#learn/m13` link remains compatible. The teacher's new assignment picker uses printed book pages and inclusive exercise ranges, with original page previews and written student work.
See `docs/PANDA_TUTOR.md` and `docs/BOOK_ASSIGNMENTS.md` for coverage, architecture and verification.

## I HATE HIPPO

Yangi o‘yin bosh sahifa va menyuda: `#games/i-hate-hippo`. Story Survival va 2–4 kishilik haqiqiy xususiy hamkorlik xonalari, matematik terminallar, 65% g‘alaba sharti va qurollar mavjud. API server talab qilinadi. [O‘yin qo‘llanmasi, sozlash va tekshiruvlar](docs/I_HATE_HIPPO.md).

Kahoot savollari yangi va avval yaratilgan xonalarda har yangi savol uchun 20 soniya davom etadi. Boshlovchining “Skip time” tugmasi qolgan vaqtni yakunlab reytingni ochadi. Doskadagi savol-javoblar markazga joylashadi; uzun reyting pastdan tepaga asta ko‘rsatiladi. Auto rejimi reyting animatsiyasi tugashini kutadi.

### Til o‘rganish

Sozlamalardagi **O‘rganish yo‘nalishi** SAT, ingliz tili yoki arab tilini tanlaydi. Har bir til uchun 6 ta boshlang‘ich dars, 48 ta original savol, o‘zbekcha tushuntirish va Kahoot mashqi mavjud. Interfeys tili alohida qoladi. Yo‘nalishlar orasida almashganda XP, tarix va har yo‘nalishdagi tugallanmagan mashq saqlanadi. Savollar `src/language-content.json` faylida; generator `scripts/make-language-content.py`.

Sozlamalardan bepul, ixtiyoriy panda nishonini yoqish mumkin. 36 ta bepul nishondan biri tanlanadi: panda, rangli belgilar va Instagram/YouTube uslubidagi tasdiq bezaklari. Nishon username o‘ngida 30–40px o‘lchamda turadi. Tanlov serverda saqlanadi; nishonsiz ko‘rinishga qaytish mumkin. Manba va litsenziya ASSET_CREDITS.md da.

## Guruhlar, darajalar va kitob bilan ishlash

Guruh yaratishda yoki admin sifatida ishtirokchi qo‘shishda umumiy reytingdagi barcha odamlar qidiruv va sahifalash bilan ko‘rinadi. Guruhdan chiqish, egasining huquqini qolgan ishtirokchiga o‘tkazish va oxirgi a’zo chiqqan guruhni yopish qo‘llanadi. Xabarni bosib turish, o‘ng tugma yoki amallar tugmasi javob, nusxalash, tahrirlash, tanlash, o‘chirish, reaksiya, mahkamlash, boshqa guruhga yuborish va saqlashni ochadi. Saqlangan xabarlar yon paneldan ochiladi.

Yakka mashq darajasi natija ekranidan oldin serverga yoziladi. Qayta yuborish mukofotni takrorlamaydi. Vaqtinchalik tarmoq xatosi signed akkauntni yangi mehmon bilan almashtirmaydi. Daraja rasmlari foydalanuvchining Darajalar papkasidagi oltita asl fayldan olinadi.

Kitob betida “Kitobdan belgilash” to‘rtburchak tanlashni yoqadi; doskadagi dumaloq belgilash olib tashlangan. Panda kitobining 315 beti uchun matn koordinatalari lokal fayllardan olinadi, shu sabab joylashtirilgan sayt Mac OCR xizmatiga bog‘liq emas. Tanlangan matn o‘zbekchaga server orqali tarjima qilinadi: sozlangan Panda AI yoki tarjima xizmati ishlaydi. Tarjima uchun internet kerak.

`tests/requested-updates.mjs` API, ruxsatlar, saqlanish, kitob savollari va rasmlarni; `tests/requested-updates-ui.mjs` esa haqiqiy React oqimlarini tekshiradi. `scripts/build-book-exercises.py` tekshirilgan xarita va aynan shu PDF checksumidan misol rasmlarini qayta yaratadi.


## Destination B1 va Panda Shadowing Studio

Bosh sahifaning eng yuqorisidagi ikkita kartochkadan kiring. Destination B1’da unit tanlab avtomatik tinglashni boshlang: har so‘z tanlangan marta takrorlanadi va keyingi so‘z o‘zi ochiladi. Original kitob PDF va jamlangan lug‘at PDF alohida; English TTS va ko‘rmasdan yozish interaktiv lug‘atda ishlaydi. Shadowing Studio video yoki matn bilan, A–B loop, jim harflar va rangli talaffuz tahlili bilan ishlaydi. [Funksiyalar, yo‘llar, saqlash, xizmatlar va cheklovlar](docs/PANDA_ENGLISH_STUDIO.md).
