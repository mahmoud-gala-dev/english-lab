// typing.js — typing speed on the sentences he is actually learning (WPM + accuracy)
import { store, esc, toast, recordResult } from './core.js';

let run = null;
let lastMsg = '';

const sentences = () => {
  const bank = store.state.bank || [];
  const picked = bank.filter((e) => String(e.en || '').trim().length > 12);
  return picked.length ? picked : [];
};

/** Characters in the right place, divided by the longer of the two strings. */
export function accuracyOf(target, typed) {
  const t = String(target || '');
  const g = String(typed || '');
  if (!t.length) return 0;
  let ok = 0;
  const n = Math.min(t.length, g.length);
  for (let i = 0; i < n; i += 1) if (t[i] === g[i]) ok += 1;
  return Math.round((ok / Math.max(t.length, g.length)) * 100);
}

export function wpmOf(words, ms) {
  if (!ms || ms < 400) return 0;
  return Math.round((words / (ms / 60000)));
}

export function renderTyping() {
  const host = document.getElementById('typingCard');
  if (!host) return;
  const list = sentences();
  const best = (store.state.results || []).filter((r) => r.type === 'typing').slice(0, 1)[0];
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">سرعة الكتابة <em>Typing speed</em></span>
      <span class="pill">${list.length} جملة في محصلتك</span>
    </div>
    <p class="muted">اكتب الجملة اللي بتتعلمها بالظبط زي ما هي. العدّاد بيبدأ مع أول حرف، والنتيجة بتتحسب كلمة/دقيقة مع نسبة الدقة.</p>
    ${best ? `<div class="row gap wrap"><span class="pill ok">آخر نتيجة: ${best.wpm || 0} كلمة/دقيقة · ${best.score || 0}%</span></div>` : ''}
    ${lastMsg ? `<div class="status mt">${lastMsg}</div>` : ''}
    <div class="row gap wrap mt">
      <button class="btn primary" id="typingStart" ${list.length ? '' : 'disabled'}>${list.length ? 'ابدأ جملة' : 'محتاج جملة إنجليزي في المحصلة'}</button>
    </div>
    <div id="typingArea" class="mt" hidden></div>`;
  const start = document.getElementById('typingStart');
  if (start) start.onclick = startTyping;
}

function startTyping() {
  const list = sentences();
  if (!list.length) { toast('محتاج جملة إنجليزية في المحصلة الأول', 'bad'); return; }
  const e = list[Math.floor(Math.random() * list.length)];
  const target = String(e.en).trim();
  run = { target, startedAt: 0, done: false };
  const area = document.getElementById('typingArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="ty-target" dir="ltr">${esc(target)}</div>
    <input class="input mt" id="tyInput" data-kb="on" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="اكتب الجملة هنا…">
    <div class="row gap wrap mt">
      <span class="pill" id="tyWpm">0 كلمة/دقيقة</span>
      <span class="pill" id="tyAcc">100%</span>
      <span class="pill" id="tyTime">0.0 ث</span>
    </div>`;
  const input = document.getElementById('tyInput');
  input.focus();
  input.oninput = () => {
    if (!run || run.done) return;
    if (!run.startedAt) run.startedAt = Date.now();
    const typed = input.value;
    const ms = Date.now() - run.startedAt;
    const words = run.target.split(/\s+/).filter(Boolean).length;
    document.getElementById('tyWpm').textContent = wpmOf(words, ms) + ' كلمة/دقيقة';
    document.getElementById('tyAcc').textContent = accuracyOf(run.target, typed) + '%';
    document.getElementById('tyTime').textContent = (ms / 1000).toFixed(1) + ' ث';
    if (typed.length >= run.target.length) finishTyping(typed);
  };
  input.onkeydown = (ev) => { if (ev.key === 'Enter') finishTyping(input.value); };
}

function finishTyping(typed) {
  if (!run || run.done) return;
  run.done = true;
  const ms = Math.max(1, Date.now() - run.startedAt);
  const words = run.target.split(/\s+/).filter(Boolean).length;
  const wpm = wpmOf(words, ms);
  const acc = accuracyOf(run.target, typed);
  recordResult({ type: 'typing', score: acc, total: words, correct: Math.round((acc / 100) * words), weak: [], wpm, ms, label: 'سرعة الكتابة' });
  lastMsg = `خلصت في ${(ms / 1000).toFixed(1)} ثانية — <b>${wpm}</b> كلمة/دقيقة بدقة <b>${acc}%</b>. `
    + (acc < 95 ? 'راجع الحروف اللي اختلفت وجربها تاني.' : 'سرعة ودقة حلوين 👌');
  renderTyping();
}
