// quiz.js — full test mode: questions built from his own bank (pure, no DOM)
import { normAr, normEn } from './core.js';

export const TYPES = ['en2ar', 'ar2en', 'spell'];

export const TYPE_LABEL = {
  en2ar: 'إنجليزي ← عربي',
  ar2en: 'عربي ← إنجليزي',
  spell: 'اكتب الكلمة',
};

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function same(a, b, kind) {
  if (kind === 'ar') return normAr(a) === normAr(b);
  return normEn(a) === normEn(b);
}

/**
 * Build a test from the bank: mixed types, one question per entry.
 * opts: { count, types }
 */
export function buildQuestions(bank, opts = {}) {
  const wanted = Math.max(3, Math.min(Number(opts.count) || 10, 30));
  const types = Array.isArray(opts.types) && opts.types.length ? opts.types : TYPES;
  const pool = (bank || []).filter((e) => e && e.en && e.ar);
  if (pool.length < 3) return [];

  const picks = shuffle(pool).slice(0, Math.min(wanted, pool.length));
  const out = [];
  picks.forEach((e, i) => {
    const type = types[i % types.length];
    if (type === 'spell') {
      out.push({
        id: 'q' + i, type, entryId: e.id,
        prompt: e.ar || '', promptDir: 'rtl',
        answer: e.en, answerKind: 'en',
        en: e.en, ar: e.ar, choices: null,
      });
      return;
    }
    const answer = type === 'en2ar' ? e.ar : e.en;
    const answerKind = type === 'en2ar' ? 'ar' : 'en';
    const others = shuffle(pool.filter((x) => x.id !== e.id))
      .map((x) => (type === 'en2ar' ? x.ar : x.en))
      .filter((v) => v && !same(v, answer, answerKind));
    const choices = shuffle([answer, ...others.slice(0, 3)])
      .filter((v, idx, arr) => arr.indexOf(v) === idx);
    out.push({
      id: 'q' + i, type, entryId: e.id,
      prompt: type === 'en2ar' ? e.en : e.ar,
      promptDir: type === 'en2ar' ? 'ltr' : 'rtl',
      answer, answerKind, en: e.en, ar: e.ar, choices,
    });
  });
  return out;
}

export function gradeAnswer(q, given) {
  const value = String(given == null ? '' : given).trim();
  if (!value) return { ok: false, expected: q.answer, given: '' };
  if (q.type === 'spell') {
    // spelling: ignore case, punctuation and extra spaces
    const clean = (s) => normEn(String(s || '').replace(/[.,!?;:'"…،؛]/g, ' '));
    return { ok: clean(value) === clean(q.answer), expected: q.answer, given: value };
  }
  return { ok: same(value, q.answer, q.answerKind), expected: q.answer, given: value };
}

/** Weak spots across stored results: the words he got wrong most often. */
export function weakSpots(results, limit = 5) {
  const counts = new Map();
  for (const r of results || []) {
    for (const w of r.weak || []) {
      if (!w) continue;
      counts.set(w, (counts.get(w) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word, n]) => ({ word, n }));
}

export function summarize(results) {
  const list = Array.isArray(results) ? results : [];
  if (!list.length) return { count: 0, avg: 0, best: 0, last: null };
  const scores = list.map((r) => Number(r.score) || 0);
  return {
    count: list.length,
    avg: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    best: Math.max(...scores),
    last: list[0] || null,
  };
}
