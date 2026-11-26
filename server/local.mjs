import {dubbing} from './dubbing.mjs';
import {practiceAIOptions} from './practice-ai.mjs';
import {speakingAIOptions} from './ai-speaking-provider.mjs';
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {webcrypto} from 'node:crypto';
import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {makeAuthenticatedApi} from './auth.mjs';
import {premiumDeploymentOptions} from './premium-config.mjs';
import {contentDeploymentOptions} from './content-protection.mjs';
import {nodePrivateContent} from './private-content-node.mjs';
globalThis.crypto??=webcrypto;
try{process.loadEnvFile?.()}catch(e){if(e.code!=='ENOENT')throw e}
const directory=resolve(process.env.PANDAPREP_DATA_DIR||new URL('../.data/',import.meta.url).pathname),file=resolve(directory,'state.json'),temporary=resolve(directory,'state.tmp');
let data;try{data=JSON.parse(await readFile(file,'utf8'))}catch{data={}}
let localGeminiKey='';try{const keyFile=await readFile(resolve(new URL('../../key API.md',import.meta.url).pathname),'utf8');localGeminiKey=keyFile.match(/(?:gemini|gimini)\s+key:([A-Za-z0-9_.\-]{20,})/i)?.[1]||''}catch{}
let queue=Promise.resolve();
const db={get:async k=>structuredClone(data[k]??null),async keys(prefix=''){await queue;return Object.keys(data).filter(key=>key.startsWith(prefix)).sort()},change(k,fn,initial=null){const op=queue.then(async()=>{const next=await fn(structuredClone(data[k]??initial));if(next==null)return null;const snapshot={...data,[k]:next};if(JSON.stringify(data[k])===JSON.stringify(next))return structuredClone(next);await mkdir(directory,{recursive:true});await writeFile(temporary,JSON.stringify(snapshot));await rename(temporary,file);data=snapshot;return structuredClone(next)});queue=op.catch(()=>{});return op}};
const execute=promisify(execFile),ocrCache=new Map();
async function readBookOcr(page){if(process.platform!=='darwin')throw new Error('OCR faqat ushbu Mac serverida mavjud.');if(!ocrCache.has(page)){const image=resolve(fileURLToPath(new URL('../public/books/panda-math/',import.meta.url)),String(page+2).padStart(3,'0')+'.webp'),script=fileURLToPath(new URL('../scripts/book-ocr.swift',import.meta.url));const job=execute('/usr/bin/swift',[script,image],{timeout:30000,maxBuffer:2_000_000}).then(({stdout})=>JSON.parse(stdout)).catch(err=>{ocrCache.delete(page);throw err});ocrCache.set(page,job)}return ocrCache.get(page)}
const localEnv={...process.env,GEMINI_API_KEY:process.env.GEMINI_API_KEY||localGeminiKey};
const api=makeAuthenticatedApi(db,{clientId:localEnv.GOOGLE_CLIENT_ID,premiumOptions:premiumDeploymentOptions(localEnv),aiOptions:practiceAIOptions({...localEnv,PANDA_LOCAL_URL:localEnv.PANDA_LOCAL_URL||'http://127.0.0.1:11434'}),speakingOptions:speakingAIOptions(localEnv),contentOptions:{...contentDeploymentOptions(localEnv),readAsset:nodePrivateContent()}});
export async function middleware(req,res,next){
 if(/^\/(?:books|private)\//.test(new URL(req.url,'http://localhost').pathname)){res.writeHead(404,{'Cache-Control':'no-store'});res.end('Not found');return}
 if(!req.url.startsWith('/api/'))return next();
 if(/^\/api\/dubbing(?:\/|\?|$)/.test(req.url)){
  try{await dubbing(req,res,api,directory)}catch(error){
   if(!res.headersSent&&!res.destroyed){res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:error.code?'Dublyaj so‘rovi bajarilmadi.':error.message}))}
  }
  return;
 }
 if(req.url.split('?')[0]==='/api/board-handwriting'){
  if(req.method!=='POST'){res.writeHead(405);res.end();return}
  let parts=[],bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>2_000_000){res.writeHead(413);res.end();return}parts.push(chunk)}
  try{const body=JSON.parse(Buffer.concat(parts).toString()),data=String(body.image||'');if(!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(data))throw Error('invalid');const png=Buffer.from(data.slice(data.indexOf(',')+1),'base64'),script=fileURLToPath(new URL('../scripts/book-ocr.swift',import.meta.url));if(process.platform!=='darwin'||png.length>1_500_000||png.length<100)throw Error('unsupported');
   const result=await new Promise((resolve,reject)=>{const child=spawn('/usr/bin/swift',[script,'--stdin'],{stdio:['pipe','pipe','ignore']});let output='',timer=setTimeout(()=>{child.kill();reject(Error('timeout'))},20000);child.stdout.on('data',chunk=>{output+=chunk;if(output.length>2_000_000){child.kill();reject(Error('large'))}});child.on('error',reject);child.on('close',code=>{clearTimeout(timer);if(code!==0)reject(Error('failed'));else try{resolve(JSON.parse(output))}catch{reject(Error('invalid'))}});child.stdin.on('error',()=>{});child.stdin.end(png)});
   const cleaned=result.map(word=>String(word.text).toLowerCase().replace(/[^a-z]/g,''));const matched=cleaned.includes('ayub')||cleaned.join('').includes('ayub');res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({matched}));
  }catch{res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:'Yozuvni aniqlab bo‘lmadi.'}))}return;
 }
 if(req.url.startsWith('/api/book-ocr')){res.writeHead(410,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:'Himoyalangan kitob ko‘ruvchisidan foydalaning.'}));return}

 let body='',bytes=0;const route=req.url.split('?')[0],limit=route==='/api/interactive/ai-speaking'||route==='/api/shadow/chat'||route==='/api/shadow/speak'||route==='/api/book/explain'||route==='/api/panda-ai/chat'||route==='/api/english-studio/transcribe'||route.startsWith('/api/groups/')||route==='/api/solutions/submit'?1600000:route.startsWith('/api/english-studio/')?1100000:40000;
 for await(const chunk of req){bytes+=Buffer.byteLength(chunk);if(bytes>limit){res.writeHead(413,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:'Request is too large. Use a shorter recording.'}));return}body+=chunk}
 const protocol=req.headers['x-forwarded-proto']==='https'||req.socket?.encrypted?'https':'http',controller=new AbortController();
 res.on('close',()=>{if(!res.writableEnded)controller.abort()});
 const request=new Request(protocol+'://'+(req.headers.host||'localhost')+req.url,{method:req.method,headers:req.headers,signal:controller.signal,...(req.method==='GET'||req.method==='HEAD'?{}:{body})});
 const response=await api(request);res.writeHead(response.status,Object.fromEntries(response.headers));
 if(response.headers.get('content-type')?.includes('application/json'))res.end(await response.text());
 else if(response.body&&res.write){for await(const chunk of response.body){if(res.destroyed)break;res.write(chunk)}res.end()}else res.end(response.body?Buffer.from(await response.arrayBuffer()):undefined);
}
