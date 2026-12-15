// reading.js — reading practice on real text: paste anything (docs, a PR description, an
// article), tap a word you do not know to gloss and save it, then answer three questions
// built from the text itself. No key needed; the AI only adds questions when it is there.
import { store, esc, toast, speak, addToBank, normEn } from './core.js';
import { translateFree } from './translate.js';
import { hasKey, chatText } from './ai.js';

const $ = (id) => document.getElementById(id);

const STOP = new Set(('the a an and or but if then than that this these those for with from into over under about after before while when what which who whom how why all any some most more much many few own same other such only also just very too not no nor can could should would will shall may might must have has had having do does did done be been being is are was were it its they them their we our you your he she his her i me my of to in on at by as so there here out up down off again once both each either neither').split(' '));

let state = null;

const known = () => {
  const set = new Set();
  for (const e of store.state.bank || []) {
    const k = normEn(e.en || '');
    if (k) set.add(k);
  }
  return set;
};

export function renderReading() {
  const host = $('readCard');
  if (!host) return;
  state = null;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">تدريب قراءة <em>Reading</em></span>
      <span class="pill">${hasKey() ? 'AI جاهز للأسئلة' : 'من غير مفتاح'}</span>
    </div>
    <p class="muted">الصق أي نص إنجليزي بتقراه في شغلك — README، وصف PR، أو مقال. التطبيق هيعلّم الكلمات اللي مش عندك، تدوس عليها تاخد معناها وتحفظها، وبعدها يجيلك ٣ أسئلة فهم على نفس النص.</p>
    <textarea class="input mt" id="readText" rows="7" dir="ltr" spellcheck="false" placeholder="Paste the English text here…"></textarea>
    <div class="row gap wrap mt">
      <button class="btn primary" id="readGo">حلّل النص</button>
      <button class="btn" id="readSample">حط مثال</button>
      <span class="status" id="readStatus"></span>
    </div>
    <div id="readOut" class="mt"></div>`;
  $('readGo').onclick = analyze;
  $('readSample').onclick = () => {
    $('readText').value = 'A pull request is a way to propose changes to a codebase. Before you open one, make sure the tests pass and the branch is up to date. Reviewers leave comments on the lines they want changed, and the author replies to each comment. Once the review is approved, the branch is merged into the main branch and the change is deployed.';
    analyze();
  };
}

function analyze() {
  const text = ($('readText')?.value || '').trim();
  const out = $('readOut');
  if (text.length < 40) { toast('الصق نص أطول شوية', 'bad'); return; }
  const have = known();
  const words = text.split(/(\s+)/);
  const unknown = [];
  const html = words.map((w) => {
    const core = w.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '');
    const key = normEn(core);
    if (!key || key.length < 3 || STOP.has(key) || have.has(key)) {
      return `<span>${esc(w)}</span>`;
    }
    if (!unknown.includes(key)) unknown.push(key);
    return `<button class="rd-w" data-w="${esc(key)}">${esc(w)}</button>`;
  }).join('');
  state = { text, unknown, answered: 0, right: 0 };
  out.innerHTML = `
    <div class="rd-tools">
      <span class="pill">${unknown.length} كلمة جديدة عليك</span>
      <button class="btn sm" id="rdQuestions" ${unknown.length || text ? '' : 'disabled'}>أسئلة الفهم</button>
      <button class="btn sm" id="rdSpeak">🔊 اسمع النص</button>
    </div>
    <div class="rd-text" dir="ltr">${html}</div>
    <div id="rdWord" class="mt"></div>
    <div id="rdQuiz" class="mt"></div>`;
  out.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => gloss(b.dataset.w, b); });
  $('rdQuestions').onclick = buildQuestions;
  $('rdSpeak').onclick = () => speak(text.slice(0, 600), 0.9);
  if (!unknown.length) toast('كل الكلمات دي عندك في المحصلة 👌', 'ok');
}

function sentenceWith(word) {
  const text = (state && state.text) || '';
  const parts = text.split(/(?<=[.!?])\s+/);
  const hit = parts.find((x) => new RegExp('\\b' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(x));
  return (hit || '').trim().slice(0, 220);
}

async function gloss(word, btn) {
  const box = $('rdWord');
  if (!box) return;
  box.innerHTML = `<div class="rd-gloss"><b dir="ltr">${esc(word)}</b><span class="muted">بجيب المعنى…</span></div>`;
  let ar = '';
  // with a key: the meaning of the word AS IT IS USED in this sentence, not the dictionary sense
  if (hasKey()) {
    const ctx = sentenceWith(word);
    try {
      const raw = await chatText(
        `In this sentence, what does the word "${word}" mean? Reply with the Egyptian Arabic meaning only, 1-3 words, no explanation.\n\nSentence: ${ctx || word}`,
        { maxOutputTokens: 40 },
      );
      ar = String(raw || '').replace(/^["'«»\s]+|["'«»\s]+$/g, '').split('\n')[0].slice(0, 40);
    } catch (e) { ar = ''; }
  }
  if (!ar) {
    try {
      const r = await translateFree(word, 'en', 'ar');
      ar = String(r.text || '').trim();
    } catch (e) { /* offline: still saveable */ }
  }
  box.innerHTML = `
    <div class="rd-gloss">
      <b dir="ltr">${esc(word)}</b>
      <span class="rd-ar">${esc(ar || 'مفيش ترجمة من الشبكة')}</span>
      <div class="row gap wrap" style="margin-inline-start:auto">
        <button class="btn sm" id="rdSay">🔊</button>
        <button class="btn sm primary" id="rdSave">احفظها</button>
      </div>
    </div>`;
  $('rdSay').onclick = () => speak(word);
  $('rdSave').onclick = () => {
    addToBank({ kind: 'word', en: word, ar, category: 'قراءة', source: 'reading' });
    if (btn) { btn.classList.add('rd-known'); btn.disabled = true; }
    toast('اتحفظت في المحصلة ✅', 'ok');
  };
}

async function buildQuestions() {
  const q = $('rdQuiz');
  if (!q || !state) return;
  q.innerHTML = '<span class="muted">بجهّز الأسئلة…</span>';
  const sentences = state.text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 6);
  if (!sentences.length) { q.innerHTML = '<div class="status bad">النص قصير — محتاج جمل كاملة.</div>'; return; }

  let items = [];
  if (hasKey()) {
    try {
      const raw = await chatText(
        'Read the text and write 3 comprehension questions in English about it. Reply with JSON only: {"items":[{"q":"<question>","options":["<a>","<b>","<c>","<d>"],"answer":<0-3>}]}\n\nText:\n'
        + state.text.slice(0, 2500),
        { maxOutputTokens: 600 },
      );
      const s = String(raw || '').replace(/```json/gi, '').replace(/```/g, '');
      const data = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
      items = (data.items || []).filter((x) => x && x.q && Array.isArray(x.options) && x.options.length >= 3).slice(0, 3)
        .map((x) => ({ q: x.q, options: x.options, answer: Math.max(0, Math.min(x.options.length - 1, Number(x.answer) || 0)) }));
    } catch (e) { items = []; }
  }

  if (!items.length) {
    // no key: cloze questions built from the text itself
    const pool = [...new Set(state.text.split(/[^A-Za-z']+/).map((w) => w.toLowerCase()).filter((w) => w.length > 4 && !STOP.has(w)))];
    for (const sent of sentences.slice(0, 3)) {
      const toks = sent.split(/\s+/);
      const idx = toks.findIndex((t) => {
        const c = t.replace(/[^A-Za-z']/g, '').toLowerCase();
        return c.length > 4 && !STOP.has(c);
      });
      if (idx < 0) continue;
      const word = toks[idx].replace(/[^A-Za-z']/g, '');
      const blanked = toks.slice();
      blanked[idx] = '_____';
      const others = pool.filter((w) => w !== word.toLowerCase()).slice(0, 20);
      const opts = [word];
      while (opts.length < 4 && others.length) {
        const pick = others.splice(Math.floor(Math.random() * others.length), 1)[0];
        if (!opts.some((o) => o.toLowerCase() === pick)) opts.push(pick);
      }
      const shuffled = opts.sort(() => Math.random() - 0.5);
      items.push({ q: blanked.join(' '), options: shuffled, answer: shuffled.findIndex((o) => o.toLowerCase() === word.toLowerCase()) });
    }
  }

  if (!items.length) { q.innerHTML = '<div class="status bad">مقدرتش أبني أسئلة من النص ده.</div>'; return; }
  state.quiz = items;
  q.innerHTML = `
    <div class="plan-head"><span class="plan-title" style="font-size:.9rem">أسئلة الفهم</span>
      <span class="pill" id="rdScore">0 / ${items.length}</span></div>
    ${items.map((it, i) => `
      <div class="rd-q" data-q="${i}">
        <div class="rd-qtext" dir="ltr">${esc(it.q)}</div>
        <div class="rd-opts">
          ${it.options.map((o, j) => `<button class="rd-opt" data-q="${i}" data-o="${j}" dir="ltr">${esc(o)}</button>`).join('')}
        </div>
      </div>`).join('')}`;
  q.querySelectorAll('.rd-opt').forEach((b) => { b.onclick = () => answerQ(Number(b.dataset.q), Number(b.dataset.o), b); });
}

function answerQ(qi, oi, btn) {
  const it = state.quiz[qi];
  if (!it || it.done) return;
  it.done = true;
  const block = document.querySelector(`.rd-q[data-q="${qi}"]`);
  block.querySelectorAll('.rd-opt').forEach((b) => {
    b.disabled = true;
    if (Number(b.dataset.o) === it.answer) b.classList.add('ok');
    else if (b === btn) b.classList.add('no');
  });
  if (oi === it.answer) state.right += 1;
  state.answered += 1;
  const score = $('rdScore');
  if (score) score.textContent = `${state.right} / ${state.quiz.length}`;
  if (state.answered === state.quiz.length) {
    const done = document.createElement('div');
    done.className = 'status mt';
    done.textContent = state.right === state.quiz.length ? 'كل الأسئلة صح 👌' : 'راجع الجمل اللي غلطت فيها فوق';
    block.parentElement.appendChild(done);
  }
}

export function initReading() {
  renderReading();
}
