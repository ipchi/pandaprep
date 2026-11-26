"""Original grammar lessons and checked exercises. Earlier beginner IDs stay in the legacy bank."""
import json
from pathlib import Path
TOPICS=[]
QUESTIONS=[]

def lesson(lang,slug,title,summary,group,rule,pattern,points,examples,mistake,rows):
    topic=f'{lang}-g-{slug}'
    assert len(rows)==8,(topic,len(rows))
    TOPICS.append(dict(id=topic,curriculum=lang,section='rw',title=title,subtitle=summary,chapter=sum(t['curriculum']==lang for t in TOPICS)+1,page=None,legacy=False,group=group,level='B1–B2' if lang=='en' else 'Nahv va sarf',rule=rule,pattern=pattern,points=points,examples=[dict(target=a,meaning=b,reason=c) for a,b,c in examples],mistake=dict(wrong=mistake[0],correct=mistake[1],reason=mistake[2]),tip=rule))
    for i,row in enumerate(rows):
        text,correct,wrong,why=row
        options=[correct,*wrong]
        assert len(options)==len(set(options))==4,(topic,i,options)
        shift=(i+len(TOPICS))%4
        options=options[shift:]+options[:shift]
        QUESTIONS.append(dict(id=f'{topic}-{i+1:02}',topic=topic,curriculum=lang,section='rw',prompt='Bo‘sh joyga grammatik jihatdan mos shaklni tanlang.' if '___' in text else 'Gap yoki grammatik tahlil uchun to‘g‘ri javobni tanlang.',passage=text,options=options,correct=options.index(correct),explanation=why,difficulty='medium' if i<5 else 'hard'))

def en(slug,title,summary,group,rule,pattern,points,examples,mistake,rows):lesson('en',slug,title,summary,group,rule,pattern,points,examples,mistake,rows)
def ar(slug,title,summary,group,rule,pattern,points,examples,mistake,rows):lesson('ar',slug,title,summary,group,rule,pattern,points,examples,mistake,rows)

en('perfect-past','Present Perfect va Past Simple','Tugagan vaqt bilan hozirga bog‘liq natijani ajratish.','verbs',
'Tugagan vaqt aniq bo‘lsa Past Simple ishlatiladi. Vaqt tugamagan, tajriba yoki hozirgi natija muhim bo‘lsa Present Perfect tanlanadi. Avval vaqt ko‘rsatkichini toping, keyin yordamchi fe’l va asosiy fe’l shaklini tekshiring.',
'have / has + V3  ↔  V2 / did + V1',
['Yesterday, last week, in 2020 — tugagan vaqt.','Since — boshlanish nuqtasi; for — davomiylik.','He/she/it bilan has, boshqa shaxslarda have.','Did dan keyin asosiy fe’lning birinchi shakli keladi.'],
[('I lost my key yesterday.','Kecha kalitimni yo‘qotdim.','Yesterday tugagan vaqtni ko‘rsatadi: Past Simple.'),('I have lost my key, so I cannot get in.','Kalitim yo‘qolgan, shuning uchun kira olmayapman.','Natija hozir ham muhim.'),('She has worked here since 2021.','U 2021-yildan beri shu yerda ishlaydi.','Ish hozirgacha davom etmoqda.')],
('I have seen him yesterday.','I saw him yesterday.','Yesterday bilan tugagan voqea aytilmoqda; Past Simple kerak.'),[
('We ___ this museum in 2022.','visited',['have visited','has visited','visiting'],'In 2022 — tugagan vaqt. Visit fe’lining Past Simple shakli visited.'),
('She ___ already ___ her homework.','has / finished',['have / finished','has / finish','did / finished'],'She bilan has, already bilan hozirgi natija: has finished.'),
('I ___ him since Monday.','have not seen',['did not saw','has not seen','not have seen'],'Since Monday hozirgacha bo‘lgan davrni beradi: have not + seen.'),
('___ you ever ___ sushi?','Have / tried',['Did / tried','Has / try','Have / try'],'Hayotiy tajriba: Have you ever + V3?'),
('They ___ home an hour ago.','arrived',['have arrived','has arrived','arrive'],'An hour ago — o‘tgan tugagan vaqt, shuning uchun arrived.'),
('She has lived here ___ five years.','for',['since','ago','during'],'Five years — davomiylik. For + vaqt miqdori ishlatiladi.'),
('He did not ___ the email yesterday.','send',['sent','sending','sends'],'Did not zamonni bildiradi; undan keyin send ning birinchi shakli qoladi.'),
('I ___ three reports so far today.','have written',['wrote yesterday','has written','have wrote'],'So far today — hali tugamagan davrdagi natija. Write ning V3 shakli written.')])

en('perfect-continuous','Present Perfect Continuous','Natija, davomiy jarayon va holat fe’llari.','verbs',
'Present Perfect Continuous o‘tmishda boshlanib hozirgacha davom etgan yoki hozir iz qoldirgan jarayonni ta’kidlaydi. Present Perfect Simple ko‘pincha natija yoki nechta ish bajarilganini aytadi. Know, believe kabi holat fe’llari odatda continuous shaklida kelmaydi.',
'have / has been + V-ing',
['How long savoli ko‘pincha davomiy jarayonni so‘raydi.','How many / three books kabi miqdorda simple shakl qulay.','Holat fe’llarini harakat fe’llaridan ajrating.','Have/has dan keyin been va -ing ikkalasi ham kerak.'],
[('She has been studying for two hours.','U ikki soatdan beri o‘qiyapti.','Jarayon va vaqt davomiyligi muhim.'),('She has written three pages.','U uch sahifa yozdi.','Bajarilgan ish miqdori muhim.'),('I have known him for years.','Uni yillardan beri bilaman.','Know holat fe’li bo‘lgani uchun simple.')],
('I have been knowing her for years.','I have known her for years.','Know odatda continuous shaklida ishlatilmaydi.'),[
('She ___ for the exam all morning.','has been revising',['have been revising','has been revise','has revising'],'She + has been + revising jarayonning davomiyligini ko‘rsatadi.'),
('We ___ here since nine, and we are still waiting.','have been waiting',['has been waiting','have waiting','are waited'],'Since nine va still waiting davom etayotgan jarayonni ko‘rsatadi.'),
('I ___ this author for many years.','have known',['have been knowing','has known','have know'],'Know — holat fe’li; have known tanlanadi.'),
('How many emails ___ you ___ today?','have / sent',['have / been sending','has / sent','did / sent'],'How many bajarilgan ish miqdorini so‘raydi: have sent.'),
('His clothes are wet because he ___ in the rain.','has been walking',['has walking','have been walking','has been walk'],'Hozir ko‘rinib turgan natijaga sabab bo‘lgan jarayon: has been walking.'),
('How long ___ they ___ English?','have / been learning',['has / been learning','have / learning','are / been learning'],'They bilan have; davomiylik uchun been learning.'),
('She ___ six chapters so far.','has read',['has been read','have read','has been reading six'],'Six chapters — tugallangan miqdor, has read kerak.'),
('I am tired. I ___ the house for three hours.','have been cleaning',['has been cleaning','have been clean','have cleaning'],'I + have been + cleaning: uzoq davom etgan jarayon charchoqni tushuntiryapti.')])

en('past-perfect','Past Perfect va hikoya zamonlari','O‘tmishdagi ikki hodisaning tartibi.','verbs',
'Past Perfect bir o‘tgan hodisadan oldin tugagan ishni bildiradi. Oldingi ishga had + V3, keyingi tayanch hodisaga Past Simple beriladi. Hikoyada voqealarning qaysi biri oldin bo‘lganini vaqt chizig‘ida aniqlang.',
'oldingi ish: had + V3  →  keyingi ish: V2',
['By the time va already oldingi natijani aniqlashga yordam beradi.','Had barcha shaxslarda bir xil.','Had not + V3 inkor shakli.','Past Continuous o‘sha paytda davom etayotgan fon ishini bildiradi.'],
[('When I arrived, the train had left.','Yetib kelganimda poyezd ketib bo‘lgan edi.','Poyezdning ketishi oldin sodir bo‘lgan.'),('She was cooking when I called.','Qo‘ng‘iroq qilganimda u ovqat pishirayotgan edi.','Was cooking fon jarayonidir.'),('He had not studied before the test.','U testdan oldin tayyorlanmagan edi.','Oldingi ishning inkori.')],
('By the time I arrived, they have left.','By the time I arrived, they had left.','Tayanch vaqt o‘tmishda: oldingi hodisaga had kerak.'),[
('By the time we reached the cinema, the film ___.','had started',['has started','had start','starting'],'Kino boshlanishi biz yetib borishimizdan oldin: had started.'),
('She was upset because she ___ her phone.','had lost',['has lost','had lose','losing'],'Telefon yo‘qolishi xafa bo‘lishidan oldin bo‘lgan: had lost.'),
('I ___ dinner when the lights went out.','was cooking',['had cooking','am cooking','have cooked'],'Chiroq o‘chganda ovqat tayyorlash davom etayotgan edi: was cooking.'),
('They ___ the task before the teacher checked it.','had finished',['have finished','had finish','finishing'],'Before oldingi tugallangan ishni ajratadi: had finished.'),
('He ___ the book, so the ending was a surprise.','had not read',['has not read','had not reading','did not readed'],'Oldindan o‘qimagan: had not + read (V3).'),
('After she ___ the letter, she posted it.','had written',['has written','had wrote','was write'],'Xatni yozish jo‘natishdan oldin: had written.'),
('We ___ along the road when we saw an accident.','were driving',['had driving','are driving','have drive'],'Ko‘rish paytidagi davomiy fon hodisasi: were driving.'),
('___ you ___ the instructions before you began?','Had / read',['Have / read','Had / reading','Did / readed'],'Before you began — o‘tmishdagi boshlashdan oldingi o‘qishni so‘raydi: Had you read?')])

en('future','Kelajak shakllari','Will, going to va kelishilgan rejalar.','verbs',
'Kelajakni aytishda faqat will ishlatilmaydi. Hozir qabul qilingan qarorga will, oldindan tuzilgan niyat yoki ko‘rinib turgan dalilga going to, aniq kelishuvga Present Continuous qo‘llanadi. Vaqt va if gaplarida kelajak ma’nosi bo‘lsa ham ko‘pincha Present Simple keladi.',
'will + V1  /  be going to + V1  /  am-is-are + V-ing',
['Qaror qachon qabul qilinganini aniqlang.','Ko‘rinib turgan dalilni oddiy taxmindan ajrating.','Arranged meeting: am meeting kabi shakl.','As soon as / when dan keyin kelajak uchun odatda will qo‘ymang.'],
[('The phone is ringing. I will answer it.','Telefon jiringlayapti. Men javob beraman.','Qaror shu payt qabul qilindi.'),('Look at those clouds. It is going to rain.','Bulutlarga qarang. Yomg‘ir yog‘moqchi.','Hozirgi dalil mavjud.'),('I am meeting the doctor at three.','Soat uchda shifokor bilan uchrashaman.','Oldindan kelishilgan uchrashuv.')],
('I will call you when I will arrive.','I will call you when I arrive.','Kelajak vaqt ergash gapida when dan keyin Present Simple ishlatiladi.'),[
('The phone is ringing. I ___ it.','will answer',['am answer','will answering','answered yesterday'],'Shu paytdagi qaror: will answer.'),
('Look at the black clouds. It ___.','is going to rain',['going rain','is going rain','was rain'],'Dalilga asoslangan yaqin kelajak: is going to rain.'),
('I will message you as soon as I ___.','arrive',['will arrive','arrived','am arrived'],'As soon as dan keyingi kelajak vaqt gapida arrive ishlatiladi.'),
('This time tomorrow, we ___ over the sea.','will be flying',['will flying','will be fly','are fly'],'Kelajakning aniq paytidagi davomiy jarayon: will be flying.'),
('By Friday, I ___ the report.','will have finished',['will have finish','will finishing','will been finished'],'By Friday kelajakdagi muddatgacha tugallanish: will have finished.'),
('We ___ dinner with Sara tonight; the table is booked.','are having',['will having','are have','have had yesterday'],'Band qilingan stol — kelishilgan reja: are having.'),
('Do not worry. I ___ you with your bags.','will help',['will helping','am help','helped yesterday'],'Taklif/yordam va’dasi: will help.'),
('If she ___ early, we will start at nine.','arrives',['will arrive','arrived','arriving'],'Birinchi conditionalning if qismida Present Simple keladi.')])

