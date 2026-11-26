// Learning logic is independent of React and of any particular player SDK.
export const SAMPLE_TEXT="What if I told you that sounding natural is not about saying more, but about reducing more?\nA lot of students think they have to sound perfect, but that's not actually how native speakers talk.";
export const RULES=[
 {id:'flap',name:'Flap T',short:'T → ɾ',color:'#3B82F6',ipa:'ɾ',example:'water · better · native',description:'Urg‘uli unli ortidan urg‘usiz bo‘g‘in kelganda Amerika inglizchasida T tilning tez tegib qaytishi bilan aytilishi mumkin. Bu aynan /d/ emas.',exceptions:'Har bir yozma unli orasidagi T o‘zgarmaydi. Urg‘u va lahja muhim.'},
 {id:'link',name:'Linking Sounds',short:'C‿V',color:'#F59E0B',ipa:'‿',example:'what if · not about · but about',description:'Undosh tovushdan keyingi unli tovush pauzasiz nutqda ulanadi. Tagchiziq ulanish joyini ko‘rsatadi.',exceptions:'Kuchli pauza yoki alohida urg‘uda ulanish bo‘lmasligi mumkin.'},
 {id:'coalesce',name:'T + Y / D + Y',short:'CH / J',color:'#A78BFA',ipa:'tʃ / dʒ',example:"don’t you · told you · natural",description:'Qo‘shni /t, d/ va /j/ tovushlari tabiiy nutqda /tʃ, dʒ/ga yaqinlashishi mumkin. Natural ichidagi /tʃ/ lug‘aviy talaffuzdir.',exceptions:'So‘zlar orasidagi o‘zgarish ixtiyoriy; natural kabi so‘z ichidagi tovush bilan farqlanadi.'},
 {id:'weak',name:'Weak Forms',short:'ə',color:'#FB7185',ipa:'ə',example:'to /tə/ · of /əv/ · have to /ˈhæftə/',description:'Urg‘usiz yordamchi so‘zlarda unli schwa /ə/ga qisqarishi mumkin. Original yozuv o‘zgarmaydi.',exceptions:'Urg‘u tushgan TO yoki OF kuchli shaklda aytiladi. Belgilar audio tasdig‘i emas.'},
 {id:'stress',name:'Stress & Rhythm',short:'ˈ',color:'#FBBF24',ipa:'ˈ',example:'SOUNDing · NATural',description:'Lug‘atdagi urg‘uli bo‘g‘inni ajrating. Gap urg‘usi va cho‘zilish faqat tinglab tasdiqlangandan keyin qo‘lda belgilanadi.',exceptions:'Matnning o‘zi gap urg‘usi yoki real cho‘zilishni aniqlamaydi.'},
 {id:'intonation',name:'Intonation & Emotion',short:'↗ ↘',color:'#22D3EE',ipa:'↗ / ↘',example:'savol ↗ · yakun ↘',description:'Ovozning ko‘tarilishi, pasayishi va pauzalarni tinglang. Real audio dalili bo‘lsa o‘zingiz belgi qo‘ying.',exceptions:'Har bir savolda ohang ko‘tarilmaydi. Avtomatik matn tahlili ohangni eshitmaydi.'},
 {id:'silent',name:'Silent Letters',short:'∅',color:'#94A3B8',ipa:'∅',example:'know · lamb · island · write · listen',description:'Lug‘atda tasdiqlangan jim harf yozuvda qoladi, lekin aytilmaydi. Kulrang harf ustiga bosib to‘liq IPA va izohni ko‘ring.',exceptions:'Faqat tekshirilgan so‘zlar belgilanadi. Yozuvga qarab yangi jim harf taxmin qilinmaydi.'},
 {id:'elision',name:'Contextual Elision',short:'(∅)',color:'#94A3B8',ipa:'(∅)',example:'next day: /t/ ayrim nutqda tushishi mumkin',description:'Ayrim tovushlar tez, bog‘langan nutqda vaziyatga qarab tushishi mumkin. Bu doimiy jim harf emas; tinglab tasdiqlash kerak.',exceptions:'Audio tasdig‘isiz avtomatik o‘chirilgan tovush belgisi qo‘yilmaydi.'},
 {id:'r',name:'American R',short:'ɹ',color:'#A78BFA',ipa:'ɹ',example:'more · rabbit · word · world',description:'Amerika /ɹ/ tovushida til tanglayga urilmaydi: tilni yengil buking yoki markazini ko‘taring, labni biroz yumaloqlang. O‘zbekcha titroq R bilan farqlanadi.',exceptions:'Bu tomoqdan chiqadigan R emas. Faqat lug‘atdagi R mosligi belgilanadi.'}
];
const ruleMap=new Map(RULES.map(r=>[r.id,r]));
// Curated grapheme/phoneme alignment. No blanket spelling-based silent-letter rules.
const lexicon={
 know:{ipa:'noʊ',silent:[[0,1]],first:'n',last:'v'},knows:{ipa:'noʊz',silent:[[0,1]],first:'n',last:'z'},knew:{ipa:'nuː',silent:[[0,1]],first:'n',last:'v'},
 lamb:{ipa:'læm',silent:[[3,4]],first:'l',last:'m'},island:{ipa:'ˈaɪlənd',silent:[[1,2]],first:'v',last:'d'},write:{ipa:'raɪt',silent:[[0,1]],r:[[1,2]],first:'r',last:'t'},
 listen:{ipa:'ˈlɪsən',silent:[[3,4]],first:'l',last:'n'},castle:{ipa:'ˈkæsəl',silent:[[3,4]],first:'k',last:'l'},answer:{ipa:'ˈænsɚ',silent:[[3,4]],first:'v',last:'r'},
 water:{ipa:'ˈwɔːt̬ɚ',flap:[[2,3]],first:'w',last:'r'},better:{ipa:'ˈbet̬ɚ',flap:[[2,4]],first:'b',last:'r'},matter:{ipa:'ˈmæt̬ɚ',flap:[[2,4]],first:'m',last:'r'},native:{ipa:'ˈneɪt̬ɪv',flap:[[2,3]],first:'n',last:'v'},
 natural:{ipa:'ˈnætʃɚəl',coalesce:[[2,3]],stress:[[0,3]],first:'n',last:'l'},situation:{ipa:'ˌsɪtʃuˈeɪʃən',coalesce:[[2,3]],first:'s',last:'n'},
 more:{ipa:'mɔːr',r:[[2,3]],first:'m',last:'r'},rabbit:{ipa:'ˈræbɪt',r:[[0,1]],first:'r',last:'t'},word:{ipa:'wɝːd',r:[[2,3]],first:'w',last:'d'},world:{ipa:'wɝːld',r:[[2,3]],first:'w',last:'d'},speakers:{ipa:'ˈspiːkɚz',r:[[6,7]],first:'s',last:'z'},
 what:{ipa:'wʌt',first:'w',last:'t'},if:{ipa:'ɪf',first:'v',last:'f'},not:{ipa:'nɑːt',first:'n',last:'t'},about:{ipa:'əˈbaʊt',first:'v',last:'t'},but:{ipa:'bʌt',first:'b',last:'t'},actually:{ipa:'ˈæktʃuəli',first:'v',last:'v'},
 told:{ipa:'toʊld',first:'t',last:'d'},you:{ipa:'juː',first:'j',last:'v'},"don't":{ipa:'doʊnt',first:'d',last:'t'},got:{ipa:'ɡɑːt',first:'g',last:'t'},lot:{ipa:'lɑːt',first:'l',last:'t'},of:{ipa:'əv',first:'v',last:'v'},to:{ipa:'tə',first:'t',last:'v'},have:{ipa:'hæv',first:'h',last:'v'},sounding:{ipa:'ˈsaʊndɪŋ',stress:[[0,5]],first:'s',last:'ŋ'}
};
export function analyzePronunciation(text,cueId='text'){
 if(typeof text!=='string'||text.length>16000)throw Error('Matn 16 000 belgidan oshmasin.');
 const tokens=[...text.matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)*/g)].map(m=>({word:m[0],key:m[0].toLowerCase().replaceAll('’',"'"),start:m.index,end:m.index+m[0].length})),annotations=[];
 const add=(token,rule,start,end,ipa,source='dictionary',confidence='high',note='')=>annotations.push({id:`${cueId}-${rule}-${token.start+start}-${annotations.length}`,cueId,start:token.start+start,end:token.start+end,ruleId:rule,ipa,source,confidence,explanation:note||ruleMap.get(rule).description,corrected:false});
 for(let i=0;i<tokens.length;i++){
  const t=tokens[i],entry=lexicon[t.key],next=tokens[i+1],n=next&&lexicon[next.key],joined=next&&/^\s+$/.test(text.slice(t.end,next.start));
  if(entry)for(const category of ['silent','flap','coalesce','stress','r'])for(const [a,b] of entry[category]||[])add(t,category,a,b,entry.ipa,category==='flap'?'rule-prediction':'dictionary',category==='flap'?'medium':'high',category==='silent'?`“${t.word}” /${entry.ipa}/: belgilangan harf doimiy jim; yozuv saqlanadi. Bu tez nutqdagi ixtiyoriy elision emas.`:'');
  if(joined&&entry&&n&&!['know','knew','you','to','actually'].includes(t.key)&&n.first==='v'){
   const tail={lamb:[2,3],write:[3,4],native:[4,5],have:[2,3],more:[2,3]}[t.key]||[Math.max(0,t.word.length-1),t.word.length];
   add(t,'link',tail[0],tail[1],`${entry.ipa}‿${n.ipa}`,'rule-prediction','medium');
  }
  if(joined&&next.key==='you'&&['told',"don't",'got'].includes(t.key))add(t,'coalesce',t.word.length-1,next.end-t.start,t.key==='told'?'dʒ':'tʃ','rule-prediction','medium','So‘z chegarasidagi ixtiyoriy qo‘shilish. Sekin, alohida yoki urg‘uli nutqda asl tovushlar saqlanishi mumkin.');
  if(['to','of'].includes(t.key)&&t.word===t.word.toLowerCase()&&i>0&&i<tokens.length-1)add(t,'weak',0,t.word.length,t.key==='to'?'tə':'əv','rule-prediction','medium');
  if(joined&&t.key==='have'&&next.key==='to')add(t,'weak',2,next.end-t.start,'ˈhæftə','rule-prediction','medium','“Have to” majburiyat ma’nosida, urg‘usiz tabiiy nutqda /ˈhæftə/ bo‘lishi mumkin.');
 }
 return {text,annotations,tokens:tokens.map(t=>({...t,ipa:lexicon[t.key]?.ipa||null})),notice:'Lug‘at + kontekstga asoslangan tahlil. Audio tinglab tekshirilmagan; gap urg‘usi, ohang va elision avtomatik taxmin qilinmaydi.'};
}
export function validateAnnotations(text,annotations){
 if(!Array.isArray(annotations)||annotations.length>500)throw Error('Belgilashlar juda ko‘p.');
 const boundary=index=>!(index>0&&index<text.length&&text.charCodeAt(index-1)>=0xD800&&text.charCodeAt(index-1)<=0xDBFF&&text.charCodeAt(index)>=0xDC00&&text.charCodeAt(index)<=0xDFFF);
 if(annotations.some(a=>a&&(!boundary(a.start)||!boundary(a.end))))throw Error('Unicode belgining o‘rtasidan ajratib bo‘lmaydi.');
 return annotations.map((a,i)=>{if(!a||!Number.isInteger(a.start)||!Number.isInteger(a.end)||a.start<0||a.end<=a.start||a.end>text.length||!ruleMap.has(a.ruleId))throw Error('Harf oralig‘i yoki qoida noto‘g‘ri.');return {id:String(a.id||'manual-'+i).slice(0,100),cueId:String(a.cueId||'text').slice(0,80),start:a.start,end:a.end,ruleId:a.ruleId,ipa:String(a.ipa||'').slice(0,180),source:['dictionary','rule-prediction','user','audio-confirmed'].includes(a.source)?a.source:'user',confidence:['high','medium','low'].includes(a.confidence)?a.confidence:'low',explanation:String(a.explanation||'').slice(0,1000),corrected:!!a.corrected}});
}
export function annotationSegments(text,annotations){
 const valid=validateAnnotations(text,annotations),points=[...new Set([0,text.length,...valid.flatMap(a=>[a.start,a.end])])].sort((a,b)=>a-b);
 return points.slice(0,-1).map((start,i)=>({start,end:points[i+1],text:text.slice(start,points[i+1]),annotations:valid.filter(a=>a.start<=start&&a.end>=points[i+1])}));
}
export function parseTimestamp(value){
 if(typeof value==='number')return Number.isFinite(value)&&value>=0?value:NaN;
 const parts=String(value).trim().replace(',','.').split(':');
 if(parts.length>3||parts.some(p=>!/^\d+(?:\.\d+)?$/.test(p)))return NaN;
 if(parts.length>1&&parts.slice(1).some(p=>Number(p)>=60))return NaN;
 return parts.reduce((total,p)=>total*60+Number(p),0);
}
export function formatTimestamp(value){const v=Math.max(0,Number(value)||0);return `${Math.floor(v/60).toString().padStart(2,'0')}:${(v%60).toFixed(3).padStart(6,'0')}`}
export function parseTranscript(raw){
 if(typeof raw!=='string'||!raw.trim()||raw.length>1000000)throw Error('Subtitr bo‘sh yoki juda katta (1 MB gacha).');
 const text=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n'),cues=[];
 if(text.includes('-->')){
  for(const block of text.split(/\n\s*\n/)){
   const lines=block.split('\n'),index=lines.findIndex(l=>l.includes('-->'));if(index<0)continue;
   const pair=lines[index].trim().split(/\s+-->\s+/),start=parseTimestamp(pair[0]),end=parseTimestamp(pair[1]?.split(/\s+/)[0]);
   const content=lines.slice(index+1).join('\n').replace(/<[^>]*>/g,'').trim();
   if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!content)throw Error('Subtitr vaqti yoki matni noto‘g‘ri.');
   cues.push({id:'cue-'+cues.length,start,end,text:content,originalText:content,annotations:[]});
  }
 }else if(/^\s*\[?\d{1,2}:\d{2}/m.test(text)){
  for(const line of text.split('\n').filter(l=>l.trim())){const m=line.match(/^\s*\[?(\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d+)?)\]?\s+(.+)$/);if(!m)throw Error('Har bir timestamp qatorida vaqt va matn bo‘lsin.');const start=parseTimestamp(m[1]);if(!Number.isFinite(start))throw Error('Timestamp noto‘g‘ri.');cues.push({id:'cue-'+cues.length,start,end:null,text:m[2],originalText:m[2],annotations:[]})}
  cues.forEach((c,i)=>{c.end=cues[i+1]?.start??null;if(c.end!==null&&c.end<=c.start)throw Error('Vaqtlar o‘sish tartibida bo‘lsin.')});
 }else{
  for(const sentence of text.match(/[^.!?\n]+[.!?]?/g)||[]){const content=sentence.trim();if(content)cues.push({id:'cue-'+cues.length,start:null,end:null,text:content,originalText:content,annotations:[]})}
 }
 if(!cues.length||cues.length>5000)throw Error('1–5000 ta subtitr qatorini kiriting.');
 return cues.sort((a,b)=>(a.start??0)-(b.start??0));
}
export function activeCue(cues,time,offset=0){return cues.findIndex(c=>c.start!==null&&c.end!==null&&time>=c.start+offset&&time<c.end+offset)}
export function parseVideoUrl(raw){
 let url;try{url=new URL(String(raw).trim())}catch{throw Error('To‘liq video havolasini kiriting.');}
 if(url.username||url.password||!['https:','http:'].includes(url.protocol)||(url.protocol==='http:'&&!['localhost','127.0.0.1'].includes(url.hostname)))throw Error('Xavfsiz HTTPS video havolasi kerak.');
 const host=url.hostname.toLowerCase(),yt=['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'];
 if(yt.includes(host)||host==='youtu.be'||host==='www.youtu.be'){
  const id=host.endsWith('youtu.be')?url.pathname.split('/')[1]:url.searchParams.get('v')||url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
  if(!id||!/^[\w-]{11}$/.test(id))throw Error('YouTube video ID topilmadi.');
  const stamp=url.searchParams.get('t')||url.searchParams.get('start')||url.hash.match(/t=([^&]+)/)?.[1]||'0';
  let start=0;if(/^\d+(?:\.\d+)?$/.test(stamp))start=Number(stamp);else{const m=stamp.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);if(m)start=Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0)}
  return {provider:'youtube',id,url:'https://www.youtube.com/watch?v='+id,start,thumbnail:'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'};
 }
 if(['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(host)){
  const id=url.pathname.match(/(?:^|\/)(\d{5,12})(?:\/|$)/)?.[1];if(!id)throw Error('Vimeo video ID topilmadi.');
  return {provider:'vimeo',id,url:url.href,start:0};
 }
 if(/\.(?:mp4|webm)$/i.test(url.pathname))return {provider:'html5',id:url.href,url:url.href,start:0};
 throw Error('YouTube, Vimeo yoki bevosita MP4/WebM havolasini kiriting.');
}
export class ABLoopEngine{
 constructor(adapter,{onChange=()=>{},onRepetition=()=>{},now=()=>performance.now(),delay=ms=>new Promise(r=>setTimeout(r,ms))}={}){this.adapter=adapter;this.onChange=onChange;this.onRepetition=onRepetition;this.now=now;this.delay=delay;this.state={status:'stopped',completed:0,target:5,a:0,b:0,gap:0};this.epoch=0;this.busy=false;this.busyEpoch=-1;this.armed=false;this.last=null;}
 emit(){this.onChange({...this.state});return {...this.state}}
 configure({a,b,target=5,gap=0,reset=true,duration=Infinity}){
  if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b-a<.15||b>duration+.05||target!==null&&(!Number.isInteger(target)||target<1||target>10000)||!Number.isFinite(gap)||gap<0||gap>60)throw Error('A < B, oraliq kamida 0,15 s; takrorlar 1–10000; tanaffus 0–60 s bo‘lsin.');
  this.epoch++;this.armed=false;this.state={...this.state,a,b,target,gap,completed:reset?0:this.state.completed,status:'stopped',error:undefined};return this.emit();
 }
 async seekStart(epoch){
  await this.adapter.seek(this.state.a);
  if(epoch!==this.epoch)return false;
  // A paused iframe can keep reporting buffering until play is requested.
  // Resume first, then confirm that the seek really reached the interval.
  await this.adapter.play();if(epoch!==this.epoch)return false;
  for(let i=0;i<100;i++){
   if(epoch!==this.epoch)return false;const s=await this.adapter.snapshot();if(epoch!==this.epoch)return false;
   if(!s.seeking&&!s.buffering&&s.playing&&!s.ended&&s.time>=this.state.a-.3&&s.time<this.state.b-.035){this.last={time:s.time,at:this.now()};this.armed=true;return true}
   await this.delay(100);
  }
  throw Error('Video qayta ijro etilmadi. Playerning Play tugmasini bosib, loopni yana boshlang.');
 }
 async start(reset=true){const epoch=++this.epoch;if(this.state.b<=this.state.a)throw Error('Avval A va B ni belgilang.');if(reset)this.state.completed=0;this.state.error=undefined;if(this.state.target!==null&&this.state.completed>=this.state.target){this.state.status='completed';this.emit();await this.adapter.pause();return}this.state.status='seeking';this.emit();try{if(!await this.seekStart(epoch))return;if(epoch!==this.epoch)return;this.state.status='running';this.emit()}catch(e){if(epoch===this.epoch){this.state.status='error';this.state.error=e.message;this.emit()}throw e}}
 async tick(snapshot){
  if(this.busy&&this.busyEpoch===this.epoch||this.state.status!=='running')return;this.busy=true;const epoch=this.epoch;this.busyEpoch=epoch;
  try{
   const s=snapshot||await this.adapter.snapshot();if(epoch!==this.epoch)return;
   if(s.buffering||s.seeking){this.last=null;if(s.seeking)this.armed=false;return}
   if(!s.playing&&!s.ended){this.last=null;return}
   const at=this.now(),last=this.last;this.last={time:s.time,at};
   if(last&&(s.time<last.time-.25||s.time-last.time>Math.max(1.1,(at-last.at)/1000*(s.rate||1)+.8)))this.armed=false;
   if(s.time<this.state.a-.3||!this.armed){this.state.status='seeking';this.emit();if(!await this.seekStart(epoch))return;if(epoch===this.epoch){this.state.status='running';this.emit()}return}
   if(s.time<this.state.b-.035)return;
   this.armed=false;this.state.completed++;this.onRepetition({completed:this.state.completed,a:this.state.a,b:this.state.b});
   await this.adapter.pause();if(epoch!==this.epoch)return;
   if(this.state.target!==null&&this.state.completed>=this.state.target){this.state.status='completed';this.emit();return}
   this.state.status='gap';this.emit();if(this.state.gap)await this.delay(this.state.gap*1000);if(epoch!==this.epoch)return;
   this.state.status='seeking';this.emit();if(!await this.seekStart(epoch))return;if(epoch===this.epoch){this.state.status='running';this.emit()}
  }catch(e){if(epoch===this.epoch){this.state.status='error';this.state.error=e.message;this.emit()}}finally{if(this.busyEpoch===epoch)this.busy=false}
 }
 async pause(){this.epoch++;this.armed=false;this.state.status='paused';this.emit();await this.adapter.pause()}
 resume(){return this.start(false)}
 stop(){this.epoch++;this.armed=false;this.last=null;this.state.status='stopped';this.emit();return Promise.resolve(this.adapter.pause()).catch(()=>{})}
 manualSeek(){this.epoch++;this.armed=false;this.last=null;this.state.status='paused';this.emit()}
 reset(){this.state.completed=0;return this.emit()}
 destroy(){this.epoch++;this.state.status='stopped';this.armed=false;this.onChange=()=>{};this.onRepetition=()=>{}}
}
export function compareWords(reference,spoken){
 const words=s=>(s.toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g)||[]),a=words(reference),b=words(spoken),dp=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));
 for(let i=0;i<=a.length;i++)dp[i][0]=i;for(let j=0;j<=b.length;j++)dp[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
 const missing=[],extra=[];let i=a.length,j=b.length;
 while(i||j){if(i&&j&&dp[i][j]===dp[i-1][j-1]+(a[i-1]===b[j-1]?0:1)){if(a[i-1]!==b[j-1]){missing.unshift(a[i-1]);extra.unshift(b[j-1])}i--;j--}else if(i&&dp[i][j]===dp[i-1][j]+1){missing.unshift(a[--i])}else extra.unshift(b[--j])}
 return {missing,extra,note:'Bu STT matn taqqoslashidir. Talaffuz, aksent, urg‘u yoki ohang bahosi emas.'};
}
