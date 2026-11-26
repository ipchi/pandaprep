import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';

const pdf=process.argv[2];
const output=process.argv[3]||'src/essential-english-words-book1.json';
if(!pdf)throw new Error('Usage: node scripts/build-essential-book1-from-pdf.mjs <pdf> [output]');
const text=execFileSync('pdftotext',['-layout',pdf,'-'],{encoding:'utf8'});
const lines=text.split(/\r?\n/).map(line=>line.replace(/\f/g,'').trim());
const start=lines.findIndex(line=>line.includes('Target Words'));
const end=lines.findIndex((line,index)=>index>start&&line.includes('About the Vocabulary'));
const scope=lines.slice(start,end<0?lines.length:end);
const markers=[];
for(let index=0;index<scope.length;index++)if(/^\d{1,2}\s+\d{1,3}$/.test(scope[index]))markers.push(index);
const units=markers.slice(0,30).map((marker,index)=>{
 const previous=[...scope.slice(0,marker)].reverse().find(line=>line&&![...Array(30)].some((_,i)=>line===String(i+1)))||'';
 const next=scope.slice(marker+1).find(line=>line&&!/^\d{1,2}\s+\d{1,3}$/.test(line))||'';
 const words=`${previous} ${next}`.match(/[A-Za-z]+(?:['-][A-Za-z]+)?/g)||[];
 if(words.length!==20)throw new Error(`Unit ${index+1} yielded ${words.length} words: ${words.join(', ')}`);
 return {id:index+1,title:`Unit ${index+1}`,page:Number(scope[marker].split(/\s+/).at(-1)),words};
});
if(units.length!==30)throw new Error(`Expected 30 units, found ${units.length}`);
const entries=units.flatMap(unit=>unit.words.map((english,index)=>({id:`eew-1-${unit.id}-${index+1}`,unit:unit.id,category:'Topic vocabulary',english,uzbek:''})));
writeFileSync(output,JSON.stringify({title:'4000 Essential English Words 1 · English–Uzbek',source:'Book 1 Word List extracted from supplied PDF',book:1,units:units.map(({words,...unit})=>unit),entries},null,2)+'\n');
console.log(`Generated Book 1: ${units.length} units, ${entries.length} words → ${output}`);
