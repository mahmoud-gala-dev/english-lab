// wordgame.js — «مطابقة الكلمات»: an interactive matching game built from his own bank.
// Motion is the browser's own animation API (no build step, no video), and the AI adds the
// round's theme line when a key is set; without a key the game still runs.
import { store, esc, toast, recordMistake, recordResult } from './core.js';
import { award } from './game.js';
import { hasKey, chat, chatText } from './ai.js';

const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let round = null;
let timerId = null;

const pick = (n) => {
  const pool = (store.state.bank || []).filter((e) => String(e.en || '').trim() && String(e.ar || '').trim());
  const out = [];
  const copy = pool.slice();
  while (out.length < n && copy.length) out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  return out;
};

const shuffle = (a) => {
  const x = a.slice();
  for (let i = x.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
};

export function renderWordGameCard() {
  const host = document.getElementById('wgCard');
  if (!host) return;
  const total = (store.state.bank || []).filter((e) => e.en && e.ar).length;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">لعبة المطابقة <em>Word match</em></span>
      <span class="pill">${total} عنصر جاهز</span>
    </div>
    <p class="muted">أربع كلمات من محصلتك، إنجليزي وعربي متلخبطين. دوس على الكلمة ومعناها قبل ما الوقت يخلص — الغلط بيتسجل في دفترك.</p>
    <div class="row gap wrap">
      <button class="btn primary" id="wgStart" ${total < 4 ? 'disabled' : ''}>${total < 4 ? 'محتاج ٤ عناصر على الأقل' : 'ابدأ اللعبة'}</button>
    </div>
    <div id="wgBoard" class="wg-board" hidden></div>`;
  const start = document.getElementById('wgStart');
  if (start) start.onclick = startWordGame;
}

export async function startWordGame() {
  const items = pick(4);
  if (items.length < 4) { toast('محتاج ٤ عناصر فيها إنجليزي وعربي', 'bad'); return; }
  round = {
    items,
    tiles: shuffle([
      ...items.map((e) => ({ id: e.id, side: 'en', text: e.en })),
      ...items.map((e) => ({ id: e.id, side: 'ar', text: e.ar })),
    ]),
    picked: [],
    done: new Set(),
    score: 0,
    combo: 0,
    bestCombo: 0,
    tries: 0,
    hits: 0,
    left: 60,
    theme: 'تحدي الكلمات',
    busy: false,
  };
  paintBoard();
  startTimer();
  if (hasKey()) {
    try {
      const line = await chatText('اكتب عنوان قصير جدًا (٣ كلمات بالعربي) لتحدي مطابقة كلمات إنجليزي. رد بالعنوان بس.', { maxOutputTokens: 40 });
      const t = String(line || '').trim().split('\n')[0].slice(0, 40);
      if (t && round) { round.theme = t; const el = document.getElementById('wgTheme'); if (el) el.textContent = t; }
    } catch (e) { /* the AI line is decoration: the game runs without it */ }
  }
}

function paintBoard() {
  const board = document.getElementById('wgBoard');
  if (!board || !round) return;
  board.hidden = false;
  board.innerHTML = `
    <div class="wg-hud">
      <span class="pill" id="wgTheme">${esc(round.theme)}</span>
      <span class="pill" id="wgTime">⏱ ${round.left}</span>
      <span class="pill" id="wgScore">⭐ ${round.score}</span>
      <span class="pill" id="wgCombo">🔥 ${round.combo}</span>
    </div>
    <div class="wg-grid">
      ${round.tiles.map((t, i) => `<button class="wg-tile ${t.side}" data-i="${i}" dir="${t.side === 'en' ? 'ltr' : 'rtl'}">${esc(t.text)}</button>`).join('')}
    </div>`;
  board.querySelectorAll('.wg-tile').forEach((b) => { b.onclick = () => tapTile(Number(b.dataset.i)); });
  if (!reduceMotion()) {
    board.querySelectorAll('.wg-tile').forEach((b, i) => {
      b.animate([
        { transform: 'translateY(0)' },
        { transform: 'translateY(-4px)' },
        { transform: 'translateY(0)' },
      ], { duration: 2600 + i * 90, iterations: Infinity, easing: 'ease-in-out' });
    });
  }
}

function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    if (!round) return clearInterval(timerId);
    round.left -= 1;
    const el = document.getElementById('wgTime');
    if (el) el.textContent = '⏱ ' + Math.max(0, round.left);
    if (round.left <= 0) finishGame();
  }, 1000);
}

function tapTile(i) {
  if (!round || round.busy) return;
  const tile = round.tiles[i];
  if (!tile || round.done.has(tile.id)) return;
  const el = document.querySelector(`.wg-tile[data-i="${i}"]`);
  if (!el || el.classList.contains('on')) return;
  el.classList.add('on');
  round.picked.push(i);
  if (round.picked.length < 2) return;

  const [a, b] = round.picked;
  round.picked = [];
  const ta = round.tiles[a];
  const tb = round.tiles[b];
  round.tries += 1;
  const sameWord = ta.id === tb.id && ta.side !== tb.side;

  if (sameWord) {
    round.hits += 1;
    round.combo += 1;
    round.bestCombo = Math.max(round.bestCombo, round.combo);
    round.score += 10 + round.combo * 2;
    round.done.add(ta.id);
    const entry = round.items.find((e) => e.id === ta.id);
    if (entry) speakQuiet(entry.en);
    pop(a); pop(b);
    if (round.done.size === round.items.length) { finishGame(true); return; }
  } else {
    round.combo = 0;
    shake(a); shake(b);
    const enTile = ta.side === 'en' ? ta : tb;
    const arTile = ta.side === 'ar' ? ta : tb;
    if (enTile && arTile) recordMistake({ correct: enTile.text, given: arTile.text, prompt: 'لعبة المطابقة', source: 'game' });
  }
  const sc = document.getElementById('wgScore'); if (sc) sc.textContent = '⭐ ' + round.score;
  const cb = document.getElementById('wgCombo'); if (cb) cb.textContent = '🔥 ' + round.combo;
  round.busy = true;
  setTimeout(() => { round.busy = false; }, 260);
}

function speakQuiet(text) {
  try { if (store.state.settings.sound !== false && window.speechSynthesis) return; } catch (e) { /* ignore */ }
  return text;
}

function pop(i) {
  const el = document.querySelector(`.wg-tile[data-i="${i}"]`);
  if (!el) return;
  el.classList.add('hit');
  if (!reduceMotion()) {
    el.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.18)', opacity: 1 }, { transform: 'scale(0.6)', opacity: 0 }],
      { duration: 420, easing: 'ease-out', fill: 'forwards' });
  }
  setTimeout(() => { el.classList.add('gone'); el.disabled = true; }, 400);
}

function shake(i) {
  const el = document.querySelector(`.wg-tile[data-i="${i}"]`);
  if (!el) return;
  el.classList.add('miss');
  if (!reduceMotion()) {
    el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }],
      { duration: 260, easing: 'ease-in-out' });
  }
  setTimeout(() => { el.classList.remove('on', 'miss'); }, 320);
}

function finishGame(perfect = false) {
  clearInterval(timerId);
  if (!round) return;
  const r = round;
  round = null;
  const acc = r.tries ? Math.round((r.hits / r.tries) * 100) : 0;
  const xp = Math.max(1, Math.round(r.score / 2) + (perfect ? 10 : 0));
  award(xp, 'wordgame');
  recordResult({ type: 'wordgame', score: acc, total: r.items.length, correct: r.hits, weak: [], label: 'لعبة المطابقة' });
  const board = document.getElementById('wgBoard');
  if (board) {
    board.innerHTML = `
      <div class="wg-end">
        <h3>${perfect ? 'خلصتوا كلهم قبل الوقت 👏' : 'خلص الوقت ⏱'}</h3>
        <div class="row gap wrap">
          <span class="pill ok">${r.hits} مطابقة صح</span>
          <span class="pill">${acc}% دقة</span>
          <span class="pill hot">🔥 أطول سلسلة ${r.bestCombo}</span>
          <span class="pill">+${xp} نقطة</span>
        </div>
        <div class="row gap wrap mt">
          <button class="btn sm primary" id="wgAgain">العب تاني</button>
        </div>
      </div>`;
    const again = document.getElementById('wgAgain');
    if (again) again.onclick = startWordGame;
  }
}
