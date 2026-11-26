"""Build original PandaPrep activities; source references contain metadata only.

Run from the lingoloot directory. No textbook exercises/transcripts are imported.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
research = json.loads((ROOT/'research_notes/Solutions darslik manbalari/curriculum-research.json').read_text())
legacy = json.loads((ROOT/'src/language-content.json').read_text())
OUT = ROOT/'src/solutions'
SB = research['sources'][2]['url']
TG = research['sources'][3]['url']

# Each row is an authored context, not a mechanically altered textbook item.
# gap | expected | two diagnostic distractors | original Uzbek meaning
grammar = {
'intro-b': {
'rule': 'Present Simple odat, doimiy holat va fakt uchun; Present Continuous ayni paytdagi yoki vaqtinchalik ish uchun ishlatiladi. Know, want, believe kabi holat fe’llari odatda continuous olmaydi. Kelishilgan kelajak rejasi uchun ham continuous ishlatilishi mumkin.',
'structure': 'I/you/we/they + V; he/she/it + V-s ↔ am/is/are + V-ing',
'contrast': 'I usually cycle to school. Today I am walking because my bike is broken.',
'exception': 'Think fikr ma’nosida holat: I think it is useful. O‘ylab ko‘rish jarayonida: I am thinking about the problem.',
'hint': 'Taqvimga qarang: EVERY DAY odatmi yoki RIGHT NOW davom etayotgan ishmi? KNOW — harakat emas, holat.',
'rows': '''My brother ___ football every Saturday.|plays|is playing|play|Akam har shanba futbol o‘ynaydi.
Please wait. I ___ my school bag right now.|am packing|pack|packs|Iltimos kuting. Hozir maktab sumkamni yig‘ishtiryapman.
We ___ our grandparents every Sunday.|visit|are visiting|visits|Biz har yakshanba bobo va buvimiznikiga boramiz.
Look! The students ___ a robot at the moment.|are building|builds|build|Qarang! O‘quvchilar hozir robot yasashyapti.
Sara ___ the answer to this question.|knows|is knowing|know|Sara bu savolning javobini biladi.
I ___ a warmer jacket for winter.|want|am wanting|wants|Men qish uchun issiqroq kurtka xohlayman.
Our teacher usually ___ the lesson with a question.|starts|is starting|start|O‘qituvchimiz odatda darsni savol bilan boshlaydi.
Be quiet! My sister ___ for her exam now.|is studying|studies|study|Jim bo‘ling! Opam hozir imtihoniga tayyorlanyapti.
They ___ in a small flat near our school.|live|is living|lives|Ular maktabimiz yaqinidagi kichik kvartirada yashashadi.
This week we ___ with our aunt while our house is repaired.|are staying|stays|stay|Bu hafta uyimiz ta’mirlanayotgani uchun xolamiznikida turibmiz.
My father ___ tea with breakfast every morning.|drinks|is drinking|drink|Otam har kuni ertalab nonushtada choy ichadi.
Listen! Someone ___ at the door.|is knocking|knocks|knock|Eshiting! Kimdir eshikni taqillatyapti.
I ___ you are right about the answer.|believe|am believing|believes|Men javob borasida siz haq ekaningizga ishonaman.
She ___ three languages fluently.|speaks|is speaking|speak|U uchta tilda ravon gapiradi.
At the moment, our team ___ a new app.|is testing|tests|test|Ayni paytda jamoamiz yangi ilovani sinayapti.
My cousin ___ glasses when he reads.|wears|is wearing|wear|Amakivachcham o‘qiganda ko‘zoynak taqadi.
The children ___ in the garden right now.|are playing|plays|play|Bolalar hozir bog‘da o‘ynashyapti.
Our bus ___ at seven every weekday.|leaves|is leaving|leave|Avtobusimiz har ish kuni soat yettida jo‘naydi.
I ___ this word. Can you explain it?|do not understand|am not understanding|does not understand|Men bu so‘zni tushunmayman. Uni tushuntira olasizmi?
We ___ the coach tomorrow; the appointment is confirmed.|are meeting|is meeting|meets|Biz murabbiy bilan ertaga uchrashamiz; uchrashuv kelishilgan.'''
},
'intro-d': {
'rule': 'Birinchi marta tilga olingan bitta sanaladigan ot oldidan a/an; tinglovchi qaysi narsani nazarda tutayotganimizni bilganda the ishlatiladi. A/an tanlash harfga emas, tovushga bog‘liq. There is birlik yoki sanalmaydigan ot, there are ko‘plik uchun.',
'structure': 'There is + a/an + singular noun; There are + plural noun; a/an → the',
'contrast': 'There is a library near my school. The library closes at six.',
'exception': 'An hour (h talaffuz qilinmaydi), a university (/juː/ undosh tovush). Umumiy ko‘plikda nol artikl: Books are useful.',
'hint': 'Otni sanang: ONE bo‘lsa IS, TWO bo‘lsa ARE. A/AN uchun so‘zning birinchi tovushini tinglang.',
'rows': '''There ___ a new student in our class.|is|are|am|Sinfimizda yangi o‘quvchi bor.
There ___ three windows in the classroom.|are|is|am|Sinf xonasida uchta deraza bor.
I bought ___ umbrella because it was raining.|an|a|some|Yomg‘ir yog‘ayotgani uchun soyabon sotib oldim.
My sister studies at ___ university in our city.|a|an|some|Opam shahrimizdagi universitetda o‘qiydi.
We have a dog. ___ dog sleeps by the door.|The|An|Some|Bizning itimiz bor. It eshik yonida uxlaydi.
There ___ some water in my bottle.|is|are|am|Shishamda biroz suv bor.
He is ___ honest person.|an|a|some|U halol inson.
I need ___ pen to write my name.|a|an|some|Ismimni yozish uchun ruchka kerak.
___ there any chairs in the hall?|Are|Is|Am|Zalda stullar bormi?
___ there a computer in your room?|Is|Are|Am|Xonangizda kompyuter bormi?
She waited for ___ hour outside the office.|an|a|some|U idora tashqarisida bir soat kutdi.
There ___ not any books on this shelf.|are|is|am|Bu tokchada kitoblar yo‘q.
There ___ not a cinema in our village.|is|are|am|Qishlog‘imizda kinoteatr yo‘q.
We saw ___ elephant at the wildlife centre.|an|a|some|Biz yovvoyi hayvonlar markazida fil ko‘rdik.
I have a notebook. ___ notebook is blue.|The|An|Some|Mening daftarim bor. Daftar ko‘k rangda.
There ___ two sports clubs at my school.|are|is|am|Maktabimda ikkita sport to‘garagi bor.
Please open ___ door next to the whiteboard.|the|an|some|Iltimos, doska yonidagi eshikni oching.
My uncle is ___ engineer.|an|a|some|Amakim muhandis.
There ___ a lot of information on this website.|is|are|am|Bu saytda ko‘p ma’lumot bor.
There ___ several bikes outside the library.|are|is|am|Kutubxona tashqarisida bir nechta velosiped bor.'''
},
'1-b': {
'rule': 'Past Simple tugagan o‘tmishdagi voqeani aytadi. Regular fe’lga -ed qo‘shiladi; irregular fe’lning ikkinchi shakli yodda saqlanadi. Be fe’li I/he/she/it bilan was, you/we/they bilan were bo‘ladi.',
'structure': 'subject + V2 / V-ed; I/he/she/it was; you/we/they were',
'contrast': 'I walk to school every day. Yesterday I walked with my friend.',
'exception': 'Study → studied, stop → stopped, play → played. Go → went, feel → felt, take → took. -ed talaffuzi /t/, /d/, /ɪd/ bo‘lishi mumkin.',
'hint': 'Yesterday — ish tugagan. GO uchun GOED emas WENT kerak. Kim? THEY bo‘lsa WERE.',
'rows': '''I ___ nervous before the match yesterday.|felt|feel|feels|Kecha o‘yin oldidan hayajonlandim.
Our team ___ the final last Friday.|won|win|wins|Jamoamiz o‘tgan juma finalda g‘alaba qozondi.
We ___ to the school concert last night.|went|go|goes|Biz kecha kechqurun maktab konsertiga bordik.
She ___ her cousin after the exam yesterday.|called|call|calls|U kecha imtihondan keyin amakivachchasiga telefon qildi.
They ___ very excited about the trip last week.|were|was|are|Ular o‘tgan hafta sayohatdan juda xursand edilar.
I ___ tired after football practice yesterday.|was|were|am|Kecha futbol mashg‘ulotidan keyin charchagan edim.
My friend ___ me a funny story on Monday.|told|tell|tells|Do‘stim dushanba kuni menga kulgili hikoya aytdi.
We ___ a film at home last Saturday.|watched|watch|watches|O‘tgan shanba uyda film ko‘rdik.
Maya ___ hard for the science test last week.|studied|study|studys|Maya o‘tgan hafta tabiiy fanlar testiga qattiq tayyorlandi.
The bus ___ outside our school yesterday.|stopped|stop|stoped|Kecha avtobus maktabimiz oldida to‘xtadi.
He ___ a photo of his friends at the party.|took|take|takes|U ziyofatda do‘stlarining rasmini oldi.
I ___ my keys on the bus this morning; I am home now.|lost|lose|loses|Bugun ertalab avtobusda kalitlarimni yo‘qotdim; hozir uydaman.
They ___ at the joke during lunch yesterday.|laughed|laugh|laughs|Kecha tushlikda ular hazilga kulishdi.
Our teacher ___ pleased with the project yesterday.|was|were|is|Kecha o‘qituvchimiz loyihadan mamnun edi.
My sister ___ her homework before dinner last night.|finished|finish|finishes|Opam kecha kechki ovqatdan oldin uy vazifasini tugatdi.
We ___ a new classmate at the club yesterday.|met|meet|meets|Kecha to‘garakda yangi sinfdoshimiz bilan uchrashdik.
The children ___ in the park yesterday afternoon.|played|play|plaied|Bolalar kecha tushdan keyin bog‘da o‘ynashdi.
I ___ an email to my teacher last night.|wrote|write|writes|Kecha kechqurun o‘qituvchimga elektron xat yozdim.
You ___ really helpful during the event on Sunday.|were|was|are|Yakshanbadagi tadbirda siz juda yordam berdingiz.
She ___ a beautiful picture in art class yesterday.|drew|draw|draws|U kecha rasm darsida chiroyli surat chizdi.'''
},
'1-d': {
'rule': 'Past Simple inkorida did not + V1; savolda Did + ega + V1 ishlatiladi. Did allaqachon o‘tmishni bildirgani uchun asosiy fe’l yana V2 bo‘lmaydi. Be va can bilan did ishlatilmaydi: Was she...? Could he...?',
'structure': 'did not + V1; (Wh-) did + subject + V1?; was/were not; could not',
'contrast': 'She went home. She did not go home. Did she go home?',
'exception': 'Who won? kabi ega haqida savolda did shart emas. Was/were o‘zlari yordamchi bo‘ladi: Were you upset?',
'hint': 'DID o‘tmish yukini ko‘taradi. Shundan keyin fe’l yengil V1: DID GO, DID NOT SEE. BE bo‘lsa DIDni olib tashlang.',
'rows': '''She did not ___ the message yesterday.|see|saw|seen|U kecha xabarni ko‘rmadi.
Did you ___ the match last night?|watch|watched|watching|Kecha kechqurun o‘yinni ko‘rdingizmi?
Where did they ___ after school yesterday?|go|went|gone|Ular kecha maktabdan keyin qayerga borishdi?
I did not ___ my phone to the concert.|take|took|taken|Men konsertga telefonimni olib bormadim.
Why did he ___ so upset yesterday?|feel|felt|feels|Nega u kecha bunchalik xafa bo‘ldi?
___ you nervous before the competition?|Were|Did|Was|Musobaqa oldidan hayajonlangan edingizmi?
___ she at the meeting last Monday?|Was|Did|Were|U o‘tgan dushanba yig‘ilishda edimi?
They did not ___ the answer in the test.|know|knew|known|Ular testda javobni bilishmadi.
What did your friend ___ about the film?|say|said|says|Do‘stingiz film haqida nima dedi?
We did not ___ the last bus home.|catch|caught|catching|Biz uyga boradigan oxirgi avtobusga ulgurmadik.
Did Sara ___ her homework before dinner?|finish|finished|finishing|Sara kechki ovqatdan oldin uy vazifasini tugatdimi?
I ___ not tired after the short walk yesterday.|was|were|did|Kecha qisqa sayrdan keyin charchamagan edim.
They ___ not happy with the result last week.|were|was|did|Ular o‘tgan hafta natijadan mamnun emas edilar.
When did you ___ your new classmate?|meet|met|meeting|Yangi sinfdoshingiz bilan qachon uchrashdingiz?
He did not ___ his notebook to school yesterday.|bring|brought|bringing|U kecha daftarini maktabga olib kelmadi.
Who ___ the window during the game yesterday?|broke|did broke|break|Kecha o‘yin paytida derazani kim sindirdi?
Did they ___ the invitation on time?|receive|received|receiving|Ular taklifnomani o‘z vaqtida olishdimi?
She did not ___ any money at the event.|spend|spent|spending|U tadbirda pul sarflamadi.
___ he swim when he was five?|Could|Did could|Was could|U besh yoshida suza olarmidi?
How many photos did you ___ at the party?|take|took|taken|Ziyofatda nechta surat oldingiz?'''
}}

extra_grammar=json.loads((ROOT/'scripts/solutions-grammar-cases.json').read_text())
for short, spec in extra_grammar.items():
    grammar[short]={**spec,'extended':True,'hint':spec['rule']+' Avval ega, yordamchi fe’l va asosiy shaklni alohida tekshiring.',
      'rows':'\n'.join(row+'|'+spec['rule'] for row in spec['rows'])}

# Later units reuse only the objective-compatible portions of the old lessons.
legacy_map={
'6-b':['en-g-perfect-past'], '6-d':['en-g-perfect-past'], '7-d':['en-g-past-perfect'],
'5-b':['en-g-future'],'3-d':['en-g-obligation'],'9-b':['en-g-passive'],'9-d':['en-g-passive'],
'8-b':['en-g-reported'],'8-d':['en-g-reported'],'5-d':['en-g-conditionals'],'7-b':['en-g-conditionals'],
'7-e':['en-g-gerund'],'3-b':['en-g-quantifiers'],'4-b':['en-g-comparison'],'4-d':['en-g-comparison']}

units=[]; objectives=[]; lessons={}; questions=[]; remediation={}
for unit in research['units']:
    units.append({**unit,'id':str(unit['id']),'lessons':[]})
for entry in research['lessons']:
    unit=next(u for u in units if u['id']==str(entry['unit']))
    short=f"{entry['unit']}-{entry['section'].lower()}"
    objective_id=entry['id']+'-objective'
    source={**entry['source'],'reference':f"SB {entry['unit']}{entry['section']} pp. "+'–'.join(map(str,entry['source']['pages']))}
    lesson={**entry,'unit':str(entry['unit']),'objectiveIds':[objective_id],'source':source,'implementation':'pending','questionCount':0,'legacyIds':legacy_map.get(short,[])}
    lesson.pop('originalActivityStatus',None)
    unit['lessons'].append(lesson)
    objectives.append({'id':objective_id,'lessonId':lesson['id'],'description':'; '.join(entry['objectives']),'skill':entry['skill'],'source':source})
    if short in grammar:
        g=grammar[short]; remediation[objective_id]=g['hint']; rows=[r.split('|') for r in g['rows'].splitlines()]
        examples=[{'en':r[0].replace('___',r[1]),'uz':r[4]} for r in rows[:3]]
        lessons[lesson['id']]={'original':True,'hook':g['contrast']+' Vaziyat va fe’l shakli orasida qanday bog‘lanish bor? Avval taxminingizni yozing.',
        'discovery':examples,'discoveryQuestion':'Misollardagi vaqt, yordamchi fe’l yoki ot sonini solishtiring. Qaysi o‘zgarish ma’noga ta’sir qildi?',
        'explanation':g['rule'],'structure':g['structure'],'exceptions':g['exception'],'contrast':g['contrast'],
        'commonMistake':{'wrong':rows[0][0].replace('___',rows[0][2]),'correct':examples[0]['en'],'why':g['hint']},
        'speaking':'Maktab va oilangizga oid to‘rtta yangi gap ayting. Bir odat yoki voqeani ayting, savol bering va inkor gap tuzing. Namunani ko‘chirmang.',
        'writing':'Do‘stingizga 60–90 so‘zli xabar yozing. Darsdagi qolipdan foydalanib maktabdagi kuningiz yoki bir voqeani tushuntiring. Kamida bir savol va bir inkor gap qo‘shing.',
        'rubric':['Vazifa va ma’no tushunarli','Maqsadli qolip mustaqil qo‘llangan','Fe’l va so‘z tartibi mos','Fikrlar bog‘langan; speakingda tushunarli talaffuz'],
        'referenceStatus':'reference-implementation' if not g.get('extended') else 'original-grammar-bank-editorial-review-pending','vocabulary':[]}
        for index,row in enumerate(rows):
            gap,answer,wrong,wrong2,meaning=row; full=gap.replace('___',answer); family=short+'-'+str(index)
            base={'objectiveId':objective_id,'family':family,'difficulty':1 if index<7 else 2 if index<15 else 3,'skill':'grammar','misconception':short+'-form-or-context','explanation':g['rule']+' '+g['hint'],'feedback':g['hint'],'source':source,'original':True}
            def add(kind,prompt,accepted,options=None,audio=None):
                q={**base,'id':f"sol-{short}-{index}-{kind}",'type':kind,'prompt':prompt,'accepted':accepted}
                if options:q['options']=options
                if audio:q['audio']=audio
                questions.append(q)
            if index<10:add('mc',gap,[answer],[answer,wrong,wrong2])
            else:add('gap',gap,[answer])
            if index<(14 if g.get('extended') else 8):add('error','Faqat belgilangan xatoni tuzating, ma’noni saqlang. To‘liq gap: '+gap.replace('___',wrong),[full])
            if 8<=index<16:add('transform','Berilgan so‘zlardan gap tuzing (barcha so‘zlarni ishlating): '+' / '.join(reversed(full.rstrip('.?!').split())),[full])
            if index<6:
                if g.get('extended'):add('transform','Shu so‘zlarning barchasi bilan gap tuzing: '+' / '.join(reversed(full.rstrip('.?!').split())),[full])
                else:add('translation','Inglizchaga tarjima qiling. Darsdagi gapga mos yozing: '+meaning,[full])
            if 6<=index<12 and not g.get('extended'):add('comprehension',full+' — Mos ma’noni tanlang.',[meaning],[meaning,rows[(index+5)%20][4],rows[(index+9)%20][4]])
            if 12<=index<18:
                if g.get('extended'):add('listening','Tinglang va tushirib qoldirilgan shaklni yozing: '+gap,[answer],audio={'kind':'original-device-tts','text':full})
                else:add('listening','Audiodagi gapning ma’nosini tanlang.',[meaning],[meaning,rows[(index+5)%20][4],rows[(index+9)%20][4]],{'kind':'original-device-tts','text':full})
            if 14<=index<20:add('application','Vaziyat: '+meaning+' Bo‘sh joyni to‘ldiring: '+gap,[answer])
        lesson['implementation']='reference-original'; lesson['questionCount']=60

# Nine unit-specific original listening environments. No source transcript is copied.
listening=[
('Gist · asosiy fikr','Bitta tanish so‘zga yopishmang. Kimning asosiy muammosi nima va u qanday yordam kutmoqda?',
 'Maya: I forgot my lines at rehearsal and everyone looked at me. Ben: That sounds embarrassing. You should practise with one friend first.',
 'Maya: I used to enjoy the school drama club, but yesterday I forgot my lines during rehearsal. Nobody laughed, yet I felt embarrassed. I wanted to leave the club. Ben: I forgot a song once, so I understand. You should practise with one friend before the next rehearsal. Maya: I thought the others were angry with me. Ben: They waited because they wanted to help. Ask the teacher for a short practice session. Maya: That sounds better than giving up. I will speak to her after lunch. I do not need a different hobby; I need a little more confidence.',
 'What is Maya mainly worried about?','Making a mistake in front of other people',['Buying a theatre ticket','Finding a new school'],'She forgot her lines and felt embarrassed; money and changing schools are not her problem.',
 'What does Ben advise?','Practise with a friend',['Leave the club immediately','Buy a new costume'],'Ben suggests a small practice step, not giving up.'),
('Keywords va antonymlar','Savoldagi so‘zning aynan o‘zini emas, sinonim yoki qarama-qarshi ma’noni ham kuting.',
 'Interviewer: Was the climb dangerous? Leo: People imagine it was risky, but our guide checked every rope. I felt safe.',
 'Interviewer: You climbed a steep hill on your holiday. Was it dangerous? Leo: Before we left, I expected a risky adventure. In fact, our guide tested the ropes and explained every step. I felt safe throughout the climb. The route was not short; we walked for almost four hours. The weather was cool rather than hot, so we carried light jackets. My brother wanted to race to the top, but the guide asked us to move slowly. The best part was not the view. It was discovering that I could stay calm when the path became narrow. Next time I would choose another guided walk, not climb alone.',
 'How did Leo feel during the climb?','Secure with the guide',['In constant danger','Extremely bored'],'Safe means secure; dangerous appears in the question, not as Leo’s conclusion.',
 'Which description matches the route?','Long and cool',['Short and hot','Short and freezing'],'Not short and cool rather than hot require meaning, not word matching.'),
('Predict · oldindan taxmin','Avval savollarni ko‘ring: mahsulot, narx, vaqt yoki auditoriya haqida qanday ma’lumot kerak?',
 'This Saturday, our film club opens its doors to teenagers. Bring a friend and try making a short animation.',
 'Do you enjoy films but want to do more than watch them? The Riverside Film Club is offering a free workshop for teenagers this Saturday. You will plan a story, record a short scene and add simple sound effects. You do not need an expensive camera; a phone is enough, and the club can lend one if you ask. The workshop starts at ten in the morning and finishes at one. Book a place by Friday evening because the room holds only twelve people. Parents may collect students at the main entrance. There is no competition and nobody needs acting experience. Come to learn how a small team can turn an idea into a film.',
 'Who is the advertisement mainly for?','Teenagers who want to make films',['Professional actors seeking work','Parents buying cameras'],'The speaker offers an introductory teenage workshop, not employment or products.',
 'What should listeners do before Friday evening?','Reserve a place',['Submit a completed film','Buy a professional camera'],'Book a place is the key action; equipment can be borrowed.'),
('Context · vaziyatni aniqlash','Ovozli matndagi joy, rollar va harakatlarni birlashtirib vaziyatni aniqlang.',
 'Please remain inside the visitor centre. The storm has brought down a tree beside the lake path.',
 'Good afternoon, visitors. This is an announcement from the park information desk. Heavy rain has made the lakeside path unsafe, and a tree has fallen near the wooden bridge. Please stay inside the visitor centre until a ranger checks the route. The café is open and drinking water is available by the entrance. The road back to town is clear, so anyone who wishes to leave can use the main gate. Do not follow the lakeside signs even if your walking app suggests that route. We will make another announcement in twenty minutes. The wildlife talk planned for two o’clock will take place here indoors rather than beside the lake.',
 'Where is this announcement most likely heard?','At a park visitor centre',['In an airport departure hall','In a classroom examination'],'Rangers, lake paths and visitor facilities identify the context.',
 'What should walkers avoid?','The lakeside route',['The main gate road','The indoor café'],'The fallen tree blocks the lake path; the road is explicitly clear.'),
('Signposting · fikr tuzilishi','Firstly boshlanishni, however qarama-qarshilikni, in conclusion yakunni ko‘rsatadi.',
 'Firstly, I wanted a job outdoors. However, I discovered that I also enjoyed helping customers.',
 'I changed my weekend job for three reasons. Firstly, the old shop was far from home and the bus journey took an hour. Secondly, I wanted to learn something new instead of putting the same products on shelves. The new job at a sports centre looked perfect. However, the first week was difficult because I did not know the booking system. My manager let me practise before the busy afternoon sessions. As a result, I became more confident with customers. In conclusion, the change helped me develop communication skills, although a new job did not solve every problem immediately. I still have to balance work with homework.',
 'What does however introduce?','A difficulty after the positive expectations',['A final summary of all points','The first reason for leaving'],'However signals contrast: the promising job was initially difficult.',
 'What is the speaker’s conclusion?','The change helped but did not solve everything',['The new job was perfect immediately','Schoolwork is no longer necessary'],'The final section balances development with remaining responsibilities.'),
('Emphatic stress · urg‘u','Urg‘ulangan so‘z qaysi muqobilni rad etayotganini aniqlang. Qurilma TTS’i urg‘uni ishonchli bermasa, bu subko‘nikma baholanmaydi.',
 'I said Tuesday, not Thursday. Please check the day on your ticket.',
 'Passenger: I have booked a coach to the science museum for Tuesday. Clerk: Let me check. Your ticket says Thursday, the fourteenth. Passenger: I asked for Tuesday, not Thursday. My class is visiting the museum on Tuesday morning. Clerk: I can change the booking, but the earlier coach is full. There is another service at ten. Passenger: That is fine. I need one student ticket, not an adult ticket. Clerk: Certainly. Please arrive fifteen minutes before departure and show this new ticket. Passenger: Thank you. I have checked the date and ticket type this time.',
 'Which detail does the passenger correct first?','The travel day',['The museum address','The number of passengers'],'Tuesday, not Thursday explicitly corrects the day. Synthetic playback does not prove stress perception.',
 'What ticket does the passenger need?','One student ticket',['Two adult tickets','One return flight'],'The second correction concerns student versus adult ticket.'),
('Targeted information · kerakli tafsilot','Tinglashdan oldin kim, qancha, qachon yoki qayerda kerakligini yozing; ortiqcha raqamlarni ajrating.',
 'I found a wallet at four, but I handed it in at half past four. The owner collected it at five.',
 'On Monday, I found a wallet outside the sports shop. It contained thirty pounds, a library card and an old bus ticket. I did not know the owner, but the library card had a name. The shop assistant suggested taking it to the information desk in the shopping centre. I arrived there at half past four, about thirty minutes after I found it. The owner collected the wallet at five. She offered me ten pounds, but I did not accept the reward. I asked her to put the money in the centre’s charity box instead. I was pleased that the library card had helped us return everything safely.',
 'At what time was the wallet handed in?','4:30',['4:00','5:00'],'Found, handed in and collected are three different events.',
 'How much money was in the wallet?','Thirty pounds',['Ten pounds','Forty pounds'],'Ten pounds was the offered reward, not the amount found.'),
('Paraphrase · qayta ifoda','Javob va audio bir ma’noni boshqa so‘zlar bilan aytishi mumkin. Kim nima qilganini o‘zgartirmang.',
 'The witness said the man left in a hurry. In other words, he went away very quickly.',
 'Officer: Tell me what happened outside the bookshop. Witness: A woman left her bag on a bench while she helped a child with a bicycle. A young man picked it up. At first, I thought he was stealing it because he walked away quickly. Officer: Did you speak to him? Witness: Yes. He explained that he was taking it to the bookshop counter so it would not get wet in the rain. The woman came back and thanked him. Officer: So the bag was returned? Witness: Yes. I was relieved, and I realised that leaving in a hurry does not always mean someone is doing something wrong.',
 'Which statement matches the witness’s final understanding?','The man intended to keep the bag safe',['The man admitted taking the money','The woman never recovered her bag'],'Taking it indoors to avoid rain paraphrases keeping it safe.',
 'How did the witness feel at the end?','No longer worried',['More suspicious than before','Angry about a broken bicycle'],'Relieved means no longer worried; the bicycle was background detail.'),
('Speaker intention · maqsad','So‘zlovchi shikoyat qilyaptimi, ogohlantiryaptimi, tavsiya qilyaptimi yoki uzr so‘rayaptimi?',
 'I bought these headphones yesterday, but the left side does not work. Could you replace them, please?',
 'Customer: I bought this small speaker here last week. It connects to my phone, but the sound stops after two minutes, even with a full battery. Assistant: Have you tried another phone? Customer: Yes. The same thing happened with my sister’s phone. I followed the instructions and charged it overnight. I would like a replacement because I need it for a school presentation on Friday. Assistant: I am sorry about the problem. We can test it now. If the fault is confirmed, we can replace it or give you a refund. Customer: Thank you. A replacement would be best if it works reliably.',
 'What is the customer’s main intention?','To report a fault and request a replacement',['To recommend the speaker to friends','To apologise for breaking the phone'],'The customer describes a repeated fault and asks for a remedy.',
 'What does the assistant offer after testing?','A replacement or refund if the fault is confirmed',['A free new phone immediately','A longer school presentation'],'The offer is conditional on confirming the fault.')]

vocab=[
 [('hobby','qiziqish'),('subject','fan'),('prefer','afzal ko‘rmoq'),('curly','jingalak'),('straight','tekis'),('jacket','kurtka')],
 [('embarrassed','xijolat bo‘lgan'),('relieved','yengil tortgan'),('disappointed','hafsalasi pir bo‘lgan'),('proud','faxrlangan'),('rather','ancha'),('extremely','nihoyatda')],
 [('cliff','qoya'),('valley','vodiy'),('waterfall','sharshara'),('steep','tik'),('narrow','tor'),('across','narigi tomoniga')],
 [('documentary','hujjatli film'),('audience','tomoshabinlar'),('plot','syujet'),('entertaining','qiziqarli'),('unfair','adolatsiz'),('advertisement','reklama')],
 [('storm','bo‘ron'),('flood','toshqin'),('temperature','harorat'),('freezing','juda sovuq'),('recycle','qayta ishlamoq'),('run out of','tugab qolmoq')],
 [('workplace','ish joyi'),('reliable','ishonchli'),('application','ariza'),('employee','xodim'),('unpaid','haq to‘lanmaydigan'),('ambition','katta maqsad')],
 [('attraction','diqqatga sazovor joy'),('departure','jo‘nash'),('accommodation','turar joy'),('sightseeing','diqqatga sazovor joylarni tomosha qilish'),('boarding pass','chiqish taloni'),('guidebook','yo‘lko‘rsatkich kitob')],
 [('refund','pulni qaytarish'),('receipt','chek'),('currency','valyuta'),('afford','qurbi yetmoq'),('save','pul jamg‘armoq'),('borrow','qarzga olmoq')],
 [('witness','guvoh'),('theft','o‘g‘irlik'),('suspect','gumondor'),('evidence','dalil'),('careless','e’tiborsiz'),('hopeful','umidvor')],
 [('invention','ixtiro'),('material','material'),('device','qurilma'),('plastic','plastmassa'),('depend on','bog‘liq bo‘lmoq'),('complain about','ustidan shikoyat qilmoq')]
]
for unit in units:
    n=0 if unit['id']=='intro' else int(unit['id'])
    for lesson in unit['lessons']:
        oid=lesson['objectiveIds'][0]; source=lesson['source']; skill=lesson['skill']
        if lesson['id'] not in lessons:
            # Start with objective-compatible existing explanations only, then expand
            # via independently authored content in the extension data file.
            old=next((t for t in legacy['topics'] if t['id'] in lesson['legacyIds']),None)
            material={'original':True,'hook':f"{unit['title']}: bu vaziyatda fikringizni inglizcha qanday aytasiz? Avval bitta taxmin yozing.",
              'discovery':[{'en':w,'uz':m} for w,m in vocab[n][:3]],'discoveryQuestion':'Misollarni guruhlang. Ma’no, so‘z shakli yoki vaziyatda qaysi farq muhim?',
              'explanation':old['rule'] if old else 'Maqsad: '+ '; '.join(lesson['objectives'])+'. Avval asosiy ma’noni aniqlang, so‘ng dalil bilan tushuntiring. Quyidagi asl PandaPrep vaziyatida yangi iboralarni qo‘llang.',
              'structure':old['pattern'] if old else '; '.join(lesson['objectives']),
              'exceptions':'Bitta mos so‘z yetarli dalil emas: gapning ma’nosi va vaziyatini ham tekshiring.',
              'contrast':old['examples'][0]['target'] if old else 'Avval o‘z fikringizni ayting; keyin sabab va bitta aniq misol bilan to‘ldiring.',
              'commonMistake':old['mistake'] if old else {'wrong':'Dalilsiz javob tanlash','correct':'Matn yoki vaziyatdan dalil topib javob berish','why':'Bir xil so‘z doim bir xil ma’noni bildirmaydi.'},
              'vocabulary':[{'en':w,'uz':m} for w,m in vocab[n]],
              'speaking':f"{lesson['title']}: maktab yoki oilangizga oid 45–60 soniyalik mustaqil javob ayting. Ikki sabab yoki tafsilot qo‘shing; darsdagi iboralarni ishlating.",
              'writing':f"{lesson['title']} maqsadiga mos 80–120 so‘z yozing. Kirish, ikki asosiy fikr va yakun qo‘shing. Qoralamangizni tekshiring.",
              'rubric':['Vazifa bajarilgan','Fikrlar dalil va misollar bilan bog‘langan','Darsning til maqsadi qo‘llangan','Ma’no va uslub tinglovchi/o‘quvchiga mos'],
              'referenceStatus':'original-foundation-needs-editorial-expansion'}
            if old: material['discovery']= [{'en':e['target'],'uz':e['meaning']} for e in old['examples']]
            lessons[lesson['id']]=material
        material=lessons[lesson['id']]
        if n>0:
            s=listening[n-1]
            material['listening']={'original':True,'strategy':s[0],'guidance':s[1],'warmup':s[2],'passage':s[3],
              'prediction':'Sarlavha va savolga qarab, qaysi ma’lumotni kutasiz? Javobdan oldin taxmin qiling.',
              'gist':{'prompt':s[4],'options':[s[5],*s[6]],'answer':s[5],'evidence':s[7]},
              'detail':{'prompt':s[8],'options':[s[9],*s[10]],'answer':s[9],'evidence':s[11]},
              'audio':{'kind':'original-device-tts','originalTextbookAudio':'unavailable','stressAssessment':False if n==6 else None},
              'speaking':'Asosiy vaziyatni o‘z so‘zlaringiz bilan qayta ayting va bir maslahat yoki yechim taklif qiling.'}
        if skill in ['vocabulary','word-skills']:
            for i,(word,meaning) in enumerate(vocab[n]):
                questions.append({'id':lesson['id']+'-v'+str(i),'objectiveId':oid,'family':lesson['id']+'-v'+str(i),'difficulty':1,'skill':'vocabulary','type':'gap','prompt':f"Inglizcha so‘zni yozing: {meaning}",'accepted':[word],'explanation':f"{word} — {meaning}. Yangi gapda qo‘llab ko‘ring.",'misconception':'vocabulary-meaning','feedback':'So‘zni ayting, ma’nosini eslang va birikmada ishlating.','source':source,'original':True})
        if skill=='listening':
            s=material['listening']
            for i,k in enumerate(['gist','detail']):
                item=s[k];questions.append({'id':lesson['id']+'-l'+str(i),'objectiveId':oid,'family':lesson['id']+'-l'+str(i),'difficulty':2,'skill':'listening-'+k,'type':'listening','prompt':item['prompt'],'options':item['options'],'accepted':[item['answer']],'audio':{'kind':'original-device-tts','text':s['passage']},'explanation':item['evidence'],'feedback':s['guidance'],'misconception':s['strategy'],'source':source,'original':True})
        lesson['questionCount']=sum(q['objectiveId']==oid for q in questions)
        if lesson['questionCount'] and lesson['implementation']=='pending':lesson['implementation']='original-foundation'
        remediation.setdefault(oid,material['explanation'])

supplements=[]
def supplement(sid,title,kind,reference,unit_ids):
    ls=[l for u in units if u['id'] in unit_ids for l in u['lessons']]
    supplements.append({'id':sid,'title':title,'skill':kind,'unit':'supplements','section':'','objectiveIds':[o for l in ls for o in l['objectiveIds']],
    'source':{'book':'Teacher’s Guide / Student’s Book / Workbook','edition':3,'reference':reference,'url':TG,'verification':'reference-verified-task-inspection-pending'},
    'implementation':'pending-source-tasks','questionCount':0,'textbookAudio':{'status':'unavailable'}})
for i,(title,page) in enumerate(zip(['The British','Robinson Crusoe','Screen exports','The English language','British entrepreneurs','Alcatraz','Wall Street','Sherlock Holmes','Computer pioneers'],range(108,117)),1):
    supplement(f'culture-{i}',title,'culture',f'Culture Bank {i}, SB p. {page}',[str(i)])
for i,(after,page) in enumerate(zip([2,4,6,8,9],[28,50,72,94,106]),1):
    supplement(f'exam-{i}',f'Exam Skills Trainer {i}','exam',f'SB pp. {page}–{page+1}; after unit {after}',[str(n) for n in range(1,after+1)])
for n,(start,gb) in enumerate(zip([16,28,38,50,60,72,82,94,104],range(124,141,2)),1):
    supplement(f'review-{n}',f'Unit {n} Review','review',f'Workbook pp. {start}–{start+1}',[str(n)])
    supplement(f'grammar-builder-{n}',f'Unit {n} Grammar Builder','builder',f'Grammar Builder practice reference SB p. {gb}',[str(n)])
for i,n in enumerate([1,3,5,7,9]):supplement(f'cumulative-{n}',f'Introduction–Unit {n} Cumulative Review','review',f'Workbook pp. {108+i*2}–{109+i*2}',['intro',*[str(k) for k in range(1,n+1)]])
supplement('vocabulary-builder','Vocabulary Builder','builder','SB pp. 117–121',[str(k) for k in range(1,10)])
supplement('grammar-builder-intro','Introduction Grammar Builder','builder','Grammar Builder practice reference SB p. 122',['intro'])
catalog={'id':'solutions-preint-third','title':'Solutions Pre-Intermediate','edition':'Third Edition','authors':research['course']['authors'],'cefr':'B1','contentLabel':'PandaPrep original · darslik maqsadlariga mos','sources':research['sources'],'units':units,'objectives':objectives,'supplements':supplements,'gaps':research['gaps'],'legacyMapping':legacy_map,'originalAudioStatus':'Device TTS only; original textbook recordings unavailable'}
OUT.mkdir(exist_ok=True)
(OUT/'catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
(OUT/'materials.json').write_text(json.dumps({'lessons':lessons,'questions':questions,'remediation':remediation},ensure_ascii=False,indent=2)+'\n')
print(f"Built {len(lessons)} lesson foundations, {len(questions)} original questions, {len(supplements)} tracked supplements.")
