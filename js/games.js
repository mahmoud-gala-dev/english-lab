// games.js — the game shelf: memory flip, missing letters, rapid fire
import { store, esc, toast, speak, normEn, normAr, recordResult, recordMistake } from './core.js';
import { award } from './game.js';

const $ = (id) => document.getElementById(id);
const pool = () => (store.state.bank || []).filter((e) => String(e.en || '').trim() && String(e.ar || '').trim());
const shuffle = (a) => {
  const x = a.slice();
  for (let i = x.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
};

/* ==================== 1) memory flip ==================== */
let mem = null;

export function renderMemory() {
  const host = $('memCard');
  if (!host) return;
  const p = pool().length;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">لعبة الذاكرة <em>Memory</em></span>
      <span class="pill">${p} عنصر</span>
    </div>
    <p class="muted">اقلب كرتين وطابق الكلمة بمعناها من الذاكرة. عدد المحاولات بيقل كل ما تلعب.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="memStart" ${p >= 4 ? '' : 'disabled'}>${p >= 4 ? 'ابدأ لعبة الذاكرة' : 'محتاج ٤ عناصر'}</button>
    </div>
    <div id="memArea" class="mt" hidden></div>`;
  const b = $('memStart');
  if (b) b.onclick = startMemory;
}

export function startMemory() {
  const items = pool();
  if (items.length < 4) { toast('محتاج ٤ عناصر', 'bad'); return; }
  const picks = shuffle(items).slice(0, 4);
  const cards = shuffle([
    ...picks.map((e) => ({ id: e.id, text: e.en, side: 'en' })),
    ...picks.map((e) => ({ id: e.id, text: e.ar, side: 'ar' })),
  ]);
  mem = { cards, open: [], done: new Set(), moves: 0, locked: false };
  paintMemory();
}

function paintMemory() {
  const area = $('memArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="row gap wrap"><span class="pill" id="memMoves">محاولات: 0</span><span class="pill" id="memPairs">مطابق: 0 / 4</span></div>
    <div class="mem-grid mt">
      ${mem.cards.map((c, i) => `<button class="mem-card" data-i="${i}"><span class="mem-face" dir="${c.side === 'en' ? 'ltr' : 'rtl'}">${esc(c.text)}</span></button>`).join('')}
    </div>`;
  area.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => flip(Number(b.dataset.i)); });
}

function flip(i) {
  if (!mem || mem.locked) return;
  if (mem.done.has(i) || mem.open.includes(i)) return;
  const el = document.querySelector(`.mem-card[data-i="${i}"]`);
  if (!el) return;
  el.classList.add('open');
  mem.open.push(i);
  if (mem.open.length < 2) return;
  const [a, b] = mem.open;
  const ca = mem.cards[a];
  const cb = mem.cards[b];
  mem.moves += 1;
  $('memMoves').textContent = 'محاولات: ' + mem.moves;
  if (ca.id === cb.id && ca.side !== cb.side) {
    mem.done.add(a); mem.done.add(b);
    mem.open = [];
    document.querySelector(`.mem-card[data-i="${a}"]`).classList.add('hit');
    document.querySelector(`.mem-card[data-i="${b}"]`).classList.add('hit');
    $('memPairs').textContent = `مطابق: ${mem.done.size / 2} / 4`;
    if (mem.done.size === 8) finishMemory();
  } else {
    mem.locked = true;
    const entry = pool().find((e) => e.id === ca.id) || {};
    recordMistake({ correct: entry.en || ca.text, given: cb.side === 'ar' ? cb.text : ca.text, prompt: 'لعبة الذاكرة', source: 'memory' });
    setTimeout(() => {
      [a, b].forEach((k) => document.querySelector(`.mem-card[data-i="${k}"]`)?.classList.remove('open'));
      mem.open = [];
      mem.locked = false;
    }, 700);
  }
}

function finishMemory() {
  const xp = Math.max(4, 20 - mem.moves);
  award(xp, 'memory');
  const acc = Math.max(0, Math.round((8 / Math.max(8, mem.moves * 2)) * 100));
  recordResult({ type: 'memory', score: acc, total: 4, correct: 4, weak: [], label: 'لعبة الذاكرة', moves: mem.moves });
  $('memArea').insertAdjacentHTML('afterbegin', `<div class="status ok">خلصتها في ${mem.moves} محاولة · +${xp} نقطة</div>`);
  const b = $('memStart');
  if (b) b.onclick = startMemory;
}

/* ==================== 2) missing letters ==================== */
let ml = null;

export function renderMissing() {
  const host = $('mlCard');
  if (!host) return;
  const p = pool().length;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">حروف ناقصة <em>Spelling</em></span>
      <span class="pill">${p} عنصر</span>
    </div>
    <p class="muted">الكلمة ناقصة حروف — اكتبها كاملة صح. بيقيس التهجئة مش الترجمة.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="mlStart" ${p ? '' : 'disabled'}>ابدأ التهجئة</button>
    </div>
    <div id="mlArea" class="mt" hidden></div>`;
  const b = $('mlStart');
  if (b) b.onclick = startMissing;
}

export function startMissing() {
  const items = pool().filter((e) => /^[a-zA-Z][a-zA-Z '\-]{2,}$/.test(String(e.en).trim()));
  if (!items.length) { toast('محتاج كلمة إنجليزية بسيطة في المحصلة', 'bad'); return; }
  const e = items[Math.floor(Math.random() * items.length)];
  const word = String(e.en).trim();
  const hideIdx = new Set();
  const n = Math.max(1, Math.min(4, Math.floor(word.length / 3)));
  while (hideIdx.size < n) hideIdx.add(Math.floor(Math.random() * word.length));
  const shown = [...word].map((ch, i) => (hideIdx.has(i) && /[a-z]/i.test(ch) ? '▢' : ch)).join('');
  ml = { entry: e, word, tries: 0 };
  const area = $('mlArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="muted" dir="rtl">${esc(e.ar || '')}</div>
    <div class="srs-front" dir="ltr">${esc(shown)}</div>
    <div class="row gap wrap">
      <input class="input grow" id="mlInput" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="اكتب الكلمة كاملة…">
      <button class="btn primary" id="mlOk">تحقق</button>
    </div>
    <div id="mlFb" class="mt"></div>`;
  const inp = $('mlInput');
  inp.focus();
  inp.onkeydown = (ev) => { if (ev.key === 'Enter') checkMissing(); };
  $('mlOk').onclick = checkMissing;
}

