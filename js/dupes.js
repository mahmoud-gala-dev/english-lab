// dupes.js — find duplicate bank entries (pure, no DOM)
import { normEn, normAr } from './core.js';

/** English is compared ignoring case, punctuation and extra spaces. */
export function englishKey(en) {
  return normEn(en);
}

/** Arabic is compared after folding hamza, ta-marbuta and alef-maqsura. */
export function arabicKey(ar) {
  return normAr(ar);
}

/** Two entries are the same word when the English matches; if there is no
    English at all, the Arabic has to match instead. */
export function entryKey(e) {
  const en = englishKey(e && e.en);
  if (en) return 'en:' + en;
  const ar = arabicKey(e && e.ar);
  return ar ? 'ar:' + ar : '';
}

/** How complete an entry is: Arabic, examples, a real category, notes, usage. */
export function richness(e) {
  if (!e) return 0;
  let s = 0;
  if (String(e.ar || '').trim()) s += 4;
  if (String(e.example_en || '').trim()) s += 3;
  if (String(e.example_ar || '').trim()) s += 2;
  if (String(e.category || '').trim() && e.category !== 'عام') s += 2;
  if (String(e.notes || '').trim()) s += 1;
  s += Math.min(Number(e.hits) || 1, 10) / 10;
  return s;
}

/** Groups of two or more copies, richest copy first, with the keeper chosen. */
export function findGroups(bank) {
  const map = new Map();
  for (const e of bank || []) {
    const k = entryKey(e);
    if (!k) continue;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(e);
  }
  const groups = [];
  for (const [key, entries] of map) {
    if (entries.length < 2) continue;
    const scored = entries
      .map((e) => ({ e, r: richness(e) }))
      .sort((a, b) => b.r - a.r
        || (Number(b.e.hits) || 0) - (Number(a.e.hits) || 0)
        || String(a.e.createdAt || '').localeCompare(String(b.e.createdAt || '')));
    groups.push({
      key,
      label: entries.find((x) => String(x.en || '').trim())?.en || entries[0].ar || '',
      entries: scored.map((x) => x.e),
      keepId: scored[0].e.id,
      removeCount: entries.length - 1,
    });
  }
  groups.sort((a, b) => b.removeCount - a.removeCount || String(a.label).localeCompare(String(b.label)));
  return groups;
}

/** How many stored results mention this entry's English. */
export function resultsFor(entry, results) {
  const en = englishKey(entry && entry.en);
  if (!en) return 0;
  let n = 0;
  for (const r of results || []) {
    for (const w of r.weak || []) {
      if (englishKey(w) === en) n += 1;
    }
  }
  return n;
}

/** Why an entry is the one to keep, in one short line. */
export function whyKeep(e) {
  const bits = [];
  if (String(e.ar || '').trim()) bits.push('فيها عربي');
  if (String(e.example_en || '').trim()) bits.push('فيها مثال');
  if (String(e.category || '').trim() && e.category !== 'عام') bits.push('مصنّفة');
  if (String(e.notes || '').trim()) bits.push('فيها ملاحظة');
  if ((Number(e.hits) || 0) > 1) bits.push(`استُخدمت ${e.hits} مرة`);
  return bits.join(' · ') || 'أقدم نسخة';
}
