import assert from 'node:assert/strict';
import {generateKeyPair,exportJWK,createLocalJWKSet,SignJWT} from 'jose';
import {makeApi} from '../server/core.mjs';
import {makeAuthenticatedApi} from '../server/auth.mjs';
import {makeBlobsDb} from '../server/netlify-db.mjs';

export const clientId='123456-test.apps.googleusercontent.com';
export const {privateKey,publicKey}=await generateKeyPair('RS256');
const jwk=await exportJWK(publicKey);jwk.kid='test-key';
export const keys=createLocalJWKSet({keys:[jwk]});
export async function credential(nonce,overrides={},signer=privateKey){
 return new SignJWT({sub:'123456789',email:'learner@example.com',email_verified:true,name:'Google Learner',given_name:'Learner',nonce,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600,aud:clientId,iss:'https://accounts.google.com',...overrides}).setProtectedHeader({alg:'RS256',kid:'test-key'}).sign(signer);
}
export function memoryDb(){const records=new Map();let queue=Promise.resolve();return {records,keys:async(prefix='')=>[...records.keys()].filter(key=>key.startsWith(prefix)).sort(),get:async key=>structuredClone(records.get(key)??null),change(key,fn,initial=null){const op=queue.then(async()=>{const next=await fn(structuredClone(records.get(key)??initial));if(next!=null)records.set(key,structuredClone(next));return structuredClone(next)});queue=op.catch(()=>{});return op}}}
export async function call(handler,token,path,body,extraHeaders={}){
 const response=await handler(new Request('https://panda.test/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...extraHeaders},...(body===undefined?{}:{body:JSON.stringify(body)})}));
 assert.equal(response.headers.get('cache-control'),'no-store');
 return {status:response.status,body:await response.json()};
}
async function test(){
 const db=memoryDb();let clock=Date.now();const handler=makeAuthenticatedApi(db,{clientId,keys,now:()=>clock});const guest=crypto.randomUUID();
 const disabled=makeAuthenticatedApi(db);assert.equal((await call(disabled,guest,'auth/config')).body.clientId,null);assert.equal((await call(disabled,guest,'auth/challenge',{})).status,503);
 assert.equal((await call(handler,guest,'auth/config')).body.clientId,clientId);
 assert.equal((await call(handler,guest,'profile')).status,200,'guest profile works without Google sign-in');
 for(const [path,body] of [['mastery',undefined],['mastery/profile',undefined],['mastery/start',{language:'en'}],['mastery/chat/create',{name:'Old group',language:'en'}],['mastery/knowledge/catalog',undefined]]){
  assert.equal((await call(handler,guest,path,body)).status,404,'removed Mastery API is unavailable: '+path);
 }
 assert.notEqual((await call(handler,guest,'run/start',{})).status,401,'guest can reach the solo practice API');
 const legacy=makeApi(db);
 await call(legacy,guest,'profile',{name:'Existing learner',animal:'fox'});
 await call(legacy,guest,'lessons/m13/start',{});
 const classroom=(await call(legacy,guest,'classes/create',{name:'Existing class'})).body;
 assert.equal((await call(handler,guest,'auth/challenge',{}, {Origin:'https://evil.test'})).status,403);
 const {nonce}=(await call(handler,guest,'auth/challenge',{})).body;
 const login=async jwt=>call(handler,guest,'auth/google',{credential:jwt,nonce});
 assert.equal((await login('malformed')).status,401);
 assert.equal((await login(await credential(nonce,{aud:'another-client'}))).status,401);
 assert.equal((await login(await credential(nonce,{iss:'https://evil.test'}))).status,401);
 assert.equal((await login(await credential(nonce,{exp:Math.floor(clock/1000)-60}))).status,401);
 assert.equal((await login(await credential(nonce,{email_verified:false}))).status,401);
 assert.equal((await login(await credential('other-nonce'))).status,401);
 const forged=await generateKeyPair('RS256');assert.equal((await login(await credential(nonce,{},forged.privateKey))).status,401);
 await call(handler,guest,'auth/challenge',{}); // Another open tab must not invalidate this tab’s nonce.
 const first=await login(await credential(nonce));assert.equal(first.status,200);const session=first.body.token;
 assert.match(session,/^pp_[a-f0-9]{64}$/);assert.equal(first.body.profile.name,'Existing learner');assert.equal(first.body.profile.animal,'fox');
 assert.ok(first.body.profile.lessons.m13);assert.ok(!JSON.stringify(first.body.profile).includes('_tutorAnswer'));
 assert.equal((await call(handler,session,'auth/session')).body.account.email,'learner@example.com');
 assert.equal((await call(handler,guest,'profile')).status,401,'linked guest key cannot bypass Google');
 assert.equal((await call(handler,session,'classes')).body[0].teacher,true,'existing class ownership survives linking');
 assert.equal(first.body.profile.ownedClasses[0],classroom.code);
 assert.ok(!JSON.stringify([...db.records.values()]).includes(session),'database only stores the session hash');
 await call(handler,session,'profile',{name:'Saved across devices'});
 const secondGuest=crypto.randomUUID(),challenge=(await call(handler,secondGuest,'auth/challenge',{})).body;
 const jwt=await credential(challenge.nonce),second=await call(handler,secondGuest,'auth/google',{credential:jwt,nonce:challenge.nonce});
 assert.equal(second.status,200);assert.equal(second.body.profile.name,'Saved across devices');assert.equal(second.body.profile.animal,'fox');
 const replay=await call(handler,secondGuest,'auth/google',{credential:jwt,nonce:challenge.nonce});assert.equal(replay.status,401);
 assert.equal((await call(handler,session,'auth/logout',{})).status,200);assert.equal((await call(handler,session,'profile')).status,401);
 assert.equal((await call(handler,second.body.token,'profile')).status,200,'logout only revokes this device');
 clock+=31*24*60*60*1000;assert.equal((await call(handler,second.body.token,'profile')).status,401);
 const expiredGuest=crypto.randomUUID(),expired=(await call(handler,expiredGuest,'auth/challenge',{})).body;clock+=11*60*1000;
 const stale=await call(handler,expiredGuest,'auth/google',{credential:await credential(expired.nonce,{exp:Math.floor(clock/1000)+3600}),nonce:expired.nonce});assert.equal(stale.status,401);

 // Cold Netlify instances share account/session state and consume a nonce exactly once.
 const records=new Map(),store={async get(key){return structuredClone(records.get(key)?.data??null)},async getWithMetadata(key){return structuredClone(records.get(key)??null)},async setJSON(key,data,options){await Promise.resolve();const prev=records.get(key);if(options.onlyIfNew?!!prev:prev?.etag!==options.onlyIfMatch)return {modified:false};records.set(key,{data:structuredClone(data),etag:String(Number(prev?.etag||0)+1)});return {modified:true}}};
 const cold=(...args)=>call(makeAuthenticatedApi(makeBlobsDb(store),{clientId,keys}),...args);
 const contenders=[crypto.randomUUID(),crypto.randomUUID()];
 const challenges=await Promise.all(contenders.map(token=>cold(token,'auth/challenge',{})));
 const logins=await Promise.all(contenders.map(async(token,i)=>cold(token,'auth/google',{credential:await credential(challenges[i].body.nonce),nonce:challenges[i].body.nonce})));
 assert.ok(logins.every(result=>result.status===200));
 await cold(logins[0].body.token,'profile',{name:'Concurrent account'});
 assert.equal((await cold(logins[1].body.token,'profile')).body.name,'Concurrent account');
 const raceGuest=crypto.randomUUID(),raceChallenge=(await cold(raceGuest,'auth/challenge',{})).body,raceJwt=await credential(raceChallenge.nonce);
 const raced=await Promise.all([0,1].map(()=>cold(raceGuest,'auth/google',{credential:raceJwt,nonce:raceChallenge.nonce})));
 assert.deepEqual(raced.map(result=>result.status).sort(),[200,401]);
 // Two different Google accounts racing to link the same guest must remain isolated.
 const sameGuest=crypto.randomUUID(),sameChallenge=(await cold(sameGuest,'auth/challenge',{})).body;
 const different=await Promise.all(['555','666'].map(async sub=>cold(sameGuest,'auth/google',{credential:await credential(sameChallenge.nonce,{sub}),nonce:sameChallenge.nonce})));
 assert.deepEqual(different.map(result=>result.status).sort(),[200,401]);
 console.log('PASS Google auth: verified signatures/audience/issuer/expiry, browser nonce/replay protection, guest migration, preserved classes/tutor, private session hashes, cross-device account persistence, device logout, expiration and cold Netlify concurrency');
}
if(process.argv[1]?.endsWith('/auth.mjs'))await test();
