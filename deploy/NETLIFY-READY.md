# PandaPrep-Netlify-Ready.zip

Bu arxiv Netlify’da build qilish uchun loyiha kodini saqlaydi. ZIP’ni ochganda
`package.json`, `package-lock.json`, `netlify.toml`, `src`, `public`, `server`
va `netlify/functions` to‘g‘ridan-to‘g‘ri ildizda turadi.

Arxiv ichidagi fayllarni mavjud Netlify loyihangizga ulangan repository ildiziga
joylashtiring. Qo‘shimcha `lingoloot` papkasiga solmang.

- Base directory: bo‘sh (repository ildizi)
- Build command: `npm run build`
- Publish directory: `dist/client`
- Functions directory: `netlify/functions`
- Node: 22 (`.nvmrc` va `netlify.toml`)

`npm ci` va `npm run build` bilan mahalliy tekshirishingiz mumkin.
`dist/client` build paytida yaratiladi; arxiv hajmini kamaytirish uchun uning
takroriy nusxasi kiritilmagan. Barcha asl `public` resurslari, jumladan PDFlar,
rasmlar va audio fayllar kiritilgan.

Bu source ZIP’ni oddiy Netlify Drop’ga tashlash to‘liq ilovani ishga tushirmaydi.
Reyting va Study Groups uchun Netlify Functions API ham joylashtirilishi kerak.
Git orqali build qiling yoki mavjud saytga ulangan Netlify CLI’dan foydalaning:

```sh
npm ci
npx netlify-cli login
npx netlify-cli link
npx netlify-cli deploy --build --prod
```

Mavjud saytni tanlang; uning Blobs ma’lumotlar ombori va environment sozlamalarini
saqlang. Shaxsiy `.env`, lokal akkauntlar bazasi, `.git` va `node_modules`
arxivga kiritilmaydi. Kerakli server kalitlari mavjud Netlify environment
sozlamalarida qoladi; ular uchun `.env.example` faqat namuna beradi.

Study Groups fon tanlovi shu brauzerda, har bir profil va suhbat uchun alohida
saqlanadi. Xabarlar, mualliflar va a’zolik mavjud server orqali ishlaydi.

Rasmiy ma’lumot: [Netlify deploy usullari](https://docs.netlify.com/deploy/create-deploys/)
va [Functions](https://docs.netlify.com/build/functions/get-started/).
