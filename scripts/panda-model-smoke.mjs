import {streamLocalModel} from '../server/panda-local-model.mjs';
const start=Date.now();let text='',chunks=0,first;
for await(const e of streamLocalModel({options:{localUrl:'http://127.0.0.1:11434',localModel:'qwen3:4b'},message:'Bir savatda 7 ta olma bor edi. Yana 5 ta qo‘shildi, keyin 3 tasi olindi. Nechta qoldi? Qisqa o‘zbekcha tushuntir.'})){if(e.type==='delta'){first??=Date.now()-start;chunks++;text+=e.text;}}
console.log(JSON.stringify({firstTokenMs:first,totalMs:Date.now()-start,chunks,text},null,2));if(chunks<2||!text.trim())process.exitCode=1;
