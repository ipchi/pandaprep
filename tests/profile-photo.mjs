import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({entryPoints:['src/profile-photo.ts'],bundle:true,write:false,format:'esm',platform:'browser'});
const {prepareProfilePhoto,PROFILE_PHOTO_MAX_LENGTH}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const saved={document:globalThis.document,Image:globalThis.Image,create:URL.createObjectURL,revoke:URL.revokeObjectURL};
let revoked=0,drawArgs,qualities=[];
URL.createObjectURL=()=> 'blob:fixture';URL.revokeObjectURL=()=>revoked++;
globalThis.Image=class{naturalWidth=600;naturalHeight=300;set src(value){queueMicrotask(()=>this.onload())}};
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},drawImage(...args){drawArgs=args}}),toDataURL(type,quality){assert.equal(type,'image/jpeg');qualities.push(quality);return 'data:image/jpeg;base64,'+'A'.repeat(quality>.8?40000:15000)}})};
try{
 const output=await prepareProfilePhoto({type:'image/png',size:1500000});
 assert.ok(output.length<=PROFILE_PHOTO_MAX_LENGTH);assert.ok(JSON.stringify({name:'Photo Learner',profileImage:output}).length<40000);
 assert.deepEqual(drawArgs.slice(1),[150,0,300,300,0,0,192,192],'photo is center-cropped into an avatar');
 assert.equal(qualities.length,2);assert.equal(revoked,1);
 await assert.rejects(()=>prepareProfilePhoto({type:'image/svg+xml',size:100}));
 await assert.rejects(()=>prepareProfilePhoto({type:'image/jpeg',size:9000000}));
 console.log('PASS profile-photo contract: supported types/size, centered avatar crop, bounded encoding retries, 40 KB API compatibility and object URL cleanup. Browser image decoding was mocked.');
}finally{globalThis.document=saved.document;globalThis.Image=saved.Image;URL.createObjectURL=saved.create;URL.revokeObjectURL=saved.revoke}
