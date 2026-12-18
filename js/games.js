// games.js — the game shelf: memory flip, missing letters, rapid fire
import { dueFirst } from './srs.js';
import { store, esc, toast, speak, normEn, normAr, recordResult, recordMistake } from './core.js';
import { award } from './game.js';

const $ = (id) => document.getElementById(id);
/* the games draw from what is due first, not from the whole bank at random */
const pool = () => dueFirst(store.state.bank || [], store.state.srs || {});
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
  const letters = [...word];
  const gaps = letters.map((ch, i) => hideIdx.has(i) && /[a-z]/i.test(ch));
  ml = { entry: e, word, tries: 0, letters, gaps };
  const area = $('mlArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="muted" dir="rtl">${esc(e.ar || '')}</div>
    <div class="ml-slots" dir="ltr" id="mlSlots" aria-label="خانات حروف الكلمة">
      ${letters.map((ch, i) => (gaps[i]
        ? `<span class="ml-cell gap" data-i="${i}" aria-label="حرف ناقص"></span>`
        : `<span class="ml-cell clue" data-i="${i}">${esc(ch === ' ' ? '␣' : ch)}</span>`)).join('')}
    </div>
    <div class="ml-meaning" id="mlMeaning"></div>
    <div class="row gap wrap">
      <input class="input grow" id="mlInput" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="اكتب الكلمة كاملة…">
      <button class="btn primary" id="mlOk">تحقق</button>
    </div>
    <div id="mlFb" class="mt"></div>`;
  const inp = $('mlInput');
  inp.focus();
  inp.onkeydown = (ev) => { if (ev.key === 'Enter') checkMissing(); };
  inp.oninput = () => paintSlots();
  $('mlOk').onclick = checkMissing;
  paintSlots();
}

/* the slots follow the keyboard: every gap fills with the letter he typed in that place,
   green when it is right, red when it is not — the word takes its shape live */
function paintSlots(final) {
  if (!ml) return;
  const host = $('mlSlots');
  if (!host) return;
  const typed = final ? ml.word : String(($('mlInput') || {}).value || '');
  const cells = [...host.children];
  ml.letters.forEach((target, i) => {
    const cell = cells[i];
    if (!cell) return;
    cell.className = 'ml-cell' + (ml.gaps[i] ? ' gap' : ' clue');
    if (final) {
      cell.textContent = target === ' ' ? '␣' : target;
      cell.classList.add('done');
      return;
    }
    const ch = typed[i];
    if (ml.gaps[i]) {
      if (ch == null) { cell.textContent = ''; return; }
      cell.textContent = ch === ' ' ? '␣' : ch;
      cell.classList.add(ch.toLowerCase() === target.toLowerCase() ? 'ok' : 'bad');
      return;
    }
    cell.textContent = target === ' ' ? '␣' : target;
    if (ch != null && ch.toLowerCase() === target.toLowerCase()) cell.classList.add('match');
  });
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
    paintSlots(true);
    const slots = $('mlSlots');
    if (slots) slots.classList.add('finished');
    const meaning = $('mlMeaning');
    if (meaning) meaning.textContent = ml.entry.ar || '';
    const inp2 = $('mlInput');
    if (inp2) inp2.disabled = true;
    fb.innerHTML = `<div class="status ok">صح ✅ +${xp} نقطة</div>`;
    setTimeout(startMissing, 1500);
  } else {
    recordMistake({ correct: ml.word, given, prompt: 'حروف ناقصة', source: 'spelling' });
    paintSlots(true);
    const slots2 = $('mlSlots');
    if (slots2) slots2.classList.add('finished', 'wrong');
    const inp3 = $('mlInput');
    if (inp3) inp3.disabled = true;
    fb.innerHTML = `<div class="status bad">لأ — الصح: <b dir="ltr">${esc(ml.word)}</b></div>`;
    setTimeout(startMissing, 2000);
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
  renderDictation();
  renderFindError();
  renderChain();
}

/* ==================== 4) listening dictation ==================== */
let dic = null;

export function renderDictation() {
  const host = $('dicCard');
  if (!host) return;
  const list = (store.state.bank || []).filter((e) => String(e.en || '').split(/\s+/).length >= 3);
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">إملاء بالسماع <em>Dictation</em></span>
      <span class="pill">${list.length} جملة</span>
    </div>
    <p class="muted">هتسمع جملة من محصلتك وتكتبها زي ما سمعتها. التصحيح حرف بحرف.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="dicStart" ${list.length ? '' : 'disabled'}>${list.length ? 'ابدأ الإملاء' : 'محتاج جملة'}</button>
    </div>
    <div id="dicArea" class="mt" hidden></div>`;
  const b = $('dicStart');
  if (b) b.onclick = startDictation;
}

