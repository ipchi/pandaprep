import {practiceAIOptions} from './practice-ai.mjs';
import {speakingAIOptions} from './ai-speaking-provider.mjs';
import {makeAuthenticatedApi} from './auth.mjs';
import {premiumDeploymentOptions} from './premium-config.mjs';
import {contentDeploymentOptions} from './content-protection.mjs';
export default {async fetch(request,env){
  const pathname=new URL(request.url).pathname;
  if(/^\/(?:books|private)\//.test(pathname))return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});
  if(!pathname.startsWith('/api/'))return env.ASSETS.fetch(request);
  const db={async get(key){const row=await env.DB.prepare('SELECT value FROM app_state WHERE key = ?').bind(key).first();return row?JSON.parse(row.value):null},async keys(prefix=''){const {results}=await env.DB.prepare('SELECT key FROM app_state WHERE substr(key, 1, length(?)) = ? ORDER BY key').bind(prefix,prefix).all();return results.map(row=>row.key)},async change(key,fn,initial=null){for(let retry=0;retry<8;retry++){const row=await env.DB.prepare('SELECT value, revision FROM app_state WHERE key = ?').bind(key).first();const next=await fn(row?JSON.parse(row.value):structuredClone(initial));if(next==null)return null;if(row&&JSON.stringify(next)===row.value)return next;const result=row?await env.DB.prepare('UPDATE app_state SET value = ?, revision = revision + 1 WHERE key = ? AND revision = ?').bind(JSON.stringify(next),key,row.revision).run():await env.DB.prepare('INSERT OR IGNORE INTO app_state (key, value, revision) VALUES (?, ?, 1)').bind(key,JSON.stringify(next)).run();if(result.meta.changes)return next}throw new Error('Concurrent update; retry')}};
  const readAsset=env.PRIVATE_CONTENT?async key=>{const metadata=await env.PRIVATE_CONTENT.head(key);return metadata?{size:metadata.size,read:async(start,end)=>(await env.PRIVATE_CONTENT.get(key,{range:{offset:start,length:end-start+1}}))?.body}:null}:null;
  return makeAuthenticatedApi(db,{clientId:env.GOOGLE_CLIENT_ID,premiumOptions:premiumDeploymentOptions(env),aiOptions:practiceAIOptions(env),speakingOptions:speakingAIOptions(env),contentOptions:{...contentDeploymentOptions(env),readAsset}})(request);
}};
