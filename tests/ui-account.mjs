import bank from '../src/book-exercises.json' with {type:'json'};
import {bookQuizSeeds} from '../src/book-quiz-seeds.mjs';
// UI fixtures model an already verified session; auth-ui.mjs tests the real JWT flow.
export function installTestAccount(w,core,learnerId=crypto.randomUUID()){
 const session='pp_'+learnerId.replaceAll('-','').padEnd(64,'0');
 w.localStorage.setItem('pandaprep-session',session);w.localStorage.setItem('pandaprep-key',learnerId);
 w.fetch=(path,options={})=>{
  if(path==='/api/auth/session')return Promise.resolve(Response.json({account:{name:'Test Learner',email:'test@example.com'},profileId:learnerId}));
  // UI-only fixture: production authorization and signed grants are tested in content-protection.mjs.
  if(path==='/api/content/session')return Promise.resolve(Response.json({grant:'ui-fixture-only',expiresAt:Date.now()+120000,watermark:{user:'test-user',session:'test-session',issuedAt:new Date().toISOString()}}));
  if(path==='/api/content/catalog')return Promise.resolve(Response.json({questions:bank.questions.map(q=>({...q,correct:-1,explanation:''})),seeds:bookQuizSeeds}));
  if(path==='/api/auth/config')return Promise.resolve(Response.json({clientId:null}));
  const headers=new Headers(options.headers);headers.set('Authorization','Bearer '+learnerId);
  return core(new Request(new URL(path,w.location.href),{...options,headers}));
 };
 return learnerId;
}
