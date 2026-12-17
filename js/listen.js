// listen.js — the listening game (hear it, pick the meaning) and the pronunciation compare
// (say it, see your words next to the reference and what was off)
import { store, esc, toast, speak, tokenize, compareWords, recordResult, recordMistake } from './core.js';
import { award } from './game.js';

const $ = (id) => document.getElementById(id);
const Recognition = typeof window !== 'undefined'
  ? (window.SpeechRecognition || window.webkitSpeechRecognition)
  : null;

const pool = () => (store.state.bank || []).filter((e) => String(e.en || '').trim() && String(e.ar || '').trim());

/* ==================== listening game ==================== */
let lg = null;

export function renderListenGame() {
  const host = $('lgCard');
  if (!host) return;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">لعبة السماع <em>Listening</em></span>
      <span class="pill">${pool().length} عنصر</span>
    </div>
    <p class="muted">هتسمع الكلمة من غير ما تشوفها، واختار معناها الصح من أربع اختيارات.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="lgStart" ${pool().length >= 4 ? '' : 'disabled'}>${pool().length >= 4 ? 'ابدأ السماع' : 'محتاج ٤ عناصر'}</button>
    </div>
    <div id="lgArea" class="mt" hidden></div>`;
  const b = $('lgStart');
  if (b) b.onclick = startListenGame;
}

export function startListenGame() {
  const items = pool();
  if (items.length < 4) { toast('محتاج ٤ عناصر فيها إنجليزي وعربي', 'bad'); return; }
  lg = { items, at: 0, right: 0, total: 5, tries: 0, xp: 0 };
  nextListen();
}

function nextListen() {
  if (!lg || lg.at >= lg.total) return finishListen();
  const items = pool();
  const answer = items[Math.floor(Math.random() * items.length)];
  const others = items.filter((e) => e.id !== answer.id).sort(() => Math.random() - 0.5).slice(0, 3);
  const choices = [answer, ...others].sort(() => Math.random() - 0.5);
  lg.current = answer;
  const area = $('lgArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="row gap wrap"><span class="pill">سؤال ${lg.at + 1} من ${lg.total}</span><span class="pill ok">صح ${lg.right}</span></div>
    <div class="row gap wrap mt">
      <button class="btn primary" id="lgPlay">🔊 اسمع</button>
      <span class="muted">مش شايف الكلمة — سمع بس</span>
    </div>
    <div class="lg-choices mt">${choices.map((c) => `<button class="btn lg-choice" data-id="${esc(c.id)}" dir="rtl">${esc(c.ar)}</button>`).join('')}</div>`;
  // no autoplay: he taps the button when he is ready to listen
  $('lgPlay').onclick = () => speak(String(answer.en));
  area.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => answerListen(b.dataset.id); });
}

function answerListen(id) {
  if (!lg || !lg.current) return;
  lg.tries += 1;
  const ok = id === lg.current.id;
  if (ok) { lg.right += 1; lg.xp += 5; }
  else recordMistake({ correct: lg.current.en, given: 'اختيار غلط في لعبة السماع', prompt: lg.current.ar, source: 'listen' });
  const btn = document.querySelector(`[data-id="${id}"]`);
  if (btn) btn.classList.add(ok ? 'hit' : 'miss');
  lg.at += 1;
  setTimeout(nextListen, ok ? 400 : 800);
}

function finishListen() {
  const acc = lg.tries ? Math.round((lg.right / lg.tries) * 100) : 0;
  award(lg.xp, 'listen');
  recordResult({ type: 'listen', score: acc, total: lg.total, correct: lg.right, weak: [], label: 'لعبة السماع' });
  const area = $('lgArea');
  area.innerHTML = `
    <div class="status ${acc >= 70 ? 'ok' : ''}">خلصت ${lg.right} من ${lg.tries} — ${acc}% و+${lg.xp} نقطة.</div>
    <div class="row gap wrap mt"><button class="btn sm primary" id="lgAgain">العب تاني</button></div>`;
  const again = $('lgAgain');
  if (again) again.onclick = startListenGame;
  renderListenGame();
}

