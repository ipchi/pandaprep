# PandaPrep’ni Netlify’ga yuklash

## Tuzatilgan ZIP

`PandaPrep-Netlify-Deploy-Updated-root.zip` — to‘liq loyiha. `package.json`, `package-lock.json`, `.nvmrc`, `netlify.toml` va `netlify/functions/api.mjs` ZIP ildizida joylashgan. Arxivni ochib, ichidagi barcha fayllarni Netlify’ga ulangan Git repository ildiziga joylashtiring. Ichma-ich qo‘shimcha papka yaratilmang. Netlify Base directory bo‘sh, Build command `npm run build`, Publish directory `dist/client` bo‘lsin. Node 22 va npm 10.9.8 faylda belgilangan. Birinchi qayta deploy uchun **Clear cache and deploy site** ni tanlang.

Bu ZIP’ni Netlify Drop’ga tashlash API’ni o‘rnatmaydi. Panda Lab, reyting, sinflar, jonli xonalar va AI Speaking uchun Git orqali build yoki quyidagi Netlify CLI buyrug‘i kerak. Oldingi shu nomdagi ZIP faqat statik fayllar bo‘lgan va serverga bog‘liq ekranlar ishlamagan.

Dependency xatosi ham tuzatildi: eski `package-lock.json` ichidagi versiyasiz optional paketlar to‘liq lockfile bilan almashtirildi. `@netlify/blobs` asosiy dependency sifatida qo‘shildi. `node_modules`, shaxsiy `.env` va foydalanuvchilarning lokal ma’lumotlari ZIP’ga kiritilmaydi.

Bu to‘liq paket: 40 ta tayyor 3D hayvon skini, har misol uchun saqlanadigan doska, Kahoot xonalari, sinflar va natijalar. Netlify Functions API’ni ishlatadi, Netlify Blobs esa ma’lumotlarni yangi deploylar orasida saqlaydi. Skin band qilish va ball yangilash bir vaqtdagi so‘rovlarda ham tekshiriladi.