en('obligation','Majburiyat va ruxsat','Must, have to, mustn’t va needn’t farqi.','verbs',
'Mustn’t taqiqni, don’t have to va needn’t esa majburiyat yo‘qligini bildiradi. Mustning odatdagi o‘tgan zamon majburiyati had to orqali beriladi. Modal fe’ldan keyin asosiy fe’l to siz birinchi shaklda keladi.',
'must / should / can + V1; had to + V1',
['Taqiq va ixtiyoriylikni aralashtirmang.','Had to — o‘tmishdagi majburiyat.','Should — maslahat, must darajasidagi buyruq emas.','Needn’t have + V3: qilingan, lekin shart bo‘lmagan ish.'],
[('You must not enter.','Kirish taqiqlanadi.','Must not — taqiq.'),('You do not have to come.','Kelishingiz shart emas.','Kelish mumkin, lekin majburiy emas.'),('We had to wait yesterday.','Kecha kutishga majbur bo‘ldik.','O‘tmishdagi majburiyat: had to.')],
('You mustn’t pay; it is free.','You don’t have to pay; it is free.','Bepulligi to‘lash taqiqlanganini emas, majburiyat yo‘qligini bildiradi.'),[
('It is free. You ___ pay.','do not have to',['must','have to','must to'],'Bepul bo‘lgani uchun to‘lash shart emas: do not have to.'),
('You ___ smoke here. It is forbidden.','must not',['do not have to','need not','should to'],'Forbidden taqiqni bildiradi: must not.'),
('Yesterday we ___ show our passports.','had to',['must to','have to yesterday','musted'],'O‘tgan majburiyatning shakli had to.'),
('You look exhausted. You ___ rest.','should',['should to','ought','must to'],'Maslahat: should + rest, to qo‘yilmaydi.'),
('She can ___ very well.','swim',['swims','to swim','swimming'],'Can dan keyin asosiy shakl swim keladi.'),
('You ___ brought food; we had already cooked enough.','need not have',['need not to','did not have','must not to'],'Olib kelgan, lekin bunga ehtiyoj bo‘lmagan: need not have brought.'),
('Students ___ wear a uniform here; it is optional.','do not have to',['must','have to','must to'],'Optional — ixtiyoriy: do not have to.'),
('He ___ to drive when he was seventeen.','was allowed',['could','can','must'],'Keyin to drive kelgani uchun was allowed to birikmasi kerak.')])

en('deduction','Taxmin modallari','Must, might va can’t bilan dalilga asoslangan xulosa.','verbs',
'Ishonchli ijobiy xulosaga must, ehtimolga might/may/could, mumkin bo‘lmagan xulosaga can’t ishlatiladi. O‘tgan hodisani taxmin qilishda modal + have + V3 tuzilmasi kerak. Bu yerdagi must majburiyat emas, mantiqiy xulosadir.',
'must / might / can’t + V1; modal + have + V3',
['Dalilning kuchini baholang.','Must be — hozirgi kuchli ijobiy taxmin.','Can’t have + V3 — o‘tmish uchun kuchli inkor taxmin.','Might have + V3 — o‘tmishdagi ehtimol.'],
[('The lights are on. They must be home.','Chiroqlar yoniq. Ular uyda bo‘lsa kerak.','Dalil kuchli ijobiy xulosaga olib kelyapti.'),('He might have missed the bus.','U avtobusga ulgurmagan bo‘lishi mumkin.','O‘tmishdagi ehtimol.'),('She cannot have written it; she was away.','Buni u yozgan bo‘lishi mumkin emas; u boshqa joyda edi.','O‘tmish uchun inkor xulosa.')],
('He must has forgotten.','He must have forgotten.','Modaldan keyin have o‘zgarmaydi; undan keyin V3 keladi.'),[
('She has run ten kilometres. She ___ be tired.','must',['must to','has to been','must have to'],'Kuchli dalil asosidagi hozirgi xulosa: must be.'),
('It is possible that he is asleep. He ___ be asleep.','might',['might to','must not to','can to'],'Possible — ehtimol: might be.'),
('He was abroad all week. He ___ have attended yesterday.','cannot',['must','can to','cannot to'],'Abroad all week dalili ishtirokni inkor qiladi: cannot have attended.'),
('The road is wet. It must ___ during the night.','have rained',['has rained','rained','raining'],'O‘tgan hodisaga taxmin: must have + rained.'),
('She ___ forgotten the appointment; I am not sure.','might have',['must has','might has','might to have'],'I am not sure — kuchsiz taxmin: might have forgotten.'),
('That ___ be Ali. Ali is in another country.','cannot',['must','has to','should to'],'Ma’lum dalil xulosani inkor qiladi: cannot be.'),
('He got every answer right. He must ___ hard.','have studied',['has studied','have study','studying'],'O‘tgan tayyorgarlikka xulosa: have studied.'),
('She did not answer. She may ___ in a meeting now.','be',['have','been','being'],'Now hozirgi holatni ko‘rsatadi: may be.')])

en('passive','Passive Voice','Ish bajaruvchidan ko‘ra ish ta’siridagi obyektni ta’kidlash.','verbs',
'Passive gapda active gapning obyekti ega o‘rniga chiqadi. Be yordamchi fe’li zamonga mos o‘zgaradi, asosiy fe’l esa V3 bo‘lib qoladi. Ish bajaruvchi zarur bo‘lsa by bilan beriladi; noma’lum yoki ahamiyatsiz bo‘lsa tushiriladi.',
'object → subject + be (zamon) + V3',
['Zamonni asosiy fe’ldan emas, be shaklidan aniqlang.','Present: is/are + V3; past: was/were + V3.','Perfect passive: has/have been + V3.','Modal passive: can/must + be + V3.'],
[('The room is cleaned daily.','Xona har kuni tozalanadi.','Present Simple passive: is cleaned.'),('The bridge was built in 1990.','Ko‘prik 1990-yilda qurilgan.','Past Simple passive: was built.'),('The work has been completed.','Ish yakunlangan.','Present Perfect passive: has been completed.')],
('The bridge was build in 1990.','The bridge was built in 1990.','Passive asosiy fe’lning V3 shaklini talab qiladi: built.'),[
('These cars ___ in Japan.','are made',['is made','are make','made are'],'Cars ko‘plik: are + V3 made.'),
('The letter ___ yesterday.','was sent',['is send','was send','has send'],'Yesterday — Past Simple passive: was sent.'),
('The windows are ___ right now.','being cleaned',['been cleaned','being clean','clean'],'Hozirgi davomiy passive: are being cleaned.'),
('The report has ___ by the manager.','been approved',['being approved','be approved','been approve'],'Has dan keyin perfect passive: been approved.'),
('This problem can ___ easily.','be solved',['been solved','be solve','being solved'],'Modal passive: can be solved.'),
('A new library ___ next year.','will be built',['will built','will been built','will be build'],'Kelajak passive: will be + built.'),
('The tickets had ___ before we arrived.','been sold',['being sold','be sold','been sell'],'Past Perfect passive: had been sold.'),
('Active: People speak English here. Passive: English ___ here.','is spoken',['are spoken','is speak','speaks'],'English birlik tushuncha; Present Simple passive is spoken.')])

en('reported','Reported Speech','Gapni ko‘chirma nutqdan o‘zlashtirma nutqqa aylantirish.','syntax',
'O‘tgan zamondagi reporting verb bilan xabarni qayta aytganda zamon ko‘pincha orqaga siljiydi: present → past, past → past perfect, will → would. Olmosh va vaqt so‘zlarini ham nutq vaziyatiga moslashtiring. Bilvosita savolda oddiy gap tartibi keladi.',
'said / told + clause; asked + if / question word + subject + verb',
['Told dan keyin kimga aytilgani kerak: told me.','Said dan keyin me ni bevosita qo‘ymang; said to me mumkin.','Bilvosita savolda do/does/did inversiyasi ishlatilmaydi.','Buyruq: told / asked + object + to V1.'],
[('“I am tired,” she said. → She said she was tired.','U charchaganini aytdi.','Am → was va I → she o‘zgardi.'),('“Where do you live?” → He asked where I lived.','U qayerda yashashimni so‘radi.','Inversiya olib tashlandi.'),('“Be careful.” → She told me to be careful.','U menga ehtiyot bo‘lishni aytdi.','Buyruq to + fe’l bilan berildi.')],
('He asked where did I live.','He asked where I lived.','Reported questionda ega fe’ldan oldin keladi.'),[
('“I will help,” he said. → He said he ___ help.','would',['will to','would to','has would'],'O‘tgan reporting verbdan keyin will → would.'),
('“I am busy,” she said. → She said she ___ busy.','was',['is to','has','were to'],'Am orqaga siljib was bo‘ladi; I → she.'),
('He ___ me that he was ready.','told',['said','spoke','asked to'],'Me to‘g‘ridan-to‘g‘ri obyekt bo‘lgani uchun told me.'),
('She asked where ___.','I worked',['did I work','do I work','worked I'],'Bilvosita savolda oddiy gap tartibi: I worked.'),
('“Do you like tea?” → He asked ___ I liked tea.','if',['that','what','to'],'Yes/no savoli if yoki whether bilan beriladi.'),
('“Do not touch it.” → She told me ___ it.','not to touch',['to not touched','not touch to','do not touch'],'Inkor buyruq: told + me + not to touch.'),
('“I have finished,” he said. → He said he ___ finished.','had',['has','have','was'],'Present Perfect → Past Perfect: had finished.'),
('“I can swim,” she said. → She said she ___ swim.','could',['can to','could to','was can'],'Can ning backshift shakli could; undan keyin swim.')])

en('relative','Relative Clauses','Who, which, whose va defining/non-defining gaplar.','syntax',
'Relative clause ot haqida qo‘shimcha ma’lumot beradi. Who odamga, which narsa yoki hayvonga, whose egalikka bog‘lanadi. Ajratuvchi muhim ma’lumotda vergul qo‘yilmaydi; qo‘shimcha izoh vergul bilan ajratiladi. Verguldan keyingi non-defining gapda that ishlatilmaydi.',
'noun + who / which / whose + clause',
['Whose dan keyin ot keladi: whose car.','Non-defining gapda who yoki which; that emas.','Relative pronoun ega bo‘lsa uni olib tashlab bo‘lmaydi.','Obyekt vazifasidagi olmosh defining gapda tushishi mumkin.'],
[('The woman who called is my teacher.','Qo‘ng‘iroq qilgan ayol mening ustozim.','Who ayolni aniqlab kelmoqda.'),('My car, which is old, still works.','Eski mashinam hali ham ishlaydi.','Vergullar qo‘shimcha ma’lumotni ajratgan.'),('The boy whose bag was lost is here.','Sumkasi yo‘qolgan bola shu yerda.','Whose egalikni ifodalagan.')],
('My brother, that lives in London, is a doctor.','My brother, who lives in London, is a doctor.','Vergul bilan ajratilgan odam haqidagi izohda who ishlatiladi.'),[
('The student ___ won the prize is from our class.','who',['which','whose','where'],'Odamga tegishli va ega vazifasidagi relative pronoun — who.'),
('The book ___ I borrowed is excellent.','which',['who','whose','where'],'Book narsa bo‘lgani uchun which mos.'),
('The girl ___ father is a pilot speaks Arabic.','whose',['who','which','where'],'Father dan oldin egalikni whose bildiradi.'),
('My uncle, ___ lives in Cairo, is visiting us.','who',['that','whose','where'],'Vergulli non-defining gapda odam uchun who.'),
('The hotel ___ we stayed was quiet.','where',['which','who','whose'],'We stayed in the hotel joy munosabati: where.'),
('This is the reason ___ I left.','why',['who','whose','when'],'Reason so‘ziga sababni tushuntiruvchi why bog‘lanadi.'),
('The bike, ___ cost a lot, was stolen.','which',['that','whose','where'],'Non-defining gapda narsa uchun which, that emas.'),
('The man ___ is standing there is my tutor.','who',['whose','where','whom'],'Relative olmosh standing harakatining egasi: who.')])

