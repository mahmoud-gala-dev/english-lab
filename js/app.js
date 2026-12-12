// app.js — views and wiring
import {
  store, addToBank, bankStats, normAr, normEn, tokenize, compareWords, esc, speak, toast,
  loadVoices, englishVoices, applyTheme, exportJSON, exportCSV, importJSON, detectLang, sameWord,
} from './core.js';
import { translateFree, wordMeaning, wordSpans } from './translate.js';
import { PROVIDERS, currentConfig, hasKey, testKey, generate, translateAI, refreshModels } from './ai.js';
import { READY_SENTENCES, READY_STORIES, randomSentence, randomStory } from './data.js';

const $ = (id) => document.getElementById(id);
const settings = () => store.state.settings;

/* ================= boot ================= */
store.load();
applyTheme();
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ================= tabs ================= */
$('tabs').addEventListener('click', (e) => {
  const btn = e.target.closest('.tab');
  if (!btn) return;
  showView(btn.dataset.view);
});
function showView(name) {
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.view === name));
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('on', v.id === 'view-' + name));
  if (name === 'bank') renderBank();
  if (name === 'ai') renderAIBadge();
  if (name === 'settings') fillSettings();
  if (name === 'write') renderWriteStats();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ================= theme + font ================= */
function toggleTheme() {
  settings().theme = settings().theme === 'dark' ? 'light' : 'dark';
  store.save();
  applyTheme();
}
$('themeBtn').addEventListener('click', toggleTheme);
$('themeBtn2')?.addEventListener('click', toggleTheme);

$('fontBtn').addEventListener('click', () => {
  const next = Math.min(1.3, Math.round(((settings().fontScale || 1) + 0.1) * 10) / 10);
  settings().fontScale = next;
  store.save();
  applyTheme();
  toast('حجم الخط ' + Math.round(next * 100) + '%');
});

/* ================= stats ================= */
function renderStats() {
  const s = bankStats();
  const html = `
    <div class="st"><b>${s.words}</b><small>كلمات</small></div>
    <div class="st"><b>${s.sentences}</b><small>جمل</small></div>
    <div class="st"><b>${s.stories}</b><small>قصص</small></div>`;
  ['heroStats', 'bankStats'].forEach((id) => { const el = $(id); if (el) el.innerHTML = html; });
  renderWriteStats();
}
function renderWriteStats() {
  const el = $('writeStats');
  if (!el) return;
  const s = bankStats();
  const attempts = store.state.bank.filter((e) => e.source === 'writing').length;
  el.innerHTML = `
    <div class="st"><b>${s.total}</b><small>في المحصلة</small></div>
    <div class="st"><b>${attempts}</b><small>جمل كتبتها</small></div>`;
}

/* ================= translate view ================= */
let tr = { src: '', out: '', from: 'ar', to: 'en', pickedWord: null };

function setDir(from) {
  tr.from = from;
  tr.to = from === 'ar' ? 'en' : 'ar';
  $('srcTag').textContent = from === 'ar' ? 'عربي' : 'إنجليزي';
  $('dstTag').textContent = from === 'ar' ? 'إنجليزي' : 'عربي';
  $('srcText').dir = from === 'ar' ? 'rtl' : 'ltr';
  $('dstText').dir = tr.to === 'ar' ? 'rtl' : 'ltr';
  $('glossHint').hidden = tr.to !== 'en';
}

function renderOut() {
  const el = $('dstText');
  if (!tr.out) { el.innerHTML = '<span class="ph">الترجمة هتظهر هنا…</span>'; return; }
  if (tr.to !== 'en') { el.textContent = tr.out; return; }
  el.innerHTML = wordSpans(tr.out).map((s) => {
    if (s.type === 'word') return `<span class="wt" data-w="${esc(s.word)}">${esc(s.pre)}${esc(s.word)}${esc(s.post)}</span>`;
    return esc(s.text);
  }).join('');
}

$('dstText').addEventListener('click', async (e) => {
  const span = e.target.closest('.wt');
  if (!span) return;
  const word = span.dataset.w;
  await pickWord(word, span);
});

async function pickWord(word, span) {
  tr.pickedWord = word;
  const card = $('wordCard');
  card.hidden = false;
  $('wcEn').textContent = word;
  $('wcAr').textContent = 'بيدور على المعنى…';
  $('wcMeta').textContent = '';
  const m = await wordMeaning(word);
  $('wcAr').textContent = m.ar || 'مش لاقي معنى — جرّب مفتاح الذكاء الاصطناعي';
  $('wcMeta').textContent = m.engine === 'offline' ? 'من القاموس المحلي' : (m.engine === 'none' ? '' : 'من الترجمة المجانية');
  $('wcSave').dataset.word = word;
  $('wcSave').dataset.ar = m.ar || '';
  document.querySelectorAll('.wt.saved').forEach((s) => s.classList.remove('saved'));
  if (span) span.classList.add('saved');
}

