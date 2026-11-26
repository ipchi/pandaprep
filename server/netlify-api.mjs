import {practiceAIOptions} from './practice-ai.mjs';
import {speakingAIOptions} from './ai-speaking-provider.mjs';
import { getStore } from '@netlify/blobs';
import { makeAuthenticatedApi } from './auth.mjs';
import { makeBlobsDb } from './netlify-db.mjs';
import { premiumDeploymentOptions } from './premium-config.mjs';
import {contentDeploymentOptions} from './content-protection.mjs';

export default async function handler(request) {
  const store = getStore({ name: 'pandaprep-state', consistency: 'strong' });
  const assets=getStore({name:'pandaprep-private-content',consistency:'strong'});
  const readAsset=async key=>{const data=await assets.get(key,{type:'arrayBuffer'});if(!data)return null;return {size:data.byteLength,read:async(start,end)=>data.slice(start,end+1)}};
  return makeAuthenticatedApi(makeBlobsDb(store),{clientId:process.env.GOOGLE_CLIENT_ID,premiumOptions:premiumDeploymentOptions(process.env),aiOptions:practiceAIOptions(process.env),speakingOptions:speakingAIOptions(process.env),contentOptions:{...contentDeploymentOptions(process.env),readAsset}})(request);
}

export const config = { path: '/api/*' };