en('conditionals','First va Second Conditional','Real kelajak va faraziy hozirgi vaziyatlar.','syntax',
'First Conditional kelajakda sodir bo‘lishi mumkin bo‘lgan shartni bildiradi: if + Present Simple, will + V1. Second Conditional hozirgi yoki kelajakdagi faraziy, kam ehtimolli vaziyatni beradi: if + Past Simple, would + V1. Past shakl bu yerda o‘tmish emas, faraz ma’nosidir.',
'if + present → will; if + past → would',
['Oddiy first conditional if qismiga will qo‘ymang.','Would dan keyin to siz V1 keladi.','Faraziy If I were you — maslahat berish qolipi.','Gap qismlari o‘rni o‘zgarsa ma’no saqlanadi.'],
[('If it rains, we will stay home.','Yomg‘ir yog‘sa, uyda qolamiz.','Real kelajak sharti.'),('If I had more time, I would travel.','Vaqtim ko‘proq bo‘lsa, sayohat qilardim.','Hozirgi faraz.'),('If I were you, I would apologise.','O‘rningizda bo‘lsam, uzr so‘rardim.','Faraziy maslahat.')],
('If she will come, I will tell her.','If she comes, I will tell her.','First conditional if qismida Present Simple kerak.'),[
('If he studies, he ___ the exam.','will pass',['would passed','will passes','passed'],'Real kelajak natijasi: will pass.'),
('If I ___ rich, I would buy a house.','were',['will be','am being','would be'],'Would buy bilan faraziy shart: were.'),
('If she ___ early, we will leave together.','arrives',['will arrive','would arrive','arriving'],'First conditional if qismi Present Simple.'),
('I would help if I ___ enough time.','had',['have tomorrow','will have','would have'],'Second conditional shartida Past Simple had.'),
('If I were you, I ___ that offer.','would accept',['will accepts','would accepted','accepting'],'Faraziy maslahatning natijasi would + accept.'),
('Unless you hurry, you ___ the bus.','will miss',['would missed','will misses','had missed'],'Unless if not ma’nosida: real kelajak natijasi will miss.'),
('If we lived closer, we ___ more often.','would meet',['will met','would met','have meet'],'Faraziy hozirgi vaziyat natijasi: would meet.'),
('If the weather ___ nice tomorrow, we will go out.','is',['will be','would be','was being'],'Tomorrow bo‘lsa ham if qismida Present Simple is.')])

en('third-conditional','Third va Mixed Conditional','O‘tgan afsus va uning bugungi natijasi.','syntax',
'Third Conditional o‘tmishda amalga oshmagan shart va o‘tmishdagi faraziy natijani bildiradi. Mixed Conditionalda o‘tgan shartning hozirgi natijasi ko‘rsatilishi mumkin. Shart va natijaning vaqtlarini alohida aniqlang.',
'if + had V3 → would have V3; if + had V3 → would V1 (now)',
['Third conditionalning ikkala qismi ham o‘tmishga tegishli.','Mixed conditionalda now natijani hozirga bog‘laydi.','Had + V3 bilan would have + V3 ni farqlang.','If qismiga odatiy holatda would have qo‘yilmaydi.'],
[('If I had studied, I would have passed.','Tayyorlanganimda, o‘tgan bo‘lardim.','O‘tgan shart va o‘tgan natija.'),('If I had slept, I would not be tired now.','Uxlaganimda, hozir charchamagan bo‘lardim.','O‘tgan shart, hozirgi natija.'),('If she had left earlier, she could have caught it.','Ertaroq chiqqanida, unga ulgura olgan bo‘lardi.','Could have o‘tgan imkoniyatni bildiradi.')],
('If I would have known, I would have helped.','If I had known, I would have helped.','If qismida had known ishlatiladi.'),[
('If he had left earlier, he ___ the train.','would have caught',['would catch yesterday','will have caught','would have catch'],'O‘tgan faraziy natija: would have + caught.'),
('If I ___ about the meeting, I would have come.','had known',['would have known','have known','had knew'],'Third conditional sharti: had known.'),
('If she had studied medicine, she ___ a doctor now.','would be',['would have been yesterday','will be','had been'],'Now hozirgi natija: mixed conditional would be.'),
('We would not have got lost if we ___ a map.','had taken',['would take','have took','had take'],'O‘tgan shart: had taken.'),
('If you had called, I ___ you.','would have helped',['would have help','will helped','had help'],'O‘tgan natija would have helped shaklida keladi.'),
('If I had saved more, I ___ enough money now.','would have',['would had','had had now','will have yesterday'],'Now hozirgi egalik holatini bildiradi: would have enough money.'),
('If they ___ the warning, the accident would not have happened.','had noticed',['would noticed','have notice','had notice'],'Avvalgi amalga oshmagan shart: had noticed.'),
('She would have arrived on time if she ___ the bus.','had not missed',['would not miss','has not missed','had not miss'],'O‘tgan inkor shart: had not + missed.')])

en('gerund','Gerund va Infinitive','Qaysi fe’ldan keyin -ing, qaysisidan keyin to keladi?','verbs',
'Ba’zi fe’llardan keyin gerund, boshqalaridan keyin to-infinitive keladi. Enjoy, avoid, suggest kabi fe’llar -ing bilan; decide, hope, promise kabi fe’llar to + V1 bilan ishlatiladi. Predlogdan keyin fe’l kerak bo‘lsa odatda -ing shakli olinadi.',
'enjoy / avoid + V-ing; decide / hope + to V1',
['Predlogdagi to bilan infinitivedagi to ni ajrating.','Look forward to + V-ing: bu yerda to predlog.','Make + object + V1; want + object + to V1.','Stop doing — ishni to‘xtatish; stop to do — boshqa ish qilish uchun to‘xtash.'],
[('She enjoys reading.','U o‘qishni yoqtiradi.','Enjoy dan keyin -ing keladi.'),('They decided to leave.','Ular ketishga qaror qilishdi.','Decide to-infinitive talab qiladi.'),('I look forward to meeting you.','Siz bilan uchrashishni intiqlik bilan kutyapman.','To predlog bo‘lgani uchun meeting.')],
('I look forward to meet you.','I look forward to meeting you.','Look forward to birikmasidan keyin gerund keladi.'),[
('She enjoys ___ novels.','reading',['to read','read','reads'],'Enjoy + gerund: reading.'),
('They decided ___ earlier.','to leave',['leaving','leave','left'],'Decide + to-infinitive: to leave.'),
('Avoid ___ the same mistake.','making',['to make','make','made'],'Avoid dan keyin -ing kerak.'),
('I look forward to ___ you.','seeing',['see','to see','saw'],'Bu yerda to predlog: seeing.'),
('He made me ___ the truth.','tell',['to tell','telling','told'],'Active make + object + bare infinitive: tell.'),
('She suggested ___ a taxi.','taking',['to take','take','took'],'Suggest + gerund: taking.'),
('We stopped ___ some water because we were thirsty.','to buy',['buying forever','buy','bought'],'Maqsad suv sotib olish: stop to buy.'),
('I am interested in ___ Arabic grammar.','learning',['to learn','learn','learned'],'In predlogidan keyin learning shakli keladi.')])

en('quantifiers','Articles va Quantifiers','Aniqlik, sanalish va miqdor grammatikasi.','syntax',
'Article va quantifier tanlashda ot sanaladimi, birlikmi yoki ko‘plikmi, tinglovchiga aniqmi — shularni tekshiring. Advice, information, furniture ingliz tilida odatda sanalmaydi. Few/a few va little/a little juftlari miqdorga berilgan bahoda farqlanadi.',
'a/an + singular countable; many/few + plural; much/little + uncountable',
['A/an talaffuzdagi tovushga bog‘liq: an hour, a university.','Advice va information ga odatda -s qo‘shilmaydi.','A few — oz bo‘lsa ham bor; few — deyarli yo‘q.','Umumiy ma’nodagi ko‘plik otida article shart emas.'],
[('She gave me some advice.','U menga bir oz maslahat berdi.','Advice sanalmaydigan ot.'),('I have a few close friends.','Mening bir nechta yaqin do‘stim bor.','A few mavjud ijobiy miqdorni beradi.'),('He is an honest person.','U halol inson.','Honest unli tovush bilan boshlanadi.')],
('I need an information.','I need some information.','Information sanalmaydi, shuning uchun an qo‘yilmaydi.'),[
('She gave me ___ useful advice.','some',['an','many','a few'],'Advice sanalmaydi: some advice.'),
('He studies at ___ university in London.','a',['an','many','much'],'University /juː/ undosh tovush bilan boshlanadi: a university.'),
('We waited for ___ hour.','an',['a','many','few'],'Hour so‘zi unli tovush bilan boshlanadi: an hour.'),
('There is not ___ information in the report.','much',['many','a few','an'],'Information sanalmaydigan ot: much.'),
('I have ___ friends, so I am not lonely.','a few',['little','much','a little'],'Friends ko‘plik va ijobiy mavjud miqdor: a few.'),
('There is very ___ water left; we need more.','little',['few','many','a few'],'Water sanalmaydi, very little yetishmovchilikni beradi.'),
('___ books on that shelf belong to me.','The',['A','An','Much'],'That shelf bilan aniq ko‘rsatilgan kitoblar: the books.'),
('She bought two ___ for her room.','pieces of furniture',['furnitures','a furniture','furniture pieceses'],'Furniture sanalmaydi; miqdor two pieces of furniture orqali beriladi.')])

en('comparison','Comparatives va murakkab qiyoslash','As…as, than va the more…the more.','syntax',
'Comparative ikki holatni taqqoslaydi; superlative guruh ichidagi eng yuqori darajani beradi. As…as tenglikni bildiradi. Much/far/a little comparative darajasini kuchaytiradi yoki yumshatadi. The more…the more bir o‘zgarish boshqasiga bog‘liqligini bildiradi.',
'comparative + than; as + adjective + as; the + superlative',
['More va -er ni bir vaqtda qo‘shmang.','Good → better → best; bad → worse → worst.','Comparative oldidan very o‘rniga much ishlating.','The more + clause, the better + clause tuzilishini ajrating.'],
[('This task is much easier than the last one.','Bu vazifa oldingisidan ancha oson.','Much comparative ni kuchaytirmoqda.'),('It is not as expensive as mine.','U menikidek qimmat emas.','As…as tenglik qolipining inkori.'),('The more you practise, the better you become.','Qancha ko‘p mashq qilsangiz, shuncha yaxshilanasiz.','Ikki o‘zgarish o‘zaro bog‘langan.')],
('This is more easier.','This is much easier.','Easier o‘zi comparative; more ikkinchi marta qo‘shilmaydi.'),[
('This test is ___ than the previous one.','more difficult',['difficulter','most difficult','more difficulter'],'Difficult uzun sifat: more difficult than.'),
('Her solution is ___ better than mine.','much',['very','more','most'],'Comparative ni kuchaytirish uchun much ishlatiladi.'),
('This is the ___ result we have achieved.','best',['better','goodest','more good'],'The va guruh ichidagi eng yuqori daraja: best.'),
('My room is not as large ___ yours.','as',['than','then','like to'],'Tenglik qolipi as…as bilan tuziladi.'),
('The harder you work, ___ you improve.','the faster',['faster than','the fastest than','more fast'],'Bog‘langan qiyoslash: the harder…the faster.'),
('Today the weather is ___ than yesterday.','worse',['worst','badder','more bad'],'Bad ning comparative shakli worse.'),
('This option is a little ___ than that one.','cheaper',['cheapest','more cheaper','cheaply'],'A little + comparative: cheaper.'),
('It is one of the ___ cities in the region.','oldest',['older','most older','more old'],'One of the + superlative + plural noun: oldest cities.')])