**Kod bilan Kahoot o‘ynash uchun to‘liq paketni Git orqali yoki Netlify CLI bilan joylashtiring.** Netlify Drop build buyrug‘ini bajarmaydi; source papkani yoki statik ZIP’ni Drop’ga tashlash jonli o‘yin serverini o‘rnatmaydi. Oldingi yo‘riqnomadagi Drop avtomatik build qiladi degan ko‘rsatma noto‘g‘ri edi. [Rasmiy yuklash yo‘riqnomasi](https://docs.netlify.com/deploy/create-deploys/) va [Functions joylashtirish](https://docs.netlify.com/build/functions/get-started/).

1. `PandaPrep-Netlify.zip` faylini oching.
2. Ichidagi **PandaPrep-Netlify** papkasining barcha fayllarini GitHub repository’ga joylashtiring. `package.json` va `netlify.toml` repository ildizida bo‘lsin.
3. Netlify’da **Add new project → Import an existing project** orqali shu repository’ni ulang.
4. Build buyrug‘i: `npm run build`; publish papkasi: `dist/client`; Functions papkasi: `netlify/functions`. Bular `netlify.toml` ichida tayyor.
5. Build tugagach, shu saytning `https://…netlify.app` havolasini barcha qurilmalarda oching.

Terminal orqali to‘liq deploy qilish ham mumkin, paket papkasida:

```sh
npm install
npx netlify-cli login
npx netlify-cli link
npx netlify-cli deploy --build --prod
```

`link` bosqichida aynan yangilanayotgan Netlify saytini tanlang. Mavjud sayt o‘rniga yangi sayt yaratilsa, avvalgi saytdagi xona kodlari boshqa saytda topilmaydi.

Joylashtirgach, Netlify’dagi **Functions** ro‘yxatida `api` borligini tekshiring. Saytda yangi xona yarating va **O‘yin havolasini nusxalash** tugmasidan olingan havolani boshqa telefon yoki brauzer profilida oching. Ism va skinni tanlab **Ulanish** bosing; boshlovchida ishtirokchi ko‘rinishi kerak. Xona kodi 24 soat amal qiladi, shu sababli eski kod o‘rniga yangi xona yarating.

`PandaPrep-Static.zip` — darhol ochiladigan tayyor HTML/CSS/JS nusxa. Uni ochib, papkasini Drop’ga tashlash mumkin. **Faqat statik nusxada** yakka mashq va jamoaviy doska qurilmaning o‘zida ishlaydi; telefonlardan kod orqali umumiy Kahoot va sinflar uchun yuqoridagi to‘liq paket kerak.

Doska yozuvlari shu brauzerda, har misol va har profil uchun alohida saqlanadi. 3D PNG rasmlar rasmiy Microsoft GitHub manzilidan internet orqali yuklanadi; yuklanmasa shu hayvonning emojisi ko‘rinadi.

## Premium yangilanishi

`PandaPrep-Premium-Netlify.zip` — shu mavjud saytning yangilangan to‘liq paketi. Uni **aynan `aliuzb.netlify.app` loyihasiga** Git yoki Netlify CLI orqali joylashtiring; yangi sayt ochmang va mavjud `pandaprep-state` Blobs omborini saqlang. Premium/Stars uchun API shart: statik Drop bu funksiyalarni ishga tushirmaydi.

Premium murojaati: https://t.me/muhammmadali_001. So‘rov avval kutish holatida qoladi; Stars yoki Premium faqat admin tashqi to‘lovni tekshirib, noyob kvitansiya raqami bilan tasdiqlaganda beriladi. Onlayn to‘lov va avtomatik bank yechimi sozlanmagan.

34-o‘rindagi bo‘ri profiliga ruxsat saytning mavjud reytingidan **bir marta** ID orqali bog‘lanadi; mos yozuv bo‘lmasa taxmin qilinmaydi. Ruxsat berilgan akkaunt `#premium-admin` orqali o‘ziga yoki boshqa foydalanuvchiga sabab va audit bilan Stars/Premium bera oladi. Qo‘shimcha adminlar `.env.example`dagi `PANDAPREP_PREMIUM_ADMIN_IDS` orqali ommaviy profil ID bilan belgilanadi. `PANDAPREP_INITIAL_ADMIN_NOMINATION=off` ushbu boshlang‘ich bog‘lashni o‘chiradi.

Parol va tiklash kodi Sozlamalar → Akkaunt va xavfsizlikda ishlaydi. Email yuborish provayderi sozlanmagan; bir martalik xavfsiz tiklash kodini foydalanuvchi saqlab oladi. Olti Rive animatsiya fayli pending va ularning sotuvlari yopiq; ruxsatli faylni ulash yo‘riqnomasi `public/premium/rive/README.md`da. To‘liq audit: `docs/pandaprep-premium-implementation-report.md`.

## Mehmon profili

Kirish sahifasi va Google OAuth sozlamasi kerak emas: sayt ochilganda mehmon profili avtomatik yaratiladi. API/server mavjud bo‘lsa profil serverda saqlanadi; API ishlamasa yakka mashqlar shu brauzerda IndexedDB orqali saqlanadi. Umumiy reyting barcha serverdagi profillarni, jumladan mehmonlarning haqiqiy XP natijalarini ko‘rsatadi. Avval saqlangan profillar ham avtomatik qo‘shiladi. Umumiy reyting, do‘stlar bilan xona va sinflar uchun Netlify Functions hamda Blobs’ni yoqing. Faqat statik nusxa umumiy reytingga ulana olmaydi. Mehmon profili qurilmalar orasida sinxronlanmaydi.

Stars do‘koni va Panda Premium ushbu yangilanishda vaqtincha yashirilgan. Ularning menyu va reklama havolalari ko‘rinmaydi; to‘g‘ridan-to‘g‘ri sahifa havolalari bosh sahifaga qaytadi. Qayta ochish sozlamasi: `src/feature-flags.ts`.

## Panda AI Speaking Teacher

`PandaPrep-Localhost-5173-Netlify.zip` ichida yangi AI Speaking Teacher ham bor. Panda Lab → English yoki Arabic → Speaking Club → Talk to Panda orqali ochiladi. Mavjud jonli o‘quvchilar suhbati saqlangan.

Netlify → Project configuration → Environment variables bo‘limida **Functions** uchun `GEMINI_API_KEY` ni qo‘shing va qayta deploy qiling. `VITE_` prefiksi ishlatilmasin. Faqat statik Netlify Drop AI serverini ishga tushirmaydi; Git yoki Netlify CLI bilan to‘liq paketni deploy qiling. OpenAI fallback kerak bo‘lsa `OPENAI_API_KEY` ishlatiladi.

Mahalliy ishga tushirish: `npm install`, `.env` ichida `GEMINI_API_KEY` ni belgilash, so‘ng `npm run dev`. Mikrofon uchun `http://localhost:5173` yoki HTTPS ishlating.

Ovoz arxitekturasi: Gemini transkripsiya → AI ustoz va kontekstli moderatsiya → Gemini ovozi. Javoblar nutq bo‘laklari bo‘yicha olinadi; bu streaming WebRTC emas. Video asl manbadan sifatini o‘zgartirmasdan MP4’ga ko‘chirilgan, AI jim yoki tinglayotganda pauza qiladi. Server har bir sessiyaga 10 daqiqalik qat’iy muddat qo‘yadi.

Batafsil sozlamalar, test natijalari va tekshirilmagan jihatlar: `docs/AI-SPEAKING.md` va `docs/AI-SPEAKING-AUDIT.md`.
