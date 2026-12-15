// tenmin.js — «١٠ دقايق»: one button that assembles a complete session.
// Eight scheduled cards answered by typing, one production task from his own work,
// one listening item, a clock that stops at ten minutes, and a summary at the end.
import { store, esc, toast, speak, recordResult, recordMistake, normAr, normEn, tokenize, compareWords } from './core.js';
import { queue, grade } from './srs.js';
import { award } from './game.js';

const $ = (id) => document.getElementById(id);
const TOTAL = 600; // ten minutes, in seconds

let run = null;

const bank = () => (store.state.bank || []).filter((e) => String(e.en || '').trim() || String(e.ar || '').trim());
const srsMap = () => {
  if (!store.state.srs || typeof store.state.srs !== 'object') store.state.srs = {};
  return store.state.srs;
};

/* the answer he must type: Arabic prompt when there is one, so he produces English */
function pairOf(e) {
  const en = String(e.en || '').trim();
  const ar = String(e.ar || '').trim();
  if (en && ar) return { prompt: ar, pdir: 'rtl', target: en, tdir: 'ltr', lang: 'en' };
  if (en) return { prompt: en, pdir: 'ltr', target: ar, tdir: 'rtl', lang: 'ar' };
  return { prompt: ar, pdir: 'rtl', target: '', tdir: 'ltr', lang: 'en' };
}

function judge(target, typed, lang) {
  if (lang === 'ar') {
    const ok = normAr(target) === normAr(typed) && normAr(typed) !== '';
    return { ok, ratio: ok ? 1 : 0, html: '' };
  }
  const t = tokenize(normEn(target));
  const g = tokenize(normEn(typed));
  if (!t.length) return { ok: false, ratio: 0, html: '' };
  const ops = compareWords(t, g);
  const ok = ops.filter((o) => o.type === 'ok').length;
  const ratio = ok / t.length;
  const html = ops.map((o) => {
    if (o.type === 'ok') return `<span class="df-ok">${esc(o.exp)}</span>`;
    if (o.type === 'sub') return `<span class="df-no">${esc(o.got)}</span><span class="df-want">${esc(o.exp)}</span>`;
    if (o.type === 'del') return `<span class="df-want">${esc(o.exp)}</span>`;
    return `<span class="df-no">${esc(o.got)}</span>`;
  }).join(' ');
  return { ok: ratio === 1, ratio, html };
}

function gradeFor(ratio) {
  if (ratio >= 1) return 'easy';
  if (ratio >= 0.8) return 'good';
  if (ratio >= 0.45) return 'hard';
  return 'again';
}