en('linkers','Bog‘lovchilar va gap qurilishi','Although, despite, because va so natijasi.','syntax',
'Bog‘lovchi tanlashda keyingi birlik to‘liq gapmi yoki ot/-ing birikmasimi — shuni ko‘ring. Although va because dan keyin odatda ega-kesimli gap keladi. Despite/in spite of va because of dan keyin ot yoki -ing birikmasi keladi.',
'although + clause; despite + noun/-ing; because + clause; because of + noun',
['Although bilan bitta tuzilmada ortiqcha but qo‘ymang.','Despite of emas, despite yoki in spite of.','So natijani, because sababni bog‘laydi.','However odatda mustaqil gaplarni bog‘lab, tinish belgilarini talab qiladi.'],
[('Although it rained, we went out.','Yomg‘ir yog‘gan bo‘lsa ham, tashqariga chiqdik.','Although dan keyin to‘liq gap.'),('Despite the rain, we went out.','Yomg‘irga qaramay, tashqariga chiqdik.','Despite dan keyin ot birikmasi.'),('We stayed home because it was late.','Kech bo‘lgani uchun uyda qoldik.','Because sabab gapini bog‘ladi.')],
('Despite of the rain, we went out.','Despite the rain, we went out.','Despite dan keyin of kelmaydi; in spite of boshqa qolip.'),[
('___ it was cold, they continued playing.','Although',['Despite','Because of','In spite'],'Keyingi it was cold to‘liq gap: although.'),
('___ the cold weather, they continued playing.','Despite',['Although','Even though','Because that'],'The cold weather ot birikmasi: despite.'),
('We cancelled the match ___ heavy rain.','because of',['because','although that','due'],'Sabab ot birikmasi bilan: because of heavy rain.'),
('She stayed home ___ she was ill.','because',['because of','despite','in spite of'],'She was ill to‘liq gap: because.'),
('He was tired, ___ he went to bed early.','so',['because of','despite','although of'],'Ikkinchi qism natijani bildiradi: so.'),
('___ working hard, she did not pass.','Despite',['Although','Even though','Because that'],'Working hard -ing birikmasi: despite.'),
('In spite ___ the delay, we arrived on time.','of',['to','for','at'],'Turg‘un birikma in spite of.'),
('She spoke slowly ___ everyone could understand.','so that',['despite','because of','although of'],'Maqsadni to‘liq gap bilan so that ifodalaydi.')])

en('questions','Indirect Questions va Question Tags','So‘roqdagi tartib, yordamchi fe’l va qisqa tasdiq savoli.','syntax',
'Bilvosita savolda ega-kesim tartibi oddiy gapdagidek bo‘ladi. Question tag uchun asosiy gapning yordamchi fe’li va inkor/ijobiyligi tekshiriladi: odatda ijobiy gapga inkor tag, inkor gapga ijobiy tag qo‘shiladi.',
'Could you tell me + question word + subject + verb?; clause, auxiliary + pronoun?',
['Bilvosita savolda do/does/did inversiyasini saqlamang.','Have finished → haven’t you?','She never… gapida never inkor ma’nosini beradi.','Let’s… uchun odatiy tag shall we?'],
[('Could you tell me where he lives?','U qayerda yashashini ayta olasizmi?','Where he lives — oddiy gap tartibi.'),('You have finished, haven’t you?','Tugatdingiz, shundaymi?','Have ga mos inkor tag.'),('She never calls, does she?','U hech qo‘ng‘iroq qilmaydi, shundaymi?','Never sababli tag ijobiy.')],
('Do you know where does he live?','Do you know where he lives?','Bilvosita qismda ega fe’ldan oldin keladi.'),[
('Could you tell me where ___?','the station is',['is the station','does the station','the station does'],'Bilvosita savolning tartibi the station is.'),
('You have met her, ___?','haven’t you',['don’t you','didn’t you','have you'],'Asosiy gap ijobiy have met: inkor haven’t you.'),
('She does not drive, ___?','does she',['doesn’t she','is she','did she'],'Does not drive inkor: ijobiy does she.'),
('He can swim, ___?','can’t he',['doesn’t he','isn’t he','can he'],'Can ga mos inkor tag can’t he.'),
('I wonder what time ___.','the lesson starts',['does the lesson start','starts the lesson','do the lesson start'],'Bilvosita savolda the lesson starts oddiy tartibi keladi.'),
('Let’s begin, ___?','shall we',['will you','do we','aren’t we'],'Let’s taklifiga odatiy tag shall we.'),
('She never complains, ___?','does she',['doesn’t she','is she','didn’t she'],'Never inkor ma’noli: tag does she.'),
('Do you know if ___ ready?','they are',['are they','do they','is they'],'If bilan bilvosita yes/no savol: they are.')])

ar('nominal','Ismiy jumla: mubtado va xabar','Ot bilan boshlangan gapning tuzilishi va xabarning shakli.','syntax',
'Ismiy jumla ko‘pincha mubtado va xabardan tuziladi. Oddiy holatda ikkalasi ham marfu’ bo‘ladi. Xabar sifat yoki ot bilan kelganda mubtadoning jins va soniga moslashishiga e’tibor bering. Xabar har doim bitta so‘z bo‘lishi shart emas: joy birikmasi ham xabar vazifasini bajarishi mumkin.',
'مبتدأ مرفوع + خبر مرفوع',
['Mubtado kim yoki nima haqida gap ketayotganini bildiradi.','Sodda ot/sifat xabar odatda marfu’ keladi.','Al bilan kelgan mubtadoga xabar ko‘pincha noaniq shaklda bo‘ladi.','Joy birikmasi xabar bo‘lsa, ichidagi ot o‘z predlogiga ko‘ra majrur bo‘ladi.'],
[('الطَّالِبُ مُجْتَهِدٌ','Talaba tirishqoq.','الطالبُ mubtado, مجتهدٌ xabar; ikkalasi marfu’.'),('الطَّالِبَةُ مُجْتَهِدَةٌ','Talaba qiz tirishqoq.','Xabar muannas ega bilan moslashgan.'),('الكِتَابُ عَلَى المَكْتَبِ','Kitob stol ustida.','على المكتب joy birikmasi xabar vazifasida.')],
('الطالبُ مجتهدًا','الطالبُ مجتهدٌ','Oddiy ismiy jumlada xabar mansub emas, marfu’ bo‘ladi.'),[
('الطَّالِبُ ___.','مُجْتَهِدٌ',['مُجْتَهِدًا','مُجْتَهِدٍ','مُجْتَهِدَةٌ'],'Mubtado muzakkar birlik; xabar ham muzakkar birlik va marfu’: مجتهدٌ.'),
('الطَّالِبَةُ ___.','نَشِيطَةٌ',['نَشِيطٌ','نَشِيطَةً','نَشِيطَةٍ'],'Talaba qiz uchun muannas, marfu’ xabar: نشيطةٌ.'),
('___ جَمِيلٌ.','البَيْتُ',['البَيْتَ','البَيْتِ','البَيْتًا'],'Mubtado marfu’ bo‘ladi: البيتُ.'),
('الجَوُّ ___.','بَارِدٌ',['بَارِدًا','بَارِدٍ','بَارِدَةٌ'],'Muzakkar birlik mubtadoning xabari باردٌ shaklida marfu’ keladi.'),
('المَدْرَسَةُ ___.','كَبِيرَةٌ',['كَبِيرٌ','كَبِيرَةً','كَبِيرَةٍ'],'المدرسة muannas: katta ma’nosidagi xabar كبيرةٌ.'),
('الكِتَابُ عَلَى المَكْتَبِ. «الكِتَابُ»ning vazifasi?','Mubtado',['Maf’ul bih','Mudof ilayh','Jar predlogi'],'Gap kitob haqida boshlanmoqda. Kitob — mubtado; joy birikmasi xabar.'),
('المُعَلِّمُ فِي الفَصْلِ. Xabar qaysi birlik?','فِي الفَصْلِ',['المُعَلِّمُ','فَصْلٌ','مُعَلِّمًا'],'في الفصل — joy birikmasi, shu gapning xabari.'),
('العِلْمُ ___.','نُورٌ',['نُورًا','نُورٍ','نُورَةٌ'],'Oddiy ismiy jumlaning ot xabari marfu’: نورٌ.')])

ar('adjectives','Sifat va mavsuf moslashuvi','Aniqlik, jins, son va i’rob bo‘yicha moslashish.','syntax',
'Arab tilida sifat odatda otdan keyin keladi. Sifat otga aniqlik/noaniqlik, jins, son va i’robda moslashadi. Odam bo‘lmagan narsalarning ko‘pligi bilan sifat odatda muannas birlik shaklida ishlatiladi.',
'موصوف + صفة: jins, son, aniqlik va i’rob mosligi',
['Aniq otning sifati ham odatda al bilan keladi.','Noaniq otning sifati noaniq bo‘ladi.','Mansub otning sifati ham mansub keladi.','Noinson ko‘plik: كتب جديدة kabi muannas birlik sifat.'],
[('كِتَابٌ جَدِيدٌ','Yangi kitob.','Ikkala so‘z noaniq, muzakkar va marfu’.'),('قَرَأْتُ الكِتَابَ الجَدِيدَ','Yangi kitobni o‘qidim.','Ikkala so‘z aniq va mansub.'),('كُتُبٌ جَدِيدَةٌ','Yangi kitoblar.','Noinson ko‘plikning sifati muannas birlik.')],
('الكتابُ جديدٌ — buni bitta sifatli ot birikmasi deb olish','الكتابُ الجديدُ','الكتابُ جديدٌ to‘liq ismiy jumla; sifatli aniq birikmada sifat ham al oladi.'),[
('كِتَابٌ ___.','مُفِيدٌ',['المُفِيدُ','مُفِيدًا','مُفِيدَةٌ'],'Noaniq muzakkar marfu’ otga مفيدٌ mos.'),
('قَرَأْتُ الكِتَابَ ___.','الجَدِيدَ',['جَدِيدٌ','الجَدِيدُ','الجَدِيدِ'],'Aniq mansub otning sifati ham aniq mansub: الجديدَ.'),
('فِي المَدْرَسَةِ ___.','الكَبِيرَةِ',['الكَبِيرُ','كَبِيرَةٌ','الكَبِيرَةَ'],'المدرسةِ muannas, aniq va majrur; sifat الكبيرةِ.'),
('هَذِهِ كُتُبٌ ___.','مُفِيدَةٌ',['مُفِيدُونَ','مُفِيدَاتٍ','المُفِيدَةُ'],'Kitoblar noinson ko‘plik: sifat muannas birlik مفيدةٌ.'),
('مُعَلِّمَةٌ ___.','مَاهِرَةٌ',['مَاهِرٌ','المَاهِرَةُ','مَاهِرَةً'],'Muannas, noaniq va marfu’ otga ماهرةٌ mos.'),
('رَأَيْتُ طَالِبًا ___.','مُجْتَهِدًا',['مُجْتَهِدٌ','المُجْتَهِدُ','مُجْتَهِدٍ'],'طالبًا maf’ul sifatida mansub; sifat ham مجتهدًا.'),
('المُعَلِّمُونَ ___. (sifatli birikma)','المَاهِرُونَ',['المَاهِرِينَ','مَاهِرَةٌ','المَاهِرَاتُ'],'Aniq odam muzakkar ko‘plik marfu’ otga الماهرونَ mos.'),
('مَرَرْتُ بِبَيْتٍ ___.','قَدِيمٍ',['قَدِيمٌ','القَدِيمِ','قَدِيمًا'],'بِ sababli بيتٍ majrur va noaniq; sifat قديمٍ.')])