$('wcSpeak').addEventListener('click', () => speak(tr.pickedWord || ''));
$('wcSave').addEventListener('click', () => {
  const word = $('wcSave').dataset.word;
  const ar = $('wcSave').dataset.ar;
  if (!word) return;
  const exampleEn = tr.to === 'en' ? tr.out : tr.src;
  const exampleAr = tr.to === 'en' ? tr.src : tr.out;
  addToBank({ kind: 'word', en: word, ar, example_en: exampleEn, example_ar: exampleAr, category: 'كلمة من ترجمة', source: 'translate' });
  renderStats();
  toast('اتحفظت: ' + word);
});

$('translateBtn').addEventListener('click', doTranslate);
$('srcText').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); doTranslate(); }
});

async function doTranslate() {
  const text = $('srcText').value.trim();
  if (!text) { $('trStatus').textContent = 'اكتب حاجة الأول'; return; }
  setDir(detectLang(text));
  const btn = $('translateBtn');
  btn.disabled = true;
  $('trStatus').className = 'status';
  $('trStatus').textContent = 'بترجم…';
  $('wordCard').hidden = true;
  try {
    let out, engine, note = '';
    if (hasKey()) {
      try {
        const aiOut = await translateAI(text, tr.from, tr.to);
        out = aiOut.text;
        engine = PROVIDERS[currentConfig().provider].label + ' · ' + aiOut.model;
        note = aiOut.note || '';
      } catch (aiErr) {
        const r = await translateFree(text, tr.from, tr.to);
        out = r.text; engine = r.engine + ' (الذكاء الاصطناعي: ' + aiErr.message.slice(0, 70) + ')';
      }
    } else {
      const r = await translateFree(text, tr.from, tr.to);
      out = r.text; engine = r.engine;
    }
    tr.src = text;
    tr.out = out;
    renderOut();
    $('trStatus').className = note ? 'status warn' : 'status ok';
    $('trStatus').textContent = 'ترجمة: ' + engine + (note ? ' — ' + note : '');
    if (note) { renderAIBadge(); fillSettings(); }
    if (settings().autoSave) {
      const en = tr.to === 'en' ? out : text;
      const ar = tr.to === 'en' ? text : out;
      addToBank({ kind: 'sentence', en, ar, category: 'ترجمة', source: 'translate' });
      renderStats();
    }
  } catch (err) {
    $('trStatus').className = 'status bad';
    $('trStatus').textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}

$('swapBtn').addEventListener('click', () => {
  const a = $('srcText').value;
  const b = tr.out || '';
  $('srcText').value = b;
  tr.out = a;
  setDir(a && detectLang(a) === 'ar' ? 'en' : 'ar');
  renderOut();
  $('trStatus').textContent = '';
});
$('srcSpeak').addEventListener('click', () => speak($('srcText').value));
$('dstSpeak').addEventListener('click', () => speak(tr.out));
$('srcCopy').addEventListener('click', () => copy($('srcText').value));
$('dstCopy').addEventListener('click', () => copy(tr.out));
$('dstSave').addEventListener('click', () => {
  if (!tr.out) return;
  const en = tr.to === 'en' ? tr.out : tr.src;
  const ar = tr.to === 'en' ? tr.src : tr.out;
  addToBank({ kind: 'sentence', en, ar, category: 'ترجمة', source: 'translate' });
  renderStats();
  toast('الجملة اتحفظت في المحصلة');
});
$('sendToWrite').addEventListener('click', () => {
  if (!tr.out) { toast('ترجم جملة الأول', 'bad'); return; }
  const en = tr.to === 'en' ? tr.out : tr.src;
  const ar = tr.to === 'en' ? tr.src : tr.out;
  showView('write');
  startDrill({ en, ar });
});
$('autoSave').checked = settings().autoSave !== false;
$('autoSave').addEventListener('change', (e) => {
  settings().autoSave = e.target.checked;
  store.save();
});

function copy(text) {
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => toast('اتنسخ')).catch(() => toast('مش قادر أنسخ', 'bad'));
}

/* ================= bank view ================= */
function bankCategories() {
  return [...new Set(store.state.bank.map((e) => e.category).filter(Boolean))].sort();
}

