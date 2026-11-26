// The supplied PDF has incorrect 1000-unit font advances. Recover word spaces
// from positioned glyphs instead of trusting pdftotext's artificial letter gaps.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {getDocument,OPS} from 'pdfjs-dist/legacy/build/pdf.mjs';
const source=process.argv[2]||"../Destination B1 - o'zbekcha (@new_vocabulary)(1).pdf",bytes=readFileSync(source);
const task=getDocument({data:new Uint8Array(bytes)}),document=await task.promise;
const multiply=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
const pages=[],advances=new Map();
for(let pageNumber=3;pageNumber<=document.numPages;pageNumber++){
 const page=await document.getPage(pageNumber),list=await page.getOperatorList();let ctm=[1,0,0,1,0,0],matrix=[1,0,0,1,0,0],size=14,stack=[];const glyphs=[];
 for(let i=0;i<list.fnArray.length;i++){
  const fn=list.fnArray[i],args=list.argsArray[i];
  if(fn===OPS.save)stack.push([...ctm]);else if(fn===OPS.restore)ctm=stack.pop()||[1,0,0,1,0,0];else if(fn===OPS.transform)ctm=multiply(ctm,args);
  else if(fn===OPS.setTextMatrix)matrix=Array.from(args[0]);else if(fn===OPS.setFont)size=args[1];
  else if(fn===OPS.showText){let cursor=0;for(const glyph of args[0]){if(typeof glyph==='number'){cursor-=glyph/1000*size;continue}const x=matrix[4]+cursor,y=matrix[5],point=[ctm[0]*x+ctm[2]*y+ctm[4],ctm[1]*x+ctm[3]*y+ctm[5]];glyphs.push({text:glyph.unicode,x:point[0],y:point[1],size:Math.hypot(ctm[0],ctm[1])*size});cursor+=glyph.width/1000*size}}
 }
 const groups=new Map();for(const g of glyphs){const key=Math.round(g.y*5)/5;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(g)}
 const lines=[...groups.entries()].sort((a,b)=>b[0]-a[0]).map(([,chars])=>chars.sort((a,b)=>a.x-b.x)).filter(chars=>chars.length>1);
 for(const line of lines)for(let i=0;i<line.length-1;i++){const g=line[i],d=(line[i+1].x-g.x)/g.size;if(d>.05&&d<2){const key=g.text;const a=advances.get(key)||[];a.push(d);advances.set(key,a)}}
 pages.push({page:pageNumber,lines});
}
const metrics=new Map([...advances].map(([char,values])=>{values.sort((a,b)=>a-b);return [char,values[Math.floor(values.length*.06)]]}));
const decoded=pages.map(p=>({page:p.page,lines:p.lines.map(line=>line.map((g,i)=>{const next=line[i+1],gap=next?(next.x-g.x)/g.size-(metrics.get(g.text)??.5):0;return g.text+(gap>.15?' ':'')}).join('').replace(/\s+/g,' ').trim())}));
writeFileSync('/private/tmp/destination-b1-decoded.json',JSON.stringify(decoded,null,2));
const entries=[],units=[];let unit=null,category='Topic vocabulary';
const categories=['Topic vocabulary','Phrasal verbs','Prepositional phrases','Word formation','Word patterns'];
for(const page of decoded)for(const raw of page.lines){
 const line=raw.replace(/[‐–]/g,'-').trim(),heading=line.match(/^Unit\s*(\d+)\.?\s*(.+)$/i);
 if(heading){unit={id:Number(heading[1]),title:heading[2],page:page.page};units.push(unit);category='Topic vocabulary';continue}
 if(!unit||/^\d+$/.test(line))continue;
 const section=categories.find(c=>c.toLowerCase()===line.toLowerCase());if(section){category=section;continue}
 if(['adjectives','verbs','nouns','noun'].includes(line.toLowerCase())||/^(You can download|Siz boshqa|mumkin:t\.me)/i.test(line))continue;
 const separator=line.match(/\s+-\s*|\s*-\s+/);const split=separator?.index??-1;
 if(split>=0){const english=line.slice(0,split).trim(),uzbek=line.slice(split+(separator?.[0].length||1)).trim();if(!english||!uzbek)throw Error('Empty vocabulary at page '+page.page);entries.push({id:`b1-${unit.id}-${entries.filter(e=>e.unit===unit.id).length+1}`,unit:unit.id,category,english,uzbek,page:page.page})}
 else if(entries.length&&entries.at(-1).unit===unit.id)entries.at(-1).uzbek+=' '+line;
}
if(units.length!==14||entries.length<1000)throw Error(`Unexpected extraction: ${units.length} units, ${entries.length} entries`);
const result={title:'Destination B1 · English–Uzbek',source:'Destination B1 — Malcolm Mann, Steve Taylore-Knowles; tarjima: Shaxzod To‘rayev / @new_vocabulary',sourceSha256:createHash('sha256').update(bytes).digest('hex'),pages:document.numPages,units,entries};
mkdirSync('private/content/books/destination-b1',{recursive:true});writeFileSync('src/destination-b1.json',JSON.stringify(result,null,2)+'\n');copyFileSync(source,'private/content/books/destination-b1/book.pdf');writeFileSync('/private/tmp/destination-b1-decoded.json',JSON.stringify(decoded,null,2));
console.log(JSON.stringify({units:units.length,entries:entries.length,sample:entries.slice(0,7),last:entries.at(-1)}));await task.destroy();
