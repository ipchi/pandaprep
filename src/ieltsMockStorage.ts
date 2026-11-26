export type MockResult={id?:string;section:string;score:string;band:string;title:string;date?:string};
const resultKey=(name:string)=>`pandaprep:ielts:v1:${name||'student'}`;
export function saveMockResult(name:string,result:MockResult){try{const current=JSON.parse(localStorage.getItem(resultKey(name))||'[]') as MockResult[];localStorage.setItem(resultKey(name),JSON.stringify([{...result,id:result.id||String(Date.now()),date:result.date||new Date().toLocaleDateString('uz-UZ')},...current].slice(0,40)))}catch{/* local progress is optional */}}