function renderBank() {
  const q = $('bankSearch').value.trim();
  const kind = $('bankKind').value;
  const cat = $('bankCat').value;
  const starOnly = $('bankStar').checked;

  const cats = bankCategories();
  const catSel = $('bankCat');
  const keep = catSel.value;
  catSel.innerHTML = '<option value="">كل التصنيفات</option>' + cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  catSel.value = cats.includes(keep) ? keep : '';

  const qa = normAr(q), qe = normEn(q);
  const rows = store.state.bank.filter((e) => {
    if (kind && e.kind !== kind) return false;
    if (cat && e.category !== cat) return false;
    if (starOnly && !e.starred) return false;
    if (!q) return true;
    const hay = [e.en, e.ar, e.example_en, e.example_ar, e.category].join(' \n ');
    return (qa && normAr(hay).includes(qa)) || (qe && normEn(hay).includes(qe));
  });

  $('bankStatus').textContent = rows.length ? `${rows.length} عنصر` : '';
  $('bankEmpty').hidden = rows.length > 0;
  $('bankList').innerHTML = rows.map((e) => {
    const kindLabel = { word: 'كلمة', sentence: 'جملة', story: 'قصة' }[e.kind] || e.kind;
    const lines = Array.isArray(e.lines) && e.lines.length
      ? `<div class="entry-ex">${e.lines.map((l) => `<div><b dir="ltr">${esc(l.en)}</b><br><span>${esc(l.ar)}</span></div>`).join('')}</div>`
      : '';
    const example = e.example_en
      ? `<div class="entry-ex"><b dir="ltr">${esc(e.example_en)}</b>${e.example_ar ? '<br>' + esc(e.example_ar) : ''}</div>`
      : '';
    return `
      <div class="entry" data-id="${e.id}">
        <div class="entry-top">
          <div>
            <div class="entry-en" dir="ltr">${esc(e.en)}</div>
            <div class="entry-ar">${esc(e.ar)}</div>
          </div>
          <div class="entry-actions">
            <button class="icon-btn star ${e.starred ? 'on' : ''}" data-act="star" title="مفضلة">★</button>
            <button class="icon-btn" data-act="speak" title="اسمع">🔊</button>
            <button class="icon-btn" data-act="write" title="اكتبها كلمة بكلمة">✍</button>
            <button class="icon-btn" data-act="edit" title="تعديل">✎</button>
            <button class="icon-btn" data-act="del" title="مسح">🗑</button>
          </div>
        </div>
        ${lines}
        ${example}
        <div class="entry-foot">
          <span class="chip kind-${e.kind}">${kindLabel}</span>
          ${e.category ? `<span class="chip">${esc(e.category)}</span>` : ''}
          <span class="chip">${esc(sourceLabel(e.source))}</span>
          ${e.hits > 1 ? `<span class="chip">×${e.hits}</span>` : ''}
        </div>
      </div>`;
  }).join('');
}

function sourceLabel(s) {
  return { translate: 'ترجمة', ai: 'ذكاء اصطناعي', writing: 'كتابة', manual: 'يدوي', import: 'استيراد' }[s] || s || '';
}

$('bankList').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const card = e.target.closest('.entry');
  const id = card?.dataset.id;
  const entry = store.state.bank.find((x) => x.id === id);
  if (!entry) return;
  const act = btn.dataset.act;
  if (act === 'speak') speak(entry.kind === 'story' && entry.lines ? entry.lines.map((l) => l.en).join('. ') : entry.en);
  if (act === 'star') { entry.starred = !entry.starred; store.save(); renderBank(); }
  if (act === 'write') {
    const en = entry.kind === 'story' && entry.lines?.length ? entry.lines[0].en : entry.en;
    const ar = entry.kind === 'story' && entry.lines?.length ? entry.lines[0].ar : entry.ar;
    showView('write');
    startDrill({ en, ar });
  }
  if (act === 'del') {
    if (!confirm('تمسح العنصر ده؟')) return;
    store.state.bank = store.state.bank.filter((x) => x.id !== id);
    store.save(); renderBank(); renderStats(); toast('اتمسح');
  }
  if (act === 'edit') openEditEntry(entry);
});

['bankSearch', 'bankKind', 'bankCat', 'bankStar'].forEach((id) => {
  $(id).addEventListener('input', renderBank);
  $(id).addEventListener('change', renderBank);
});

$('bankAdd').addEventListener('click', () => openEditEntry(null));
$('exportJson').addEventListener('click', () => { exportJSON(); toast('اتصدّر'); });
$('exportCsv').addEventListener('click', () => { exportCSV(); toast('اتصدّر'); });
$('exportJson2').addEventListener('click', () => { exportJSON(); toast('اتصدّر'); });
$('exportCsv2').addEventListener('click', () => { exportCSV(); toast('اتصدّر'); });
$('importBtn').addEventListener('click', () => $('importFile').click());
$('importBtn2').addEventListener('click', () => $('importFile').click());
$('importFile').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const added = importJSON(text);
    renderBank(); renderStats();
    toast('اتضاف ' + added + ' عنصر');
  } catch (err) {
    toast('الملف مش مفهوم: ' + err.message, 'bad');
  }
  e.target.value = '';
});

