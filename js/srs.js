// srs.js — spaced repetition for bank entries (pure, no DOM)
import { todayKey } from './game.js';
import { store } from './core.js';
import { isJunkEntry } from './textcheck.js';

export const GRADES = {
  again: { label: 'تاني', en: 'Again', xp: 1 },
  hard: { label: 'صعب', en: 'Hard', xp: 2 },
  good: { label: 'كويس', en: 'Good', xp: 4 },
  easy: { label: 'سهل', en: 'Easy', xp: 5 },
};

const NEW_PER_DAY = 8;
/** How many brand-new words a day: his setting, with 8 as the old default. */
export function newPerDay() {
  const n = Number((store.state.settings || {}).newPerDay);
  return [5, 10, 20, 30, 8].includes(n) ? n : NEW_PER_DAY;
}

/** Day key offset by n days, as the app already keys its streak. */
export function dayPlus(n = 0) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** A fresh schedule for an entry that has never been reviewed. */
export function freshSchedule() {
  return { stage: 'new', due: todayKey(), interval: 0, ease: 2.5, reps: 0, lapses: 0, last: '' };
}

/** The schedule for an entry, created on first sight. */
export function scheduleOf(map, id) {
  if (!map[id]) map[id] = freshSchedule();
  return map[id];
}

/** Everything the review screen needs to know about the whole bank. */
export function overview(bank, map, today = todayKey()) {
  let due = 0; let fresh = 0; let learning = 0; let review = 0; let known = 0;
  for (const e of bank || []) {
    const s = map[e.id] || freshSchedule();
    if (s.stage === 'new') fresh += 1;
    else if (s.stage === 'known') known += 1;
    else if (s.stage === 'learning') learning += 1;
    else review += 1;
    if (s.stage !== 'new' && s.stage !== 'known' && s.due <= today) due += 1;
  }
  return { due, fresh, learning, review, known, total: (bank || []).length };
}

/** «الكلمة دي أعرفها»: a long interval, out of the new queue. */
export function markKnown(map, id, verdict, today = todayKey()) {
  if (verdict === 'know') {
    map[id] = { stage: 'known', due: dayPlus(30), interval: 30, ease: 2.6, reps: 0, lapses: 0, last: today, knownAt: today };
  } else if (verdict === 'unsure') {
    map[id] = { stage: 'learning', due: dayPlus(1), interval: 1, ease: 2.4, reps: 0, lapses: 0, last: today };
  } else {
    map[id] = { stage: 'new', due: today, interval: 0, ease: 2.5, reps: 0, lapses: 0, last: '' };
  }
  return map[id];
}

/** The state of one word, for the badge on every card. */
export function stateOf(map, id, today = todayKey()) {
  const s = map[id];
  if (!s) return { key: 'new', label: 'جديدة' };
  if (s.stage === 'known') return { key: 'known', label: 'متقنة' };
  if (s.stage === 'new') return { key: 'new', label: 'جديدة' };
  if (s.stage === 'learning') return { key: 'learning', label: 'بتتعلم' };
  if (s.due <= today) return { key: 'due', label: 'مستنية مراجعة' };
  return { key: 'review', label: 'مراجعة' };
}

/** The cards to show now: everything already due, then a few new ones. */
export function queue(bank, map, today = todayKey(), newLimit = null) {
  const limit = newLimit == null ? newPerDay() : newLimit;
  const dueCards = [];
  const newCards = [];
  for (const e of bank || []) {
    if (isJunkEntry(e)) continue;                   /* a placeholder key is not a card */
    const s = map[e.id] || freshSchedule();
    if (s.stage === 'known') continue;              /* he already said he knows it */
    if (s.stage === 'new') newCards.push(e);
    else if (s.due <= today) dueCards.push(e);
  }
  // the ones that have slipped furthest come first
  dueCards.sort((a, b) => String((map[a.id] || {}).due || '').localeCompare(String((map[b.id] || {}).due || '')));
  return dueCards.concat(newCards.slice(0, Math.max(0, limit)));
}

/** Grade one card and return its next schedule. */
export function grade(map, id, grade, today = todayKey()) {
  const s = scheduleOf(map, id);
  const ease = Number(s.ease) || 2.5;
  let interval = Number(s.interval) || 0;
  let stage = s.stage;
  let next = interval;

  if (grade === 'again') {
    s.lapses = (s.lapses || 0) + 1;
    s.ease = Math.max(1.3, ease - 0.2);
    next = 0;
    stage = 'learning';
  } else if (grade === 'hard') {
    s.ease = Math.max(1.3, ease - 0.05);
    next = stage === 'new' ? 1 : Math.max(1, Math.round(interval * 1.2));
    stage = 'learning';
  } else if (grade === 'good') {
    next = stage === 'new' ? 1 : Math.max(1, Math.round(interval * ease));
    stage = 'review';
  } else {
    s.ease = Math.min(3.2, ease + 0.1);
    next = stage === 'new' ? 3 : Math.max(2, Math.round(interval * ease * 1.3));
    stage = 'review';
  }

  s.interval = next;
  s.due = dayPlus(next);
  s.stage = stage;
  s.reps = (s.reps || 0) + 1;
  s.last = today;
  return s;
}

/** One short line about where a card stands, for the bank list. */
export function scheduleLine(s) {
  if (!s || s.stage === 'new') return 'لسه ما اتذاكرتش';
  const d = s.due || '';
  if (d <= todayKey()) return 'مستنية مراجعة النهاردة';
  return 'المراجعة الجاية ' + d;
}

/** The pool a game should draw from: what is due today, then what is being learned,
    then new words — instead of the whole bank at random. */
export function dueFirst(bank, map, today = todayKey()) {
  const due = []; const learning = []; const fresh = []; const rest = [];
  for (const e of bank || []) {
    if (!String(e.en || '').trim() || !String(e.ar || '').trim()) continue;
    // a placeholder key (original_word, TODO…) is not a word to play with
    if (isJunkEntry(e)) continue;
    const s = map[e.id];
    if (s && s.stage === 'known') continue;
    if (!s || s.stage === 'new') fresh.push(e);
    else if (s.due <= today) due.push(e);
    else if (s.stage === 'learning') learning.push(e);
    else rest.push(e);
  }
  const out = due.concat(learning, fresh.slice(0, newPerDay()), rest);
  return out.length ? out : (bank || []).filter((e) => !isJunkEntry(e));
}
