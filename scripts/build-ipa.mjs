// build-ipa.mjs — CMU Pronouncing Dictionary (ARPAbet) → IPA, once, offline.
// No pronunciation is ever invented here: a word that CMUdict does not list gets no entry,
// and the app shows nothing for it. Run: node scripts/build-ipa.mjs <cmudict.dict> data/ipa.json
import fs from 'node:fs';

const MAP = {
  AA: 'ɑ', AE: 'æ', AH: 'ʌ', AO: 'ɔ', AW: 'aʊ', AY: 'aɪ', EH: 'ɛ', EY: 'eɪ', IH: 'ɪ', IY: 'i',
  OW: 'oʊ', OY: 'ɔɪ', UH: 'ʊ', UW: 'u',
  ER: 'ɝ',
  B: 'b', CH: 'tʃ', D: 'd', DH: 'ð', F: 'f', G: 'ɡ', HH: 'h', JH: 'dʒ', K: 'k', L: 'l', M: 'm',
  N: 'n', NG: 'ŋ', P: 'p', R: 'ɹ', S: 's', SH: 'ʃ', T: 't', TH: 'θ', V: 'v', W: 'w', Y: 'j',
  Z: 'z', ZH: 'ʒ',
};
const VOWELS = new Set(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW', 'ER']);

function toIpa(phones) {
  let out = '';
  for (const p of phones) {
    const m = /^([A-Z]+)([012])?$/.exec(p);
    if (!m) continue;
    const base = m[1];
    const stress = m[2];
    if (!MAP[base]) continue;
    let s = MAP[base];
    /* unstressed AH and ER have their own reduced symbols */
    if (base === 'AH' && stress === '0') s = 'ə';
    if (base === 'ER' && stress === '0') s = 'ɚ';
    if (VOWELS.has(base) && stress === '1') s = 'ˈ' + s;
    if (VOWELS.has(base) && stress === '2') s = 'ˌ' + s;
    out += s;
  }
  return out;
}

const src = process.argv[2] || 'cmudict.dict';
const dst = process.argv[3] || 'data/ipa.json';
const lines = fs.readFileSync(src, 'utf8').split('\n');
const out = {};
let taken = 0;
for (const line of lines) {
  if (!line || line.startsWith(';;;')) continue;
  const sp = line.indexOf(' ');
  if (sp < 0) continue;
  let word = line.slice(0, sp).toLowerCase();
  /* "word(2)" is an alternate pronunciation — the first one wins */
  const alt = word.indexOf('(');
  if (alt > 0) continue;
  const phones = line.slice(sp + 1).trim().split(/\s+/);
  const ipa = toIpa(phones);
  if (!ipa) continue;
  if (out[word]) continue;
  out[word] = ipa;
  taken += 1;
}
fs.writeFileSync(dst, JSON.stringify(out));
console.log(`entries: ${taken} → ${dst} (${(fs.statSync(dst).size / 1048576).toFixed(2)} MB)`);
