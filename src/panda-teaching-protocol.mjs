export const cardTypes=['explanation','steps','formula','exercise','choice','hint','error','logic','comparison','knowledge','table','progress','example','solution'];
const string=(v,n=3000)=>typeof v==='string'&&v.length<=n;
export function validCard(c){
 if(!c||typeof c!=='object'||c.version!==1||!cardTypes.includes(c.type)||!string(c.id,100)||!string(c.title,150))return false;
 if(Object.keys(c).some(k=>!['version','type','id','title','text','steps','formula','exerciseId','question','options','rows','difficulty','value'].includes(k)))return false;
 if(c.text!==undefined&&!string(c.text))return false;
 if(c.formula!==undefined&&!string(c.formula,500))return false;
 if(c.steps!==undefined&&(!Array.isArray(c.steps)||c.steps.length>12||!c.steps.every(x=>string(x))))return false;
 if(c.rows!==undefined&&(!Array.isArray(c.rows)||c.rows.length>20||!c.rows.every(r=>Array.isArray(r)&&r.length<=6&&r.every(x=>string(x,300)))))return false;
 if(c.options!==undefined&&(!Array.isArray(c.options)||c.options.length>8||!c.options.every(x=>string(x,300))))return false;
 if(c.difficulty!==undefined&&!['easy','medium','hard','expert'].includes(c.difficulty))return false;
 if(c.value!==undefined&&(!Number.isFinite(c.value)||c.value<0||c.value>100))return false;
 if(['exercise','choice','logic','knowledge'].includes(c.type)&&(!string(c.exerciseId,100)||!c.exerciseId||!string(c.question)||!c.question))return false;
 return true;
}
// Only render completed math spans while the text event is still arriving.
export function stableMarkdown(text,streaming){
 if(!streaming)return text;
 const matches=[...text.matchAll(/(?<!\\)\$\$?|\\\(|\\\)|\\\[|\\\]/g)];let open=null;
 for(const m of matches){const token=m[0];if(open){if(token===open.close)open=null;}else if(!['\\)','\\]'].includes(token))open={at:m.index,close:token==='\\('? '\\)':token==='\\['?'\\]':token};}
 return open?text.slice(0,open.at):text;
}
