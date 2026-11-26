"""Put original Solutions-aligned content in the EXISTING PandaPrep lesson UI.

No new screens, avatars, styles or playback components are introduced here.
Old IDs remain archived for saved runs/history; the old 16 cards are not listed.
"""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
catalog=json.loads((ROOT/'src/solutions/catalog.json').read_text())
materials=json.loads((ROOT/'src/solutions/materials.json').read_text())
content=json.loads((ROOT/'src/language-content.json').read_text())
archive=json.loads((ROOT/'src/legacy-language-content.json').read_text())
old_topics=[t for t in content['topics'] if t.get('curriculum')=='en' and not t['id'].startswith('solutions-')]
old_ids={t['id'] for t in old_topics}
for field,values in [('topics',old_topics),('questions',[q for q in content['questions'] if q['topic'] in old_ids])]:
    seen={v['id'] for v in archive[field]}
    archive[field].extend(v for v in values if v['id'] not in seen)

def extra_form(answer,options):
    forms={'is':'being','are':'being','was':'been','were':'been','am':'being','a':'many','an':'many','the':'many',
      'has':'had to','have':'having','had':'having','for':'until to','since':'during of','been':'being','be':'been',
      'would':'would to','could':'could to','must':'musts','some':'an','any':'an'}
    for value in [forms.get(answer),answer+' to',answer+' be','to '+answer,'be '+answer,'being '+answer]:
        if value and value.lower() not in {x.lower() for x in options}:return value
    raise ValueError('Missing diagnostic distractor: '+answer)

def question(lesson,suffix,prompt,passage,options,explanation,kind='recognition'):
    assert len(options)==4 and len(set(options))==4,(lesson['id'],suffix,options)
    correct=sum(map(ord,lesson['id']+suffix))%4
    options=options[1:correct+1]+options[:1]+options[correct+1:]
    return {'id':lesson['id']+'-classic-'+suffix,'topic':lesson['id'],'curriculum':'en','section':'rw','prompt':prompt,
      'passage':passage,'options':options,'correct':correct,'explanation':explanation,'difficulty':'easy' if kind=='recognition' else 'medium',
      'solutions':{'edition':3,'unit':lesson['unit'],'section':lesson['section'],'source':lesson['source'],
        'objectiveIds':lesson['objectiveIds'],'original':True,'testedSkill':lesson['skill'],'evidenceType':kind,
        'family':lesson['id']+':context:'+suffix.split('-')[0],'misconception':lesson['id']+'-meaning-or-form','validation':'authored-and-structurally-validated; editorial review pending'}}

