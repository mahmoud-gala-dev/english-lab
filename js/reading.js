// reading.js — reading practice on real text: paste anything (docs, a PR description, an
// article), tap a word you do not know to gloss and save it, then answer three questions
// built from the text itself. No key needed; the AI only adds questions when it is there.
import { store, esc, toast, speak, addToBank, normEn } from './core.js';
import { translateFree } from './translate.js';
import { hasKey, chatText } from './ai.js';

const $ = (id) => document.getElementById(id);

const STOP = new Set(('the a an and or but if then than that this these those for with from into over under about after before while when what which who whom how why all any some most more much many few own same other such only also just very too not no nor can could should would will shall may might must have has had having do does did done be been being is are was were it its they them their we our you your he she his her i me my of to in on at by as so there here out up down off again once both each either neither').split(' '));

let state = null;

/** His own examples: kept in his state, renameable and deletable, never mixed with the built-in. */
const exStore = () => {
  const st = store.state;
  if (!Array.isArray(st.rdExamples)) st.rdExamples = [];
  return st.rdExamples;
};
const BUILTIN_SAMPLE = 'A pull request is a way to propose changes to a codebase. Before you open one, make sure the tests pass and the branch is up to date. Reviewers leave comments on the lines they want changed, and the author replies to each comment. Once the review is approved, the branch is merged into the main branch and the change is deployed.';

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
    <div class="rd-top">
      <div class="rd-title">تدريب قراءة <em>Reading</em></div>
      <span class="pill">${hasKey() ? 'AI جاهز للأسئلة' : 'من غير مفتاح — الأسئلة من النص'}</span>
    </div>
    <p class="rd-lead">الصق أي نص إنجليزي بتقراه في شغلك — README، وصف PR، أو مقال. الكلمات اللي مش عندك بتتعلّم، تدوس عليها تاخد معناها وتحفظها، وبعدها ٣ أسئلة فهم على نفس النص.</p>

    <div class="rd-inputwrap">
      <div class="rd-inputbar">
        <span class="rd-label">النص الإنجليزي <em>English text</em></span>
        <span class="rd-count" id="readCount">0 كلمة · 0 حرف</span>
      </div>
      <textarea class="rd-input" id="readText" dir="ltr" spellcheck="false" placeholder="Paste the English text here…"></textarea>
    </div>

    <div class="rd-actions">
      <button class="btn primary" id="readGo">حلّل النص</button>
      <button class="btn" id="readSample">حط مثال</button>
      <button class="btn" id="readAddOwn">أضف مثالك</button>
      <button class="btn" id="readPaste">الصق من الحافظة</button>
      <button class="btn" id="readClear">مسح</button>
      <span class="status" id="readStatus"></span>
    </div>
    <div class="rd-exadd" id="rdExAdd" hidden>
      <div class="rd-exadd-head">مثالك الخاص <em>Your example</em></div>
      <input class="input" id="rdExName" placeholder="اسم المثال — مثلاً: وصف PR بتاعي" maxlength="60">
      <textarea class="rd-input" id="rdExText" dir="ltr" spellcheck="false" placeholder="الصق أو اكتب النص الإنجليزي هنا…"></textarea>
      <div class="row gap wrap">
        <button class="btn primary sm" id="rdExSave">احفظ المثال وجرّبه</button>
        <button class="btn sm" id="rdExCancel">إلغاء</button>
        <span class="status" id="rdExStatus"></span>
      </div>
    </div>
    <div class="rd-exlist" id="rdExList"></div>
    <div id="readOut" class="rd-result"></div>`;

  const text = $('readText');
  const count = () => {
    const t = text.value.trim();
    const words = t ? t.split(/\s+/).length : 0;
    $('readCount').textContent = `${words} كلمة · ${t.length} حرف`;
  };
  text.addEventListener('input', count);
  text.addEventListener('paste', () => setTimeout(count, 0));
  $('readGo').onclick = analyze;
  $('readSample').onclick = () => {
    text.value = BUILTIN_SAMPLE;
    count();
    analyze();
  };
  $('readAddOwn').onclick = () => {
    const panel = $('rdExAdd');
    if (!panel) return;
    panel.hidden = !panel.hidden;
    if (!panel.hidden) { $('rdExName').focus(); $('rdExStatus').textContent = ''; }
  };
  $('rdExCancel').onclick = () => {
    $('rdExAdd').hidden = true;
    $('rdExName').value = '';
    $('rdExText').value = '';
  };
  $('rdExSave').onclick = () => {
    const name = ($('rdExName').value || '').trim();
    const body = ($('rdExText').value || '').trim();
    const st = $('rdExStatus');
    if (body.length < 40) { st.className = 'status bad'; st.textContent = 'النص قصير — محتاج ٤٠ حرف على الأقل'; $('rdExText').focus(); return; }
    const row = { id: 'ex' + Date.now().toString(36), name: name || 'مثالي', text: body, createdAt: new Date().toISOString() };
    exStore().push(row);
    store.save();
    $('rdExAdd').hidden = true;
    $('rdExName').value = '';
    $('rdExText').value = '';
    renderExList();
    text.value = body;
    count();
    analyze();
    toast('اتحفظ المثال — وجرّبناه على طول', 'ok');
  };
  renderExList();
  $('readPaste').onclick = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (!t) { toast('الحافظة فاضية', 'bad'); return; }
      text.value = t;
      count();
      toast('اتلصق — اضغط «حلّل النص»', 'ok');
    } catch (e) {
      toast('المتصفح مش سامح باللصق — الصق بـ Ctrl+V', 'bad');
      text.focus();
    }
  };
  $('readClear').onclick = () => {
    text.value = '';
    count();
    state = null;
    $('readOut').innerHTML = '';
    $('readStatus').textContent = '';
    text.focus();
  };
}

/** The examples strip: the built-in one stays as it is, his own live beside it. */
function renderExList() {
  const host = $('rdExList');
  if (!host) return;
  const custom = exStore();
  host.innerHTML = `
    <span class="rd-ex-label">أمثلة <em>Examples</em></span>
    <button class="rd-ex-chip builtin" data-load="builtin">مثال جاهز — pull request</button>
    ${custom.map((x) => `
      <span class="rd-ex-chip own" data-chip="${esc(x.id)}">
        <button class="rd-ex-name" data-load="${esc(x.id)}" title="حمّل المثال ده وحلّله">${esc(x.name)}</button>
        <button class="rd-ex-mini" data-ren="${esc(x.id)}" title="غيّر الاسم" aria-label="غيّر الاسم">✏️</button>
        <button class="rd-ex-mini" data-del="${esc(x.id)}" title="امسح المثال" aria-label="امسح المثال">🗑</button>
      </span>`).join('')}`;
  host.querySelectorAll('[data-load]').forEach((b) => { b.onclick = () => loadExample(b.dataset.load); });
  host.querySelectorAll('[data-ren]').forEach((b) => { b.onclick = () => renameExample(b.dataset.ren); });
  host.querySelectorAll('[data-del]').forEach((b) => { b.onclick = () => deleteExample(b.dataset.del, b); });
}

function loadExample(id) {
  const text = $('readText');
  if (!text) return;
  if (id === 'builtin') {
    text.value = BUILTIN_SAMPLE;
  } else {
    const row = exStore().find((x) => x.id === id);
    if (!row) return;
    text.value = row.text;
  }
  text.dispatchEvent(new Event('input', { bubbles: true }));
  analyze();
}

function renameExample(id) {
  const chip = document.querySelector(`[data-chip="${id}"]`);
  const row = exStore().find((x) => x.id === id);
  if (!chip || !row) return;
  chip.innerHTML = `<input class="input rd-ex-rename" value="${esc(row.name)}" maxlength="60" aria-label="اسم المثال">
    <button class="rd-ex-mini" data-ok="1" title="احفظ الاسم">✔</button>`;
  const input = chip.querySelector('input');
  const commit = () => {
    const v = (input.value || '').trim();
    if (v) { row.name = v; store.save(); }
    renderExList();
  };
  input.onkeydown = (e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') renderExList(); };
  chip.querySelector('[data-ok]').onclick = commit;
  input.focus();
  input.select();
}

function deleteExample(id, btn) {
  // two taps: the first one asks, the second one deletes — no browser confirm dialog
  if (!btn.dataset.armed) {
    btn.dataset.armed = '1';
    btn.textContent = 'متأكد؟';
    btn.classList.add('armed');
    setTimeout(() => { if (btn && btn.isConnected) { delete btn.dataset.armed; btn.textContent = '🗑'; btn.classList.remove('armed'); } }, 4000);
    return;
  }
  const list = exStore();
  const i = list.findIndex((x) => x.id === id);
  if (i >= 0) { list.splice(i, 1); store.save(); }
  renderExList();
  toast('اتمسح المثال', 'ok');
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
    <div class="rd-bar">
      <span class="pill">${unknown.length} كلمة جديدة عليك</span>
      <span class="pill">${text.split(/\s+/).length} كلمة في النص</span>
      <button class="btn sm primary" id="rdSaveAll" ${unknown.length ? '' : 'disabled'}>حفظ كل الكلمات (${unknown.length})</button>
      <button class="btn sm" id="rdQuestions" ${unknown.length || text ? '' : 'disabled'}>أسئلة الفهم</button>
      <button class="btn sm" id="rdSpeak">🔊 اسمع النص</button>
    </div>
    <div class="rd-grid">
      <div class="rd-text" dir="ltr">${html}</div>
      <aside class="rd-side">
        <div class="rd-side-head">المعنى <em>Meaning</em></div>
        <div id="rdWord" class="rd-wordbox">
          <div class="rd-empty">دوس على أي كلمة معلّمة في النص، وهتلاقي معناها هنا وتقدر تحفظها في المحصلة.</div>
        </div>
        <div class="rd-side-head">كلمات جديدة <em>New words</em> <span class="pill">${unknown.length}</span></div>
        <div id="rdNew" class="rd-newlist">${unknown.length
          ? unknown.map((w) => `<button class="rd-chip" data-w="${esc(w)}">${esc(w)}</button>`).join('')
          : '<div class="rd-empty">مفيش كلمة جديدة — كل كلمات النص دي عندك.</div>'}</div>
      </aside>
    </div>
    <div id="rdBulk" class="rd-bulk"></div>
    <div id="rdQuiz" class="rd-quiz"></div>`;
  out.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => gloss(b.dataset.w, b); });
  $('rdSaveAll').onclick = saveAllWords;
  $('rdQuestions').onclick = buildQuestions;
  $('rdSpeak').onclick = () => speak(text.slice(0, 600), 0.9);
  if (!unknown.length) toast('كل الكلمات دي عندك في المحصلة 👌', 'ok');
}

