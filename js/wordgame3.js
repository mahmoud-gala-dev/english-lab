// wordgame3.js — «كلمة في مشهد»: the Remotion word game.
// A word flies in, its sentence builds word by word, three meanings rise, and the answer
// lands with particles or a shake. The animation is a prebuilt bundle loaded only when the
// game opens, so the rest of the app never pays for it.
import { store, esc, toast, speak, recordMistake, recordResult } from './core.js';
import { chatText, hasKey } from './ai.js';
import { award } from './game.js';

const $ = (id) => document.getElementById(id);

const FALLBACK = [
  { en: 'deploy', ar: 'ينشر النسخة' }, { en: 'review', ar: 'مراجعة الكود' }, { en: 'merge', ar: 'يدمج' },
  { en: 'debug', ar: 'يصلّح الأخطاء' }, { en: 'release', ar: 'إصدار' }, { en: 'branch', ar: 'فرع' },
  { en: 'commit', ar: 'حفظ التغييرات' }, { en: 'issue', ar: 'مشكلة مسجلة' }, { en: 'deadline', ar: 'موعد نهائي' },
  { en: 'schedule', ar: 'جدول' }, { en: 'estimate', ar: 'تقدير الوقت' }, { en: 'requirement', ar: 'متطلب' },
  { en: 'stakeholder', ar: 'صاحب مصلحة' }, { en: 'backlog', ar: 'قائمة المهام' }, { en: 'feedback', ar: 'ملاحظات' },
  { en: 'improve', ar: 'يحسّن' }, { en: 'avoid', ar: 'يتجنب' }, { en: 'explain', ar: 'يشرح' },
  { en: 'agree', ar: 'يوافق' }, { en: 'delay', ar: 'تأخير' }, { en: 'urgent', ar: 'عاجل' },
  { en: 'quality', ar: 'جودة' }, { en: 'budget', ar: 'ميزانية' }, { en: 'customer', ar: 'عميل' },
];

const TEMPLATES = [
  (w) => `We need to ${w} this before the next release.`,
  (w) => `Can you ${w} it today and tell me how it goes?`,
  (w) => `The team talked about the ${w} in the standup.`,
  (w) => `I will ${w} it after the meeting.`,
];

let game = null;
let loader = null;

/* ---------------- the animation bundle ---------------- */
function loadPlayer() {
  if (window.EnglishLabWordGame) return Promise.resolve(window.EnglishLabWordGame);
  if (loader) return loader;
  loader = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'js/wordgame.bundle.js';
    s.async = true;
    s.onload = () => (window.EnglishLabWordGame ? resolve(window.EnglishLabWordGame) : reject(new Error('bundle loaded but empty')));
    s.onerror = () => reject(new Error('مقدرتش أجيب ملف الأنيميشن'));
    document.head.appendChild(s);
  });
  return loader;
}

/* ---------------- words ---------------- */
function pool() {
  const bank = (store.state.bank || []).filter((e) => String(e.en || '').trim() && String(e.ar || '').trim());
  const words = bank.filter((e) => (e.kind === 'word' || !e.kind) && String(e.en).trim().split(/\s+/).length <= 2);
  const list = words.length >= 6 ? words.map((e) => ({ en: e.en.trim(), ar: e.ar.trim(), example: e.example_en || '' })) : [];
  const seen = new Set(list.map((w) => w.en.toLowerCase()));
  for (const f of FALLBACK) if (!seen.has(f.en)) list.push({ en: f.en, ar: f.ar, example: '' });
  return list;
}

