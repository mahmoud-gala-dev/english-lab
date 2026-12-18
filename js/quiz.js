// quiz.js — full test mode: questions built from his own bank (pure, no DOM)
import { normAr, normEn } from './core.js';
import { isJunkEntry } from './textcheck.js';

export const TYPES = ['en2ar', 'ar2en', 'spell', 'short'];

export const TYPE_LABEL = {
  en2ar: 'إنجليزي ← عربي',
  ar2en: 'عربي ← إنجليزي',
  spell: 'اكتب الكلمة',
  short: 'إجابة قصيرة',
};

export const KIND_LABEL = {
  word: 'كلمات',
  phrase: 'عبارات',
  sentence: 'جمل',
  story: 'قصص',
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

/** What the bank can actually supply, per kind. */
export function availability(bank) {
  const pool = (bank || []).filter((e) => e && e.en && e.ar && !isJunkEntry(e));
  const by = { word: 0, phrase: 0, sentence: 0, story: 0 };
  for (const e of pool) {
    const k = e.kind || 'word';
    by[k] = (by[k] || 0) + 1;
  }
  return { by, total: pool.length };
}

function makeQuestion(entry, type, pool, index) {
  // short: the Arabic on screen, he types the English himself (no choices)
  if (type === 'short') {
    return {
      id: 'q' + index, type, entryId: entry.id,
      prompt: entry.ar || '', promptDir: 'rtl',
      answer: entry.en, answerKind: 'en',
      en: entry.en, ar: entry.ar, choices: null,
    };
  }
  if (type === 'spell') {
    return {
      id: 'q' + index, type, entryId: entry.id,
      prompt: entry.ar || '', promptDir: 'rtl',
      answer: entry.en, answerKind: 'en',
      en: entry.en, ar: entry.ar, choices: null,
    };
  }
  const answer = type === 'en2ar' ? entry.ar : entry.en;
  const answerKind = type === 'en2ar' ? 'ar' : 'en';
  const others = shuffle(pool.filter((x) => x.id !== entry.id))
    .map((x) => (type === 'en2ar' ? x.ar : x.en))
    .filter((v) => v && !same(v, answer, answerKind));
  const choices = shuffle([answer, ...others.slice(0, 3)])
    .filter((v, idx, arr) => arr.indexOf(v) === idx);
  return {
    id: 'q' + index, type, entryId: entry.id,
    prompt: type === 'en2ar' ? entry.en : entry.ar,
    promptDir: type === 'en2ar' ? 'ltr' : 'rtl',
    answer, answerKind, en: entry.en, ar: entry.ar, choices,
  };
}

/**
 * Build a test from the bank.
 * opts.plan: [{ kind: 'word'|'phrase'|'sentence'|'story'|null, count }]
 * opts.types: any of TYPES
 */
export function buildQuestions(bank, opts = {}) {
  const types = Array.isArray(opts.types) && opts.types.length ? opts.types : TYPES;
  const pool = (bank || []).filter((e) => e && e.en && e.ar && !isJunkEntry(e));
  if (!pool.length) return [];

  const plan = Array.isArray(opts.plan) && opts.plan.length
    ? opts.plan
    : [{ kind: null, count: Math.max(1, Math.min(Number(opts.count) || 10, 30)) }];

  const out = [];
  let ti = 0;
  for (const step of plan) {
    const want = Math.max(0, Math.min(Number(step.count) || 0, 30));
    if (!want) continue;
    const kindPool = step.kind ? pool.filter((e) => (e.kind || 'word') === step.kind) : pool;
    for (const entry of shuffle(kindPool).slice(0, want)) {
      out.push(makeQuestion(entry, types[ti % types.length], pool, out.length));
      ti += 1;
    }
  }
  return out;
}

export function gradeAnswer(q, given) {
  const value = String(given == null ? '' : given).trim();
  if (!value) return { ok: false, expected: q.answer, given: '' };
  if (q.type === 'spell' || q.type === 'short') {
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