ar('idafa','Izofa: mudof va mudof ilayh','Egalik va otlarni bir-biriga bog‘lash.','syntax',
'Izofa ikki otni egalik yoki mansublik munosabatida bog‘laydi. Birinchi ot mudof bo‘lib, oddiy otli izofada al va tanvin olmaydi. Ikkinchi ot mudof ilayh bo‘lib majrur keladi. Birinchi otning i’robi esa gapdagi vazifasiga bog‘liq.',
'مضاف (al/tanvinsiz) + مضاف إليه مجرور',
['Mudof ilayh doim majrur bo‘lishini tekshiring.','Mudofning o‘zi har doim marfu’ bo‘lavermaydi.','Ikkinchi ot aniq bo‘lsa izofa birikmasi ham aniq bo‘ladi.','Egalik qo‘shimchasi ham mudof ilayh o‘rnida kelishi mumkin: كتابه.'],
[('كِتَابُ الطَّالِبِ','Talabaning kitobi.','كتابُ mudof, الطالبِ majrur mudof ilayh.'),('قَرَأْتُ كِتَابَ الطَّالِبِ','Talabaning kitobini o‘qidim.','Mudof kitob maf’ul bo‘lgani uchun mansub.'),('هَذَا كِتَابُهُ','Bu uning kitobi.','هُ egalik olmoshi mudof ilayh o‘rnida.')],
('كتابٌ الطالبِ','كتابُ الطالبِ','Mudof tanvin olmaydi.'),[
('هَذَا كِتَابُ ___.','الطَّالِبِ',['الطَّالِبُ','الطَّالِبَ','طَالِبًا'],'Mudof ilayh الطالبِ majrur bo‘ladi.'),
('قَرَأْتُ ___ الطَّالِبِ.','كِتَابَ',['كِتَابُ','كِتَابٌ','الكِتَابَ'],'Kitob maf’ul bo‘lgani uchun mansub; mudof al va tanvin olmaydi.'),
('فِي ___ المُعَلِّمِ.','بَيْتِ',['بَيْتُ','بَيْتٌ','البَيْتِ'],'في birinchi otni majrur qiladi; mudof bo‘lgani uchun بيتِ tanvinsiz.'),
('بَابُ ___ مَفْتُوحٌ.','المَدْرَسَةِ',['المَدْرَسَةُ','المَدْرَسَةَ','مَدْرَسَةً'],'Maktab eshikning mudof ilayhi: المدرسةِ.'),
('«كِتَابُ الطَّالِبِ»da mudof qaysi?','كِتَابُ',['الطَّالِبِ','Ikkalasi xabar','Izofa yo‘q'],'Birinchi ot كتابُ — mudof; keyingi ot uning egasini aniqlayapti.'),
('Izofadagi mudof ilayhning odatiy i’robi?','Majrur',['Doimo mansub','Doimo marfu’','Doimo majzum'],'Mudof ilayh majrur bo‘ladi; majzumlik fe’llarga tegishli.'),
('«كِتَابُهُ»dagi «ـهُ» nimani bildiradi?','Uning, muzakkar birlik',['Mening','Ularning, ko‘plik','Sening, muannas'],'ـهُ muzakkar uchinchi shaxs birlik egalik olmoshi.'),
('هَذَا قَلَمُ ___.','المُعَلِّمِ',['المُعَلِّمُ','المُعَلِّمَ','المُعَلِّمًا'],'Qalamning egasi izofada majrur: المعلمِ.')])

ar('number','Tasniya va solim jam’','Ikkilik hamda solim ko‘plikning i’rob shakllari.','syntax',
'Tasniya ikki shaxs yoki narsani bildiradi: raf’ holatida -āni, nasb va jarr holatida -ayni keladi. Jam’ muzakkar solim raf’da -ūna, nasb/jarrda -īna bilan keladi. Jam’ muannas solimning nasb belgisi ham kasra bo‘lishiga e’tibor bering.',
'ـانِ ↔ ـيْنِ; ـونَ ↔ ـينَ; muannas jam’: raf’ ـاتُ, nasb/jarr ـاتِ',
['Oldin gapdagi vazifani toping, keyin qo‘shimcha tanlang.','رأيتُ dan keyingi obyekt mansub bo‘ladi.','Predlogdan keyin majrur holat kerak.','Muannas solim ko‘plikni oddiy birlik otga qiyoslab fatha qo‘ymang.'],
[('جَاءَ الطَّالِبَانِ','Ikki talaba keldi.','Tasniya fo’il raf’ holatida.'),('رَأَيْتُ المُعَلِّمِينَ','O‘qituvchilarni ko‘rdim.','Muzakkar solim ko‘plik maf’ul mansub.'),('رَأَيْتُ الطَّالِبَاتِ','Talaba qizlarni ko‘rdim.','Muannas solim ko‘plik nasbda kasra olgan.')],
('رأيتُ المعلمونَ','رأيتُ المعلمينَ','Maf’ul mansub: solim muzakkar ko‘plikning ـينَ shakli kerak.'),[
('جَاءَ ___. (ikki talaba)','الطَّالِبَانِ',['الطَّالِبَيْنِ','الطَّالِبِينَ','الطَّالِبَةُ'],'Ikki talaba fo’il bo‘lib marfu’: الطالبانِ.'),
('رَأَيْتُ ___. (ikki talaba)','الطَّالِبَيْنِ',['الطَّالِبَانِ','الطَّالِبُونَ','الطَّالِبُ'],'Tasniya maf’ul nasbda الطالبينِ.'),
('مَرَرْتُ بِـ___. (ikki talaba)','الطَّالِبَيْنِ',['الطَّالِبَانِ','الطَّالِبُونَ','الطَّالِبُ'],'بِ predlogidan keyin tasniya jarr shakli kerak.'),
('حَضَرَ ___. (muzakkar ko‘plik)','المُعَلِّمُونَ',['المُعَلِّمِينَ','المُعَلِّمَانِ','المُعَلِّمَةُ'],'Fo’il marfu’; muzakkar solim ko‘plikda ـونَ.'),
('قَابَلْتُ ___. (muzakkar ko‘plik)','المُعَلِّمِينَ',['المُعَلِّمُونَ','المُعَلِّمُ','المُعَلِّمَانِ'],'Uchrashilganlar maf’ul: المعلمينَ mansub.'),
('رَأَيْتُ ___. (muannas ko‘plik)','الطَّالِبَاتِ',['الطَّالِبَاتَ','الطَّالِبَاتُ','الطَّالِبَةُ'],'Muannas solim ko‘plikning nasb belgisi kasra: الطالباتِ.'),
('المُهَنْدِسُونَ ___.','مَاهِرُونَ',['مَاهِرِينَ','مَاهِرَةٌ','مَاهِرًا'],'Muzakkar ko‘plik mubtadoga marfu’ ko‘plik xabar ماهرونَ.'),
('فِي المَدْرَسَةِ ___. (ikki o‘qituvchi bor)','مُعَلِّمَانِ',['مُعَلِّمَيْنِ','مُعَلِّمِينَ','مُعَلِّمَتًا'],'Joy xabari oldinga o‘tgan; kechikkan mubtado marfu’: معلمانِ.')])

ar('prepositions','Jar predloglari va majrur','Gapda predlogdan keyingi otni to‘g‘ri shakllantirish.','syntax',
'في، من، إلى، على، عن، بـ، لـ kabi predloglar o‘zidan keyingi otni majrur qiladi. Oddiy birlik otlarda bu ko‘pincha kasra bilan ko‘rinadi. Predlog olmosh bilan qo‘shilganda ham ma’no va shaxsni aniqlash kerak.',
'حرف جر + اسم مجرور',
['Predlogdan keyingi otning oxirini tekshiring.','Predlog joy, yo‘nalish, vosita yoki sabab munosabatini berishi mumkin.','Aniq birlik ot odatda tanvinsiz kasra oladi.','فيه، لها kabi birikmada olmosh kimga qaytayotganini aniqlang.'],
[('فِي البَيْتِ','Uyda.','في dan keyin البيتِ majrur.'),('ذَهَبْتُ إِلَى المَدْرَسَةِ','Maktabga bordim.','إلى yo‘nalishni bildiradi va otni majrur qiladi.'),('كَتَبْتُ بِالقَلَمِ','Ruchka bilan yozdim.','بِ vositani ifodalamoqda.')],
('في البيتُ','في البيتِ','في dan keyingi ot majrur bo‘lishi kerak.'),[
('الطَّالِبُ فِي ___.','الفَصْلِ',['الفَصْلُ','الفَصْلَ','الفَصْلًا'],'في predlogi الفصلِ ni majrur qiladi.'),
('ذَهَبْتُ إِلَى ___.','السُّوقِ',['السُّوقُ','السُّوقَ','السُّوقٌ'],'إلى dan keyin السوقِ majrur.'),
('جِئْتُ مِنَ ___.','المَدْرَسَةِ',['المَدْرَسَةُ','المَدْرَسَةَ','المَدْرَسَةٌ'],'من dan keyin ot majrur keladi.'),
('الكِتَابُ عَلَى ___.','المَكْتَبِ',['المَكْتَبُ','المَكْتَبَ','المَكْتَبًا'],'على predlogidan keyin المكتبِ.'),
('كَتَبْتُ بِـ___.','القَلَمِ',['القَلَمُ','القَلَمَ','القَلَمًا'],'بِ vosita predlogi qalamni majrur qiladi.'),
('تَحَدَّثْنَا عَنِ ___.','المَوْضُوعِ',['المَوْضُوعُ','المَوْضُوعَ','المَوْضُوعًا'],'عن dan keyin الموضوعِ majrur.'),
('«لَهَا» birikmasidagi olmosh kimga mos?','Unga/uning uchun, muannas birlik',['Menga','Ularga, muzakkar ko‘plik','Bizga'],'ـها uchinchi shaxs muannas birlikni bildiradi.'),
('فِي بَيْتٍ ___.','كَبِيرٍ',['كَبِيرٌ','كَبِيرًا','الكَبِيرُ'],'بيتٍ majrur va noaniq; unga mos sifat كبيرٍ.')])

ar('cases','I’rob: raf’, nasb va jarr','So‘zning gapdagi vazifasiga qarab oxirini tahlil qilish.','syntax',
'I’rob — so‘z oxirining gapdagi vazifa yoki boshqaruvchiga ko‘ra o‘zgarishi. Oddiy birlik otlarda raf’ damma, nasb fatha, jarr kasra bilan ko‘rsatiladi. Fo’il va mubtado odatda marfu’, maf’ul bih mansub, predlogdan keyingi ot va mudof ilayh majrur keladi.',
'fo’il/mubtado → raf’; maf’ul → nasb; predlog/izofa → jarr',
['Birinchi qadam: gapdagi vazifani aniqlash.','Ikkinchi qadam: kelishikni topish.','Uchinchi qadam: ot turi uchun to‘g‘ri belgini qo‘yish.','Tasniya va solim ko‘plikdagi belgilar oddiy birlikdan farq qiladi.'],
[('قَرَأَ الطَّالِبُ الكِتَابَ','Talaba kitobni o‘qidi.','الطالبُ fo’il marfu’; الكتابَ maf’ul mansub.'),('فِي كِتَابِ الطَّالِبِ','Talabaning kitobida.','كتابِ predlog bilan, الطالبِ izofa bilan majrur.'),('المُعَلِّمُ حَاضِرٌ','O‘qituvchi hozir.','Mubtado va sodda xabar marfu’.')],
('قرأَ الطالبَ الكتابُ','قرأَ الطالبُ الكتابَ','O‘qiyotgan talaba fo’il, o‘qilayotgan kitob maf’uldir.'),[
('قَرَأَ ___ الكِتَابَ.','الطَّالِبُ',['الطَّالِبَ','الطَّالِبِ','الطَّالِبًا'],'O‘qigan shaxs fo’il; الطالبُ marfu’ bo‘ladi.'),
('قَرَأَ الطَّالِبُ ___.','الكِتَابَ',['الكِتَابُ','الكِتَابِ','الكِتَابٌ'],'O‘qilgan narsa maf’ul bih: الكتابَ mansub.'),
('كِتَابُ ___ جَدِيدٌ.','المُعَلِّمِ',['المُعَلِّمُ','المُعَلِّمَ','المُعَلِّمًا'],'Egalikdagi mudof ilayh المعلمِ majrur.'),
('الطَّالِبُ ___.','حَاضِرٌ',['حَاضِرًا','حَاضِرٍ','الحَاضِرَ'],'Oddiy ismiy jumlada xabar حاضرٌ marfu’.'),
('سَلَّمْتُ عَلَى ___.','الطَّالِبِ',['الطَّالِبُ','الطَّالِبَ','الطَّالِبٌ'],'على predlogi sababli الطالبِ majrur.'),
('«كَتَبَ عَلِيٌّ الرِّسَالَةَ»da «عَلِيٌّ»ning vazifasi?','Fo’il, marfu’',['Maf’ul, mansub','Mudof ilayh, majrur','Xabar, majzum'],'Ali yozish ishini bajaryapti: fo’il va marfu’.'),
('«الرِّسَالَةَ» yuqoridagi gapda qanday i’robda?','Mansub',['Marfu’','Majrur','Majzum'],'Xat yozish ishining obyekti — maf’ul bih, mansub.'),
('Majrur otni toping: ذَهَبَ الطَّالِبُ إِلَى المَكْتَبَةِ.','المَكْتَبَةِ',['الطَّالِبُ','ذَهَبَ','إِلَى'],'إلى dan keyingi المكتبةِ majrur ot; إلى esa predlogning o‘zi.')])

