import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';

const [pdf, jsonPath] = process.argv.slice(2);
if (!pdf || !jsonPath) throw new Error('Usage: node scripts/merge-essential-uzbek-pdf.mjs <translation-pdf> <book-json>');
const data = JSON.parse(readFileSync(jsonPath, 'utf8'));
const text = execFileSync('pdftotext', ['-raw', pdf, '-'], {encoding: 'utf8'});
const compact = value => value.toLowerCase().replace(/[^a-z]/g, '');
const targets = new Map(data.entries.map(entry => [compact(entry.english), entry]));
const translations = new Map();
let targetCursor = 0;
for (const page of text.split('\f')) {
  const lines = page.split(/\r?\n/).map(line => line.trim());
  const pageTargets = [];
  for (const line of lines) {
    const key = compact((line.match(/^([A-Za-z ]+?)(?:\s+\[[^\]]*\]|\s+\S+\])/i) || [])[1] || '');
    if (targets.has(key) && !pageTargets.some(item => item === key)) pageTargets.push(key);
  }
  if (pageTargets.length < 5) continue;
  const numberIndex = lines.reduce((found, line, index) => /^\d{1,3}$/.test(line) ? index : found, -1);
  const tail = lines.slice(numberIndex + 1).filter(Boolean);
  const pageTranslations = tail.slice(-10);
  const pageKeys = data.entries.slice(targetCursor, targetCursor + pageTranslations.length).map(entry => compact(entry.english));
  pageKeys.forEach((key, index) => {
    const value = pageTranslations[index];
    if (value) translations.set(key, value);
  });
  targetCursor += pageKeys.length;
}
for (const entry of data.entries) entry.uzbek = translations.get(compact(entry.english)) || entry.uzbek;
const manual = {hop: 'sakramoq', laundry: 'kir yuvish', pursue: 'ta’qib qilmoq', reluctant: 'istamaydigan, ko‘ngilsiz', sleeve: 'yeng', spine: 'umurtqa pog‘onasi', stain: 'dog‘, bo‘yoq izi', strip: 'yo‘lka; yechmoq', swear: 'qasam ichmoq', swing: 'tebranmoq'};
for (const entry of data.entries) if (!entry.uzbek && manual[compact(entry.english)]) entry.uzbek = manual[compact(entry.english)];
const missing = data.entries.filter(entry => !entry.uzbek).map(entry => entry.english);
if (translations.size < 500) throw new Error(`Only ${translations.size}/600 translations matched; refusing to write incomplete mapping.`);
data.source += '; Uzbek translations merged from supplied Uzbek-version PDF';
writeFileSync(jsonPath, JSON.stringify(data, null, 2) + '\n');
console.log(`Merged ${translations.size}/600 Book ${data.book} translations. Missing: ${missing.length}`);
if (missing.length) console.log(missing.join(', '));