/* modal */
let modalOk = null;
function openModal({ title, fields, okText = 'حفظ' }, onOk) {
  $('modalTitle').textContent = title;
  $('modalBody').innerHTML = fields.map((f) => `
    <label>${esc(f.label)}
      ${f.type === 'select'
        ? `<select class="input" data-k="${f.key}">${f.options.map((o) => `<option value="${esc(o)}" ${o === f.value ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`
        : `<input class="input" data-k="${f.key}" dir="${f.dir || 'auto'}" value="${esc(f.value || '')}" placeholder="${esc(f.placeholder || '')}">`}
    </label>`).join('');
  modalOk = onOk;
  $('modal').hidden = false;
  $('modalOk').textContent = okText;
  const first = $('modalBody').querySelector('input,select');
  if (first) first.focus();
}
$('modalCancel').addEventListener('click', () => { $('modal').hidden = true; modalOk = null; });
$('modal').addEventListener('click', (e) => { if (e.target === $('modal')) { $('modal').hidden = true; modalOk = null; } });
$('modalOk').addEventListener('click', () => {
  const values = {};
  $('modalBody').querySelectorAll('[data-k]').forEach((el) => { values[el.dataset.k] = el.value.trim(); });
  $('modal').hidden = true;
  const cb = modalOk; modalOk = null;
  if (cb) cb(values);
});

function openEditEntry(entry) {
  const cats = bankCategories();
  openModal({
    title: entry ? 'تعديل العنصر' : 'إضافة عنصر',
    fields: [
      { key: 'en', label: 'الإنجليزي', value: entry?.en || '', dir: 'ltr' },
      { key: 'ar', label: 'العربي', value: entry?.ar || '', dir: 'rtl' },
      { key: 'example_en', label: 'مثال إنجليزي (اختياري)', value: entry?.example_en || '', dir: 'ltr' },
      { key: 'example_ar', label: 'المثال بالعربي', value: entry?.example_ar || '', dir: 'rtl' },
      { key: 'category', label: 'التصنيف', value: entry?.category || (cats[0] || 'عام') },
      { key: 'kind', label: 'النوع', type: 'select', options: ['word', 'sentence', 'story'], value: entry?.kind || 'word' },
    ],
  }, (v) => {
    if (!v.en && !v.ar) { toast('اكتب كلمة أو جملة', 'bad'); return; }
    if (entry) {
      Object.assign(entry, v);
      store.save();
    } else {
      addToBank({ ...v, source: 'manual' });
    }
    renderBank(); renderStats();
    toast('اتحفظ');
  });
}

/* ================= AI view ================= */
function renderAIBadge() {
  const el = $('aiBadge');
  if (!el) return;
  if (hasKey()) {
    const cfg = currentConfig();
    el.className = 'key-badge on';
    el.textContent = 'المفتاح متظبط: ' + (PROVIDERS[cfg.provider]?.label || cfg.provider) + ' — ' + cfg.model;
  } else {
    el.className = 'key-badge';
    el.textContent = 'مفيش مفتاح — جمل جاهزة';
  }
}

let lastAI = null;

function aiItemHTML(item, idx, extra = '') {
  return `
    <div class="ai-item" data-idx="${idx}">
      <div class="en" dir="ltr">${esc(item.en)}</div>
      <div class="ar">${esc(item.ar)}</div>
      <div class="tools">
        <button class="btn sm" data-ai="speak" data-idx="${idx}">🔊 اسمع</button>
        <button class="btn sm" data-ai="write" data-idx="${idx}">✍ اكتبها</button>
        <button class="btn sm" data-ai="save" data-idx="${idx}">💾 احفظ</button>
      </div>
    </div>`;
}

function renderAIResult(result, note) {
  lastAI = result;
  const out = $('aiOut');
  const head = result.title_en
    ? `<div class="story-head"><b>${esc(result.title_en)}</b><span class="pill">${esc(result.title_ar || '')}</span></div>`
    : '';
  out.innerHTML = head + result.items.map((it, i) => aiItemHTML(it, i)).join('');
  $('aiStatus').className = 'status ok';
  $('aiStatus').textContent = note;
  // auto save into the bank
  const cat = result.kind === 'story' ? 'قصة: ' + (result.title_ar || result.title_en || 'قصة') : 'جمل من الذكاء الاصطناعي';
  result.items.forEach((it) => addToBank({
    kind: 'sentence', en: it.en, ar: it.ar, category: cat,
    source: result.fromReady ? 'ai' : 'ai',
  }));
  if (result.kind === 'story') {
    addToBank({
      kind: 'story', en: result.title_en || 'Story', ar: result.title_ar || 'قصة',
      lines: result.items, category: cat, source: 'ai',
    });
  }
  renderStats();
}

$('aiOut').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-ai]');
  if (!btn || !lastAI) return;
  const item = lastAI.items[Number(btn.dataset.idx)];
  if (!item) return;
  if (btn.dataset.ai === 'speak') speak(item.en);
  if (btn.dataset.ai === 'write') { showView('write'); startDrill({ en: item.en, ar: item.ar }); }
  if (btn.dataset.ai === 'save') {
    addToBank({ kind: 'sentence', en: item.en, ar: item.ar, category: 'جمل من الذكاء الاصطناعي', source: 'ai' });
    renderStats(); toast('اتحفظت');
  }
});

$('aiGen').addEventListener('click', async () => {
  const btn = $('aiGen');
  const kind = $('aiKind').value;
  const level = $('aiLevel').value;
  const topic = $('aiTopic').value;
  if (!hasKey()) {
    $('aiStatus').className = 'status warn';
    $('aiStatus').textContent = 'مفيش مفتاح محفوظ — هستخدم المكتبة الجاهزة. حط مفتاح من الإعدادات لو عايز جمل على كيفك.';
    showReady(kind, level);
    return;
  }
  btn.disabled = true;
  $('aiStatus').className = 'status';
  $('aiStatus').textContent = 'بيولّد…';
  try {
    const result = await generate({ kind, level, topic });
    renderAIResult(result, `اتولدت ${result.items.length} ${kind === 'story' ? 'سطر' : 'جملة'} — ${result.model} في ${result.ms}ms — واتحفظت في المحصلة`);
    if (result.note) {
      $('aiStatus').className = 'status warn';
      $('aiStatus').textContent += ' — ' + result.note;
      renderAIBadge();
      fillSettings();
    }
  } catch (err) {
    $('aiStatus').className = 'status bad';
    $('aiStatus').textContent = err.message;
  } finally {
    btn.disabled = false;
  }
});

$('aiReady').addEventListener('click', () => showReady($('aiKind').value, $('aiLevel').value));

function showReady(kind) {
  if (kind === 'story') {
    const st = randomStory();
    renderAIResult({
      kind: 'story', title_en: st.title_en, title_ar: st.title_ar,
      items: st.lines, fromReady: true,
    }, 'قصة من المكتبة الجاهزة — اتحفظت في المحصلة');
  } else {
    const pool = [...READY_SENTENCES].sort(() => Math.random() - 0.5).slice(0, 5);
    renderAIResult({ kind: 'sentence', items: pool, fromReady: true }, 'خمس جمل من المكتبة الجاهزة — اتحفظت في المحصلة');
  }
}

/* ================= write view (drill) ================= */
let drill = null;

function computeStates(expected, raw) {
  const typed = raw.trim().length ? raw.trim().split(/\s+/) : [];
  const endsSpace = /\s$/.test(raw);
  const completeCount = typed.length ? (endsSpace ? typed.length : typed.length - 1) : 0;
  return expected.map((w, i) => {
    if (i < completeCount) return sameWord(typed[i], w) ? 'ok' : 'bad';
    if (!endsSpace && i === typed.length - 1 && i === completeCount) {
      const t = normEn(typed[i]);
      if (!t) return 'cur';
      if (t === normEn(w)) return 'ok';
      if (normEn(w).startsWith(t)) return 'typing';
      return 'bad';
    }
    if (i === typed.length) return 'cur';
    return 'todo';
  });
}

function startDrill({ en, ar }) {
  if (!en) { toast('مفيش جملة', 'bad'); return; }
  drill = { en: en.trim(), ar: (ar || '').trim(), tokens: tokenize(en), hintIdx: -1, checked: false };
  $('drillBox').hidden = false;
  $('drillEmpty').hidden = true;
  $('drillAr').textContent = drill.ar || '(مفيش ترجمة عربية)';
  $('drillResult').hidden = true;
  $('drillResult').innerHTML = '';
  $('drillInput').value = '';
  $('drillInput').disabled = false;
  renderDrill();
  $('drillInput').focus();
}

function renderDrill() {
  if (!drill) return;
  const raw = $('drillInput').value;
  const states = computeStates(drill.tokens, raw);
  const okCount = states.filter((s) => s === 'ok').length;
  $('strip').innerHTML = drill.tokens.map((w, i) => {
    let cls = states[i];
    if (i === drill.hintIdx) cls = 'reveal';
    return `<span class="w ${cls}">${esc(w)}</span>`;
  }).join('');
  const pos = Math.min(states.findIndex((s) => s === 'cur' || s === 'typing' || s === 'todo') + 1 || drill.tokens.length, drill.tokens.length);
  const at = states.findIndex((s) => s === 'cur' || s === 'typing');
  $('drillPos').textContent = `${at >= 0 ? at + 1 : drill.tokens.length} / ${drill.tokens.length}`;
  $('drillBar').style.width = Math.round((okCount / drill.tokens.length) * 100) + '%';
}

$('drillInput').addEventListener('input', () => {
  if (!drill) return;
  drill.hintIdx = -1;
  renderDrill();
});
$('drillInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); checkDrill(); }
});
$('drillSpeakSrc').addEventListener('click', () => drill && speak(drill.en));
$('drillHint').addEventListener('click', () => {
  if (!drill) return;
  const states = computeStates(drill.tokens, $('drillInput').value);
  const idx = states.findIndex((s) => s !== 'ok');
  if (idx < 0) { toast('خلّصتها كلها 👏'); return; }
  drill.hintIdx = idx;
  renderDrill();
  setTimeout(() => { if (drill) { drill.hintIdx = -1; renderDrill(); } }, 2200);
});
$('drillRestart').addEventListener('click', () => {
  if (!drill) return;
  $('drillInput').value = '';
  $('drillInput').disabled = false;
  $('drillResult').hidden = true;
  renderDrill();
  $('drillInput').focus();
});
$('drillNext').addEventListener('click', () => {
  const pool = store.state.bank.filter((e) => e.kind === 'sentence' && e.en);
  if (!pool.length) { showReady('sentence'); }
  const pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : randomSentence();
  startDrill({ en: pick.en, ar: pick.ar });
});

function checkDrill() {
  if (!drill) return;
  const typedRaw = $('drillInput').value.trim();
  if (!typedRaw) { toast('اكتب الترجمة الأول', 'bad'); return; }
  const typed = tokenize(typedRaw);
  const ops = compareWords(drill.tokens, typed);
  const ok = ops.filter((o) => o.type === 'ok').length;
  const score = Math.max(0, Math.round((ok / drill.tokens.length) * 100));
  const wrong = ops.filter((o) => o.type === 'sub' || o.type === 'del');
  const extra = ops.filter((o) => o.type === 'ins');
  const countNote = typed.length < drill.tokens.length
    ? `انت كتبت ${typed.length} كلمة والمطلوب ${drill.tokens.length} — ناقص ${drill.tokens.length - typed.length}`
    : typed.length > drill.tokens.length
      ? `انت كتبت ${typed.length} كلمة والمطلوب ${drill.tokens.length} — زيادة ${typed.length - drill.tokens.length}`
      : `${drill.tokens.length} كلمة زي المطلوب`;

  const chip = (o) => {
    if (o.type === 'ok') return `<span class="ok">${esc(o.exp)}</span>`;
    if (o.type === 'sub') return `<span class="bad">${esc(o.got)}</span><span class="miss">${esc(o.exp)}</span>`;
    if (o.type === 'del') return `<span class="miss">${esc(o.exp)}</span>`;
    return `<span class="bad">+${esc(o.got)}</span>`;
  };

  const verdict = score === 100 ? 'تمام كده! 👏' : score >= 70 ? 'قريب جدًا' : 'محتاجة مراجعة';
  $('drillResult').innerHTML = `
    <div class="score"><b>${score}%</b><span>${verdict} — ${ok} من ${drill.tokens.length} كلمة صح · ${countNote}</span></div>
    <div class="correct-line" dir="ltr">${esc(drill.en)}</div>
    <div class="diff">${ops.map(chip).join('')}</div>
    ${wrong.length ? `<div class="status bad">الكلمات اللي محتاجة تركيز: ${wrong.map((o) => esc(o.exp) + (o.got ? ' (كتبت: ' + esc(o.got) + ')' : ' (ناقصة)')).join(' · ')}</div>` : ''}
    ${extra.length ? `<div class="status warn">كلمات زيادة مش في الجملة: ${extra.map((o) => esc(o.got)).join(' · ')}</div>` : ''}
    <div class="row wrap gap">
      <button class="btn sm" id="drillSaveWords">أضف الكلمات الغلط للمحصلة</button>
      <button class="btn sm" id="drillAgain">جرّب تاني</button>
    </div>`;
  $('drillResult').hidden = false;
  $('drillInput').disabled = true;

  // everything he writes lands in the bank
  addToBank({
    kind: 'sentence', en: drill.en, ar: drill.ar, category: 'كتابة',
    source: 'writing', notes: `آخر محاولة: ${score}%`,
  });
  renderStats();

  const saveBtn = $('drillSaveWords');
  if (saveBtn) {
    saveBtn.addEventListener('click', async () => {
      let n = 0;
      for (const o of wrong) {
        const m = await wordMeaning(o.exp);
        addToBank({ kind: 'word', en: o.exp, ar: m.ar, example_en: drill.en, example_ar: drill.ar, category: 'كلمات بغلط فيها', source: 'writing' });
        n++;
      }
      renderStats();
      toast('اتضاف ' + n + ' كلمة');
    });
  }
  $('drillAgain')?.addEventListener('click', () => {
    $('drillInput').value = '';
    $('drillInput').disabled = false;
    $('drillResult').hidden = true;
    renderDrill();
    $('drillInput').focus();
  });
}

$('drillCheck').addEventListener('click', checkDrill);
$('drillFromReady').addEventListener('click', () => {
  const s = randomSentence();
  startDrill({ en: s.en, ar: s.ar });
});
$('drillFromBank').addEventListener('click', () => {
  const pool = store.state.bank.filter((e) => e.en && e.ar && e.kind !== 'story');
  if (!pool.length) { toast('المحصلة فاضية — استخدم جملة جاهزة', 'bad'); return; }
  const pick = pool[Math.floor(Math.random() * pool.length)];
  startDrill({ en: pick.en, ar: pick.ar });
});
$('drillFromAi').addEventListener('click', () => {
  if (!lastAI || !lastAI.items?.length) {
    const s = randomSentence();
    startDrill({ en: s.en, ar: s.ar });
    toast('مفيش جمل من الذكاء الاصطناعي — دي جملة جاهزة');
    return;
  }
  const it = lastAI.items[Math.floor(Math.random() * lastAI.items.length)];
  startDrill({ en: it.en, ar: it.ar });
});
$('drillCustomBtn').addEventListener('click', () => {
  const raw = $('drillCustom').value.trim();
  if (!raw) { toast('اكتب جملة إنجليزية', 'bad'); return; }
  const parts = raw.split('|').map((x) => x.trim());
  const en = parts[0];
  const ar = parts[1] || '';
  startDrill({ en, ar });
  $('drillCustom').value = '';
});

/* ================= settings ================= */
function fillSettings() {
  const s = settings();
  $('aiProvider').value = s.provider || 'gemini';
  onProviderChange(false);
  $('aiKey').value = (s.keys && s.keys[s.provider]) || '';
  $('aiModel').value = (s.models && s.models[s.provider]) || '';
  fillModelSelect((s.modelLists && s.modelLists[s.provider]) || [], $('aiModel').value);
  $('aiBase').value = s.baseUrl || '';
  $('rateRange').value = s.rate || 0.9;
  $('rateVal').textContent = (s.rate || 0.9).toFixed(2);
  $('fontRange').value = Math.round((s.fontScale || 1) * 100);
  $('fontVal').textContent = Math.round((s.fontScale || 1) * 100) + '%';
  const data = new Blob([localStorage.getItem('englishlab.v1') || '']).size;
  $('dataStatus').textContent = `${bankStats().total} عنصر محفوظ — حجم البيانات ${(data / 1024).toFixed(1)} كيلوبايت`;
  fillVoices();
}

function fillModelSelect(models, current) {
  const sel = $('aiModelSel');
  const list = Array.isArray(models) ? models : [];
  sel.innerHTML = list.length
    ? '<option value="">— ' + list.length + ' موديل متاح لحسابك —</option>' + list.map((m) => `<option value="${esc(m)}" ${m === current ? 'selected' : ''}>${esc(m)}${m === current ? '  ✓ مقترح' : ''}</option>`).join('')
    : '<option value="">— اضغط «جيب الموديلات المتاحة» الأول —</option>';
  $('modelList').innerHTML = list.map((m) => `<option value="${esc(m)}">`).join('');
}

function onProviderChange(fillKey = true) {
  const p = $('aiProvider').value;
  const info = PROVIDERS[p];
  const s = settings();
  $('modelList').innerHTML = '';
  fillModelSelect((s.modelLists && s.modelLists[p]) || [], (s.models && s.models[p]) || '');
  $('baseWrap').hidden = p !== 'custom';
  const link = $('keyLink');
  if (info?.keyUrl) { link.href = info.keyUrl; link.hidden = false; } else { link.hidden = true; }
  if (!fillKey) return;
  $('aiModel').value = (s.models && s.models[p]) || (info?.models?.[0] || '');
  $('aiKey').value = (s.keys && s.keys[p]) || '';
}

$('aiProvider').addEventListener('change', () => onProviderChange(true));

function saveAiForm() {
  const p = $('aiProvider').value;
  const s = settings();
  s.provider = p;
  s.keys = s.keys || {};
  s.keys[p] = $('aiKey').value.trim();
  s.models = s.models || {};
  const typed = $('aiModel').value.trim();
  if (typed) s.models[p] = typed;
  s.baseUrl = $('aiBase').value.trim();
  store.save();
  return { provider: p, model: s.models[p] || '' };
}

$('aiModelSel').addEventListener('change', (e) => {
  if (!e.target.value) return;
  $('aiModel').value = e.target.value;
  saveAiForm();
  $('aiTestStatus').className = 'status ok';
  $('aiTestStatus').textContent = 'الموديل بقى: ' + e.target.value;
});

$('aiModels').addEventListener('click', async () => {
  const btn = $('aiModels');
  saveAiForm();
  btn.disabled = true;
  $('aiTestStatus').className = 'status';
  $('aiTestStatus').textContent = 'بجيب موديلات حسابك…';
  try {
    const { models, model } = await refreshModels();
    $('aiModel').value = model;
    fillModelSelect(models, model);
    $('aiTestStatus').className = 'status ok';
    $('aiTestStatus').textContent = `لقيت ${models.length} موديل شغال بمفتاحك، واخترت ${model} — تقدر تغيّره من الدروب داون أو تكتبه بنفسك`;
    renderAIBadge();
  } catch (err) {
    $('aiTestStatus').className = 'status bad';
    $('aiTestStatus').textContent = 'مش قادر أجيب الموديلات: ' + err.message;
  } finally {
    btn.disabled = false;
  }
});

$('aiSave').addEventListener('click', async () => {
  const { model } = saveAiForm();
  renderAIBadge();
  if (!model && $('aiKey').value.trim()) {
    $('aiTestStatus').className = 'status';
    $('aiTestStatus').textContent = 'المفتاح اتحفظ — بجيب الموديلات المتاحة لحسابك…';
    try {
      const { models, model: picked } = await refreshModels();
      $('aiModel').value = picked;
      fillModelSelect(models, picked);
      $('aiTestStatus').className = 'status ok';
      $('aiTestStatus').textContent = `اتحفظ، واخترت ${picked} من ${models.length} موديل متاح. جرّب «اختبر المفتاح».`;
      renderAIBadge();
      return;
    } catch (err) {
      $('aiTestStatus').className = 'status bad';
      $('aiTestStatus').textContent = 'المفتاح اتحفظ بس مش قادر أجيب الموديلات: ' + err.message;
      return;
    }
  }
  $('aiTestStatus').className = 'status ok';
  $('aiTestStatus').textContent = 'اتحفظ. جرّب «اختبر المفتاح» عشان تتأكد إنه شغال.';
});

$('aiTest').addEventListener('click', async () => {
  const btn = $('aiTest');
  btn.disabled = true;
  $('aiTestStatus').className = 'status';
  $('aiTestStatus').textContent = 'بيختبر…';
  try {
    // make sure what is typed in the form is what gets tested
    saveAiForm();
    const out = await testKey();
    $('aiModel').value = out.model || $('aiModel').value;
    $('aiTestStatus').className = out.note ? 'status warn' : 'status ok';
    $('aiTestStatus').textContent = `شغال ✅ — ${PROVIDERS[out.provider]?.label || out.provider} · ${out.model} · ${out.ms}ms · رد: "${out.text.slice(0, 40)}"` + (out.note ? ' — ' + out.note : '');
    fillSettings();
    renderAIBadge();
  } catch (err) {
    $('aiTestStatus').className = 'status bad';
    $('aiTestStatus').textContent = 'فشل: ' + err.message;
  } finally {
    btn.disabled = false;
  }
});

function fillVoices() {
  const sel = $('voiceSel');
  const voices = englishVoices();
  sel.innerHTML = '<option value="">افتراضي</option>' + voices.map((v) => `<option value="${esc(v.voiceURI)}">${esc(v.name)} (${esc(v.lang)})</option>`).join('');
  sel.value = settings().voiceURI || '';
}

$('voiceSel').addEventListener('change', (e) => { settings().voiceURI = e.target.value; store.save(); });
$('rateRange').addEventListener('input', (e) => {
  settings().rate = Number(e.target.value);
  $('rateVal').textContent = Number(e.target.value).toFixed(2);
  store.save();
});
$('voiceTest').addEventListener('click', () => speak('Hello Mahmoud, this is your English practice voice.'));
$('fontRange').addEventListener('input', (e) => {
  settings().fontScale = Number(e.target.value) / 100;
  $('fontVal').textContent = e.target.value + '%';
  store.save();
  applyTheme();
});
$('resetBtn').addEventListener('click', () => {
  if (!confirm('هتمسح المحصلة والإعدادات كلها من المتصفح. متأكد؟')) return;
  localStorage.removeItem('englishlab.v1');
  location.reload();
});

/* ================= init ================= */
setDir('ar');
renderOut();
$('autoSave').checked = settings().autoSave !== false;
renderStats();
renderAIBadge();
if (window.speechSynthesis) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = () => { loadVoices(); if ($('view-settings').classList.contains('on')) fillVoices(); };
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('modal').hidden) { $('modal').hidden = true; modalOk = null; }
});
