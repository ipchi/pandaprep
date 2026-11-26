import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import bank from '../src/destination-b1.json' with {type:'json'};

const normalize=value=>value.toLowerCase().replace(/[’‘`]/g,"'").replace(/\s+/g,' ').trim();
const uniqueOptions=(entry,pool,reverse)=>{
  const answer=reverse?entry.english:entry.uzbek,seen=new Set([normalize(answer)]),result=[];
  for(const item of pool){if(item.id===entry.id)continue;const value=reverse?item.english:item.uzbek;if(seen.has(normalize(value)))continue;seen.add(normalize(value));result.push(value);if(result.length===3)break}
  return [answer,...result];
};

assert.equal(new Set(bank.units.map(unit=>unit.id)).size,bank.units.length,'unit ids stay unique');
assert.equal(new Set(bank.entries.map(entry=>entry.id)).size,bank.entries.length,'vocabulary ids stay unique');
assert.ok(bank.units.every(unit=>bank.entries.some(entry=>entry.unit===unit.id)),'every unit has vocabulary');
assert.ok(bank.entries.every(entry=>entry.english.trim()&&entry.uzbek.trim()&&entry.category.trim()),'every record has usable study fields');
assert.ok(existsSync(new URL('../private/content/books/destination-b1/book.pdf',import.meta.url)),'original book PDF remains available');
assert.ok(existsSync(new URL('../private/content/books/destination-b1/vocabulary.pdf',import.meta.url)),'vocabulary PDF remains available');

const unit=bank.entries.filter(entry=>entry.unit===bank.units[0].id),word=unit[0];
for(const reverse of [false,true]){
  const options=uniqueOptions(word,unit,reverse);
  assert.equal(new Set(options.map(normalize)).size,options.length,'multiple choice options are unique');
  assert.equal(options.filter(option=>normalize(option)===normalize(reverse?word.english:word.uzbek)).length,1,'one answer is correct');
}
assert.equal(normalize("  bored   with "),'bored with','answer normalization only trims and collapses whitespace');
assert.notEqual(normalize('colour'),normalize('color'),'different spellings are not silently accepted');
assert.equal(readFileSync(new URL('../private/content/books/destination-b1/book.pdf',import.meta.url)).length>0,true,'source PDF is non-empty');
console.log(`PASS Destination vocabulary integrity: ${bank.units.length} units, ${bank.entries.length} entries, unique answer options and preserved PDFs.`);