export function startDictation() {
  const list = (store.state.bank || []).filter((e) => String(e.en || '').split(/\s+/).length >= 3);
  if (!list.length) { toast('محتاج جملة في المحصلة', 'bad'); return; }
  const e = list[Math.floor(Math.random() * list.length)];
  dic = { entry: e, target: String(e.en).trim() };
  const area = $('dicArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="row gap wrap"><button class="btn sm" id="dicPlay">🔊 اسمع</button><button class="btn sm" id="dicSlow">🐢 أبطأ</button></div>
    <input class="input mt" id="dicInput" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="اكتب اللي سمعته…">
    <div class="row gap wrap mt"><button class="btn primary" id="dicOk">صحّح</button></div>
    <div id="dicFb" class="mt"></div>`;
  const play = $('dicPlay');
  play.onclick = () => speak(dic.target);
  const slow = $('dicSlow');
  slow.onclick = () => speak(dic.target, 0.65);
  const inp = $('dicInput');
  inp.focus();
  inp.onkeydown = (ev) => { if (ev.key === 'Enter') checkDictation(); };
  $('dicOk').onclick = checkDictation;
}

function checkDictation() {
  if (!dic) return;
  const given = $('dicInput').value.trim();
  if (!given) return;
  const t = dic.target;
  let ok = 0;
  const n = Math.min(t.length, given.length);
  for (let i = 0; i < n; i += 1) if (t[i].toLowerCase() === given[i].toLowerCase()) ok += 1;
  const acc = Math.round((ok / Math.max(t.length, given.length)) * 100);
  const xp = acc === 100 ? 8 : acc >= 80 ? 5 : 2;
  award(xp, 'dictation');
  recordResult({ type: 'dictation', score: acc, total: t.split(/\s+/).length, correct: 0, weak: [], label: 'الإملاء' });
  if (acc < 100) recordMistake({ correct: t, given, prompt: 'إملاء بالسماع', source: 'dictation' });
  $('dicFb').innerHTML = `
    <div class="status ${acc === 100 ? 'ok' : acc >= 80 ? '' : 'bad'}">${acc}% مطابقة حرف بحرف · +${xp} نقطة</div>
    <div class="pc-line mt"><b>الأصل</b> <span dir="ltr">${esc(t)}</span></div>
    <div class="pc-line"><b>انت</b> <span dir="ltr">${esc(given)}</span></div>
    <div class="row gap wrap mt"><button class="btn sm primary" id="dicNext">جملة تانية</button></div>`;
  $('dicNext').onclick = startDictation;
}

/* ==================== 5) find the error ==================== */
let fte = null;

export function renderFindError() {
  const host = $('fteCard');
  if (!host) return;
  const list = (store.state.bank || []).filter((e) => String(e.en || '').split(/\s+/).length >= 3);
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">فيه غلطة فين؟ <em>Find the error</em></span>
      <span class="pill">${list.length} جملة</span>
    </div>
    <p class="muted">الجملة دي فيها غلطة واحدة متعمدة. اكتبها صح.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="fteStart" ${list.length ? '' : 'disabled'}>${list.length ? 'ابدأ' : 'محتاج جملة'}</button>
    </div>
    <div id="fteArea" class="mt" hidden></div>`;
  const b = $('fteStart');
  if (b) b.onclick = startFindError;
}

function corrupt(sentence) {
  const words = String(sentence).split(/\s+/);
  const i = words.findIndex((w) => w.length > 3);
  if (i > 0 && words.length > 3) { const t = words[i]; words[i] = words[i - 1]; words[i - 1] = t; return words.join(' '); }
  if (i >= 0) { const w = words[i]; words[i] = w.slice(0, 1) + w.slice(2); return words.join(' '); }
  return sentence;
}

export function startFindError() {
  const list = (store.state.bank || []).filter((e) => String(e.en || '').split(/\s+/).length >= 3);
  if (!list.length) { toast('محتاج جملة', 'bad'); return; }
  const e = list[Math.floor(Math.random() * list.length)];
  const correct = String(e.en).trim();
  fte = { correct };
  const broken = corrupt(correct);
  const area = $('fteArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="srs-front" dir="ltr">${esc(broken)}</div>
    <input class="input" id="fteInput" dir="ltr" autocomplete="off" spellcheck="false" placeholder="اكتب الجملة الصح…">
    <div class="row gap wrap mt"><button class="btn primary" id="fteOk">تحقق</button></div>
    <div id="fteFb" class="mt"></div>`;
  const inp = $('fteInput');
  inp.focus();
  inp.onkeydown = (ev) => { if (ev.key === 'Enter') checkFindError(); };
  $('fteOk').onclick = checkFindError;
}

function checkFindError() {
  if (!fte) return;
  const given = $('fteInput').value.trim();
  if (!given) return;
  const ok = normEn(given) === normEn(fte.correct);
  const xp = ok ? 7 : 1;
  award(xp, 'finderror');
  recordResult({ type: 'finderror', score: ok ? 100 : 0, total: 1, correct: ok ? 1 : 0, weak: [], label: 'فيه غلطة' });
  if (!ok) recordMistake({ correct: fte.correct, given, prompt: 'فيه غلطة فين', source: 'finderror' });
  $('fteFb').innerHTML = ok
    ? `<div class="status ok">صح ✅ +${xp} نقطة</div><div class="row gap wrap mt"><button class="btn sm primary" id="fteNext">جملة تانية</button></div>`
    : `<div class="status bad">الصح: <b dir="ltr">${esc(fte.correct)}</b></div><div class="row gap wrap mt"><button class="btn sm" id="fteNext">جملة تانية</button></div>`;
  $('fteNext').onclick = startFindError;
}

/* ==================== 6) word chain ==================== */
let wc = null;

export function renderChain() {
  const host = $('wcCard');
  if (!host) return;
  const words = (store.state.bank || []).filter((e) => /^[a-z]+$/i.test(String(e.en).trim()));
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">سلسلة الكلمات <em>Word chain</em></span>
      <span class="pill">${words.length} كلمة</span>
    </div>
    <p class="muted">كل كلمة لازم تبدأ بآخر حرف في اللي قبلها، من كلمات محصلتك. ٤٥ ثانية.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="wcStart" ${words.length >= 3 ? '' : 'disabled'}>${words.length >= 3 ? 'ابدأ السلسلة' : 'محتاج ٣ كلمات'}</button>
    </div>
    <div id="wcArea" class="mt" hidden></div>`;
  const b = $('wcStart');
  if (b) b.onclick = startChain;
}

export function startChain() {
  const words = (store.state.bank || []).filter((e) => /^[a-z]+$/i.test(String(e.en).trim()));
  if (words.length < 3) { toast('محتاج ٣ كلمات على الأقل', 'bad'); return; }
  const first = words[Math.floor(Math.random() * words.length)];
  wc = { words, chain: [first.en], used: new Set([first.id]), left: 45, score: 0 };
  const area = $('wcArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="row gap wrap"><span class="pill" id="wcTime">⏱ 45</span><span class="pill" id="wcScore">⭐ 0</span><span class="pill" id="wcLast">آخر حرف: ${esc(String(first.en).slice(-1))}</span></div>
    <div class="srs-front" dir="ltr" id="wcWord">${esc(first.en)}</div>
    <input class="input" id="wcInput" dir="ltr" autocomplete="off" placeholder="كلمة تبدأ بـ ${esc(String(first.en).slice(-1))}…">
    <div id="wcFb" class="mt"></div>`;
  const inp = $('wcInput');
  inp.focus();
  inp.onkeydown = (ev) => { if (ev.key === 'Enter') chainStep(); };
  wc.timer = setInterval(() => {
    if (!wc) return;
    wc.left -= 1;
    const t = $('wcTime');
    if (t) t.textContent = '⏱ ' + Math.max(0, wc.left);
    if (wc.left <= 0) finishChain();
  }, 1000);
}

function chainStep() {
  if (!wc) return;
  const given = normEn($('wcInput').value);
  if (!given) return;
  const last = String(wc.chain[wc.chain.length - 1]).slice(-1).toLowerCase();
  const hit = wc.words.find((e) => normEn(e.en) === given && !wc.used.has(e.id));
  const fb = $('wcFb');
  if (!hit) { fb.innerHTML = '<div class="status bad">مش من كلماتك</div>'; return; }
  if (String(hit.en).slice(0, 1).toLowerCase() !== last) {
    fb.innerHTML = `<div class="status bad">لازم تبدأ بـ «${esc(last)}»</div>`;
    return;
  }
  wc.used.add(hit.id);
  wc.chain.push(hit.en);
  wc.score += 3;
  $('wcWord').textContent = hit.en;
  $('wcLast').textContent = 'آخر حرف: ' + String(hit.en).slice(-1);
  $('wcScore').textContent = '⭐ ' + wc.score;
  $('wcInput').value = '';
  $('wcInput').placeholder = `كلمة تبدأ بـ ${String(hit.en).slice(-1)}…`;
  fb.innerHTML = '<div class="status ok">تمام ✅</div>';
}

function finishChain() {
  clearInterval(wc.timer);
  const r = wc;
  wc = null;
  award(r.score, 'chain');
  recordResult({ type: 'chain', score: Math.min(100, r.chain.length * 20), total: r.chain.length, correct: r.chain.length - 1, weak: [], label: 'سلسلة الكلمات' });
  const area = $('wcArea');
  area.innerHTML = `
    <div class="status ok">وصلت ${r.chain.length} كلمة في السلسلة · +${r.score} نقطة</div>
    <div class="muted mt" dir="ltr">${esc(r.chain.join(' → '))}</div>
    <div class="row gap wrap mt"><button class="btn sm primary" id="wcAgain">العب تاني</button></div>`;
  $('wcAgain').onclick = startChain;
}
