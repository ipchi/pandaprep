# PandaPrep — yangi Live STT versiyasi

Node.js 22 bilan `lingoloot` papkasida:

```sh
npm ci
npm run dev -- --port 5173
```

Ochish: http://localhost:5173

Build tayyor holda ham bor: `npm start` orqali http://localhost:5173 da ochiladi. Manba o‘zgartirilsa `npm run build` bilan yangilang. Ishlayotgan eski server shu portni band qilsa, uni odatdagi terminalidan to‘xtatib yangi papkadan ishga tushiring.

## Rangli video subtitrlarini ishlatish

1. Bosh sahifadan **Panda Shadowing Studio → Video Studio**ni oching.
2. YouTube/Vimeo havolasini kiriting va **Videoni ochish**ni bosing.
3. Brauzer oynasida aynan **PandaPrep tabini** tanlang va **Share tab audio**ni yoqing. Tab ovozi uchun kompyuterdagi Chrome/Edge’dan foydalaning.
4. **Whisper · kalitsiz, qurilmada** tanlangan bo‘lsin. Birinchi marta kutubxona va model internetdan yuklanadi; yuklanish holati ko‘rsatiladi. API kaliti so‘ralmaydi.
5. Videoni ijro eting. Tanilgan rangli subtitrlar kadr ustida, pleer uslubidagi shriftda chiqadi. Qurilma tezligiga qarab bir necha soniya kechikishi mumkin. Barcha tanilgan gaplar pastdagi transkriptga yig‘iladi.
6. Ikki subtitr ko‘rinsa YouTube’ning o‘z **CC** tugmasini o‘chiring. Panda subtitri alohida **Panda video subtitrlari** tugmasi bilan boshqariladi.

Ruxsatli MP4/WebM fayli yuklansa uning ovozidan avtomatik STT ishlaydi. Videoni almashtirish va STTni to‘xtatish audio ulanishini ham yopadi. Kutubxona/model yuklanishi uchun jsDelivr va Hugging Face ochiq bo‘lishi kerak. Birinchi ochishda internet bo‘lmasa aniq xato xabari chiqadi. Bu ZIP model fayllarini ichiga olmaydi.

## Nimalar yangilangan

- Bosh sahifa yuqorisida Destination B1 va Panda Shadowing Studio kartalari.
- 14 unit, 1 167 lug‘at birligi; kitob PDF va lug‘at PDF alohida.
- Unitni avtomatik tinglash/diktant: English so‘zlar tanlangan tezlik/takror va yozish pauzasi bilan ketma-ket o‘tadi.
- YouTube/Vimeo/MP4/WebM, A–B Smart Loop, 5/30 va boshqa takrorlar, pauza/davom/stop.
- Matn va video uchun talaffuz ranglari; jim harflar kulrang, Uzbek izoh va IPA, Show Silent Letters.
- Text Studio, tahrirlash, Ben Franklin mashqi, mikrofon yozuvi va kalitsiz STT orqali so‘zlarni solishtirish.
- Barcha gaplarni ko‘rish, istalgancha tanlash, barchasini tanlash va saqlash. Ikki gap cheklovi yo‘q.
- Mavjud shaxsiy akkaunt orqali dars/progress saqlanadi; server bo‘lmasa qurilma saqlashi aniq ko‘rsatiladi.

**Video Studio** — videoni ko‘rish, ovozidan STT, subtitr va loop. **Ben Franklin’s Exercise** — tanlangan gaplarning tovushlarini bosqichma-bosqich o‘rganish, shadowing, yozish va solishtirish.

## Videoni belgilangan marta qaytarish

A–B Smart Loop panelida **Takrorlar soni**ni tanlang. Butun video uchun **Butun videoni takrorlash**ni bosing. Faqat bir qism uchun A va B vaqtlarini belgilab **Loopni boshlash**ni bosing. Masalan, 5 tanlansa hisob 5/5 ga yetganda video to‘xtaydi; 30 tanlansa 30/30 gacha qaytaradi.

Pauza yoki takrorlar orasida **Davom ettirish** bilan davom etish mumkin. Ishlayotgan loopning soni yoki oralig‘i o‘zgartirilsa **O‘zgarishlarni qo‘llab boshlash**ni bosing. **Shu gapni takrorlash** va Ben Franklin tanlangan gaplari ham shu sonni ishlatadi.

## Arxiv va tekshiruv

Yangi ZIP localhost/web manbasi va yangi production buildni o‘z ichiga oladi. Oldingi katta Final ZIP o‘z joyida saqlanadi. Yangi web ZIPga node_modules, Git, maxfiy .env, foydalanuvchi ma’lumotlari, eski APK/IPA installerlar, native build nusxalari va katta Ollama modeli qo‘shilmagan. Mavjud SAT, o‘yinlar, teacher, account va AI kodlari saqlangan. Oldindan tuzilgan mobil installerlar shu web yangilanishlarini avtomatik qabul qilmaydi; yangi mobil build alohida talab etiladi.

59 test to‘plami va production build o‘tdi. Yangi STT boshqaruv testlari ham o‘tdi. Haqiqiy video/model ovoz aniqligi va barcha mobil brauzerlar bu muhitda tekshirilmagan: brauzer ulanishi mavjud emas edi. Aniq texnik ro‘yxat, marshrutlar va cheklovlar: `docs/PANDA_ENGLISH_STUDIO.md`.
