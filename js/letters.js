// letters.js — letter-by-letter model for the writing drill (pure, no DOM).
// The state is derived from the textarea's text, so typing and deleting there
// is all the trainer needs.
export const KIND = { letter: 'letter', space: 'space', punct: 'punct' };

/** Fold a single character so small Arabic/English spelling variants still match. */
export function foldChar(ch) {
  let s = String(ch || '').toLowerCase();
  s = s.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
  s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه');
  return s;
}

export function isArabic(ch) {
  return /[\u0600-\u06FF]/.test(String(ch || ''));
}

/** One entry per character, so a space or a comma is its own position. */
export function charsOf(text) {
  return Array.from(String(text || '')).map((ch, index) => ({
    ch,
    index,
    kind: /\s/.test(ch) ? KIND.space : /[\p{L}\p{N}]/u.test(ch) ? KIND.letter : KIND.punct,
    rtl: isArabic(ch),
  }));
}

export function sameChar(expected, typed) {
  const a = String(expected || '');
  const b = String(typed || '');
  if (!b) return false;
  if (a === b) return true;
  return foldChar(a) === foldChar(b);
}

export function createLetterDrill(text) {
  const chars = charsOf(text);
  return {
    text: String(text || ''),
    chars,
    typed: chars.map(() => ''),
    status: chars.map(() => 'todo'),   // todo | ok | wrong
    pos: 0,
    wrongSeen: new Set(),              // every position that was ever wrong
    mistakes: 0,
    hints: 0,
    bestRun: 0,
    finished: false,
    lastWrong: -1,
  };
}

/**
 * Rebuild the strip from what the textarea currently holds.
 * A wrong character stays marked at its exact position, and the position is
 * remembered in the mistake count even after it is fixed.
 */
export function syncFromText(L, text) {
  if (!L) return null;
  const typed = Array.from(String(text == null ? '' : text));
  L.typed = L.chars.map((_, i) => typed[i] || '');
  L.status = L.chars.map((_, i) => {
    if (i >= typed.length) return 'todo';
    return sameChar(L.chars[i].ch, typed[i]) ? 'ok' : 'wrong';
  });

  let run = 0;
  let best = 0;
  let lastWrong = -1;
  let wrongNow = 0;
  L.status.forEach((st, i) => {
    if (st === 'ok') {
      run += 1;
      if (run > best) best = run;
      return;
    }
    run = 0;
    if (st === 'wrong') {
      wrongNow += 1;
      L.wrongSeen.add(i);
      if (lastWrong < 0) lastWrong = i;
    }
  });

  if (best > L.bestRun) L.bestRun = best;
  L.lastWrong = lastWrong;
  L.mistakes = L.wrongSeen.size;
  L.pos = Math.min(typed.length, L.chars.length);
  L.finished = L.chars.length > 0 && typed.length >= L.chars.length && wrongNow === 0;
  return { lastWrong, pos: L.pos, finished: L.finished, wrongNow };
}

export function hintAt(L, i) {
  if (!L) return '';
  const k = Number.isInteger(i) && i >= 0 && i < L.chars.length ? i : L.pos;
  const cell = L.chars[k];
  if (!cell) return '';
  L.hints += 1;
  return cell.ch;
}

export function letterScore(L) {
  if (!L) return 0;
  const total = L.chars.length || 1;
  return Math.max(0, Math.min(100, Math.round((total / (total + L.mistakes)) * 100)));
}

export function progressOf(L) {
  if (!L) return { done: 0, total: 0, pct: 0 };
  const done = L.status.filter((s) => s === 'ok').length;
  const total = L.chars.length;
  return { done, total, pct: Math.round((done / (total || 1)) * 100) };
}

export function nextExpected(L) {
  if (!L || L.finished) return null;
  return L.chars[L.pos] || null;
}