ar('past','Moziy fe’lning tuslanishi','O‘tgan ishni shaxs va songa mos ifodalash.','verbs',
'Moziy fe’lda bajaruvchi shaxs va son ko‘pincha fe’l oxiridagi qo‘shimcha orqali ifodalanadi. Bir xil o‘zak saqlansa ham men, sen, u, biz shakllari farqlanadi. Olmoshni topib, unga mos oxirni tanlang; fe’lni faqat bosh shaklida qoldirmang.',
'كَتَبَ → كَتَبْتُ / كَتَبْتَ / كَتَبْنَا / كَتَبُوا',
['ـتُ — men; ـتَ — sen (muzakkar).','ـتِ — sen (muannas); ـتْ — u (muannas).','ـنا — biz; ـوا — ular (muzakkar).','ـتم — sizlar (muzakkar); qo‘shimchalar ma’noni o‘zgartiradi.'],
[('أَنَا كَتَبْتُ الرِّسَالَةَ','Men xatni yozdim.','ـتُ birinchi shaxs birlik.'),('نَحْنُ كَتَبْنَا الدَّرْسَ','Biz darsni yozdik.','ـنا birinchi shaxs ko‘plik.'),('هُمْ كَتَبُوا التَّقْرِيرَ','Ular hisobotni yozdilar.','ـوا uchinchi shaxs muzakkar ko‘plik.')],
('أنا كتبَ','أنا كتبتُ','أنا uchun moziy fe’lning birinchi shaxs qo‘shimchasi kerak.'),[
('أَنَا ___ الرِّسَالَةَ أَمْسِ.','كَتَبْتُ',['كَتَبْتَ','كَتَبَ','كَتَبُوا'],'أنا ga birinchi shaxs كتبتُ mos keladi.'),
('نَحْنُ ___ الدَّرْسَ.','كَتَبْنَا',['كَتَبْتُ','كَتَبُوا','كَتَبْتِ'],'نحن — biz; fe’l كتبنا shaklida.'),
('هُمْ ___ التَّقْرِيرَ.','كَتَبُوا',['كَتَبَ','كَتَبْنَا','كَتَبْتُم'],'هم uchun uchinchi shaxs ko‘plik كتبوا.'),
('أَنْتَ ___ الوَاجِبَ.','كَتَبْتَ',['كَتَبْتِ','كَتَبْتُ','كَتَبَتْ'],'أنتَ — muzakkar sen, oxiri ـتَ.'),
('أَنْتِ ___ الوَاجِبَ.','كَتَبْتِ',['كَتَبْتَ','كَتَبْتُ','كَتَبُوا'],'أنتِ — muannas sen, oxiri ـتِ.'),
('هِيَ ___ الرِّسَالَةَ.','كَتَبَتْ',['كَتَبْتَ','كَتَبَ','كَتَبْنَا'],'هي uchun uchinchi shaxs muannas كتبتْ.'),
('أَنْتُمْ ___ الجَوَابَ.','كَتَبْتُمْ',['كَتَبُوا','كَتَبْنَا','كَتَبَتْ'],'أنتم — muzakkar sizlar, ـتم qo‘shimchasi.'),
('هُوَ ___ الدَّرْسَ.','كَتَبَ',['كَتَبْتُ','كَتَبَتْ','كَتَبْتُم'],'هو uchun moziy bosh shakli كتبَ keladi.')])

ar('present','Muzori’ fe’lning tuslanishi','Hozirgi-kelasi zamonda shaxs va son moslashuvi.','verbs',
'Muzori’ fe’l boshidagi va ba’zan oxiridagi qismlar shaxs hamda sonni ko‘rsatadi. Oddiy, boshqaruvchisiz muzori’ odatda marfu’ bo‘ladi. Ayniqsa ikkilik, ko‘plik va ayolga murojaatdagi shakllarni faqat bosh qo‘shimchaga qarab ajratmang.',
'أَكْتُبُ / نَكْتُبُ / يَكْتُبُ / تَكْتُبُ',
['أنا — أَ; نحن — نَ.','هو — يَ; هي va أنتَ — تَ.','أنتِ uchun تكتبينَ; أنتم uchun تكتبونَ.','هما uchun يكتبانِ; هم uchun يكتبونَ.'],
[('أَنَا أَكْتُبُ كُلَّ يَوْمٍ','Men har kuni yozaman.','أَ birinchi shaxs birlikni bildiradi.'),('أَنْتِ تَكْتُبِينَ بِسُرْعَةٍ','Sen tez yozyapsan.','Muannas birlik murojaatida ـينَ bor.'),('هُمَا يَكْتُبَانِ','U ikkovi yozishyapti.','Muzakkar ikkilik shakli.')],
('أنا يكتبُ','أنا أكتبُ','أنا uchun fe’l أَ bilan boshlanadi.'),[
('أَنَا ___ الدَّرْسَ.','أَكْتُبُ',['يَكْتُبُ','نَكْتُبُ','تَكْتُبُونَ'],'Birinchi shaxs birlik: أكتبُ.'),
('نَحْنُ ___ التَّقْرِيرَ.','نَكْتُبُ',['أَكْتُبُ','يَكْتُبُونَ','تَكْتُبِينَ'],'نحن uchun نكتبُ.'),
('هُوَ ___ الرِّسَالَةَ.','يَكْتُبُ',['أَكْتُبُ','نَكْتُبُ','تَكْتُبِينَ'],'U muzakkar birlik: يكتبُ.'),
('هِيَ ___ الرِّسَالَةَ.','تَكْتُبُ',['يَكْتُبُ','أَكْتُبُ','يَكْتُبُونَ'],'هي uchun تكتبُ.'),
('أَنْتِ ___ الجَوَابَ.','تَكْتُبِينَ',['تَكْتُبُ','يَكْتُبُونَ','أَكْتُبُ'],'Muannas sen shakli تكتبينَ.'),
('أَنْتُمْ ___ الوَاجِبَ.','تَكْتُبُونَ',['يَكْتُبُونَ','نَكْتُبُ','تَكْتُبِينَ'],'Muzakkar sizlar: تكتبونَ.'),
('هُمْ ___ التَّقْرِيرَ.','يَكْتُبُونَ',['تَكْتُبُونَ','يَكْتُبُ','نَكْتُبُ'],'Muzakkar ular: يكتبونَ.'),
('هُمَا ___ الدَّرْسَ. (ikki erkak)','يَكْتُبَانِ',['يَكْتُبُونَ','تَكْتُبِينَ','يَكْتُبُ'],'Muzakkar ikkilik: يكتبانِ.')])

ar('imperative','Amr fe’l va nahiy','Buyruq, iltimos va taqiqning grammatik shakllari.','verbs',
'Amr fe’l ikkinchi shaxsga buyruq yoki iltimosni bildiradi. Birlik muzakkar, birlik muannas, ikkilik va ko‘plik oxirlari farqlanadi. Taqiq esa لا الناهية va majzum muzori’ orqali beriladi; uni oddiy xabar inkoridan farqlang.',
'اُكْتُبْ / اُكْتُبِي / اُكْتُبَا / اُكْتُبُوا; لا + muzori’ majzum',
['Muzakkar birlik amrda odatda oxir sukun.','Muannas birlikda ـي; ikkilikda ـا.','Muzakkar ko‘plikda ـوا.','لا الناهية: لا تكتبْ, oddiy inkor لا تكتبُ emas.'],
[('اُكْتُبْ الجَوَابَ','Javobni yoz.','Muzakkar birlikka amr.'),('اُكْتُبِي الجَوَابَ','Javobni yoz.','Muannas birlikka amr.'),('لَا تَكْتُبْ هُنَا','Bu yerga yozma.','Taqiq: muzori’ majzum.')],
('لا تكتبُ! — buni taqiq deb ishlatish','لا تكتبْ!','Taqiqdagi لا muzori’ni majzum qiladi.'),[
('___ الجَوَابَ. (muzakkar birlikka buyruq)','اُكْتُبْ',['اُكْتُبِي','يَكْتُبُ','كَتَبَ'],'Muzakkar birlik amr: اكتبْ.'),
('___ الجَوَابَ. (muannas birlikka buyruq)','اُكْتُبِي',['اُكْتُبْ','اُكْتُبُوا','كَتَبَتْ'],'Muannas birlikka amrda ـي keladi.'),
('___ الدَّرْسَ. (ikki kishiga buyruq)','اُكْتُبَا',['اُكْتُبْ','اُكْتُبُوا','يَكْتُبَانِ'],'Ikkilik buyruq: اكتبا.'),
('___ أَسْمَاءَكُمْ. (muzakkar ko‘plikka)','اُكْتُبُوا',['اُكْتُبَا','اُكْتُبِي','يَكْتُبُونَ'],'Sizlar uchun amrning ko‘plik shakli اكتبوا.'),
('لَا ___ هُنَا! (yozma)','تَكْتُبْ',['تَكْتُبُ','تَكْتُبَ','كَتَبَ'],'Taqiqdagi لا dan keyin تكتبْ majzum.'),
('___ هُنَا. (muzakkar birlik: o‘tir)','اِجْلِسْ',['يَجْلِسُ','جَلَسَ','جَالِسٌ'],'جلس fe’lining birlik muzakkar amri اجلسْ.'),
('___ إِلَى السُّوقِ. (muzakkar birlik: bor)','اِذْهَبْ',['ذَهَبَ','يَذْهَبُ','ذَاهِبٌ'],'ذهب fe’lining amr shakli اذهبْ.'),
('لَا ___ الدَّرْسَ! (darsni tark etma)','تَتْرُكْ',['تَتْرُكُ','تَتْرُكَ','تَرَكَ'],'لا الناهية bilan oxir sukun: تتركْ.')])

