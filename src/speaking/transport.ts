import {getToken} from '../store';
import type {CallResult} from './types';

export const speakingEndpoint='/api/interactive/ai-speaking';
export class SpeakingError extends Error {
 constructor(message:string,public status:number,public result:CallResult={}){super(message)}
}
// This service must never use the app's offline/simulated fallback.
export async function speakingRequest(body:Record<string,unknown>,signal?:AbortSignal,keepalive=false):Promise<CallResult>{
 const token=getToken();
 const response=await fetch(speakingEndpoint,{method:'POST',cache:'no-store',signal,keepalive,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)});
 if(!response.headers.get('content-type')?.includes('application/json'))throw new SpeakingError('AI Speaking server is unavailable. Run the full app server.',503);
 const result:CallResult=await response.json();
 if(token!==getToken())throw new SpeakingError('Your account changed. Please start a new conversation.',401);
 if(!response.ok){if(response.status===401&&token.startsWith('pp_'))window.dispatchEvent(new Event('pandaprep-session-expired'));throw new SpeakingError(result.error||'Panda could not connect. Please try again.',response.status,result)}
 return result;
}
export async function audioBase64(blob:Blob){
 if(blob.size>650000)throw new Error('That recording was too long. Please try a shorter sentence.');
 return new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(new Error('Could not read microphone audio.'));reader.readAsDataURL(blob)});
}
