// Shared by peer calls and Panda. Records contain no audio or transcript.
export const SPEAKING_BLOCK_MS=24*60*60*1000;
export const normalizeSpeech=value=>String(value||'').normalize('NFKC').toLowerCase()
 .replace(/[ʻʼ‘’`´']/gu,'').replace(/[\p{P}\p{S}\s]+/gu,' ').trim();
// Use an explicit alphabet, so Cyrillic input cannot accidentally become Latin noise.
const cyrillic={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'j',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'x',ц:'ts',ч:'ch',ш:'sh',щ:'sh',ъ:'',ы:'i',ь:'',э:'e',ю:'yu',я:'ya',қ:'q',ғ:'g',ў:'o',ҳ:'h'};
const uzbekText=value=>normalizeSpeech(value).replace(/[а-яёқғўҳ]/gu,char=>cyrillic[char]??char);
const uzbekWords=new Set('salom assalomu alaykum assalomu alaykum qalaysan qalaysiz qalesan qalesiz ahvoling ahvolingiz yaxshimisiz yaxshimisan yaxshiman rahmat raxmat salomat xayr hayr nima nimani nega qachon qayerda qayerdan qayerga qanday qanaqa qani men sen siz biz ular bilan uchun kerak yaxshi yomon emas ham bugun ertaga kecha hozir menga senga sizga mening sening sizning bizning hamma uzbekcha ozbekcha gaplash gaplashamiz gapir gapiryapman gapiraman gaplashaman boldi boladi bolmaydi bolmayapti yoq qilaman qildim qilyapman tushundim tushunmadim bilaman bilmayman maktabga boryapman boraman kelyapman kelaman'.split(' '));
export const soundsUzbek=text=>uzbekText(text).split(' ').some(word=>uzbekWords.has(word));

export function speechLanguage(text,language){
 if(soundsUzbek(text))return 'other';
 const letters=[...text].filter(char=>/\p{L}/u.test(char));
 if(!letters.length)return 'unknown';
 const fraction=script=>letters.filter(char=>script.test(char)).length/letters.length;
 if(language==='ar')return fraction(/\p{Script=Arabic}/u)>=.7?'target':'other';
 return fraction(/\p{Script=Latin}/u)>=.8?'target':'other';
}
export const rewardableSentence=text=>{const words=text.trim().split(/\s+/u);return words.length>=2&&words.length<=32&&[...text].filter(char=>/\p{L}/u.test(char)).length>=5};

export function clearSpeakingAbuse(text){
 const normalized=uzbekText(text),arabic=normalizeSpeech(text).replace(/[\u064b-\u065f\u0670]/gu,'');
 // Translation, reporting and word-meaning questions are classroom discussion.
 if(/\b(translate|translation|meaning|means|mean|quoted|quoting|said|reported|tarjima|manosi|anglatadi|dedi|iqtibos)\b/u.test(normalized)||/ما معنى|ماذا يعني|ترجم|قال|اقتباس/u.test(arabic))return false;
 if(/\b(you(?:re| are)? (?:an? |a )?(?:fucking )?(?:idiot|moron|asshole|bastard)|fuck you|shut (?:the fuck )?up|sen (?:juda )?(?:ahmoq|axmoq|tentak|jinni)|(?:ahmoq|axmoq|tentak|jinni)san)\b/u.test(normalized))return true;
 if(/\b(?:fuck|fucking|shit|bitch|siktir|sikaman|sikdim|sikay|sikish|sik|yebat|blyat|pizda|suka)\b/u.test(normalized))return true;
 return /(?:^|\s)(?:أنت|انت|انتي|أنتِ|يا)\s+(?:غبي|غبية|أحمق|احمق|حمار|كلب|حقير)(?:\s|$)/u.test(arabic);
}

export async function blockSpeakingAccount(db,learnerId,time){
 return db.change('moderation:learner:'+learnerId,value=>({until:Math.max(Number(value?.until)||0,time+SPEAKING_BLOCK_MS),reason:'inappropriate_language'}));
}
export const blockedMessage='Haqorat yoki so‘kinish sababli akkauntingiz 24 soatga bloklandi.';
export async function assertSpeakingAccountAllowed(db,learnerId,time){
 const record=await db.get('moderation:learner:'+learnerId);
 if(record?.until>time)throw Object.assign(new Error(blockedMessage),{status:403,code:'ACCOUNT_BLOCKED',blockedUntil:record.until});
}
