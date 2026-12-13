// letters.js — letter-by-letter model for the writing drill (pure, no DOM)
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
    mistakes: 0,
    hints: 0,
    run: 0,
    bestRun: 0,
    finished: false,
    lastWrong: -1,
  };
}

/** Type one character at the current position. A wrong character never advances. */
export function typeChar(L, ch) {
  if (!L || L.finished) return { ok: false, ignored: true };
  const i = L.pos;
  if (i >= L.chars.length) return { ok: false, ignored: true };
  const expected = L.chars[i].ch;
  L.typed[i] = ch;
  if (sameChar(expected, ch)) {
    L.status[i] = 'ok';
    L.pos = i + 1;
    L.run += 1;
    if (L.run > L.bestRun) L.bestRun = L.run;
    L.lastWrong = -1;
    if (L.pos >= L.chars.length) L.finished = true;
    return { ok: true, index: i, expected, done: L.finished };
  }
  L.status[i] = 'wrong';
  L.mistakes += 1;
  L.run = 0;
  L.lastWrong = i;
  return { ok: false, index: i, expected, typed: ch };
}

export function backspace(L) {
  if (!L || L.finished) return false;
  if (L.status[L.pos] === 'wrong') {
    L.status[L.pos] = 'todo';
    L.typed[L.pos] = '';
    L.lastWrong = -1;
    return true;
  }
  if (L.pos === 0) return false;
  const i = L.pos - 1;
  L.pos = i;
  L.status[i] = 'todo';
  L.typed[i] = '';
  L.run = 0;
  return true;
}

/** Jump back to a character to fix it (never forward past what he has reached). */
export function jumpTo(L, i) {
  if (!L || L.finished) return false;
  if (i < 0 || i >= L.chars.length) return false;
  if (i > L.pos) return false;
  L.pos = i;
  L.status[i] = 'todo';
  L.typed[i] = '';
  L.run = 0;
  L.lastWrong = -1;
  return true;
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