ar('negation','Lam, lan va fe’l i’robi','O‘tgan inkor, kelasi inkor va muzori’ning oxiri.','verbs',
'لم muzori’ shaklidagi fe’lni majzum qilib, mazmunni o‘tgan zamon inkoriga o‘tkazadi. لن esa muzori’ni mansub qilib, kelajak inkorini beradi. Oddiy لا النافية hozirgi odatiy inkorni bildirganda fe’lni o‘z-o‘zidan majzum qilmaydi.',
'لَمْ + muzori’ majzum; لَنْ + muzori’ mansub',
['لم يكتبْ — u yozmadi.','لن يكتبَ — u yozmaydi (kelajak).','لا يكتبُ — u yozmaydi (odatdagi xabar).','Fe’lning vaqti va oxirini birga tekshiring.'],
[('لَمْ يَكْتُبْ الوَاجِبَ','U vazifani yozmadi.','لم o‘tgan inkor va sukunni talab qilgan.'),('لَنْ يَكْتُبَ غَدًا','U ertaga yozmaydi.','لن kelajak inkori va fathani talab qilgan.'),('هُوَ لَا يَكْتُبُ كَثِيرًا','U ko‘p yozmaydi.','Oddiy inkor xabari; fe’l marfu’.')],
('لم يكتبُ','لم يكتبْ','لم dan keyin muzori’ majzum bo‘ladi.'),[
('لَمْ ___ الوَاجِبَ أَمْسِ.','يَكْتُبْ',['يَكْتُبُ','يَكْتُبَ','كَتَبَ'],'لم muzori’ni majzum qiladi: يكتبْ.'),
('لَنْ ___ الوَاجِبَ غَدًا.','يَكْتُبَ',['يَكْتُبُ','يَكْتُبْ','كَتَبَ'],'لن muzori’ni mansub qiladi: يكتبَ.'),
('هُوَ لَا ___ كَثِيرًا. (xabar inkori)','يَكْتُبُ',['يَكْتُبْ','يَكْتُبَ','اُكْتُبْ'],'لا النافية bu oddiy xabarda fe’lni majzum qilmaydi: يكتبُ.'),
('لَمْ يَذْهَبْ. Mazmuni?','U bormadi.',['U albatta boradi.','Sen bor!','U hozir boryapti.'],'لم + muzori’ shaklan hozirgi fe’l bo‘lsa ham o‘tgan inkorni beradi.'),
('لَنْ يَذْهَبَ. Mazmuni?','U bormaydi (kelajak).',['U bormagan edi.','Sen bor!','U ketdi.'],'لن kelajakdagi ishning inkorini bildiradi.'),
('لَمْ ___ إِلَى المَدْرَسَةِ.','يَذْهَبْ',['يَذْهَبُ','يَذْهَبَ','ذَهَبَ'],'لم dan keyin يذهبْ majzum.'),
('لَنْ ___ هُنَا.','يَجْلِسَ',['يَجْلِسُ','يَجْلِسْ','جَلَسَ'],'لن sababli يجلسَ mansub.'),
('___ يَكْتُبْ أَمْسِ.','لَمْ',['لَنْ','سَوْفَ','إِنَّ'],'Fe’l majzum va أمس o‘tgan vaqt: لم mos keladi.')])

ar('kana','Kana va uning ta’siri','Ismning raf’i, xabarning nasbi va zamon ma’nosi.','syntax',
'كان va uning turdosh fe’llari ismiy jumlaga kirib, asl mubtadoni marfu’ ism, xabarni esa mansub xabar qiladi. Qaysi so‘z ism, qaysisi xabar ekanini ma’no bilan aniqlang. صار o‘zgarishni, ليس inkorni ifodalaydi; ularning oddiy ism va xabarga i’rob ta’siri o‘xshash.',
'كان + ism marfu’ + xabar mansub',
['كان الطالبُ مجتهدًا: الطالبُ ism, مجتهدًا xabar.','Kana ismini xabari bilan almashtirib yubormang.','Sifatli xabar ega jinsiga moslashadi.','ليس ham shu tuzilishda xabarni mansub qiladi.'],
[('كَانَ الطَّالِبُ مُجْتَهِدًا','Talaba tirishqoq edi.','Ism marfu’, xabar mansub.'),('صَارَ الجَوُّ بَارِدًا','Havo sovuq bo‘lib qoldi.','صار holat o‘zgarishini bildirgan.'),('لَيْسَ البَابُ مَفْتُوحًا','Eshik ochiq emas.','ليس inkor va xabarning nasbini bergan.')],
('كان الطالبَ مجتهدٌ','كان الطالبُ مجتهدًا','Kana ismi raf’da, xabari nasbda bo‘ladi.'),[
('كَانَ الطَّالِبُ ___.','مُجْتَهِدًا',['مُجْتَهِدٌ','مُجْتَهِدٍ','المُجْتَهِدُ'],'Kana xabari منصub: مجتهدًا.'),
('كَانَ ___ حَاضِرًا.','المُعَلِّمُ',['المُعَلِّمَ','المُعَلِّمِ','المُعَلِّمًا'],'Kana ismi marfu’: المعلمُ.'),
('صَارَ الجَوُّ ___.','بَارِدًا',['بَارِدٌ','بَارِدٍ','بَارِدَةٌ'],'صار xabari mansub bo‘ladi: باردًا.'),
('لَيْسَ البَابُ ___.','مَفْتُوحًا',['مَفْتُوحٌ','مَفْتُوحٍ','مَفْتُوحَةٌ'],'ليس xabari mansub: مفتوحًا.'),
('كَانَتِ الطَّالِبَةُ ___.','نَشِيطَةً',['نَشِيطَةٌ','نَشِيطٌ','نَشِيطَةٍ'],'Muannas ismga mos mansub xabar نشيطةً.'),
('«كان الطالبُ مجتهدًا»da «الطالبُ»ning vazifasi?','Kana ismi, marfu’',['Kana xabari, mansub','Mudof ilayh','Maf’ul bih'],'Asl mubtado kana ismi bo‘lib marfu’ saqlangan.'),
('«صار الماءُ باردًا»da «باردًا»ning vazifasi?','Sara xabari, mansub',['Sara ismi, marfu’','Fo’il','Majrur sifat'],'باردًا — صار fe’lining xabari va mansub.'),
('كَانَ البَيْتُ ___.','جَمِيلًا',['جَمِيلٌ','جَمِيلٍ','جَمِيلَةٌ'],'Muzakkar birlik kana ismining xabari جميلًا mansub bo‘ladi.')])

ar('inna','Inna va uning turdoshlari','Ismning nasbi va xabarning raf’ini ajratish.','syntax',
'إنَّ va uning turdoshlari ismiy jumlaga kirganda asl mubtadoni mansub ismga aylantiradi, xabar esa marfu’ qoladi. Bu ta’sir كان tuzilishidan teskaridir. لعلَّ umid/ehtimolni, لكنَّ qarama-qarshi tuzatishni, كأنَّ o‘xshatishni bildirishi mumkin.',
'إنَّ + ism mansub + xabar marfu’',
['إنَّ الطالبَ مجتهدٌ: ism fathada, xabar dammada.','إنَّ va كان ta’sirlarini farqlang.','لعلَّ va كأنَّ ham ismni mansub qiladi.','Harakat belgisi ma’noni emas, so‘zning tuzilishdagi vazifasini ko‘rsatadi.'],
[('إِنَّ الطَّالِبَ مُجْتَهِدٌ','Albatta talaba tirishqoq.','Ism mansub, xabar marfu’.'),('لَعَلَّ الجَوَّ مُعْتَدِلٌ','Havo mo‘tadil bo‘lsa kerak/umid qilamiz.','لعلّ ning ismi mansub.'),('كَأَنَّ القَمَرَ مِصْبَاحٌ','Go‘yo oy chiroqdir.','O‘xshatish va inna qolipidagi i’rob.')],
('إنَّ الطالبُ مجتهدًا','إنَّ الطالبَ مجتهدٌ','Inna ismi mansub, xabari marfu’ bo‘ladi.'),[
('إِنَّ ___ مُجْتَهِدٌ.','الطَّالِبَ',['الطَّالِبُ','الطَّالِبِ','الطَّالِبٌ'],'Inna ismi mansub: الطالبَ.'),
('إِنَّ الطَّالِبَ ___.','مُجْتَهِدٌ',['مُجْتَهِدًا','مُجْتَهِدٍ','مُجْتَهِدَةٌ'],'Inna xabari marfu’: مجتهدٌ.'),
('لَعَلَّ ___ قَرِيبٌ.','النَّجَاحَ',['النَّجَاحُ','النَّجَاحِ','النَّجَاحٌ'],'لعلّ ismi mansub: النجاحَ.'),
('كَأَنَّ القَمَرَ ___.','مِصْبَاحٌ',['مِصْبَاحًا','مِصْبَاحٍ','المِصْبَاحَ'],'كأنّ xabari marfu’: مصباحٌ.'),
('إِنَّ الطَّالِبَةَ ___.','نَشِيطَةٌ',['نَشِيطَةً','نَشِيطَةٍ','نَشِيطٌ'],'Muannas ismga mos marfu’ xabar نشيطةٌ.'),
('«إنَّ المعلمَ حاضرٌ»da «المعلمَ»ning vazifasi?','Inna ismi, mansub',['Inna xabari, marfu’','Fo’il','Mudof ilayh'],'إنّ asl mubtadoni mansub ismga aylantirgan.'),
('«إنَّ الجوَّ باردٌ»da «باردٌ» qanday vazifada?','Inna xabari, marfu’',['Inna ismi, mansub','Maf’ul bih','Jar predlogi'],'باردٌ xabar bo‘lib marfu’ saqlangan.'),
('To‘g‘ri taqqoslashni tanlang.','كان: ism raf’, xabar nasb; إنّ: ism nasb, xabar raf’',["Ikkalasida ham ism va xabar jarrda","Ikkalasida ham xabar raf’da","كان otlarning i’robiga ta’sir qilmaydi"],'Kana va inna oddiy ism-xabar tuzilishiga qarama-qarshi i’rob ta’sirini beradi.')])

ar('verb-sentence','Fe’liy jumla: fo’il va maf’ul','Harakat bajaruvchisi va ta’siridagi obyektni topish.','syntax',
'Fe’liy jumlada fe’l, bajaruvchi fo’il va o‘timli fe’l bo‘lsa obyekt maf’ul bih ajratiladi. Fo’il marfu’, maf’ul bih mansub keladi. Vazifani faqat joylashuvdan emas, fe’lning ma’nosi va i’robdan aniqlang.',
'فعل + فاعل مرفوع + مفعول به منصوب',
['Kim bajardi? — fo’il. Nimani/kimni? — maf’ul bih.','Har bir fe’l maf’ul talab qilavermaydi.','Fo’il fe’l ichidagi qo‘shimcha yoki yashirin olmosh bo‘lishi mumkin.','Gap tartibi o‘zgarsa ham i’rob vazifani ko‘rsatishi mumkin.'],
[('كَتَبَ الطَّالِبُ الرِّسَالَةَ','Talaba xatni yozdi.','الطالبُ fo’il, الرسالةَ maf’ul bih.'),('فَتَحَ المُعَلِّمُ البَابَ','O‘qituvchi eshikni ochdi.','Ochuvchi marfu’, ochilgan obyekt mansub.'),('ذَهَبَ الطَّالِبُ','Talaba ketdi.','Bu gapda bevosita maf’ul bih yo‘q.')],
('فتحَ المعلمَ البابُ','فتحَ المعلمُ البابَ','Eshikni ochayotgan o‘qituvchi — fo’il; eshik — maf’ul.'),[
('فَتَحَ ___ البَابَ.','المُعَلِّمُ',['المُعَلِّمَ','المُعَلِّمِ','المُعَلِّمًا'],'Harakat bajaruvchisi fo’il marfu’: المعلمُ.'),
('فَتَحَ المُعَلِّمُ ___.','البَابَ',['البَابُ','البَابِ','البَابٌ'],'Ochilgan narsa maf’ul bih: البابَ mansub.'),
('قَرَأَتِ ___ الكِتَابَ.','الطَّالِبَةُ',['الطَّالِبَةَ','الطَّالِبَةِ','الطَّالِبَةً'],'O‘qish ishining bajaruvchisi marfu’: الطالبةُ.'),
('شَرِبَ الطِّفْلُ ___.','الحَلِيبَ',['الحَلِيبُ','الحَلِيبِ','الحَلِيبٌ'],'Ichilgan sut maf’ul bih bo‘lib mansub keladi.'),
('«كتبَ الطالبُ الدرسَ»da maf’ul bihni toping.','الدَّرْسَ',['الطَّالِبُ','كَتَبَ','Fo’il mavjud emas'],'Yozilgan narsa الدرسَ — maf’ul bih.'),
('«ذهبتُ إلى المدرسةِ»da bajaruvchi qayerda ifodalangan?','ـتُ qo‘shimchasida',['المدرسةِ so‘zida','إلى predlogida','Bajaruvchi yo‘q'],'ذهبتُ oxiridagi ـتُ birinchi shaxs fo’ilni bildiradi.'),
('«نامَ الطفلُ» haqida to‘g‘ri tahlil?','الطفلُ fo’il; bevosita maf’ul bih yo‘q',['الطفلُ maf’ul bih','نامَ mubtado','الطفلُ mudof ilayh'],'Uxlash gapida bola bajaruvchi, bevosita obyekt yo‘q.'),
('سَمِعَ الطَّالِبُ ___.','الصَّوْتَ',['الصَّوْتُ','الصَّوْتِ','الصَّوْتٌ'],'Eshitilgan ovoz maf’ul bih: الصوتَ mansub.')])

