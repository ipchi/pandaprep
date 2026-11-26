const clean=(value,max=1200)=>typeof value==='string'?value.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,max):'';
const fallback=[
 'Undan ko‘ra… bugun dam ol. Ertaga juda ko‘p vaqt bor.',
 'Undan ko‘ra… qiyin savolni chetga sur. Lekin men sening xatolaringni eslab qolaman.',
 'Undan ko‘ra… telefonni ol. Birgina video hech narsani o‘zgartirmaydi, shundaymi?',
 'Bu safar jim turaman. Sen davom et — keyingi bahonangni kutyapman.',
];
const fallbackEn=[
 'Instead of that… take the easy way out. I will still be waiting for your next excuse.',
 'You found the answer. Annoying. Keep going before I find a better distraction.',
 'A difficult question? Instead, look at your phone. I promise the problem will still be here.',
 'I will stay quiet for now. Continue — I am waiting for your next excuse.',
];
async function geminiKey(options){return options.geminiKey||''}
async function gemini(options,payload,signal){
 const key=await geminiKey(options);if(!key)throw Object.assign(new Error('GEMINI_API_KEY sozlanmagan.'),{status:503});
 const model=options.geminiModel||'gemini-2.5-flash';const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:'POST',signal,headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify(payload)});
 if(!response.ok)throw Object.assign(new Error('Gemini Shadow javob bermadi.'),{status:response.status});return response.json();
}
const geminiText=data=>data?.candidates?.flatMap(item=>item.content?.parts||[]).find(part=>typeof part.text==='string')?.text||'';
const geminiAudio=data=>data?.candidates?.flatMap(item=>item.content?.parts||[]).find(part=>part.inlineData?.data)?.inlineData||null;
const audio64=value=>Buffer.from(value).toString('base64');
function pcm16Wav(bytes,sampleRate=24000,channels=1){const output=new Uint8Array(44+bytes.length),view=new DataView(output.buffer),write=(offset,value)=>{for(let i=0;i<value.length;i++)output[offset+i]=value.charCodeAt(i)};output.set(bytes,44);write(0,'RIFF');view.setUint32(4,36+bytes.length,true);write(8,'WAVE');write(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,channels,true);view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*channels*2,true);view.setUint16(32,channels*2,true);view.setUint16(34,16,true);write(36,'data');view.setUint32(40,bytes.length,true);return output}
const shadowPrompt=(language)=>language==='en'
 ? `You are Shadow, a fictional educational opponent inside PandaPrep. Speak in English. Be calm, intelligent, cold, sarcastic and slightly eerie, never abusive. Challenge procrastination, do not shame the student. Never attack intelligence, family, appearance, health, or worth. Never say that healthy rest is bad. Return only one short spoken line, maximum 240 characters.`
 : `You are Shadow, a fictional educational opponent inside PandaPrep. Speak in Uzbek. Be calm, intelligent, cold, sarcastic and slightly eerie, never abusive. Your role is to challenge procrastination, not shame the student. Never attack intelligence, family, appearance, health, or worth. Never say that resting is bad. Use the phrase “Undan ko‘ra…” naturally when it fits. Return only one short spoken line, maximum 240 characters.`;
export function makeShadowApi({speakingOptions={}}={}){
 return async(request,context={})=>{
  if(!context.learnerId)throw Object.assign(new Error('Avval profilingizga kiring.'),{status:401});
  let body={};try{body=await request.json()}catch{throw Object.assign(new Error('So‘rov noto‘g‘ri.'),{status:400})}
  const language=body.language==='en'?'en':'uz';
  if(body.action==='transcribe'){
   const audio=typeof body.audio==='string'?body.audio:'';const mime=typeof body.mimeType==='string'?body.mimeType.split(';')[0]:'audio/webm';
   if(!/^[A-Za-z0-9+/=]+$/.test(audio)||audio.length<100)throw Object.assign(new Error('Ovoz yozuvi bo‘sh.'),{status:400});
   try{const data=await gemini({...speakingOptions,geminiModel:speakingOptions.geminiTranscribeModel||'gemini-3.5-transcribe'},{contents:[{role:'user',parts:[{text:`Transcribe this recording exactly. The spoken language is ${language==='en'?'English':'Uzbek'}. Return only the words spoken by the student, no labels or explanation.`},{inlineData:{mimeType,data:audio}}]}],generationConfig:{temperature:0}},request.signal);const transcript=clean(geminiText(data),1200);if(transcript)return Response.json({text:transcript},{headers:{'Cache-Control':'no-store'}})}catch{}
   throw Object.assign(new Error('Ovoz tanilmadi. Qayta urinib ko‘ring.'),{status:422});
  }
  const text=clean(body.text||body.message);if(!text||text.length>1200)throw Object.assign(new Error('Shadow matni noto‘g‘ri.'),{status:400});
  if(body.action==='speak'||(body.text&&!body.message)){
   try{
    const data=await gemini({...speakingOptions,geminiModel:speakingOptions.geminiTtsModel||'gemini-2.5-flash-preview-tts'},{contents:[{role:'user',parts:[{text:`Speak this exactly in ${language==='en'?'English':'Uzbek'} as Shadow: a fictional devil-like inner voice, very quiet and close-mic, breathy whisper, low and controlled, slightly eerie and persuasive, like whispering directly beside the learner. Keep pronunciation clear, do not scream, do not growl, do not add words: ${text}`}]}],generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:speakingOptions.geminiShadowVoice||'Fenrir'}}}}},request.signal);
    const inline=geminiAudio(data);if(inline?.data){const mime=String(inline.mimeType||'audio/wav').toLowerCase(),raw=Buffer.from(inline.data,'base64');return Response.json({audio:audio64((mime.includes('l16')?pcm16Wav(raw):raw).buffer),mimeType:mime.includes('l16')?'audio/wav':mime},{headers:{'Cache-Control':'no-store'}})}
   }catch{}
   return Response.json({fallback:true},{headers:{'Cache-Control':'no-store'}});
  }
  if(body.action==='chat'||body.message){
   try{const data=await gemini(speakingOptions,{systemInstruction:{parts:[{text:shadowPrompt(language)}]},contents:[{role:'user',parts:[{text:clean(body.message||text,700)}]}],generationConfig:{temperature:.8,maxOutputTokens:120}},request.signal);const answer=clean(geminiText(data),400);if(answer)return Response.json({text:answer,source:'gemini'},{headers:{'Cache-Control':'no-store'}})}catch{}
   const replies=language==='en'?fallbackEn:fallback;
   return Response.json({text:replies[Math.floor(Math.random()*replies.length)],source:'fallback'},{headers:{'Cache-Control':'no-store'}});
  }
  throw Object.assign(new Error('Shadow amali topilmadi.'),{status:404});
 };
}