function shuffle(a) {
  const x = a.slice();
  for (let i = x.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

function makeRound(words, used) {
  const fresh = words.filter((w) => !used.has(w.en.toLowerCase()));
  const word = (fresh.length ? fresh : words)[Math.floor(Math.random() * (fresh.length ? fresh.length : words.length))];
  const others = shuffle(words.filter((w) => w.en !== word.en && w.ar !== word.ar)).slice(0, 2);
  const options = shuffle([{ ar: word.ar, ok: true }, ...others.map((o) => ({ ar: o.ar, ok: false }))]);
  return { word, options };
}

async function sentenceFor(word) {
  if (word.example && word.example.trim()) return word.example.trim();
  if (hasKey()) {
    try {
      const raw = await chatText(
        `Write ONE short natural English sentence (A2 level) for a software developer that contains the word "${word.en}". Reply with the sentence only, no quotes.`,
        { maxOutputTokens: 80 },
      );
      const s = String(raw || '').trim().replace(/^["'«]|["'»]$/g, '');
      if (s && s.toLowerCase().includes(String(word.en).toLowerCase())) return s;
      if (s) return s;
    } catch (e) { /* fall back to a template */ }
  }
  return TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)](word.en);
}

/* ---------------- render ---------------- */
export function renderWordGame() {
  const host = $('vgCard');
  if (!host) return;
  const best = (store.state.game?.bests || {}).wordscene || 0;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">كلمة في مشهد <em>Word in motion</em></span>
      <span class="pill">Remotion · AI</span>
    </div>
    <p class="muted">الكلمة بتدخل بحركة، جملتها بتتبني كلمة كلمة، وثلاثة معاني بتطلع — اختار الصح بلمسة أو بالأرقام ١ ٢ ٣. الأنيميشن بيتحمّل أول ما تفتح اللعبة بس.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="vgStart">${best ? 'العب تاني' : 'ابدأ اللعب'}</button>
      <span class="pill" id="vgBest">${best ? 'أحسن نتيجة: ' + best : 'لسه مفيش نتيجة'}</span>
      <span class="muted">${hasKey() ? 'AI جاهز — جمل جديدة لكل كلمة' : 'من غير مفتاح: جمل جاهزة من محصلتك'}</span>
    </div>
    <div id="vgArea" class="mt" hidden></div>`;
  $('vgStart').onclick = startGame;
}

function stageHtml() {
  return `
    <div class="vg-bar">
      <span class="pill" id="vgRound">جولة 1 / 8</span>
      <span class="pill" id="vgScore">0 نقطة</span>
      <span class="pill" id="vgStreak">🔥 0</span>
      <span style="margin-inline-start:auto"></span>
      <button class="btn sm" id="vgSpeak" title="اسمع الكلمة">🔊</button>
      <button class="btn sm" id="vgSkip">تخطي</button>
    </div>
    <div class="vg-stage" id="vgStage" style="margin-top:10px"></div>
    <div class="vg-options" id="vgOptions"></div>
    <div id="vgMsg" class="status mt"></div>`;
}

async function startGame() {
  const area = $('vgArea');
  if (!area) return;
  area.hidden = false;
  area.innerHTML = '<div class="muted">بحمّل الأنيميشن…</div>';
  let player;
  try {
    player = await loadPlayer();
  } catch (e) {
    area.innerHTML = `<div class="status bad">${esc(e.message || e)} — جرّب تحديث الصفحة.</div>`;
    return;
  }
  area.innerHTML = stageHtml();
  const words = pool();
  game = {
    player, words, used: new Set(), round: 0, total: 8, score: 0, streak: 0, best: 0,
    mount: null, answered: false, wrong: [], timers: [],
  };
  game.mount = player.mount($('vgStage'));
  $('vgSpeak').onclick = () => game?.current && speak(game.current.word.en);
  $('vgSkip').onclick = () => nextRound(true);
  document.addEventListener('keydown', onKey);
  nextRound();
}

function clearTimers() {
  if (!game) return;
  for (const t of game.timers) clearTimeout(t);
  game.timers = [];
}
const later = (fn, ms) => { const t = setTimeout(fn, ms); game?.timers.push(t); return t; };

async function nextRound(skipped) {
  if (!game) return;
  if (skipped && game.current) game.wrong.push({ en: game.current.word.en, given: 'تخطي', correct: game.current.word.ar });
  game.round += 1;
  const myRound = game.round;
  if (game.round > game.total) { finishGame(); return; }
  clearTimers();
  game.answered = false;
  const { word, options } = makeRound(game.words, game.used);
  game.used.add(word.en.toLowerCase());
  game.current = { word, options };
  $('vgRound').textContent = `جولة ${game.round} / ${game.total}`;
  $('vgScore').textContent = `${game.score} نقطة`;
  $('vgStreak').textContent = `🔥 ${game.streak}`;
  $('vgMsg').textContent = '';
  $('vgOptions').innerHTML = '<div class="muted" style="font-size:.8rem">استنى الجملة…</div>';

  game.mount.render({ phase: 'intro', word: word.en, ar: word.ar, index: game.round - 1, total: game.total });
  const sentence = await sentenceFor(word);
  if (!game || game.round !== myRound) return;
  game.current.sentence = sentence;

  later(() => {
    if (!game || game.answered) return;
    game.mount.render({ phase: 'sentence', word: word.en, ar: word.ar, sentence, index: game.round - 1, total: game.total });
  }, 2400);

  later(() => {
    if (!game || game.answered) return;
    game.mount.render({ phase: 'quiz', word: word.en, ar: word.ar, sentence, index: game.round - 1, total: game.total });
    paintOptions();
  }, 2400 + Math.min(4200, 900 + sentence.split(/\s+/).length * 260));
}

function paintOptions() {
  if (!game || game.answered) return;
  const box = $('vgOptions');
  if (!box) return;
  box.innerHTML = game.current.options.map((o, i) => `
    <button class="vg-opt" data-i="${i}"><span class="k">${i + 1}</span><span>${esc(o.ar)}</span></button>`).join('');
  box.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => answer(Number(b.dataset.i)); });
}

function answer(i) {
  if (!game || game.answered) return;
  const opt = game.current.options[i];
  if (!opt) return;
  game.answered = true;
  const ok = opt.ok;
  const box = $('vgOptions');
  box.querySelectorAll('[data-i]').forEach((b) => {
    const idx = Number(b.dataset.i);
    b.disabled = true;
    if (game.current.options[idx].ok) b.classList.add('ok');
    else if (idx === i) b.classList.add('no');
  });
  if (ok) {
    game.score += 10 + game.streak * 2;
    game.streak += 1;
    game.best = Math.max(game.best, game.streak);
    award(3, 'wordscene');
    $('vgMsg').innerHTML = `<span class="status ok">صح ✅ +${10 + (game.streak - 1) * 2} نقطة</span>`;
  } else {
    game.streak = 0;
    game.wrong.push({ en: game.current.word.en, given: opt.ar, correct: game.current.word.ar });
    recordMistake({ correct: game.current.word.ar, given: opt.ar, prompt: game.current.word.en, source: 'wordscene' });
    $('vgMsg').innerHTML = `<span class="status bad">مش دي — الصح: <b>${esc(game.current.word.ar)}</b></span>`;
  }
  $('vgScore').textContent = `${game.score} نقطة`;
  $('vgStreak').textContent = `🔥 ${game.streak}`;
  game.mount.render({
    phase: 'feedback', word: game.current.word.en, ar: game.current.word.ar,
    tone: ok ? 'ok' : 'no', index: game.round - 1, total: game.total,
  });
  later(() => nextRound(), 1700);
}

function onKey(e) {
  if (!game || !$('vgOptions')) return;
  if (e.key === '1' || e.key === '2' || e.key === '3') {
    if (!game.answered && $('vgOptions').querySelector('[data-i]')) { answer(Number(e.key) - 1); e.preventDefault(); }
  }
}

function finishGame() {
  clearTimers();
  if (!game) return;
  const g = store.state.game || (store.state.game = {});
  g.bests = g.bests || {};
  g.bests.wordscene = Math.max(Number(g.bests.wordscene) || 0, game.score);
  store.save();
  recordResult({ type: 'wordscene', score: Math.round((game.total - game.wrong.length) / game.total * 100), total: game.total, correct: game.total - game.wrong.length, weak: game.wrong.map((w) => w.en), label: 'كلمة في مشهد' });
  const area = $('vgArea');
  if (!area) return;
  area.innerHTML = `
    <div class="wb-detail">
      <div class="row between wrap">
        <div>
          <div class="wb-word" style="font-size:1.4rem">${game.score} نقطة</div>
          <div class="wb-ar">أطول سلسلة صح: ${game.best}</div>
        </div>
        <button class="btn primary" id="vgAgain">العب تاني</button>
      </div>
      ${game.wrong.length ? `<div class="mt"><b>كلمات تراجعها:</b><div class="row gap wrap mt">${game.wrong.map((w) => `<span class="pill">${esc(w.en)}</span>`).join(' ')}</div>
      <p class="muted mt">سجّلتها في «أخطائي» كمان.</p></div>` : '<p class="muted mt">كله صح — زوّد السرعة في الجولة الجاية.</p>'}
    </div>`;
  $('vgAgain').onclick = () => { renderWordGame(); startGame(); };
  $('vgBest').textContent = 'أحسن نتيجة: ' + g.bests.wordscene;
  game.mount?.destroy?.();
  document.removeEventListener('keydown', onKey);
  game = null;
}

export function initWordGame() {
  renderWordGame();
}
