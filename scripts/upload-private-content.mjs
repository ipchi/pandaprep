// Run explicitly after configuring the target site's server-side credentials.
import {getStore} from '@netlify/blobs';
import {readFile,readdir} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import {privateContentKey} from '../server/content-protection.mjs';
const siteID=process.env.NETLIFY_SITE_ID,token=process.env.NETLIFY_AUTH_TOKEN;
if(!siteID||!token)throw Error('Set NETLIFY_SITE_ID and NETLIFY_AUTH_TOKEN in your shell. Never use VITE_ variables.');
const root=resolve(process.env.PANDAPREP_PRIVATE_CONTENT_DIR||'private/content');
const store=getStore({name:'pandaprep-private-content',siteID,token,consistency:'strong'});
let count=0;
async function upload(directory){for(const file of await readdir(directory,{withFileTypes:true})){
 const path=resolve(directory,file.name);
 if(file.isDirectory()){await upload(path);continue}
 if(!file.isFile())throw Error('Private content must contain regular files only.');
 const key=privateContentKey(relative(root,path).replace(/\\/g,'/'));
 await store.set(key,await readFile(path));count++;
}}
await upload(resolve(root,'books'));console.log(`Uploaded ${count} private book files. No public URLs were created.`);