/* ==================== pronunciation compare ==================== */
let pc = null;

export function renderPronounce() {
  const host = $('pcCard');
  if (!host) return;
  const items = pool().slice(0, 40);
  const pick = items[Math.floor(Math.random() * Math.max(1, items.length))];
  pc = pick || null;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">قارن نطقك <em>Pronunciation</em></span>
      <span class="pill">${Recognition ? 'التسجيل متاح' : 'التعرف غير متاح هنا'}</span>
    </div>
    <p class="muted">اسمع النطق الأصلي، بعدين قولها وانت شايف كلامك جنب النص الأصلي والكلمات اللي اختلفت.</p>
    ${pick ? `
    <div class="pc-ref mt">
      <div class="pc-line"><b>الأصلي</b> <span dir="ltr">${esc(pick.en)}</span></div>
      <div class="row gap wrap mt">
        <button class="btn sm" id="pcHear">🔊 اسمع النطق</button>
        <button class="btn sm primary" id="pcSay" ${Recognition ? '' : 'disabled'}>🎤 قولها</button>
        <button class="btn sm" id="pcNext">كلمة تانية</button>
      </div>
    </div>
    <div id="pcOut" class="mt"></div>` : '<div class="status">محتاج عناصر في المحصلة الأول.</div>'}`;
  const hear = $('pcHear');
  if (hear) hear.onclick = () => speak(String(pick.en));
  const next = $('pcNext');
  if (next) next.onclick = renderPronounce;
  const say = $('pcSay');
  if (say) say.onclick = () => recordAndCompare(pick);
}

function recordAndCompare(entry) {
  const out = $('pcOut');
  if (!Recognition) { out.innerHTML = '<div class="status bad">المتصفح ده مابيدعمش التعرف على الكلام.</div>'; return; }
  out.innerHTML = '<span class="muted">بسمعك… قول الجملة</span>';
  let rec;
  try { rec = new Recognition(); } catch (e) { out.innerHTML = '<div class="status bad">مش عارف أشغّل المايك.</div>'; return; }
  rec.lang = 'en-US';
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  let done = false;
  const finish = (text, error) => {
    if (done) return;
    done = true;
    if (error) { out.innerHTML = `<div class="status bad">${esc(error)}</div>`; return; }
    const exp = tokenize(String(entry.en));
    const got = tokenize(String(text || ''));
    if (!got.length) { out.innerHTML = '<div class="status">ما سمعتش حاجة — جرّب تاني.</div>'; return; }
    const ops = compareWords(exp, got);
    const ok = ops.filter((o) => o.type === 'ok').length;
    const score = Math.round((ok / Math.max(1, exp.length)) * 100);
    const off = ops.filter((o) => o.type !== 'ok');
    recordResult({ type: 'pronounce', score, total: exp.length, correct: ok, weak: off.map((o) => o.exp || ''), label: 'النطق' });
    out.innerHTML = `
      <div class="pc-line"><b>اللي قلته</b> <span dir="ltr">${esc(text)}</span></div>
      <div class="row gap wrap mt"><span class="pill ${score >= 80 ? 'ok' : 'bad'}">${score}% مطابقة</span></div>
      ${off.length ? `<div class="mt">الكلمات اللي اختلفت: ${off.map((o) => `<span class="chip bad-chip">${esc(o.exp || '?')}${o.got ? ' ← ' + esc(o.got) : ''}</span>`).join(' ')}</div>` : '<div class="status ok mt">كلمة بكلمة زي الأصل 👏</div>'}`;
  };
  rec.onresult = (ev) => finish(ev.results?.[0]?.[0]?.transcript || '');
  rec.onerror = (ev) => finish('', ev.error === 'not-allowed' ? 'المايك مقفول — افتح الإذن من المتصفح.' : 'التعرف وقف (' + (ev.error || 'خطأ') + ')');
  rec.onend = () => finish('');
  try { rec.start(); } catch (e) { finish('', 'مش عارف أبدأ التسجيل'); }
}

export function initListen() {
  renderListenGame();
  renderPronounce();
}
