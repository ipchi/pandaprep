import {open,realpath} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {privateContentKey} from './content-protection.mjs';

export function nodePrivateContent(directory=process.env.PANDAPREP_PRIVATE_CONTENT_DIR||fileURLToPath(new URL('../private/content/',import.meta.url))){
 return async key=>{
  privateContentKey(key);
  let handle;
  try{
   const root=await realpath(directory),path=await realpath(resolve(root,key));
   if(!path.startsWith(root+sep))return null;
   handle=await open(path,'r');const stat=await handle.stat();if(!stat.isFile()){await handle.close();return null}
   await handle.close();
   return {size:stat.size,async read(start,end){const file=await open(path,'r');try{const bytes=new Uint8Array(end-start+1);let offset=0;while(offset<bytes.length){const result=await file.read(bytes,offset,bytes.length-offset,start+offset);if(!result.bytesRead)break;offset+=result.bytesRead}return bytes.subarray(0,offset)}finally{await file.close()}}};
  }catch(e){if(handle)await handle.close().catch(()=>{});if(e.code==='ENOENT')return null;throw e}
 };
}