ar('agreement','Fe’l va eganing moslashuvi','Fe’l oldinda yoki ega oldinda kelgandagi son mosligi.','syntax',
'Adabiy arab tilida fe’l ko‘plikdagi ochiq egadan oldin kelsa, odatda birlik shaklda bo‘ladi va jinsga moslashadi. Ega gap boshida kelganda undan keyingi fe’l shaxs-son bo‘yicha to‘liq moslashadi. Bu qoidani faqat ma’no bilan emas, gap tartibi bilan ham tekshiring.',
'VSO: جاءَ الطلابُ; SVO: الطلابُ جاءوا',
['Fe’lning egadan oldin yoki keyin turganini toping.','Oldinda fe’l + odam ko‘plik ega: fe’l odatda birlik.','Oldinda ega + fe’l: fe’l to‘liq moslashadi.','Ayol bajaruvchi uchun fe’lning muannas shaklini saqlang.'],
[('كَتَبَ الطُّلَّابُ الدَّرْسَ','Talabalar darsni yozdilar.','Fe’l oldinda: كتبَ birlik shaklda.'),('الطُّلَّابُ كَتَبُوا الدَّرْسَ','Talabalar darsni yozdilar.','Ega oldinda: كتبوا ko‘plik shaklda.'),('الطَّالِبَاتُ كَتَبْنَ الدَّرْسَ','Talaba qizlar darsni yozdilar.','Oldingi ega muannas ko‘plik bo‘lgani uchun كتبنَ.')],
('كتبوا الطلابُ الدرسَ — oddiy VSO qolipida','كتبَ الطلابُ الدرسَ','Oddiy VSO jumlada ko‘plik ochiq egadan oldingi fe’l odatda birlik keladi.'),[
('___ الطُّلَّابُ الدَّرْسَ.','كَتَبَ',['كَتَبُوا','كَتَبْنَ','كَتَبْتُ'],'Fe’l ochiq ko‘plik egadan oldin: birlik كتبَ.'),
('الطُّلَّابُ ___ الدَّرْسَ.','كَتَبُوا',['كَتَبَ','كَتَبْتُ','كَتَبَتْ'],'Ega oldinda: muzakkar ko‘plik bilan كتبوا.'),
('الطَّالِبَاتُ ___ الدَّرْسَ.','كَتَبْنَ',['كَتَبُوا','كَتَبَ','كَتَبْتُ'],'Muannas ko‘plik ega oldinda: كتبنَ.'),
('___ المُعَلِّمَانِ إِلَى المَدْرَسَةِ.','ذَهَبَ',['ذَهَبَا','ذَهَبُوا','ذَهَبْنَا'],'Fe’l ikkilik ochiq egadan oldin ham birlik ذهبَ.'),
('المُعَلِّمَانِ ___ إِلَى المَدْرَسَةِ.','ذَهَبَا',['ذَهَبَ','ذَهَبُوا','ذَهَبْتُ'],'Ikkilik ega oldinda: fe’l ذهبا bilan to‘liq moslashadi.'),
('___ الطَّالِبَةُ الدَّرْسَ.','كَتَبَتْ',['كَتَبَ','كَتَبُوا','كَتَبْتُ'],'Ochiq muannas birlik egaga كتبتْ mos.'),
('هُمْ ___ الدَّرْسَ الآنَ.','يَكْتُبُونَ',['يَكْتُبُ','تَكْتُبُ','أَكْتُبُ'],'Olmosh ega oldinda: هم bilan يكتبونَ.'),
('نَحْنُ ___ إِلَى المَكْتَبَةِ.','ذَهَبْنَا',['ذَهَبُوا','ذَهَبَ','ذَهَبَتْ'],'نحن uchun birinchi shaxs ko‘plik ذهبنا.')])

ar('relative','Ismi mavsul va sila jumlasi','Alladhī, allatī va ularga ergashgan aniqlovchi gap.','syntax',
'Ismi mavsul oldingi otni keyingi gap bilan aniqlaydi. الذي muzakkar birlik, التي muannas birlik, الذين odam muzakkar ko‘plik uchun ishlatiladi. Sila jumlasi oldingi ot bilan ma’no jihatdan bog‘lanadi; kerak bo‘lsa qaytuvchi olmosh bilan bu bog‘lanish ko‘rsatiladi.',
'aniq ot + الذي / التي / الذين + sila',
['Ismi mavsulni oldingi otning jins va soniga moslang.','Muannas birlik: التي.','Odam muzakkar ko‘plik: الذين.','Sila ichidagi egalik yoki obyekt olmoshi qaysi otga qaytishini tekshiring.'],
[('الطَّالِبُ الَّذِي نَجَحَ مُجْتَهِدٌ','Imtihondan o‘tgan talaba tirishqoq.','الذي muzakkar birlik otga bog‘langan.'),('المُعَلِّمَةُ الَّتِي حَضَرَتْ مَاهِرَةٌ','Kelgan o‘qituvchi ayol mahoratli.','التي muannas birlikka mos.'),('الكِتَابُ الَّذِي قَرَأْتُهُ مُفِيدٌ','Men o‘qigan kitob foydali.','ـهُ olmoshi oldingi kitobga qaytmoqda.')],
('المعلمةُ الذي حضرتْ','المعلمةُ التي حضرتْ','Muannas birlik otga التي mos keladi.'),[
('الطَّالِبُ ___ نَجَحَ مُجْتَهِدٌ.','الَّذِي',['الَّتِي','الَّذِينَ','اللَّاتِي'],'الطالب muzakkar birlik: الذي.'),
('المُعَلِّمَةُ ___ حَضَرَتْ مَاهِرَةٌ.','الَّتِي',['الَّذِي','الَّذِينَ','اللَّذَانِ'],'المعلمة muannas birlik: التي.'),
('الطُّلَّابُ ___ نَجَحُوا فَرِحُونَ.','الَّذِينَ',['الَّذِي','الَّتِي','اللَّتَانِ'],'Odam muzakkar ko‘plik: الذين.'),
('المَدْرَسَةُ ___ دَرَسْتُ فِيهَا كَبِيرَةٌ.','الَّتِي',['الَّذِي','الَّذِينَ','اللَّذَانِ'],'المدرسة muannas birlik; التي va فيها dagi ـها unga mos.'),
('الكِتَابُ الَّذِي قَرَأْتُـ___ مُفِيدٌ.','هُ',['هَا','هُمْ','نَا'],'Kitob muzakkar birlik bo‘lgani uchun qaytuvchi obyekt olmoshi ـهُ.'),
('السَّيَّارَةُ ___ اشْتَرَيْتُهَا جَدِيدَةٌ.','الَّتِي',['الَّذِي','الَّذِينَ','اللَّذَانِ'],'السيارة muannas birlik: التي.'),
('«قرأتُهُ»dagi «ـهُ» yuqoridagi kitob gapida nimaga qaytadi?','الكتابُ ga',['Talabaning ko‘pligiga','So‘zlovchiga','Predlogga'],'Qaytuvchi olmosh sila jumlasini oldingi kitob otiga bog‘laydi.'),
('الرَّجُلُ ___ يُدَرِّسُ العَرَبِيَّةَ هُنَا.','الَّذِي',['الَّتِي','الَّذِينَ','اللَّاتِي'],'الرجل muzakkar birlik, shuning uchun الذي.')])

ar('verb-forms','Sarf: mazid fe’l boblari','O‘zak va vazn orqali yasalish hamda ma’noni tahlil qilish.','verbs',
'Bir o‘zakdan turli vaznlarda yangi fe’llar yasaladi. Bobni aniqlash uchun qo‘shilgan harflar, shadda va vaznni tekshiring. Vazn ma’no yo‘nalishiga yordam beradi, lekin har bir fe’lning aniq ma’nosini kontekst va lug‘at bilan ham o‘rganish kerak.',
'فَعَّلَ / فَاعَلَ / أَفْعَلَ / تَفَعَّلَ / تَفَاعَلَ / اِنْفَعَلَ / اِفْتَعَلَ / اِسْتَفْعَلَ',
['II bobda ikkinchi o‘zak undoshi shaddali: فعّل.','IV bob أَفْعَلَ vaznida boshlanadi.','V va VI bob t bilan boshlanadi, lekin ichki vazni farq qiladi.','X bobning ko‘rinishi استفعل: استغفر kabi.'],
[('عَلَّمَ → فَعَّلَ','O‘rgatdi — II bob.','Ikkinchi o‘zak harfi shaddali.'),('أَكْرَمَ → أَفْعَلَ','Hurmat qildi — IV bob.','Boshidagi أ va vazn bobni ko‘rsatadi.'),('اِسْتَغْفَرَ → اِسْتَفْعَلَ','Mag‘firat so‘radi — X bob.','استـ qismi va o‘zak tartibi vaznga mos.')],
('تعلّمَ va علّمَ ni bir xil bob deb olish','علّمَ — II; تعلّمَ — V','Boshdagi تَ qo‘shimchasi vazn va bobni o‘zgartiradi.'),[
('عَلَّمَ qaysi vaznga mos?','فَعَّلَ — II bob',['فَاعَلَ — III bob','أَفْعَلَ — IV bob','اِسْتَفْعَلَ — X bob'],'Ikkinchi o‘zak undoshi shaddali: فعّل, II bob.'),
('شَارَكَ qaysi vaznga mos?','فَاعَلَ — III bob',['فَعَّلَ — II bob','أَفْعَلَ — IV bob','تَفَعَّلَ — V bob'],'Birinchi o‘zak harfidan keyin uzun a: فاعل, III bob.'),
('أَكْرَمَ qaysi vaznga mos?','أَفْعَلَ — IV bob',['فَاعَلَ — III bob','تَفَاعَلَ — VI bob','اِنْفَعَلَ — VII bob'],'Boshdagi أ va qolgan tuzilma أفعل vazniga mos.'),
('تَعَلَّمَ qaysi vaznga mos?','تَفَعَّلَ — V bob',['فَعَّلَ — II bob','تَفَاعَلَ — VI bob','اِفْتَعَلَ — VIII bob'],'Boshdagi تَ va ikkinchi o‘zak harfidagi shadda: تفعّل.'),
('تَعَاوَنَ qaysi vaznga mos?','تَفَاعَلَ — VI bob',['تَفَعَّلَ — V bob','فَعَّلَ — II bob','أَفْعَلَ — IV bob'],'تفاعل vaznida alif bor; bu VI bob.'),
('اِنْكَسَرَ qaysi vaznga mos?','اِنْفَعَلَ — VII bob',['أَفْعَلَ — IV bob','فَاعَلَ — III bob','تَفَعَّلَ — V bob'],'Boshidagi انـ bilan انفعل vazni: VII bob.'),
('اِجْتَمَعَ qaysi vaznga mos?','اِفْتَعَلَ — VIII bob',['اِسْتَفْعَلَ — X bob','فَاعَلَ — III bob','تَفَاعَلَ — VI bob'],'ج birinchi o‘zak harfi o‘rnida, undan keyin ت: افتعل, VIII bob.'),
('اِسْتَغْفَرَ qaysi vaznga mos?','اِسْتَفْعَلَ — X bob',['فَعَّلَ — II bob','أَفْعَلَ — IV bob','تَفَاعَلَ — VI bob'],'استـ qismi va o‘zak tartibi استفعل, X bobga mos.')])

assert len(TOPICS)==32 and len(QUESTIONS)==256
assert len({q['id'] for q in QUESTIONS})==len(QUESTIONS)
Path(__file__).resolve().parents[1].joinpath('src/language-content.json').write_text(json.dumps(dict(topics=TOPICS,questions=QUESTIONS),ensure_ascii=False,indent=2)+'\n')
print(f'{len(TOPICS)} grammar lessons; {len(QUESTIONS)} original exercises')
