import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {middleware} from './local.mjs';
const root=resolve('dist/client'),types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.json':'application/json','.webmanifest':'application/manifest+json','.mp3':'audio/mpeg','.mp4':'video/mp4'};
export function assetResponse(req,res,data,extension){
 res.setHeader('Content-Type',types[extension]||'application/octet-stream');
 if(['.png','.webp','.jpg','.jpeg','.svg'].includes(extension))res.setHeader('Cache-Control','public, max-age=86400');
 if(extension==='.mp3'||extension==='.mp4'){
  res.setHeader('Accept-Ranges','bytes');res.setHeader('Cache-Control','public, max-age=31536000, immutable');
  const range=req.headers.range;if(range){const match=/^bytes=(\d*)-(\d*)$/.exec(range),size=data.length;let start,end;
   if(match&&(match[1]||match[2])){start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));end=match[1]&&match[2]?Number(match[2]):size-1;end=Math.min(end,size-1);}
   if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start){res.statusCode=416;res.setHeader('Content-Range',`bytes */${size}`);res.end();return;}
   res.statusCode=206;res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`);res.setHeader('Content-Length',end-start+1);res.end(req.method==='HEAD'?undefined:data.subarray(start,end+1));return;
  }
 }
 res.setHeader('Content-Length',data.length);res.end(req.method==='HEAD'?undefined:data);
}
export function previewServer(){return createServer((req,res)=>middleware(req,res,async()=>{const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(path!==root&&!path.startsWith(root+'/')){res.statusCode=403;res.end();return}try{const data=await readFile(path);assetResponse(req,res,data,extname(path))}catch{if(extname(path)&&extname(path)!=='.html'){res.statusCode=404;res.end('Asset not found');return}try{res.setHeader('Content-Type','text/html');res.end(await readFile(root+'/index.html'))}catch{res.statusCode=404;res.end('Build first')}}}))}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))previewServer().listen(Number(process.env.PORT)||5173,'0.0.0.0',()=>console.log('PandaPrep: http://localhost:'+(process.env.PORT||5173)));
