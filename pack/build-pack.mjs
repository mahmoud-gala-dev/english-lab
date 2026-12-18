// build-pack.mjs — assemble the technical dictionary pack and prove it.
// Reads pack/src/<category>.json (arrays of [en, ar, ex?]) and writes pack/tech.json.
// Checks: every entry has an English word and an Arabic meaning, no duplicate after
// case/plural folding, no empty fields, no obvious filler, and prints the count per
// category plus the totals. Nothing in the pack is hand-counted.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.argv[2] || '.');
const SRC = path.join(ROOT, 'pack', 'src');
const OUT = path.join(ROOT, 'pack', 'tech.json');

const CATS = ['ai', 'programming', 'technology', 'internet', 'hosting'];
const CAT_AR = { ai: 'ذكاء اصطناعي', programming: 'برمجة', technology: 'تكنولوجيا', internet: 'إنترنت', hosting: 'استضافة' };

/* fold case, hyphens and the usual plurals so «token/tokens» or «Cache/cache» cannot slip in twice */
function fold(w) {
  const raw = String(w || '').trim();
  const upper = raw.length > 1 && raw === raw.toUpperCase() && /[A-Z]/.test(raw);
  let s = raw.toLowerCase().trim()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9+#./ -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = s.split(' ');
  const last = words[words.length - 1] || '';
  const singular = (x) => {
    if (x.length > 4 && x.endsWith('ies')) return x.slice(0, -3) + 'y';
    if (x.length > 4 && /(ches|shes|sses|xes)$/.test(x)) return x.slice(0, -2);
    if (x.length > 3 && x.endsWith('s') && !x.endsWith('ss') && !x.endsWith('us')) return x.slice(0, -1);
    return x;
  };
  // an acronym is its own word: HTTPS must not fold into HTTP
  if (!upper) words[words.length - 1] = singular(last);
  return words.join(' ');
}

const BAD = [/^lorem/i, /^sample/i, /^test\d*$/i, /^word\d+$/i, /^xxx/i, /^todo/i, /^placeholder/i, /^foo\d*$/i, /^bar\d*$/i];
const isLatin = (s) => /[a-z]/i.test(s);
const isArabic = (s) => /[\u0600-\u06FF]/.test(s);

const seen = new Map();
const out = [];
const report = { generatedAt: new Date().toISOString(), cats: {}, duplicates: [], rejected: [] };

for (const cat of CATS) {
  const file = path.join(SRC, `${cat}.json`);
  if (!fs.existsSync(file)) { report.cats[cat] = 0; continue; }
  const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
  let kept = 0;
  for (const row of rows) {
    const en = String(row[0] || '').trim();
    const ar = String(row[1] || '').trim();
    const ex = String(row[2] || '').trim();
    if (!en || !ar) { report.rejected.push({ cat, en, why: 'empty field' }); continue; }
    if (!isLatin(en) || !isArabic(ar)) { report.rejected.push({ cat, en, why: 'wrong script' }); continue; }
    if (en.length < 2 || en.length > 46) { report.rejected.push({ cat, en, why: 'length' }); continue; }
    if (BAD.some((r) => r.test(en))) { report.rejected.push({ cat, en, why: 'filler' }); continue; }
    const key = fold(en);
    if (seen.has(key)) { report.duplicates.push({ key, kept: seen.get(key), dropped: { en, cat } }); continue; }
    seen.set(key, { en, cat });
    out.push({ en, ar, cat, ex });
    kept += 1;
  }
  report.cats[cat] = kept;
}

out.sort((a, b) => (a.cat === b.cat ? a.en.localeCompare(b.en) : CATS.indexOf(a.cat) - CATS.indexOf(b.cat)));
const total = out.length;
const withExample = out.filter((w) => w.ex).length;
const payload = {
  version: 1,
  generatedAt: report.generatedAt,
  total,
  cats: CATS.map((c) => ({ id: c, ar: CAT_AR[c], count: report.cats[c] })),
  words: out,
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(payload));

console.log('categories:');
for (const c of CATS) console.log('  ' + CAT_AR[c] + ' (' + c + '): ' + report.cats[c]);
console.log('total:', total, '| with example:', withExample, '| duplicates dropped:', report.duplicates.length, '| rejected:', report.rejected.length);
if (report.duplicates.length) console.log('dupes:', JSON.stringify(report.duplicates.slice(0, 8)));
if (report.rejected.length) console.log('rejected:', JSON.stringify(report.rejected.slice(0, 8)));
console.log('written:', OUT, (fs.statSync(OUT).size / 1024).toFixed(1) + ' KB');
