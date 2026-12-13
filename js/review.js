// review.js — the «مراجعة النهاردة» screen: a spaced-repetition queue he can grade
import { store, esc, toast, speak, recordResult } from './core.js';
import { award } from './game.js';
import { overview, queue, grade, GRADES, scheduleOf } from './srs.js';

let cards = [];
let at = 0;
let graded = 0;
let xp = 0;

const map = () => {
  if (!store.state.srs || typeof store.state.srs !== 'object') store.state.srs = {};
  return store.state.srs;
};
const $ = (id) => document.getElementById(id);

/** Fill the header card: what is due, what is new, what is already scheduled. */
export function renderReview() {
  const bank = store.state.bank || [];
  const o = overview(bank, map());
  const stats = $('srsStats');
  if (stats) {
    stats.innerHTML = `
      <span class="pill">مستني دلوقتي: <b>${o.due}</b></span>
      <span class="pill">جديد: <b>${o.fresh}</b></span>
      <span class="pill">بيتعلم: <b>${o.learning}</b></span>
      <span class="pill">مراجعة: <b>${o.review}</b></span>`;
  }
  const start = $('srsStart');
  if (start) {
    const q = queue(bank, map());
    start.textContent = q.length ? `ابدأ المراجعة (${q.length})` : 'مفيش حاجة للمراجعة النهاردة';
    start.disabled = !q.length;
  }
  $('srsCard').hidden = true;
  $('srsDone').hidden = true;
}

/** Build the queue and show the first card. */
export function startReview() {
  cards = queue(store.state.bank || [], map());
  at = 0;
  graded = 0;
  xp = 0;
  if (!cards.length) { toast('مفيش حاجة مستنية مراجعة 👌'); return; }
  $('srsDone').hidden = true;
  $('srsCard').hidden = false;
  showCard();
}

/** Keep the header pills honest while he grades. */
function refreshStats() {
  const o = overview(store.state.bank || [], map());
  const stats = $('srsStats');
  if (!stats) return;
  stats.innerHTML = `
    <span class="pill">مستني دلوقتي: <b>${o.due}</b></span>
    <span class="pill">جديد: <b>${o.fresh}</b></span>
    <span class="pill">بيتعلم: <b>${o.learning}</b></span>
    <span class="pill">مراجعة: <b>${o.review}</b></span>`;
}

function showCard() {
  const e = cards[at];
  if (!e) return finish();
  const front = String(e.en || '').trim() || String(e.ar || '').trim();
  const backIsArabic = !!String(e.en || '').trim();
  $('srsProgress').textContent = `${at + 1} من ${cards.length}`;
  $('srsPrompt').innerHTML = `
    <div class="srs-front" dir="${backIsArabic ? 'ltr' : 'rtl'}">${esc(front)}</div>
    <div class="srs-hint">${esc(e.kind ? (e.kind === 'word' ? 'كلمة' : e.kind === 'phrase' ? 'عبارة' : e.kind === 'sentence' ? 'جملة' : 'قصة') : '')}
      ${e.category ? ' · ' + esc(e.category) : ''}</div>`;
  $('srsAnswer').hidden = true;
  $('srsGrades').hidden = true;
  $('srsReveal').hidden = false;
  $('srsReveal').onclick = () => reveal(e);
}

function reveal(e) {
  const ar = String(e.ar || '').trim();
  const ex = String(e.example_en || '').trim();
  const exAr = String(e.example_ar || '').trim();
  $('srsAnswer').innerHTML = `
    <div class="srs-back" dir="rtl">${esc(ar || '(مفيش ترجمة محفوظة)')}</div>
    ${ex ? `<div class="srs-ex" dir="ltr">${esc(ex)}</div>` : ''}
    ${exAr ? `<div class="srs-ex" dir="rtl">${esc(exAr)}</div>` : ''}`;
  $('srsAnswer').hidden = false;
  $('srsReveal').hidden = true;
  $('srsGrades').hidden = false;
  if (String(e.en || '').trim()) speak(String(e.en).trim());
}

function gradeCard(g) {
  const e = cards[at];
  if (!e) return;
  grade(map(), e.id, g);
  store.save();
  refreshStats();
  graded += 1;
  xp += (GRADES[g] && GRADES[g].xp) || 1;
  at += 1;
  showCard();
}

function finish() {
  $('srsCard').hidden = true;
  const done = $('srsDone');
  done.hidden = false;
  if (graded) {
    award(xp, 'review');
    recordResult({ type: 'review', score: graded, total: graded, weak: [], graded, xp });
  }
  const o = overview(store.state.bank || [], map());
  done.innerHTML = `
    <h3>خلصت مراجعة النهاردة ✅</h3>
    <p>راجعت <b>${graded}</b> عنصر واتاخدت عليهم <b>${xp}</b> نقطة.
      عندك <b>${o.due}</b> لسه مستنيين، و<b>${o.fresh}</b> جديد لسه ما اتذاكرش.</p>
    <button class="btn primary" id="srsAgain">ارجع للمراجعة</button>`;
  const again = $('srsAgain');
  if (again) again.onclick = renderReview;
  // if this review was started from the daily plan, hand him to the next step
  document.dispatchEvent(new CustomEvent('plan:step-done', { detail: { ids: ['review', 'new'] } }));
}

/** Wire the buttons once, at boot. */
export function initReview() {
  const start = $('srsStart');
  if (start) start.onclick = startReview;
  const row = $('srsGrades');
  if (row) {
    row.querySelectorAll('[data-grade]').forEach((b) => {
      b.onclick = () => gradeCard(b.dataset.grade);
    });
  }
}

export { scheduleOf };
