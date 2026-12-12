// translate.js — free translation (no key needed) + single word meaning
import { MINI_DICT, READY_SENTENCES } from './data.js';
import { normEn } from './core.js';

const GOOGLE = 'https://clients5.google.com/translate_a/t';
const MYMEMORY = 'https://api.mymemory.translated.net/get';

function langPair(from, to) { return `${from}|${to}`; }

async function googleTranslate(text, from, to) {
  const url = `${GOOGLE}?client=dict-chrome-ex&sl=${from}&tl=${to}&q=${encodeURIComponent(text)}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('google ' + res.status);
  const data = await res.json();
  const flat = (v) => Array.isArray(v) ? v.map(flat).filter(Boolean).join(' ') : String(v ?? '');
  const out = Array.isArray(data) ? flat(data).trim() : '';
  if (!out) throw new Error('google empty');
  return out.replace(/\s+/g, ' ').trim();
}

async function myMemoryTranslate(text, from, to) {
  const url = `${MYMEMORY}?q=${encodeURIComponent(text)}&langpair=${langPair(from, to)}&mt=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('mymemory ' + res.status);
  const data = await res.json();
  const out = data?.responseData?.translatedText || '';
  if (!out || /MYMEMORY WARNING/i.test(out)) throw new Error('mymemory empty');
  return out.trim();
}

/** Translate text. from/to are 'ar' or 'en'. Returns {text, engine}. */
export async function translateFree(text, from, to) {
  const clean = (text || '').trim();
  if (!clean) return { text: '', engine: 'none' };
  const errors = [];
  for (const [name, fn] of [['Google', googleTranslate], ['MyMemory', myMemoryTranslate]]) {
    try {
      const out = await fn(clean, from, to);
      if (out) return { text: out, engine: name };
    } catch (e) { errors.push(name + ': ' + e.message); }
  }
  // offline fallback for a single known sentence
  if (to === 'ar') {
    const hit = READY_SENTENCES.find((s) => normEn(s.en) === normEn(clean));
    if (hit) return { text: hit.ar, engine: 'offline' };
  }
  if (to === 'en') {
    const hit = READY_SENTENCES.find((s) => normEn(s.ar) === normEn(clean));
    if (hit) return { text: hit.en, engine: 'offline' };
  }
  throw new Error('الترجمة المجانية مش راضية ترد دلوقتي — جرّب تاني، أو استخدم مفتاح الذكاء الاصطناعي (' + errors.join(' / ') + ')');
}

/** Arabic meaning of a single English word (or short phrase). */
export async function wordMeaning(word) {
  const key = normEn(word);
  if (!key) return { ar: '', engine: 'none' };
  if (MINI_DICT[key]) return { ar: MINI_DICT[key], engine: 'offline' };
  try {
    const { text, engine } = await translateFree(word, 'en', 'ar');
    return { ar: text, engine };
  } catch (e) {
    return { ar: '', engine: 'none' };
  }
}

/** Split English text into word tokens keeping punctuation for display. */
export function wordSpans(text) {
  return (text || '').split(/(\s+)/).map((chunk) => {
    if (/^\s+$/.test(chunk)) return { type: 'space', text: chunk };
    const m = chunk.match(/^([^\w']*)([\w'-]+)?([^\w']*)$/);
    if (!m || !m[2]) return { type: 'punct', text: chunk };
    return { type: 'word', pre: m[1] || '', word: m[2], post: m[3] || '' };
  });
}
