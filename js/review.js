// review.js — the «مراجعة النهاردة» screen: a spaced-repetition queue he can grade
import { store, esc, toast, speak, recordResult, recordMistake, normAr, normEn, tokenize, compareWords } from './core.js';
import { award } from './game.js';
import { listenOnce, scoreSpeech } from './speech.js';
import { azReady, startRecorder, assess, renderAssessment } from './azure.js';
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
    const q = queue(filteredBank(), map());
    start.textContent = q.length ? `ابدأ المراجعة (${q.length})` : 'مفيش حاجة للمراجعة النهاردة';
    start.disabled = !q.length;
  }
  const catSel = $('srsCat');
  if (catSel) {
    const keep = catSel.value;
    const cats = [...new Set((bank || []).map((e) => e.category).filter(Boolean))].sort();
    catSel.innerHTML = '<option value="">كل التصنيفات</option>' + cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
    catSel.value = cats.includes(keep) ? keep : '';
  }
  ['srsCat', 'srsKind'].forEach((id) => {
    const el = $(id);
    if (el && !el.dataset.wired) {
      el.dataset.wired = '1';
      el.addEventListener('change', () => renderReview());
    }
  });
  $('srsCard').hidden = true;
  $('srsDone').hidden = true;
}

/** The bank, narrowed by the two filters above the start button. */
function filteredBank() {
  const cat = ($('srsCat') || {}).value || '';
  const kind = ($('srsKind') || {}).value || '';
  return (store.state.bank || []).filter((e) => (!cat || e.category === cat) && (!kind || e.kind === kind));
}

