// leveltest.js — the monthly level test: twenty mixed questions from his own bank,
// a level estimate and the weak spots that decided it.
import { store, esc, toast, normEn, normAr, recordResult, recordMistake } from './core.js';
import { award } from './game.js';

const $ = (id) => document.getElementById(id);
const pool = () => (store.state.bank || []).filter((e) => String(e.en || '').trim() && String(e.ar || '').trim());

let lt = null;

export function renderLevelTest() {
  const host = $('ltCard');
  if (!host) return;
  const last = (store.state.results || []).find((r) => r.type === 'leveltest');
  const p = pool().length;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">اختبار المستوى <em>Level test</em></span>
      <span class="pill">${Math.min(20, p)} سؤال</span>
    </div>
    <p class="muted">عشرين سؤال مختلط من محصلتك (اختيار وكتابة)، والنتيجة بتقول مستواك التقريبي وإيه أضعف حاجة فيك. مش اختبار رسمي — تقدير من كلماتك انت.</p>
    ${last ? `<div class="row gap wrap"><span class="pill ok">آخر مرة: ${esc(last.level || '')} · ${last.score}%</span><span class="muted">${esc(String(last.at || '').slice(0, 10))}</span></div>` : ''}
    <div class="row gap wrap mt">
      <button class="btn primary" id="ltStart" ${p >= 4 ? '' : 'disabled'}>${p >= 4 ? 'ابدأ اختبار المستوى' : 'محتاج ٤ عناصر'}</button>
    </div>
    <div id="ltArea" class="mt" hidden></div>`;
  const b = $('ltStart');
  if (b) b.onclick = startLevelTest;
}

function buildQuestions(n = 20) {
  const items = pool();
  const out = [];
  const shuffled = items.slice().sort(() => Math.random() - 0.5);
  for (let i = 0; i < n && i < shuffled.length * 2; i += 1) {
    const e = shuffled[i % shuffled.length];
    const mode = i % 2 === 0 ? 'choice' : 'type';
    if (mode === 'choice') {
      const others = items.filter((x) => x.id !== e.id).sort(() => Math.random() - 0.5).slice(0, 3);
      out.push({ mode, entry: e, prompt: e.en, answer: e.ar, choices: [e, ...others].sort(() => Math.random() - 0.5).map((x) => x.ar) });
    } else {
      out.push({ mode, entry: e, prompt: e.ar, answer: e.en });
    }
  }
  return out;
}

export function startLevelTest() {
  if (pool().length < 4) { toast('محتاج ٤ عناصر على الأقل', 'bad'); return; }
  lt = { qs: buildQuestions(), at: 0, right: 0, wrong: [] };
  nextLevelQuestion();
}

function nextLevelQuestion() {
  if (!lt) return;
  if (lt.at >= lt.qs.length) return finishLevelTest();
  const q = lt.qs[lt.at];
  const area = $('ltArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="row gap wrap"><span class="pill">سؤال ${lt.at + 1} من ${lt.qs.length}</span><span class="pill ok">صح ${lt.right}</span></div>
    <div class="srs-front" dir="${q.mode === 'choice' ? 'ltr' : 'rtl'}">${esc(q.prompt)}</div>
    ${q.mode === 'choice'
      ? `<div class="lg-choices">${q.choices.map((c) => `<button class="btn lg-choice" data-c="${esc(c)}" dir="rtl">${esc(c)}</button>`).join('')}</div>`
      : `<div class="row gap wrap"><input class="input grow" id="ltInput" data-kb="on" dir="ltr" autocomplete="off" placeholder="اكتب بالإنجليزي…"><button class="btn primary" id="ltOk">تحقق</button></div>`}
    <div id="ltFb" class="mt"></div>`;
  if (q.mode === 'choice') {
    area.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => judgeChoice(b.dataset.c, q); });
  } else {
    const inp = $('ltInput');
    inp.focus();
    inp.onkeydown = (e) => { if (e.key === 'Enter') judgeType(q); };
    $('ltOk').onclick = () => judgeType(q);
  }
}

function judgeChoice(given, q) {
  const ok = given === q.answer;
  afterAnswer(ok, given, q);
}

function judgeType(q) {
  const given = $('ltInput').value.trim();
  if (!given) { toast('اكتب إجابة', 'bad'); return; }
  afterAnswer(normEn(given) === normEn(q.answer), given, q);
}

function afterAnswer(ok, given, q) {
  if (ok) lt.right += 1;
  else {
    lt.wrong.push(q.entry.en);
    recordMistake({ correct: q.answer, given, prompt: q.prompt, source: 'leveltest' });
  }
  $('ltFb').innerHTML = ok ? '<div class="status ok">صح ✅</div>' : `<div class="status bad">الصح: <b dir="auto">${esc(q.answer)}</b></div>`;
  lt.at += 1;
  setTimeout(nextLevelQuestion, ok ? 450 : 900);
}

export function levelFrom(acc, size) {
  // relative to his own bank: a big bank makes the same accuracy a higher level
  if (acc >= 90 && size >= 200) return 'B2';
  if (acc >= 80) return 'B1';
  if (acc >= 65) return 'A2';
  return 'A1';
}

function finishLevelTest() {
  const acc = Math.round((lt.right / lt.qs.length) * 100);
  const level = levelFrom(acc, (store.state.bank || []).length);
  const xp = 10 + lt.right * 2;
  award(xp, 'leveltest');
  recordResult({ type: 'leveltest', score: acc, total: lt.qs.length, correct: lt.right, weak: lt.wrong.slice(0, 8), level, label: 'اختبار المستوى' });
  const area = $('ltArea');
  area.innerHTML = `
    <div class="status ${acc >= 80 ? 'ok' : ''}">
      <b>${level}</b> — ${lt.right} من ${lt.qs.length} (${acc}%) و+${xp} نقطة.
    </div>
    ${lt.wrong.length ? `<div class="mt"><b>أضعف حاجة:</b> ${lt.wrong.slice(0, 8).map((w) => `<span class="chip bad-chip">${esc(w)}</span>`).join(' ')}</div>` : '<div class="status ok mt">مفيش غلطات — اطلع لمستوى أصعب بكلمات جديدة.</div>'}
    <div class="row gap wrap mt"><button class="btn sm primary" id="ltAgain">اختبار تاني</button></div>`;
  const again = $('ltAgain');
  if (again) again.onclick = startLevelTest;
  renderLevelTest();
}

export function initLevelTest() {
  renderLevelTest();
}