function checkMissing() {
  if (!ml) return;
  const given = $('mlInput').value.trim();
  if (!given) return;
  ml.tries += 1;
  const ok = normEn(given) === normEn(ml.word);
  const fb = $('mlFb');
  if (ok) {
    const xp = ml.tries === 1 ? 6 : 3;
    award(xp, 'spelling');
    recordResult({ type: 'spelling', score: ml.tries === 1 ? 100 : 70, total: 1, correct: 1, weak: [], label: 'التهجئة' });
    fb.innerHTML = `<div class="status ok">صح ✅ +${xp} نقطة</div>`;
    setTimeout(startMissing, 900);
  } else {
    recordMistake({ correct: ml.word, given, prompt: 'حروف ناقصة', source: 'spelling' });
    fb.innerHTML = `<div class="status bad">لأ — الصح: <b dir="ltr">${esc(ml.word)}</b></div>`;
    setTimeout(startMissing, 1400);
  }
}

/* ==================== 3) rapid fire ==================== */
let rf = null;

export function renderRapid() {
  const host = $('rfCard');
  if (!host) return;
  const p = pool().length;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">ستين ثانية <em>Rapid fire</em></span>
      <span class="pill">${p} عنصر</span>
    </div>
    <p class="muted">دقيقة واحدة، اختيار من متعدد، أطول سلسلة صح. الغلط بيوقف السلسلة.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="rfStart" ${p >= 4 ? '' : 'disabled'}>${p >= 4 ? 'ابدأ الستين ثانية' : 'محتاج ٤ عناصر'}</button>
    </div>
    <div id="rfArea" class="mt" hidden></div>`;
  const b = $('rfStart');
  if (b) b.onclick = startRapid;
}

export function startRapid() {
  const items = pool();
  if (items.length < 4) { toast('محتاج ٤ عناصر', 'bad'); return; }
  rf = { items, score: 0, combo: 0, best: 0, tries: 0, left: 60, timer: null };
  const area = $('rfArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="row gap wrap">
      <span class="pill" id="rfTime">⏱ 60</span>
      <span class="pill" id="rfScore">⭐ 0</span>
      <span class="pill" id="rfCombo">🔥 0</span>
    </div>
    <div id="rfQ" class="mt"></div>`;
  rf.timer = setInterval(() => {
    if (!rf) return;
    rf.left -= 1;
    const t = $('rfTime');
    if (t) t.textContent = '⏱ ' + Math.max(0, rf.left);
    if (rf.left <= 0) finishRapid();
  }, 1000);
  nextRapid();
}

function nextRapid() {
  if (!rf) return;
  const answer = rf.items[Math.floor(Math.random() * rf.items.length)];
  const others = rf.items.filter((e) => e.id !== answer.id).sort(() => Math.random() - 0.5).slice(0, 3);
  const choices = shuffle([answer, ...others]);
  const q = $('rfQ');
  q.innerHTML = `
    <div class="srs-front" dir="ltr">${esc(answer.en)}</div>
    <div class="lg-choices">${choices.map((c) => `<button class="btn lg-choice" data-id="${esc(c.id)}" dir="rtl">${esc(c.ar)}</button>`).join('')}</div>`;
  q.querySelectorAll('[data-id]').forEach((b) => {
    b.onclick = () => {
      if (!rf) return;
      rf.tries += 1;
      if (b.dataset.id === answer.id) {
        rf.score += 1; rf.combo += 1; rf.best = Math.max(rf.best, rf.combo);
      } else {
        rf.combo = 0;
        recordMistake({ correct: answer.en, given: 'اختيار غلط في الستين ثانية', prompt: answer.ar, source: 'rapid' });
      }
      const s = $('rfScore'); if (s) s.textContent = '⭐ ' + rf.score;
      const c = $('rfCombo'); if (c) c.textContent = '🔥 ' + rf.combo;
      nextRapid();
    };
  });
}

function finishRapid() {
  clearInterval(rf.timer);
  const r = rf;
  rf = null;
  const acc = r.tries ? Math.round((r.score / r.tries) * 100) : 0;
  award(r.score * 2, 'rapid');
  recordResult({ type: 'rapid', score: acc, total: r.tries, correct: r.score, weak: [], label: 'ستين ثانية' });
  const area = $('rfArea');
  area.innerHTML = `
    <div class="status ok">${r.score} صح من ${r.tries} في الدقيقة · أطول سلسلة ${r.best} · +${r.score * 2} نقطة</div>
    <div class="row gap wrap mt"><button class="btn sm primary" id="rfAgain">العب تاني</button></div>`;
  const again = $('rfAgain');
  if (again) again.onclick = startRapid;
}

export function initGames() {
  renderMemory();
  renderMissing();
  renderRapid();
}
