// gen.js — one-tap generation on the المحصلة page.
// Pick words, sentences, phrases or a story, press one button, and keep what
// you like in the bank from the same screen. The words come from the AI on his
// own key; without a key the screen says so and points at the ready library.
import { store, addToBank, esc, speak, toast } from './core.js';
import { generate, hasKey, currentConfig, providerLabel, aiErrorReport } from './ai.js';
import { READY_SENTENCES, randomStory } from './data.js';
import { setGroup } from './nav.js';
import * as game from './game.js';

const $ = (id) => document.getElementById(id);

const KIND_NAME = { word: 'كلمات', sentence: 'جمل', phrase: 'عبارات', story: 'قصة' };
const UNIT = { word: 'كلمة', sentence: 'جملة', phrase: 'عبارة', story: 'سطر' };
const LEVELS = ['مبتدئ خالص', 'مبتدئ', 'مبتدئ متقدم'];

let kind = 'word';
let result = null; // { kind, title_en, title_ar, items: [{en, ar, example_en, example_ar, saved}], model, ms, fromReady }
let wired = false;

/* ---------- the card ---------- */
export function renderGen() {
  if (!$('genCard')) return;
  wire();
  paintBadge();
  paintKinds();
  paintCount();
}

function wire() {
  if (wired) return;
  wired = true;
  $('genKinds').addEventListener('click', (e) => {
    const b = e.target.closest('[data-gen-kind]');
    if (!b) return;
    kind = b.dataset.genKind;
    paintKinds();
    paintCount();
  });
  $('genRun').addEventListener('click', run);
  $('genOut').addEventListener('click', (e) => {
    const b = e.target.closest('[data-g]');
    if (!b || !result) return;
    const it = result.items[Number(b.dataset.idx)];
    if (!it) return;
    if (b.dataset.g === 'speak') speak(it.en);
    if (b.dataset.g === 'save') saveOne(Number(b.dataset.idx));
  });
  $('genSaveAll').addEventListener('click', () => savePicked());
  $('genToggleAll').addEventListener('click', togglePicks);
  $('genStatus').addEventListener('click', (e) => {
    const b = e.target.closest('[data-gen-go]');
    if (!b) return;
    const go = b.dataset.genGo;
    if (go === 'settings') window.__showView && window.__showView('settings');
    if (go === 'ready') showReady();
    if (go === 'starter') {
      window.__showView && window.__showView('bank');
      setGroup('bank', 'import');
      const card = $('starterCard');
      if (card) card.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  });
}

function paintBadge() {
  const el = $('genBadge');
  if (!el) return;
  const cfg = currentConfig();
  if (hasKey()) {
    el.textContent = 'AI · ' + providerLabel(cfg.provider) + (cfg.model ? ' · ' + cfg.model : '');
  } else {
    el.textContent = 'مفيش مفتاح — التوليد محتاج مفتاح';
  }
}

function paintKinds() {
  document.querySelectorAll('#genKinds [data-gen-kind]').forEach((b) => {
    const on = b.dataset.genKind === kind;
    b.classList.toggle('on', on);
    b.classList.toggle('primary', on);
  });
}

function paintCount() {
  const sel = $('genCount');
  if (!sel) return;
  // a story is always 5 or 6 lines, so the number has nothing to do there
  sel.disabled = kind === 'story';
  const wrap = $('genCountWrap');
  if (wrap) wrap.classList.toggle('dim', kind === 'story');
}

/* ---------- generating ---------- */
async function run() {
  const btn = $('genRun');
  const status = $('genStatus');
  const level = $('genLevel').value || LEVELS[0];
  const topic = $('genTopic').value.trim();
  const count = kind === 'story' ? 5 : Number($('genCount').value) || 5;

  if (!hasKey()) {
    noKey();
    return;
  }

  btn.disabled = true;
  result = null;
  $('genOut').innerHTML = '';
  $('genActions').hidden = true;
  status.className = 'status';
  status.textContent = `بيولّد ${KIND_NAME[kind]}… استنى ثانيتين`;

  try {
    const out = await generate({ kind, level, topic, count });
    result = { ...out, items: out.items.map((it) => ({ ...it, saved: false })) };
    paintResult();
    const g = store.state.game;
    g.counters.ai = (g.counters.ai || 0) + 1;
    store.save();
    status.className = 'status ok';
    status.textContent = `ولّد ${result.items.length} ${UNIT[kind]}`
      + (result.title_ar ? ` — «${result.title_ar}»` : '')
      + ` · ${result.model} في ${result.ms}ms · علّم على اللي عاجبك واحفظه`;
    if (out.note) {
      status.className = 'status warn';
      status.textContent += ' — ' + out.note;
      paintBadge();
    }
  } catch (err) {
    showError(err);
  } finally {
    btn.disabled = false;
  }
}

function noKey() {
  const status = $('genStatus');
  status.className = 'status warn';
  const readyBtn = (kind === 'sentence' || kind === 'story')
    ? '<button class="btn sm" data-gen-go="ready">من المكتبة الجاهزة</button>'
    : '<button class="btn sm" data-gen-go="starter">محتوى جاهز من المكتبة</button>';
  status.innerHTML = '<div class="errLead">التوليد بالذكاء الاصطناعي محتاج مفتاح.</div>'
    + '<div class="muted">مفيش مفتاح محفوظ دلوقتي. حط مفتاح Gemini من الإعدادات، واضغط «اختبر المفتاح» عشان تتأكد إنه شغال، وبعدها الزرار ده بيولّد بمفتاحك.</div>'
    + '<div class="row wrap gap mt"><button class="btn sm" data-gen-go="settings">افتح الإعدادات</button>'
    + readyBtn + '</div>';
}

function showError(err) {
  const r = aiErrorReport(err);
  const status = $('genStatus');
  status.className = 'status bad';
  status.innerHTML = '<div class="errLead">مش قادر أولّد ' + esc(KIND_NAME[kind]) + ' — ده رد المزوّد:</div>'
    + `<div class="errBox"><div class="errHead">${esc(r.title)}</div>`
    + (r.message ? `<div class="errMsg" dir="ltr">${esc(r.message)}</div>` : '')
    + (r.hint ? `<div class="errHint">💡 ${esc(r.hint)}</div>` : '')
    + '</div>'
    + '<div class="row wrap gap mt"><button class="btn sm" data-gen-go="settings">افتح الإعدادات</button>'
    + ((kind === 'sentence' || kind === 'story') ? '<button class="btn sm" data-gen-go="ready">من المكتبة الجاهزة</button>' : '')
    + '</div>';
}

/* The library the app already has — used only when the AI is not available. */
function showReady() {
  if (kind === 'story') {
    const st = randomStory();
    result = {
      kind: 'story', title_en: st.title_en, title_ar: st.title_ar, fromReady: true,
      items: st.lines.map((l) => ({ en: l.en, ar: l.ar, example_en: '', example_ar: '', saved: false })),
    };
  } else {
    const pool = [...READY_SENTENCES].sort(() => Math.random() - 0.5).slice(0, 5);
    result = {
      kind: 'sentence', title_en: '', title_ar: '', fromReady: true,
      items: pool.map((p) => ({ en: p.en, ar: p.ar, example_en: '', example_ar: '', saved: false })),
    };
  }
  kind = result.kind;
  paintKinds();
  paintCount();
  paintResult();
  const status = $('genStatus');
  status.className = 'status warn';
  status.textContent = 'دي من المكتبة الجاهزة اللي في الأداة — مش من الذكاء الاصطناعي. علّم على اللي عاجبك واحفظه.';
}

/* ---------- the result ---------- */
function paintResult() {
  const out = $('genOut');
  if (!out || !result) return;
  const head = result.title_en
    ? `<div class="story-head"><b>${esc(result.title_en)}</b><span class="pill">${esc(result.title_ar || '')}</span></div>`
    : '';
  out.innerHTML = head + result.items.map((it, i) => itemHTML(it, i)).join('');
  $('genActions').hidden = false;
  paintPicked();
}

function itemHTML(it, i) {
  const ex = it.example_en
    ? `<div class="gen-ex"><b dir="ltr">${esc(it.example_en)}</b>${it.example_ar ? `<br><span>${esc(it.example_ar)}</span>` : ''}</div>`
    : '';
  return `
    <div class="gen-item${it.saved ? ' saved' : ''}" data-idx="${i}">
      <label class="gen-pick"><input type="checkbox" data-pick="${i}" ${it.saved ? 'disabled' : 'checked'}></label>
      <div class="gen-body">
        <div class="en" dir="ltr">${esc(it.en)}</div>
        <div class="ar">${esc(it.ar)}</div>
        ${ex}
      </div>
      <div class="gen-tools">
        <button class="btn sm" data-g="speak" data-idx="${i}" title="اسمع">🔊</button>
        <button class="btn sm" data-g="save" data-idx="${i}" ${it.saved ? 'disabled' : ''}>${it.saved ? '✓ اتحفظ' : '💾 احفظ'}</button>
      </div>
    </div>`;
}

function paintPicked() {
  const el = $('genPicked');
  if (!el || !result) return;
  const n = result.items.filter((it) => !it.saved).length;
  el.textContent = n ? `${n} ${UNIT[result.kind]} لسه مش متحفظ` : 'كله اتحفظ';
  const btn = $('genToggleAll');
  if (btn) {
    const allOn = [...$('genOut').querySelectorAll('[data-pick]')].filter((c) => !c.disabled).every((c) => c.checked);
    btn.textContent = allOn ? 'مسح التحديد' : 'تحديد الكل';
  }
  const save = $('genSaveAll');
  if (save) save.disabled = !n;
}

function togglePicks() {
  const boxes = [...$('genOut').querySelectorAll('[data-pick]')].filter((c) => !c.disabled);
  const allOn = boxes.every((c) => c.checked);
  boxes.forEach((c) => { c.checked = !allOn; });
  paintPicked();
}

/* ---------- keeping it ---------- */
function saveOne(i) {
  const it = result && result.items[i];
  if (!it || it.saved) return;
  const added = keep([it]);
  repaintItem(i);
  finishSave(added);
}

function savePicked() {
  if (!result) return;
  const picked = [...$('genOut').querySelectorAll('[data-pick]')]
    .filter((c) => c.checked && !c.disabled)
    .map((c) => Number(c.dataset.pick));
  if (!picked.length) {
    toast('مفيش حاجة معلّمة', 'bad');
    return;
  }
  const rows = picked.map((i) => result.items[i]).filter((it) => it && !it.saved);
  const added = keep(rows);
  rows.forEach((it) => { repaintItem(result.items.indexOf(it)); });
  finishSave(added);
}

/** Save the rows into the bank. A story keeps its lines together. */
function keep(rows) {
  if (!rows.length) return 0;
  const cat = categoryFor(result);
  const saveKind = result.kind === 'story' ? 'sentence' : result.kind;
  const source = result.fromReady ? 'library' : 'ai-gen';
  let added = 0;
  for (const it of rows) {
    const before = store.state.bank.length;
    addToBank({
      kind: saveKind,
      en: it.en,
      ar: it.ar,
      example_en: it.example_en || '',
      example_ar: it.example_ar || '',
      category: cat,
      source,
    });
    if (store.state.bank.length > before) added += 1;
    it.saved = true;
  }
  if (result.kind === 'story' && (result.title_en || result.title_ar)) {
    addToBank({
      kind: 'story',
      en: result.title_en || 'Story',
      ar: result.title_ar || 'قصة',
      lines: result.items.map((it) => ({ en: it.en, ar: it.ar })),
      category: cat,
      source,
    });
  }
  store.save();
  return added;
}

function categoryFor(res) {
  if (res.fromReady) return 'من المكتبة الجاهزة';
  if (res.kind === 'story') return 'قصة: ' + (res.title_ar || res.title_en || 'قصة');
  return { word: 'كلمات مولّدة', phrase: 'عبارات مولّدة', sentence: 'جمل مولّدة' }[res.kind] || 'مولّد';
}

function repaintItem(i) {
  const row = $('genOut').querySelector(`.gen-item[data-idx="${i}"]`);
  if (!row || !result) return;
  const box = document.createElement('div');
  box.innerHTML = itemHTML(result.items[i], i);
  row.replaceWith(box.firstElementChild);
  paintPicked();
}

function finishSave(added) {
  const rows = result ? result.items.filter((it) => it.saved).length : 0;
  if (added) {
    game.award(Math.min(40, added * 4), 'ai');
    game.progressMission('ai');
    game.checkBadges();
    if (game.renderHud) game.renderHud();
    toast(`اتحفظ ${added} في المحصلة`, 'ok');
  } else {
    toast('كانت موجودة في المحصلة', 'bad');
  }
  if (window.__refreshBank) window.__refreshBank();
  paintBadge();
  const status = $('genStatus');
  status.className = added ? 'status ok' : 'status warn';
  status.textContent = added
    ? `اتحفظ ${added} في المحصلة${rows > added ? ` · ${rows - added} كان موجود قبل كده` : ''} — موجودين تحت في القايمة.`
    : 'الحاجات دي موجودة في المحصلة بالفعل — مفيش جديد اتضاف.';
}
