// srs.js — spaced repetition for bank entries (pure, no DOM)
import { todayKey } from './game.js';

export const GRADES = {
  again: { label: 'تاني', en: 'Again', xp: 1 },
  hard: { label: 'صعب', en: 'Hard', xp: 2 },
  good: { label: 'كويس', en: 'Good', xp: 4 },
  easy: { label: 'سهل', en: 'Easy', xp: 5 },
};

const NEW_PER_DAY = 8;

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
  let due = 0; let fresh = 0; let learning = 0; let review = 0;
  for (const e of bank || []) {
    const s = map[e.id] || freshSchedule();
    if (s.stage === 'new') fresh += 1;
    else if (s.stage === 'learning') learning += 1;
    else review += 1;
    if (s.stage !== 'new' && s.due <= today) due += 1;
  }
  return { due, fresh, learning, review, total: (bank || []).length };
}

/** The cards to show now: everything already due, then a few new ones. */
export function queue(bank, map, today = todayKey(), newLimit = NEW_PER_DAY) {
  const dueCards = [];
  const newCards = [];
  for (const e of bank || []) {
    const s = map[e.id] || freshSchedule();
    if (s.stage === 'new') newCards.push(e);
    else if (s.due <= today) dueCards.push(e);
  }
  // the ones that have slipped furthest come first
  dueCards.sort((a, b) => String((map[a.id] || {}).due || '').localeCompare(String((map[b.id] || {}).due || '')));
  return dueCards.concat(newCards.slice(0, Math.max(0, newLimit)));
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
