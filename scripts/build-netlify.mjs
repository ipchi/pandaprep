import { build } from 'esbuild';
import {access,readFile,writeFile} from 'node:fs/promises';
// Refuse a build that would publish original private files.
for(const path of ['dist/client/books','dist/client/private']){try{await access(path)}catch(error){if(error.code==='ENOENT')continue;throw error}throw Error('Private content leaked into the publish directory: '+path)}
await build({entryPoints:['server/netlify-api.mjs'],outfile:'netlify/functions/api.mjs',bundle:true,format:'esm',platform:'node',target:'node22',external:['@netlify/blobs']});
const output='netlify/functions/api.mjs';
await writeFile(output,(await readFile(output,'utf8')).replace(/[\t ]+$/gm,''));
