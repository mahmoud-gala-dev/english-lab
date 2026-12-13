// importer.js — paste JSON, understand the common shapes, preview, merge without duplicates
import { store, normEn, normAr, addToBank } from './core.js';

const EN_KEYS = ['en', 'english', 'word', 'term', 'sentence', 'phrase', 'text', 'front', 'q', 'value', 'english_word', 'englishword', 'word_en', 'en_word', 'question', 'source'];
const AR_KEYS = ['ar', 'arabic', 'translation', 'meaning', 'back', 'a', 'arabic_translation', 'arabicword', 'word_ar', 'ar_word', 'def', 'definition', 'answer', 'target', 'المعنى', 'معنى', 'الترجمة', 'ترجمة', 'عربي', 'العربي', 'الانجليزي', 'الإنجليزي'];
const EX_EN_KEYS = ['example_en', 'example', 'sentence_en', 'example_english', 'usage', 'context', 'example_sentence', 'exampleen'];
const EX_AR_KEYS = ['example_ar', 'example_arabic', 'example_translation', 'مثال', 'المثال'];
const CAT_KEYS = ['category', 'cat', 'topic', 'tag', 'unit', 'group', 'lesson', 'تصنيف', 'الوحدة'];
const KIND_KEYS = ['kind', 'type', 'pos', 'part', 'part_of_speech', 'نوع'];
const SKIP_KEYS = ['app', 'version', 'exportedat', 'exported_at', 'settings', 'meta', 'createdat', 'id', 'uid', 'hits', 'starred', 'lastseen', 'source'];

const isArabic = (s) => /[\u0600-\u06FF]/.test(s || '');
const isLatin = (s) => /[A-Za-z]/.test(s || '');

function str(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number') return String(v);
  if (Array.isArray(v)) return v.map(str).filter(Boolean).join('، ');
  return '';
}

function pick(obj, keys) {
  const lower = {};
  for (const [k, v] of Object.entries(obj)) lower[String(k).toLowerCase().trim()] = v;
  for (const k of keys) {
    if (lower[k] !== undefined && lower[k] !== null && lower[k] !== '') return str(lower[k]);
  }
  return '';
}

function mapKind(raw, en, ar) {
  const k = (raw || '').toLowerCase();
  if (/^(word|words|كلمة|كلمات|vocab|vocabulary)$/.test(k)) return 'word';
  if (/^(sentence|sentences|جملة|جمل|phrase)$/.test(k)) return 'sentence';
  if (/^(story|stories|قصة|قصص)$/.test(k)) return 'story';
  const words = (en || '').trim().split(/\s+/).filter(Boolean).length;
  return words >= 4 ? 'sentence' : 'word';
}

function makeItem(src, kindHint) {
  const en = pick(src, EN_KEYS);
  const ar = pick(src, AR_KEYS);
  if (!en && !ar) return null;
  const kind = mapKind(pick(src, KIND_KEYS) || kindHint, en, ar);
  return {
    en,
    ar,
    kind,
    example_en: pick(src, EX_EN_KEYS),
    example_ar: pick(src, EX_AR_KEYS),
    category: pick(src, CAT_KEYS) || 'استيراد',
  };
}

function pairItem(key, val, kindHint) {
  const k = String(key || '').trim();
  const v = str(val);
  if (!k || !v) return null;
  let en = '', ar = '';
  if (isArabic(k) && isLatin(v)) { en = v; ar = k; }
  else if (isLatin(k) && isArabic(v)) { en = k; ar = v; }
  else if (isLatin(k) && isLatin(v)) { en = k; ar = v; }
  else if (isArabic(k) && isArabic(v)) { ar = k; return { en: '', ar: v || k, kind: 'word', example_en: '', example_ar: '', category: 'استيراد' }; }
  else return null;
  return { en, ar, kind: mapKind(kindHint, en, ar), example_en: '', example_ar: '', category: 'استيراد' };
}

function looksLikeItem(obj) {
  const keys = Object.keys(obj).map((k) => k.toLowerCase());
  const hasEn = EN_KEYS.some((k) => keys.includes(k));
  const hasAr = AR_KEYS.some((k) => keys.includes(k));
  return hasEn || hasAr;
}

function repair(text) {
  return text
    .replace(/^\uFEFF/, '')
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/[\u201C\u201D]/g, '"');
}

