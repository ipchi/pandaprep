import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';

const [pdf, output, bookArg] = process.argv.slice(2);
if (!pdf || !output || !bookArg) throw new Error('Usage: node scripts/build-essential-books-from-pdf.mjs <pdf> <output> <book>');
const book = Number(bookArg);
const raw = execFileSync('pdftotext', ['-raw', pdf, '-'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']});
const start = raw.search(/Target\s*Words/i);
const end = raw.indexOf('About the Vocabulary', start);
const scope = raw.slice(start, end < 0 ? raw.length : end);
const lines = scope.split(/\r?\n/).map(line => line.trim());
const wordLines = lines.filter(line => /,/.test(line) && /[A-Za-z]/.test(line));
const words = wordLines.flatMap(line => line.replace(/^\d{1,2}\s+/, '').split(',').map(value => value.trim()).filter(value => /^[A-Za-z]/.test(value)));
if (words.length < 600) throw new Error(`Expected at least 600 target words, found ${words.length}`);
const target = words.slice(0, 600);
const units = Array.from({length: 30}, (_, index) => ({id: index + 1, title: `Unit ${index + 1}`, page: 8 + index * 6}));
const entries = units.flatMap(unit => target.slice((unit.id - 1) * 20, unit.id * 20).map((english, index) => ({
  id: `eew-${book}-${unit.id}-${index + 1}`,
  unit: unit.id,
  category: 'Topic vocabulary',
  english,
  uzbek: ''
})));
writeFileSync(output, JSON.stringify({title: `4000 Essential English Words ${book} · English–Uzbek`, source: `Book ${book} target words extracted from supplied PDF`, book, units, entries}, null, 2) + '\n');
console.log(`Generated Book ${book}: ${units.length} units, ${entries.length} words → ${output}`);