/* ---------------- render ---------------- */
export function renderTenMin() {
  const host = $('tenCard');
  if (!host) return;
  const q = queue(bank(), srsMap());
  const mins = Math.round(TOTAL / 60);
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">${mins} دقايق <em>One session</em></span>
      <span class="pill">${q.length ? q.length + ' كارت جاهز' : 'محتاج كلمات'}</span>
    </div>
    <p class="muted">جلسة واحدة كاملة: كروت المراجعة بإجابة مكتوبة، بعدها مهمة إنتاج من شغلك، وبعدها حاجة استماع. المؤقّت بيقفل الجلسة لوحده عند الدقيقة العاشرة.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="tenStart">ابدأ الجلسة</button>
      <button class="btn sm" id="tenStop" hidden>وقف</button>
      <span class="pill" id="tenClock" hidden>10:00</span>
    </div>
    <div id="tenBody" class="mt"></div>`;
  $('tenStart').onclick = startSession;
  $('tenStop').onclick = () => finish('وقفت الجلسة');
}

function startSession() {
  const map = srsMap();
  const cards = queue(bank(), map)
    .slice(0, 14)
    .sort((a, b) => (Number((map[b.id] || {}).lapses) || 0) - (Number((map[a.id] || {}).lapses) || 0))
    .slice(0, 8);
  if (!cards.length) {
    toast('مفيش كروت مستنية — احفظ كلمات أو حمّل محتوى جاهز', 'bad');
    return;
  }
  run = { phase: 'cards', cards, at: 0, right: 0, wrong: 0, left: TOTAL, done: [], startedAt: Date.now() };
  $('tenStart').hidden = true;
  $('tenStop').hidden = false;
  $('tenClock').hidden = false;
  run.timer = setInterval(tick, 1000);
  paintClock();
  cardPhase();
}

function tick() {
  if (!run) return;
  run.left -= 1;
  paintClock();
  if (run.left <= 0) finish('الوقت خلص');
}

function paintClock() {
  const el = $('tenClock');
  if (!el || !run) return;
  const s = Math.max(0, run.left);
  el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  el.style.color = s <= 60 ? 'var(--warn)' : '';
}

/* ---------------- phase 1: cards ---------------- */
function cardPhase() {
  if (!run) return;
  const e = run.cards[run.at];
  if (!e) { producePhase(); return; }
  const p = pairOf(e);
  // a hint must not hand him the answer: blank the target word out of its own sentence
  const ex = String(e.example_en || '').trim();
  let hint = '';
  if (ex) {
    const re = new RegExp('\\b' + String(e.en || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
    hint = re.test(ex) ? ex.replace(re, '_____') : '';
  }
  const body = $('tenBody');
  body.innerHTML = `
    <div class="ten-step">كارت ${run.at + 1} من ${run.cards.length}</div>
    <div class="ten-prompt" dir="${p.pdir}">${esc(p.prompt)}</div>
    ${hint ? `<div class="srs-cloze" dir="ltr">${esc(hint)}</div>` : ''}
    <div class="row gap wrap mt">
      <input class="input grow" id="tenInput" dir="${p.tdir}" autocomplete="off" spellcheck="false" placeholder="${p.lang === 'en' ? 'اكتب الإنجليزي…' : 'اكتب العربي…'}">
      <button class="btn primary" id="tenCheck">تحقق</button>
    </div>
    <div id="tenFb" class="mt"></div>`;
  const input = $('tenInput');
  input.focus();
  input.onkeydown = (ev) => { if (ev.key === 'Enter') checkCard(); };
  $('tenCheck').onclick = checkCard;
}

function checkCard() {
  if (!run) return;
  const e = run.cards[run.at];
  const p = pairOf(e);
  const typed = ($('tenInput')?.value || '').trim();
  if (!typed) return;
  const r = judge(p.target, typed, p.lang);
  const g = gradeFor(r.ratio);
  grade(srsMap(), e.id, g);
  store.save();
  if (r.ok) run.right += 1; else { run.wrong += 1; recordMistake({ correct: p.target, given: typed, prompt: p.prompt, source: 'tenmin' }); }
  run.done.push({ g });
  const fb = $('tenFb');
  fb.innerHTML = `
    <div class="status ${r.ok ? 'ok' : 'bad'}">${r.ok ? 'صح ✅' : 'الصح:'}</div>
    ${r.ok ? '' : `<div class="ten-diff" dir="${p.tdir}">${r.html || esc(p.target)}</div>`}
    <div class="row gap wrap mt"><button class="btn primary" id="tenNext">${run.at + 1 >= run.cards.length ? 'المهمة اللي بعدها' : 'الكارت اللي بعده'}</button></div>`;
  $('tenInput').disabled = true;
  $('tenCheck').disabled = true;
  const next = $('tenNext');
  next.focus();
  next.onclick = () => { run.at += 1; cardPhase(); };
}

/* ---------------- phase 2: produce ---------------- */
function producePhase() {
  if (!run) return;
  const pool = bank().filter((e) => String(e.en || '').trim() && String(e.ar || '').trim() && String(e.en).split(/\s+/).length > 2);
  const pick = pool.length ? pool[Math.floor(Math.random() * Math.min(pool.length, 20))] : null;
  const body = $('tenBody');
  if (!pick) { listenPhase(); return; }
  run.produce = pick;
  body.innerHTML = `
    <div class="ten-step">مهمة إنتاج</div>
    <div class="ten-prompt" dir="rtl">${esc(pick.ar)}</div>
    <p class="muted">اكتبها إنجليزي من دماغك — من غير تلميحات.</p>
    <div class="row gap wrap">
      <input class="input grow" id="tenInput" dir="ltr" autocomplete="off" spellcheck="false" placeholder="Type the English sentence…">
      <button class="btn primary" id="tenCheck">تحقق</button>
    </div>
    <div id="tenFb" class="mt"></div>`;
  const input = $('tenInput');
  input.focus();
  input.onkeydown = (ev) => { if (ev.key === 'Enter') checkProduce(); };
  $('tenCheck').onclick = checkProduce;
}

function checkProduce() {
  const pick = run && run.produce;
  const typed = ($('tenInput')?.value || '').trim();
  if (!pick || !typed) return;
  const r = judge(pick.en, typed, 'en');
  if (r.ok) run.right += 1; else { run.wrong += 1; recordMistake({ correct: pick.en, given: typed, prompt: pick.ar, source: 'tenmin-produce' }); }
  $('tenFb').innerHTML = `
    <div class="status ${r.ok ? 'ok' : ''}">${r.ok ? 'زي ما هي ✅' : 'قريبة — ده الأصل:'}</div>
    <div class="ten-diff" dir="ltr">${r.html || esc(pick.en)}</div>
    <div class="row gap wrap mt"><button class="btn primary" id="tenNext">الاستماع</button></div>`;
  $('tenInput').disabled = true;
  $('tenCheck').disabled = true;
  $('tenNext').onclick = listenPhase;
}

/* ---------------- phase 3: listen ---------------- */
function listenPhase() {
  if (!run) return;
  const pool = bank().filter((e) => String(e.en || '').trim().split(/\s+/).length >= 4);
  const pick = pool.length ? pool[Math.floor(Math.random() * Math.min(pool.length, 20))] : null;
  const body = $('tenBody');
  if (!pick) { finish('خلصت الجلسة'); return; }
  run.listen = pick;
  body.innerHTML = `
    <div class="ten-step">استماع</div>
    <p class="muted">دوس اسمع، واكتب اللي سمعته بالإنجليزي.</p>
    <div class="row gap wrap">
      <button class="btn" id="tenPlay">🔊 اسمع</button>
      <input class="input grow" id="tenInput" dir="ltr" autocomplete="off" spellcheck="false" placeholder="What did you hear?">
      <button class="btn primary" id="tenCheck">تحقق</button>
    </div>
    <div id="tenFb" class="mt"></div>`;
  $('tenPlay').onclick = () => speak(pick.en, 0.85);
  speak(pick.en, 0.85);
  const input = $('tenInput');
  input.focus();
  input.onkeydown = (ev) => { if (ev.key === 'Enter') checkListen(); };
  $('tenCheck').onclick = checkListen;
}

function checkListen() {
  const pick = run && run.listen;
  const typed = ($('tenInput')?.value || '').trim();
  if (!pick || !typed) return;
  const r = judge(pick.en, typed, 'en');
  if (r.ok) run.right += 1; else run.wrong += 1;
  $('tenFb').innerHTML = `
    <div class="status ${r.ok ? 'ok' : ''}">${r.ok ? 'سمعتها صح ✅' : 'الجملة كانت:'}</div>
    <div class="ten-diff" dir="ltr">${r.html || esc(pick.en)}</div>
    <div class="row wrap gap mt">
      <button class="btn" id="tenPlay">🔊 تاني</button>
      <button class="btn primary" id="tenDone">خلصت</button>
    </div>`;
  $('tenPlay').onclick = () => speak(pick.en, 0.85);
  $('tenDone').onclick = () => finish('خلصت الجلسة');
  $('tenInput').disabled = true;
  $('tenCheck').disabled = true;
}

/* ---------------- close ---------------- */
function finish(why) {
  if (!run) return;
  clearInterval(run.timer);
  const mins = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000));
  const total = run.right + run.wrong;
  const acc = total ? Math.round((run.right / total) * 100) : 0;
  const done = run.cards.slice(0, run.at).length;
  if (total) {
    award(Math.max(2, Math.round(acc / 10)), 'tenmin');
    recordResult({ type: 'tenmin', score: acc, total, correct: run.right, weak: [], label: 'جلسة ١٠ دقايق', minutes: mins });
  }
  const body = $('tenBody');
  if (body) {
    body.innerHTML = `
      <div class="ten-summary">
        <div class="row between wrap">
          <div>
            <div class="wb-word" style="font-size:1.3rem">${acc}%</div>
            <div class="wb-ar">${why} · ${mins} دقيقة</div>
          </div>
          <div class="row gap wrap">
            <span class="pill">كروت: ${done}</span>
            <span class="pill ok">صح: ${run.right}</span>
            <span class="pill ${run.wrong ? 'bad' : ''}">غلط: ${run.wrong}</span>
          </div>
        </div>
        <p class="muted mt">${run.wrong ? 'الأخطاء اتسجلت في «أخطائي» وهترجعلك في المراجعة.' : 'مفيش أخطاء — الجلسة الجاية هتكون أصعب شوية.'}</p>
        <div class="row gap wrap mt"><button class="btn primary" id="tenAgain">جلسة تانية</button></div>
      </div>`;
    const again = $('tenAgain');
    if (again) again.onclick = () => { renderTenMin(); startSession(); };
  }
  const clock = $('tenClock');
  if (clock) { clock.hidden = true; clock.textContent = '10:00'; }
  const stop = $('tenStop');
  if (stop) stop.hidden = true;
  const start = $('tenStart');
  if (start) start.hidden = false;
  run = null;
}

export function initTenMin() {
  renderTenMin();
}