/** Parse any pasted JSON text into a flat item list. Throws a friendly Arabic error. */
export function parseJSONText(raw) {
  const text = (raw || '').replace(/^\uFEFF/, '').trim();
  if (!text) throw new Error('الصق JSON الأول');
  let data = null;
  let err = null;
  for (const candidate of [text, repair(text)]) {
    try { data = JSON.parse(candidate); err = null; break; } catch (e) { err = e; }
  }
  if (err) {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length > 1 && lines.every((l) => /^[[{]/.test(l))) {
      try { data = lines.map((l) => JSON.parse(repair(l))); err = null; } catch (e) { /* keep original error */ }
    }
  }
  if (err) throw new Error('النص مش JSON صحيح — ' + err.message);
  const items = extract(data);
  if (!items.length) throw new Error('مفيش كلمات ولا جمل في النص ده — لازم يكون فيه en/ar أو word/translation أو {"apple":"تفاحة"}');
  return items;
}

function extract(data) {
  const items = [];
  const walk = (node, hint) => {
    if (node == null) return;
    if (Array.isArray(node)) { node.forEach((n) => walk(n, hint)); return; }
    if (typeof node === 'string') {
      const t = node.trim();
      if (!t) return;
      const m = t.split(/\s*[-–—:|=]\s+|\s*,\s*/);
      if (m.length >= 2) {
        const it = pairItem(m[0], m.slice(1).join(' '), hint);
        if (it) items.push(it);
      }
      return;
    }
    if (typeof node !== 'object') return;
    if (looksLikeItem(node)) {
      const it = makeItem(node, hint);
      if (it) items.push(it);
      return;
    }
    for (const [k, v] of Object.entries(node)) {
      const kl = String(k).toLowerCase();
      if (SKIP_KEYS.includes(kl)) continue;
      const childHint = /word|كلم/i.test(k) ? 'word'
        : /sentence|جمل|phrase/i.test(k) ? 'sentence'
          : /story|قصة|حكاي/i.test(k) ? 'story'
            : hint;
      if (typeof v === 'string' || typeof v === 'number') {
        const it = pairItem(k, v, childHint);
        if (it) items.push(it);
      } else {
        walk(v, childHint);
      }
    }
  };
  walk(data, '');
  return items;
}

/** Compare the parsed items with the bank and with each other. */
export function previewItems(items) {
  const bank = store.state.bank;
  const seen = new Set();
  const rows = [];
  let dupBank = 0;
  let dupText = 0;
  let empty = 0;
  let noAr = 0;

  for (const it of items) {
    const en = (it.en || '').trim();
    const ar = (it.ar || '').trim();
    if (!en && !ar) { empty += 1; continue; }
    const key = normEn(en) + '|' + normAr(ar);
    const keyEn = normEn(en);
    // the same English anywhere in the bank counts as a duplicate, even with a
    // different Arabic, so a paste cannot bring duplicates back
    const inBank = keyEn && bank.some((e) => normEn(e.en) === keyEn);
    if (inBank) { dupBank += 1; rows.push({ ...it, status: 'bank' }); continue; }
    if (seen.has(key)) { dupText += 1; rows.push({ ...it, status: 'text' }); continue; }
    seen.add(key);
    if (!ar) noAr += 1;
    rows.push({ ...it, status: 'new' });
  }
  const fresh = rows.filter((r) => r.status === 'new').length;
  return { total: items.length, fresh, dupBank, dupText, empty, noAr, rows };
}

/** Add the fresh rows to the bank. Returns { added, skipped, reasons }. */
export function applyItems(items) {
  const pv = previewItems(items);
  let added = 0;
  for (const row of pv.rows) {
    if (row.status !== 'new') continue;
    const before = store.state.bank.length;
    addToBank({
      kind: row.kind, en: row.en, ar: row.ar,
      example_en: row.example_en, example_ar: row.example_ar,
      category: row.category || 'استيراد', source: 'import',
    });
    if (store.state.bank.length > before) added += 1;
  }
  store.save();
  return {
    added,
    skipped: pv.dupBank + pv.dupText + pv.empty,
    reasons: {
      inBank: pv.dupBank,
      inText: pv.dupText,
      empty: pv.empty,
      noArabic: pv.noAr,
    },
  };
}

export function summaryText(pv) {
  const bits = [];
  bits.push(pv.fresh + ' جديد');
  if (pv.dupBank) bits.push(pv.dupBank + ' موجود في المحصلة');
  if (pv.dupText) bits.push(pv.dupText + ' مكرر في نفس النص');
  if (pv.empty) bits.push(pv.empty + ' فاضي');
  if (pv.noAr) bits.push(pv.noAr + ' من غير ترجمة');
  return bits.join(' · ');
}