/** Build the queue and show the first card. */
export function startReview() {
  cards = queue(filteredBank(), map());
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

/* what he must type: the Arabic prompt when there is one, so he produces English */
/** The word's own example with the word blanked, so he recalls it inside a sentence. */
function clozeOf(e) {
  const en = String(e.en || '').trim();
  const ex = String(e.example_en || '').trim();
  if (!en || !ex) return '';
  const re = new RegExp('\\b' + en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
  if (!re.test(ex)) return '';
  return ex.replace(re, '_____');
}

function answerOf(e) {
  const en = String(e.en || '').trim();
  const ar = String(e.ar || '').trim();
  const cloze = clozeOf(e);
  if (en && ar) return { prompt: ar, pdir: 'rtl', target: en, tdir: 'ltr', lang: 'en', cloze };
  if (en) return { prompt: en, pdir: 'ltr', target: ar, tdir: 'rtl', lang: 'ar', cloze: '' };
  return { prompt: ar, pdir: 'rtl', target: '', tdir: 'ltr', lang: 'en', cloze: '' };
}

/** Grade what he actually wrote, word by word, and show the difference. */
function judgeTyped(target, typed, lang) {
  if (lang === 'ar') {
    const ok = normAr(target) !== '' && normAr(target) === normAr(typed);
    return { ok, ratio: ok ? 1 : 0, html: '' };
  }
  const t = tokenize(normEn(target));
  const g = tokenize(normEn(typed));
  if (!t.length) return { ok: false, ratio: 0, html: '' };
  const ops = compareWords(t, g);
  const hits = ops.filter((o) => o.type === 'ok').length;
  const ratio = hits / t.length;
  const html = ops.map((o) => {
    if (o.type === 'ok') return `<span class="df-ok">${esc(o.exp)}</span>`;
    if (o.type === 'sub') return `<span class="df-no">${esc(o.got)}</span><span class="df-want">${esc(o.exp)}</span>`;
    if (o.type === 'del') return `<span class="df-want">${esc(o.exp)}</span>`;
    return `<span class="df-no">${esc(o.got)}</span>`;
  }).join(' ');
  return { ok: ratio === 1, ratio, html };
}

function suggest(ratio) {
  if (ratio >= 1) return 'easy';
  if (ratio >= 0.8) return 'good';
  if (ratio >= 0.45) return 'hard';
  return 'again';
}

function showCard() {
  const e = cards[at];
  if (!e) return finish();
  const p = answerOf(e);
  $('srsProgress').textContent = `${at + 1} من ${cards.length}`;
  $('srsPrompt').innerHTML = `
    <div class="srs-front" dir="${p.pdir}">${esc(p.prompt)}</div>
    ${p.cloze ? `<div class="srs-cloze" dir="ltr">${esc(p.cloze)}</div>` : ''}
    <div class="srs-hint">${esc(e.kind ? (e.kind === 'word' ? 'كلمة' : e.kind === 'phrase' ? 'عبارة' : e.kind === 'sentence' ? 'جملة' : 'قصة') : '')}
      ${e.category ? ' · ' + esc(e.category) : ''}</div>
    <div class="row gap wrap mt">
      <input class="input grow" id="srsTyped" dir="${p.tdir}" autocomplete="off" spellcheck="false" placeholder="${p.lang === 'en' ? 'اكتب الإنجليزي… أو دوس 🎙️ وقولها' : 'اكتب العربي…'}">
      <button class="btn primary" id="srsCheck">تحقق</button>
      ${p.lang === 'en' ? '<button class="btn" id="srsSay" title="قولها بصوتك">🎙️</button>' : ''}
    </div>
    <div id="srsTypedFb" class="mt"></div>
    <div id="srsPron" class="mt"></div>`;
  $('srsAnswer').hidden = true;
  $('srsGrades').hidden = true;
  $('srsReveal').hidden = false;
  $('srsReveal').textContent = 'شوف الإجابة';
  $('srsReveal').onclick = () => reveal(e);
  const input = $('srsTyped');
  if (input) {
    input.focus();
    input.onkeydown = (ev) => { if (ev.key === 'Enter') checkTyped(e, p); };
  }
  const check = $('srsCheck');
  if (check) check.onclick = () => checkTyped(e, p);
  const say = $('srsSay');
  if (say) say.onclick = () => sayCard(e, p);
}

/** Say the answer out loud. With an Azure Speech key the recording is also scored for
    pronunciation, word by word; without one it falls back to the browser recogniser, which
    only tells him whether his speech landed. */
async function sayCard(e, p) {
  const fb = $('srsTypedFb');
  const pron = $('srsPron');
  if (pron) pron.innerHTML = '';
  let rec = null;
  if (azReady()) {
    try { rec = await startRecorder(); } catch (err) { rec = null; }
  }
  if (fb) fb.innerHTML = '<span class="muted">بسمع… اتكلم دلوقتي</span>';
  try {
    listenOnce(async (res) => {
      const heard = String((res && res.text) || '').trim();
      if (rec) {
        const blob = rec.stop();
        rec = null;
        if (pron) pron.innerHTML = '<span class="muted">بقيّم النطق…</span>';
        const r = await assess(blob, p.target);
        if (r.ok) renderAssessment(r, pron);
        else if (pron) {
          const why = r.reason === 'bad-key' ? 'المفتاح مرفوض — راجع مفتاح Azure في الإعدادات'
            : (r.reason === 'no-speech' || r.reason === 'initialsilence') ? 'مسمعتش كلام واضح في التسجيل'
            : r.reason === 'network' ? 'مش قادر أوصل لـ Azure'
            : 'التقييم مش متاح دلوقتي (' + r.reason + ')';
          pron.innerHTML = `<div class="status bad">${esc(why)}</div>`;
        }
      }
      if (!heard) {
        if (fb) fb.innerHTML = '<div class="status bad">مسمعتش حاجة — جرّب تاني</div>';
        return;
      }
      const input = $('srsTyped');
      if (input) input.value = heard;
      checkTyped(e, p, heard);
      if (!azReady() && fb) {
        fb.innerHTML += '<div class="muted mt" style="font-size:12px">عايز درجة نطق لكل كلمة؟ ضيف مفتاح Azure Speech في الإعدادات.</div>';
      }
    });
  } catch (err) {
    if (rec) { try { rec.stop(); } catch (e2) {} }
    if (fb) fb.innerHTML = `<div class="status bad">${esc(err.message || 'المتصفح مش بيدعم الميكروفون')}</div>`;
  }
}

function checkTyped(e, p, override) {
  const typed = (override != null ? override : ($('srsTyped')?.value || '')).trim();
  if (!typed) return;
  const r = judgeTyped(p.target, typed, p.lang);
  const g = suggest(r.ratio);
  const fb = $('srsTypedFb');
  if (fb) {
    fb.innerHTML = `
      <div class="status ${r.ok ? 'ok' : 'bad'}">${r.ok ? 'صح ✅' : 'الصح:'}</div>
      ${r.ok ? '' : `<div class="ten-diff" dir="${p.tdir}">${r.html || esc(p.target)}</div>`}`;
  }
  if (!r.ok) recordMistake({ correct: p.target, given: typed, prompt: p.prompt, source: 'review' });
  reveal(e, g);
}

function reveal(e, suggested) {
  const ar = String(e.ar || '').trim();
  const en = String(e.en || '').trim();
  const ex = String(e.example_en || '').trim();
  const exAr = String(e.example_ar || '').trim();
  $('srsAnswer').innerHTML = `
    <div class="srs-back" dir="rtl">${esc(ar || '(مفيش ترجمة محفوظة)')}</div>
    ${en && ar ? `<div class="srs-ex" dir="ltr">${esc(en)}</div>` : ''}
    ${ex ? `<div class="srs-ex" dir="ltr">${esc(ex)}</div>` : ''}
    ${exAr ? `<div class="srs-ex" dir="rtl">${esc(exAr)}</div>` : ''}`;
  $('srsAnswer').hidden = false;
  $('srsReveal').hidden = true;
  $('srsGrades').hidden = false;
  const row = $('srsGrades');
  if (row) {
    const LABEL = { again: 'تاني · Again', hard: 'صعب · Hard', good: 'كويس · Good', easy: 'سهل · Easy' };
    row.querySelectorAll('[data-grade]').forEach((b) => {
      const isPick = suggested && b.dataset.grade === suggested;
      b.classList.toggle('primary', !!isPick);
      b.textContent = (LABEL[b.dataset.grade] || b.dataset.grade) + (isPick ? ' · مقترح' : '');
    });
  }
  if (en) speak(en);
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