/** «حفظ كل الكلمات»: the whole passage in one go, with a count and an undo. */
async function saveAllWords() {
  const out = document.getElementById('rdBulk');
  if (!state || !state.unknown || !state.unknown.length) { toast('مفيش كلمات جديدة في النص ده', 'ok'); return; }
  const words = state.unknown.slice();
  const added = [];
  const ids = {};
  let already = 0;
  for (const w of words) {
    const hit = store.state.bank.find((e) => normEn(e.en) === w);
    if (hit) { already += 1; continue; }
    const row = addToBank({ kind: 'word', en: w, ar: '', category: 'قراءة', source: 'reading' });
    if (row && row.id) { added.push(row.id); ids[w] = row.id; }
  }
  store.save();
  const batch = added.slice();
  const pending = words.filter((w) => ids[w]);
  fillMeanings(pending, ids);
  const paint = (msg) => {
    if (!out) return;
    out.innerHTML = `
      <div class="rd-bulk-ok">
        <b>اتحفظوا ${batch.length} كلمة</b>
        <span class="muted">· ${already} كانوا موجودين قبل كده</span>
        ${msg ? `<span class="muted">· ${esc(msg)}</span>` : ''}
        <button class="btn sm" id="rdBulkUndo">تراجع عن الدفعة</button>
      </div>`;
    const undo = document.getElementById('rdBulkUndo');
    if (undo) undo.onclick = () => {
      const set = new Set(batch);
      store.state.bank = store.state.bank.filter((e) => !set.has(e.id));
      store.save();
      if (window.__refreshBank) window.__refreshBank();
      out.innerHTML = `<div class="rd-bulk-ok"><b>اترجع عن ${batch.length} كلمة</b><span class="muted">· المحصلة رجعت زي ما كانت</span></div>`;
      toast('اترجع عن الدفعة', 'ok');
    };
  };
  paint('');
  window.__rdBulkPaint = paint;
  if (window.__refreshBank) window.__refreshBank();
  toast(`اتحفظوا ${batch.length} كلمة`, 'ok');
}

/** Fill in the meanings for a batch of saved words, a few at a time. */
async function fillMeanings(words, ids) {
  const queue = words.slice();
  let done = 0;
  const total = queue.length;
  const worker = async () => {
    while (queue.length) {
      const w = queue.shift();
      try {
        const r = await translateFree(w, 'en', 'ar');
        const ar = String((r && r.text) || '').trim().slice(0, 40);
        const row = store.state.bank.find((e) => e.id === ids[w]);
        if (row && !row.ar && ar) { row.ar = ar; store.save(); }
      } catch (e) { /* offline: the word stays without a meaning, he can translate it later */ }
      done += 1;
      if (window.__rdBulkPaint && (done % 10 === 0 || done === total)) {
        window.__rdBulkPaint(done < total ? `بجيب المعاني ${done}/${total}` : 'والمعاني جاهزة');
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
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