topics=[];questions=[]
for unit in catalog['units']:
 for lesson in unit['lessons']:
    if lesson['skill']!='grammar':continue
    material=materials['lessons'][lesson['id']]
    grammar=lesson['skill']=='grammar'
    new={'id':lesson['id'],'curriculum':'en','section':'rw','title':('Intro' if unit['id']=='intro' else 'Unit '+unit['id'])+lesson['section']+' · '+lesson['title'],
      'subtitle':'; '.join(lesson['objectives']),'chapter':len(topics)+1,'page':lesson['source'].get('pages',[None])[0],
      'legacy':False,'group':'syntax' if (unit['id'],lesson['section']) in [('intro','D'),('3','B'),('4','B'),('4','D'),('8','B'),('8','D'),('9','B'),('9','D')] else 'verbs','level':'B1','unit':unit['id'],'skill':lesson['skill'],
      'rule':material['explanation'],'pattern':material['structure'],
      'points':[material['contrast'],material['exceptions'],
        'Avval taxmin qiling: '+material['hook'],
        'O‘zingizga yaqin vaziyat tanlang: maktab, do‘stlar, sport yoki texnologiya. Javobingizning sababini tushuntiring.'],
      'examples':[{'target':e['en'],'meaning':e['uz'],'reason':material['explanation']} for e in material['discovery']],
      'mistake':{'wrong':material['commonMistake']['wrong'],'correct':material['commonMistake']['correct'],
        'reason':material['commonMistake'].get('why',material['commonMistake'].get('reason',material['explanation']))},
      'tip':material['explanation'],'source':lesson['source'],'productionTask':{'speaking':material['speaking'],'writing':material['writing']}}
    topics.append(new)
    objective=lesson['objectiveIds'][0]
    if grammar:
        # Twenty original contexts, three different reasoning tasks each. Same
        # classic four answer cards, check button, GIF reactions and results.
        qs=[q for q in materials['questions'] if q['objectiveId']==objective]
        families=list(dict.fromkeys(q['family'] for q in qs))
        for n,family in enumerate(families):
            group=[q for q in qs if q['family']==family]
            seed=next(q for q in group if q['type'] in ['mc','gap'])
            answer=seed['accepted'][0]; gap=seed['prompt']; full=gap.replace('___',answer)
            error=next((q for q in group if q['type']=='error'),None)
            if seed.get('options'):wrong1,wrong2=seed['options'][1:3]
            elif error:
                broken=error['prompt'].split('To‘liq gap: ',1)[-1].split('To‘liq gapni yozing: ',1)[-1]
                before,after=gap.split('___',1)
                wrong1=broken[len(before):len(broken)-len(after) if after else None]
                wrong2=extra_form(answer,[answer,wrong1])
            else:
                wrong1=extra_form(answer,[answer]);wrong2=extra_form(answer,[answer,wrong1])
            wrong3=extra_form(answer,[answer,wrong1,wrong2])
            variants=[answer,wrong1,wrong2,wrong3]
            explanation=seed['explanation']+' Namuna: '+full
            questions.append(question(lesson,str(n)+'-gap','Kontekst va darsdagi qolipga mos shaklni tanlang.',gap,variants,explanation))
            full_options=[gap.replace('___',x) for x in variants]
            questions.append(question(lesson,str(n)+'-repair','Xatoni tuzating. Ma’noni saqlagan to‘g‘ri gapni tanlang.',full_options[1],full_options,explanation,'error-correction'))
            questions.append(question(lesson,str(n)+'-build','Berilgan so‘zlardan grammatik jihatdan to‘g‘ri gapni toping.',' / '.join(reversed(full.rstrip('.?!').split())),full_options,explanation,'application'))
    elif lesson['skill'] in ['vocabulary','word-skills']:
        words=material['vocabulary']
        for i,v in enumerate(words):
            alternatives=[words[(i+j)%len(words)]['uz'] for j in range(1,4)]
            questions.append(question(lesson,str(i),'So‘z yoki birikmaning kontekstdagi asosiy ma’nosini tanlang.',v['en'],[v['uz'],*alternatives],v['en']+' — '+v['uz']+'. Endi o‘zingiz haqingizda bitta gap tuzing.'))
    elif lesson['skill']=='listening':
        # Listening itself remains in Shadowing Studio. Do not mislabel a text
        # question as evidence that the learner has listened to audio.
        l=material['listening'];new['rule']=l['guidance']+' Asl Oxford yozuvi olinmagan. Quyida original PandaPrep matni bo‘yicha ma’noni tekshirasiz; haqiqiy tinglash uchun Shadowing Studio’dan foydalaning.'
        new['pattern']=l['strategy'];new['examples']=[{'target':l['warmup'],'meaning':l['guidance'],'reason':'Original PandaPrep dialogi; Oxford transkripti emas.'}]
        for i,key in enumerate(['gist','detail']):
            item=l[key];opts=item['options']+['The passage does not provide any information about this.']
            questions.append(question(lesson,str(i),'Matn bo‘yicha javob bering (audio bahosi emas): '+item['prompt'],l['passage'],opts,item['evidence'],'text-comprehension'))
    else:
        # Skill production needs human review; these tasks teach planning and
        # evidence rather than claiming to score independent speech/writing.
        tasks=[
          ('Vazifani boshlashda eng foydali ish qaysi?','Maqsad va tinglovchi/o‘quvchini aniqlash',['Matnni tushunmay yodlash','Faqat eng uzun variantni tanlash','Vazifaga aloqasiz gaplar bilan hajmni to‘ldirish'],'Vazifa maqsadi va auditoriya tanlangan til hamda uslubni boshqaradi.'),
          ('Javobingizni qanday kuchaytirasiz?','Aniq sabab va vaziyatga mos misol qo‘shish',['Bir xil fikrni qayta-qayta yozish','Barcha gaplarni uzundan uzoq qilish','Bilmagan faktlarni ishonchli qilib aytish'],'Dalil va misol fikringizni tushunarli qiladi. Bilmagan ma’lumotni uydirmang.'),
          ('Tushunmagan joyingiz bo‘lsa nima qilasiz?','Kontekst va dalilni tekshirib, aniq savol berish',['Tasodifiy taxminni fakt sifatida yozish','Mashqni butunlay tashlash','Har bir gapga bir xil javob berish'],'Xato o‘rganish uchun ma’lumot beradi; aynan qaysi ma’no yetishmayotganini aniqlang.'),
          ('Mustaqil javobdan oldin qaysi tekshiruv muhim?','Ma’no, tuzilish va vazifa talablariga qayta qarash',['Faqat so‘zlar soniga qarash','Faqat chiroyli shrift tanlash','Namunaning har bir so‘zini ko‘chirish'],'Mustaqil til qo‘llash namuna ko‘chirishdan ko‘ra ma’no va vazifaga moslikni talab qiladi.')]
        for i,(prompt,right,wrong,why) in enumerate(tasks):questions.append(question(lesson,str(i),prompt,'Maqsad: '+lesson['title']+' — '+'; '.join(lesson['objectives']),[right,*wrong],why,'learning-strategy'))
    new['practiceCount']=min(20,len([q for q in questions if q['topic']==new['id']]))
content['topics']=[t for t in content['topics'] if t.get('curriculum')!='en']+topics
content['questions']=[q for q in content['questions'] if q.get('curriculum')!='en']+questions
(ROOT/'src/legacy-language-content.json').write_text(json.dumps(archive,ensure_ascii=False,indent=2)+'\n')
(ROOT/'src/language-content.json').write_text(json.dumps(content,ensure_ascii=False,indent=2)+'\n')
print(f'Published {len(topics)} Solutions topic cards and {len(questions)} original classic-format questions in existing UI; archived {len(old_topics)} prior topics.')
