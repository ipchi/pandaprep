// Isolated visual verification: the real app and API, with test learners only.
import React from 'react';
import {createRoot} from 'react-dom/client';
import App from '../src/App';
import {makeApi,freshProfile} from '../server/core.mjs';
import {pandaBook} from '../src/book.mjs';
import {getToken} from '../src/store';

const teacher=crypto.randomUUID(),student=getToken(),submission=crypto.randomUUID(),code='123456',assignment=crypto.randomUUID();
const data=new Map<string,any>([
 ['learner:'+teacher,{...freshProfile(),name:'Umida ustoz',ownedClasses:[code]}],
 ['learner:'+student,{...freshProfile(),name:'Ali',classCodes:[code]}],
 ['class:'+code,{code,name:'Umida ustoz · SAT guruhi',owner:teacher,members:[{token:student,name:'Ali',animal:'panda',stats:{}}],assignments:[{id:assignment,title:'Darajalar · mustaqil mashq',kind:'book',book:{id:pandaBook.id,page:9,from:20,to:21},topics:[],count:2,due:'',results:[{token:student,run:submission,kind:'book',percent:null,answers:{20:'2³ = 2 × 2 × 2 = 8',21:'3² = 3 × 3 = 9'},at:new Date().toISOString(),grade:{score:5,maxScore:5,feedback:'Har ikki misolni mustaqil va aniq yechgansan. Keyingi mashqda darajalar qoidalarini birlashtirib ko‘ramiz.',at:new Date().toISOString(),submissionId:submission}}]}]}]
]);
let queue=Promise.resolve(),actor=student;
const handler=makeApi({get:async(key:string)=>structuredClone(data.get(key)||null),change(key:string,fn:(value:any)=>any,initial:any=null){const op=queue.then(()=>{const next=fn(structuredClone(data.get(key)||initial));if(next)data.set(key,structuredClone(next));return structuredClone(next)});queue=op.catch(()=>{});return op}});
const nativeFetch=window.fetch.bind(window);
window.fetch=((path:any,options:any={})=>{
 if(!String(path).startsWith('/api/'))return nativeFetch(path,options);
 const headers=new Headers(options.headers);headers.set('Authorization','Bearer '+actor);
 return handler(new Request('https://test.panda'+path,{...options,headers}));
}) as typeof fetch;
const root=createRoot(document.getElementById('root')!);let revision=0;
function render(token:string,route:string){actor=token;location.hash=route;root.render(<React.StrictMode><App key={++revision}/></React.StrictMode>)}
const controls=document.getElementById('qa-controls')!;
for(const [label,token,route] of [['QA · O‘quvchi',student,'home'],['QA · Ustoz',teacher,'teacher'],['QA · Profil',student,'avatar']]){
 const button=document.createElement('button');button.textContent=label;button.onclick=()=>render(token,route);controls.append(button);
}
render(student,'home');
