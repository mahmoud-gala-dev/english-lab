// app.js — views and wiring
import {
  store, addToBank, findDuplicate, recordMistake, bankStats, normAr, normEn, tokenize, compareWords, esc, speak, toast,
  loadVoices, englishVoices, applyTheme, setTheme, cycleTheme, exportJSON, exportCSV, importJSON, detectLang, sameWord,
  kindLabel, nowISO, recordResult,
} from './core.js';
import { translateFree, wordMeaning, wordSpans } from './translate.js';
import { PROVIDERS, currentConfig, hasKey, testKey, generate, translateAI, refreshModels, aiErrorReport } from './ai.js';
import { runBulk } from './bulk.js';
import { buildQuestions, gradeAnswer, weakSpots, summarize, availability, TYPE_LABEL, KIND_LABEL as QKIND_LABEL } from './quiz.js';
import { findGroups, resultsFor, whyKeep } from './dupes.js';
import { renderReview, initReview } from './review.js';
import { renderNotebook, initNotebook } from './notebook.js';
import { renderPlan } from './plan.js';
import { renderPacks, initPacks } from './packs.js';
import { renderSpeech, initSpeech } from './speech.js';
import { initSync, syncNow, saveSyncConfig, syncConfig, syncStatusLine, isUnlocked, isEncrypted, unlockOrSetup, lockNow, exportEncrypted, restoreEncrypted, encStatusLine } from './sync.js';
import { renderWordGameCard } from './wordgame.js';
import { initWordGame } from './wordgame3.js';
import { initTranslateExtras } from './translatestats.js';
import { initTenMin } from './tenmin.js';
import { initReading } from './reading.js';
import { initPractice } from './practice.js';
import { initBackup } from './backup.js';
import { initWorkWriter } from './workwriter.js';
import { initShadow } from './shadow.js';
import { initAudio, loadLibrary, libraryStatus } from './audio.js';
import { initPlacement } from './placement.js';
import { initListenReal } from './listenreal.js';
import { initListenLib } from './listenlib.js';
import { initAzureSettings } from './azure.js';
import { renderBankFixCard, brokenReason } from './bankfix.js';
import { initWriteKeys, setWordCursor } from './writekeys.js';
import { renderTyping } from './typing.js';
import { maybeWelcome, wireWelcomeButton } from './welcome.js';
import { buildMobileNav } from './mnav.js';
import { initAiKey } from './aikey.js';
import { initGhKey } from './ghkey.js';
import { initPack } from './pack.js';
import { initInstall, initPwaUI } from './appinstall.js';
import { renderReport } from './report.js';
import { initTrain } from './train.js';
import { initListen } from './listen.js';
import { renderChallenge } from './challenge.js';
import { renderExport } from './exportlab.js';
import { initLevelTest } from './leveltest.js';
import { initGames } from './games.js';
import { initGames2 } from './games2.js';
import { initLearn } from './learn.js';
import { initWork } from './work.js';
import { initProgress } from './progress.js';
import { renderMeeting, renderCloze, renderListenSpeeds } from './extras.js';
import { renderStarter } from './starter.js';
import { renderGen } from './gen.js';
import { initGrammar, renderGrammar } from './grammar.js';
import { initMore, trackMinutes } from './more.js';
import { initKeyboard, toggle as toggleKeyboard, highlight as highlightKey, guide as guideKeyboard, show as showKeyboard } from './keyboard.js';
import { initNav, renderSubTabs, startTour, maybeTour, setGroup } from './nav.js';
import { renderLauncher, SECTIONS, GLYPH } from './launcher.js';
import { initCsv } from './csvimport.js';
import { initKnow } from './know.js';
import { stateOf } from './srs.js';
import { renderPhrases } from './phrases.js';
import { renderCoverage } from './coverage.js';
import { initChatbot } from './chatbot.js';
import { heroScene, emptyDoodle, setMascotMood, moodFor, mapPathSvg, bgArtSvg, enablePointerParallax } from './art.js';
import { createLetterDrill, syncFromText, hintAt as letterHint, letterScore, progressOf as letterProgress, nextExpected } from './letters.js';
import { READY_SENTENCES, READY_STORIES, randomSentence, randomStory } from './data.js';
import * as game from './game.js';
import { parseJSONText, previewItems, applyItems, summaryText } from './importer.js';

const $ = (id) => document.getElementById(id);
const settings = () => store.state.settings;

/* ================= boot ================= */
store.load();
applyTheme();
if ($('bgArt')) $('bgArt').innerHTML = bgArtSvg();
enablePointerParallax();
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ================= tabs ================= */
$('tabs').addEventListener('click', (e) => {
  const btn = e.target.closest('.tab');
  if (!btn) return;
  showView(btn.dataset.view);
});
const SEC_TITLES = {
  launcher: 'الأقسام',
  play: 'لوحتي', translate: 'ترجمة', bank: 'المحصلة', review: 'مراجعة',
  notebook: 'أخطائي', train: 'تدريب', games: 'ألعاب', chat: 'محادثة',
  ai: 'ذكاء اصطناعي', write: 'اكتب', practice: 'الجلسة', settings: 'الإعدادات', guide: 'شرح', read: 'قراءة',
};
let currentView = 'launcher';
const viewStack = [];

function paintSecbar(name) {
  const bar = $('secbar');
  const title = $('secTitle');
  if (!bar) return;
  bar.hidden = name === 'launcher';
  if (title) title.textContent = SEC_TITLES[name] || name;
}

/* the screen you are leaving, copied over the viewport for 200ms so it can
   actually leave instead of vanishing under the new one */
function ghostOut(el) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (!r.height) return;
  const ghost = document.createElement('div');
  ghost.className = 'view-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.setAttribute('inert', '');
  const copy = el.cloneNode(true);
  copy.style.cssText = `left:${r.left}px; top:${r.top}px; width:${r.width}px; margin:0; animation:none`;
  ghost.appendChild(copy);
  document.body.appendChild(ghost);
  setTimeout(() => ghost.remove(), 230);
}

function showView(name, opts = {}) {
  if (!name) return;
  if (opts.stack !== false && name !== currentView) {
    viewStack.push(currentView);
    if (viewStack.length > 30) viewStack.shift();
  }
  const leaving = document.querySelector('.view.on');
  currentView = name;
  if (location.hash.slice(1) !== name) {
    history.pushState({ view: name }, '', '#' + name);
  }
  /* the old screen leaves with the same motion the new one enters with */
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (leaving && !reduce && leaving.id !== 'view-' + name) ghostOut(leaving);
  paintSecbar(name);
  renderSubTabs(name);
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.view === name));
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('on', v.id === 'view-' + name));
  document.documentElement.dataset.view = name;
  /* one source of truth for the sidebar highlight: every route change announces
     itself, so the rail can never keep an old item lit */
  document.dispatchEvent(new CustomEvent('el:view', { detail: name }));
  document.querySelectorAll('[data-dock]').forEach((b) => b.classList.toggle('on', b.dataset.dock === name));
  const opened = document.getElementById('view-' + name);
  if (opened) { opened.style.animation = 'none'; void opened.offsetWidth; opened.style.animation = ''; }
  /* the module name in the window bar cross-fades to the new screen */
  const titleEl = $('secTitle');
  if (titleEl) { titleEl.classList.remove('swap'); void titleEl.offsetWidth; titleEl.classList.add('swap'); }
  if (name === 'bank') { renderBank(); renderPacks(); renderSpeech(); renderExport(); initCsv(); renderStarter(); renderBankFixCard(); renderGen(); initKnow(); renderPhrases(); renderCoverage(); }
  if (name === 'review') { renderReview(); renderCloze(); initTenMin(); }
  if (name === 'notebook') renderNotebook();
  if (name === 'train') { initTrain(); initListen(); initLevelTest(); initLearn(); initWork(); renderListenSpeeds(); initGrammar(); initMore(); initWorkWriter(); initShadow(); initPlacement(); initListenReal(); initListenLib(); }
  if (name === 'games') { initGames(); initGames2(); initMore(); initWordGame(); }
  if (name === 'chat') initChatbot();
  if (name === 'ai') { renderAIBadge(); renderMeeting(); }
  if (name === 'settings') { fillSettings(); initBackup(); initAzureSettings(); }
  if (name === 'write') { renderWriteStats(); renderWriteStatsCard(); renderWriteBar(); renderTyping(); initWriteKeys(); }
  if (name === 'translate') initTranslateExtras();
  if (name === 'read') initReading();
  if (name === 'practice') initPractice();
  if (name === 'play') { renderHome(); initMore(); }
  if (name === 'launcher') renderLauncher();
  window.scrollTo({ top: 0, behavior: 'auto' });
  /* on a wide screen the work area is its own window and it scrolls, not the page */
  const scroller = document.querySelector('main');
  if (scroller && scroller.scrollHeight > scroller.clientHeight + 4) scroller.scrollTop = 0;
  maybeTour(name);
}

const secBack = $('secBack');
if (secBack) {
  secBack.addEventListener('click', () => {
    const prev = viewStack.pop() || 'launcher';
    showView(prev, { stack: false });
  });
}
const secTour = $('secTour');
if (secTour) secTour.addEventListener('click', () => startTour(currentView));
const secHome = $('secHome');
if (secHome) secHome.addEventListener('click', () => showView('launcher', { stack: false }));

window.addEventListener('popstate', (e) => {
  const name = (e.state && e.state.view) || location.hash.slice(1) || 'launcher';
  showView(name, { stack: false });
});

/* ================= theme + font ================= */
function toggleTheme() {
  const pref = cycleTheme();
  toast(pref === 'system' ? 'الوضع: حسب النظام' : pref === 'light' ? 'الوضع النهاري' : 'الوضع الليلي');
}
$('themeBtn')?.addEventListener('click', toggleTheme);
/* the search pill in the top bar opens the same command palette as ⌘K */
const topSearch = $('topSearch');
if (topSearch) {
  const openCmd = () => { const b = $('cmdBtn'); if (b) b.click(); };
  topSearch.addEventListener('click', openCmd);
  topSearch.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCmd(); } });
  const ti = $('topSearchInput');
  if (ti) {
    ti.addEventListener('focus', openCmd);
    ti.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); openCmd(); } });
  }
}
$('hudAvatar')?.addEventListener('click', () => { const go = window.__showView; if (go) go('settings'); });
/* the three-state switch in the top bar and in the settings card */
document.querySelectorAll('[data-theme-set]').forEach((b) => {
  b.addEventListener('click', () => { setTheme(b.dataset.themeSet); });
});
/* system mode follows the OS live, without a reload */
try {
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const onChange = () => applyTheme();
  if (mq.addEventListener) mq.addEventListener('change', onChange);
  else if (mq.addListener) mq.addListener(onChange);
} catch (e) {}

$('fontBtn').addEventListener('click', () => {
  const next = Math.min(1.3, Math.round(((settings().fontScale || 1) + 0.1) * 10) / 10);
  settings().fontScale = next;
  store.save();
  applyTheme();
  toast('حجم الخط ' + Math.round(next * 100) + '%');
});

/* ================= stats ================= */
/* the one-tap generator (gen.js) saves into the bank, so it asks for a repaint */
window.__refreshBank = () => { renderBank(); renderStats(); };

function renderStats() {
  const s = bankStats();
  const html = `
    <button class="st" data-bank-kind="word" title="اعرض الكلمات"><b>${s.words}</b><small>كلمات</small></button>
    <button class="st" data-bank-kind="phrase" title="اعرض العبارات"><b>${s.phrases}</b><small>عبارات</small></button>
    <button class="st" data-bank-kind="sentence" title="اعرض الجمل"><b>${s.sentences}</b><small>جمل</small></button>
    <button class="st" data-bank-kind="story" title="اعرض القصص"><b>${s.stories}</b><small>قصص</small></button>
    <button class="st" data-bank-kind="" title="اعرض الكل"><b>${s.total}</b><small>الإجمالي</small></button>`;
  ['heroStats', 'bankStats'].forEach((id) => { const el = $(id); if (el) el.innerHTML = html; });
  renderWriteStats();
}
function renderWriteStatsCard() {
  const el = $('writeStatsCard');
  if (!el) return;
  const g = store.state.game || {};
  const written = store.state.bank.filter((e) => e.source === 'writing').length;
  const drills = (g.counters && g.counters.drills) || 0;
  const best = g.bestScore || 0;
  const combo = g.comboBest || 0;
  el.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">نتايجك في الكتابة <em>Your writing</em></span>
      <span class="pill">${drills} جملة كاملة</span>
    </div>
    <div class="ws-stats">
      <div class="stat"><b>${best}%</b><small>أفضل نتيجة</small></div>
      <div class="stat"><b>${combo}</b><small>أطول كومبو</small></div>
      <div class="stat"><b>${drills}</b><small>جمل كاملة كتبتها</small></div>
      <div class="stat"><b>${written}</b><small>جملة اتحفظت من الكتابة</small></div>
    </div>
    <p class="muted mt">الأرقام دي من شغلك الفعلي على الشاشة دي — بتتحسب مع كل تحقق، مش من عدد الدخول.</p>
    <div class="row gap wrap mt">
      <button class="btn sm primary" id="wsStartType">اكتب كلمة بكلمة</button>
      <button class="btn sm" id="wsStartDrill">جملة كاملة</button>
    </div>`;
  const t = $('wsStartType'); if (t) t.onclick = () => setGroup('write', 'type');
  const d = $('wsStartDrill'); if (d) d.onclick = () => setGroup('write', 'drill');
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
  if (!tr.out) { el.innerHTML = '<span class="ph">اكتب فوق في أي خانة واضغط «ترجم» — النتيجة هتظهر هنا</span>'; return; }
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

function speakTracked(text) {
  if (text) {
    store.state.game.counters.listens = (store.state.game.counters.listens || 0) + 1;
    store.save();
    game.progressMission('listen');
  }
  speak(text);
}
function sfxOk() { game.sfx.correct(); }

$('wcSpeak').addEventListener('click', () => speakTracked(tr.pickedWord || ''));
$('wcSave').addEventListener('click', () => {
  const word = $('wcSave').dataset.word;
  const ar = $('wcSave').dataset.ar;
  if (!word) return;
  const exampleEn = tr.to === 'en' ? tr.out : tr.src;
  const exampleAr = tr.to === 'en' ? tr.src : tr.out;
  addToBank({ kind: 'word', en: word, ar, example_en: exampleEn, example_ar: exampleAr, category: 'كلمة من ترجمة', source: 'translate' });
  renderStats();
  store.state.game.counters.words = (store.state.game.counters.words || 0) + 1;
  store.save();
  game.award(5, 'word');
  game.progressMission('word');
  game.renderHud();
  game.xpFloat(5);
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
    store.state.game.counters.translations = (store.state.game.counters.translations || 0) + 1;
    store.save();
    game.award(8, 'translate');
    game.progressMission('translate');
    game.renderHud();
    game.xpFloat(8);
    sfxOk();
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
$('srcSpeak').addEventListener('click', () => speakTracked($('srcText').value));
$('dstSpeak').addEventListener('click', () => speakTracked(tr.out));
$('srcCopy').addEventListener('click', () => copy($('srcText').value));
$('dstCopy').addEventListener('click', () => copy(tr.out));
$('dstSave').addEventListener('click', () => {
  if (!tr.out) return;
  const en = tr.to === 'en' ? tr.out : tr.src;
  const ar = tr.to === 'en' ? tr.src : tr.out;
  addToBank({ kind: 'sentence', en, ar, category: 'ترجمة', source: 'translate' });
  renderStats();
  game.award(4, 'sentence');
  game.renderHud();
  toast('الجملة اتحفظت في المحصلة');
});
$('sendToWrite').addEventListener('click', () => {
  if (!tr.out) { toast('لسه مفيش ترجمة — اكتب جملة واضغط «ترجم» الأول', 'bad'); return; }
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


/* ---------- a drawn mark for every entry ---------- */
const ART = {
  travel: '<path d="M3 13l16-7-3 9-6 2-2-3z"/><path d="M9 17l-1 4"/>',
  food: '<path d="M6 3v8a2 2 0 004 0V3"/><path d="M8 11v10"/><path d="M17 3c-2 2-2 6 0 8v10"/>',
  dev: '<path d="M9 8l-4 4 4 4"/><path d="M15 8l4 4-4 4"/>',
  email: '<path d="M3 6h18v12H3z"/><path d="M3 7l9 6 9-6"/>',
  meetings: '<path d="M4 6h16v14H4z"/><path d="M4 10h16M9 4v4M15 4v4"/>',
  home: '<path d="M4 11l8-6 8 6"/><path d="M6 11v9h12v-9"/>',
  health: '<path d="M12 5v14M5 12h14"/>',
  feelings: '<path d="M12 20s-7-4.5-7-9a4 4 0 017-2.6A4 4 0 0119 11c0 4.5-7 9-7 9z"/>',
  time: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  money: '<path d="M4 8h16v9H4z"/><circle cx="12" cy="12.5" r="2.5"/>',
  hotel: '<path d="M3 18V8M3 12h18v6"/><circle cx="8" cy="9" r="2"/>',
  interview: '<path d="M4 8h16v11H4z"/><path d="M9 8V5h6v3"/>',
  sentence: '<path d="M4 7h16M4 12h12M4 17h8"/>',
  story: '<path d="M5 4h9a4 4 0 014 4v12H9a4 4 0 00-4 4z"/><path d="M5 4v16"/>',
  word: '<path d="M6 18L12 6l6 12"/><path d="M8.5 14h7"/>',
};
function entryArt(e) {
  const cat = String(e.category || '').toLowerCase();
  let key = '';
  for (const k of Object.keys(ART)) {
    if (cat.includes(k)) { key = k; break; }
  }
  if (!key) key = e.kind === 'story' ? 'story' : e.kind === 'sentence' ? 'sentence' : 'word';
  return `<svg viewBox="0 0 24 24">${ART[key] || ART.word}</svg>`;
}

/* the counters above the list are filter shortcuts, not decoration */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-bank-kind]');
  if (!b) return;
  const sel = $('bankKind');
  if (!sel) return;
  sel.value = b.dataset.bankKind || '';
  renderBank();
  const list = $('bankList');
  if (list) list.scrollIntoView({ block: 'start', behavior: 'smooth' });
});
window.__renderBank = renderBank;

/* the grid is paged: 30/60/100 at a time, page numbers, and a select-all that
   only ever acts on the page in front of him */
let bankPage = 1;
let bankPageSize = [30, 60, 100].includes(Number(settings().bankPageSize)) ? Number(settings().bankPageSize) : 30;
let bankFilterSig = '';

function pageNumbers(cur, pages) {
  const set = new Set([1, pages, cur, cur - 1, cur + 1]);
  if (cur <= 3) [2, 3, 4].forEach((n) => set.add(n));
  if (cur >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach((n) => set.add(n));
  const list = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out = [];
  let prev = 0;
  for (const n of list) {
    if (prev && n - prev > 1) out.push('…');
    out.push(n);
    prev = n;
  }
  return out;
}

function renderBankPager(total, start, shown, pages) {
  const range = $('bankRange');
  if (range) range.textContent = total ? `${start + 1}–${start + shown} من ${total}` : 'مفيش عناصر';
  const pager = $('bankPager');
  if (!pager) return;
  if (pages <= 1) { pager.hidden = true; pager.innerHTML = ''; return; }
  const btn = (label, page, opts = {}) => `<button type="button" class="pg${opts.on ? ' on' : ''}" data-page="${page}"${opts.dis ? ' disabled' : ''}${opts.on ? ' aria-current="page"' : ''}>${label}</button>`;
  pager.hidden = false;
  pager.innerHTML = [
    btn('› السابق', bankPage - 1, { dis: bankPage === 1 }),
    ...pageNumbers(bankPage, pages).map((n) => (n === '…' ? '<span class="pg-gap" aria-hidden="true">…</span>' : btn(String(n), n, { on: n === bankPage }))),
    btn('التالي ‹', bankPage + 1, { dis: bankPage === pages }),
  ].join('');
}

function goBankPage(page) {
  const pager = $('bankPager');
  const pages = pager ? Number(pager.dataset.pages || 1) : 1;
  const next = Math.max(1, Math.min(pages, page));
  if (next === bankPage) return;
  bankPage = next;
  renderBank();
  const bar = $('bankGridBar');
  if (bar) bar.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

function renderBank() {
  const q = $('bankSearch').value.trim();
  const kind = $('bankKind').value;
  const cat = $('bankCat').value;
  const starOnly = $('bankStar').checked;
  const masteredOnly = !!($('bankMastered') || {}).checked;
  const srsMap = store.state.srs || {};
  const sizeSel = $('bankPageSize');
  if (sizeSel && sizeSel.value !== String(bankPageSize)) sizeSel.value = String(bankPageSize);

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
    if (masteredOnly && stateOf(srsMap, e.id).key !== 'known') return false;
    if (!q) return true;
    const hay = [e.en, e.ar, e.example_en, e.example_ar, e.category].join(' \n ');
    return (qa && normAr(hay).includes(qa)) || (qe && normEn(hay).includes(qe));
  });

  /* a new search or filter starts again from page one; paging keeps the filter */
  const sig = [q, kind, cat, starOnly ? '1' : '0'].join('|');
  if (sig !== bankFilterSig) { bankFilterSig = sig; bankPage = 1; }
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / bankPageSize));
  if (bankPage > pages) bankPage = pages;
  const start = (bankPage - 1) * bankPageSize;
  const pageRows = rows.slice(start, start + bankPageSize);
  const pager = $('bankPager');
  if (pager) pager.dataset.pages = String(pages);

  bulkShownIds = pageRows.map((e) => e.id);
  bulkFilteredIds = rows.map((e) => e.id);
  fillMoveCats(cats);
  renderBulkCount();
  renderDupes();
  $('bankStatus').textContent = rows.length ? `${rows.length} عنصر` : '';
  $('bankEmpty').hidden = rows.length > 0;
  if (rows.length === 0) {
    const what = kind ? kindLabel(kind) : '';
    const filtered = q || cat || starOnly || kind;
    const msg = filtered
      ? `مفيش ${what ? what + ' ' : ''}مطابق للفلتر ده${q ? ' — «' + esc(q) + '»' : ''}. جرّب كلمة بحث تانية أو شيل الفلتر.`
      : 'المحصلة فاضية لسه. اترجم حاجة أو حمّل المحتوى الجاهز، وهتلاقيها هنا.';
    $('bankEmpty').innerHTML = emptyDoodle('bank') + `<div>${msg}</div>` + (filtered
      ? '<div class="row gap wrap mt"><button class="btn sm" id="bankClearFilters">شيل الفلاتر</button></div>' : '');
    const clear = $('bankClearFilters');
    if (clear) clear.onclick = () => {
      $('bankSearch').value = '';
      $('bankKind').value = '';
      $('bankCat').value = '';
      $('bankStar').checked = false;
      renderBank();
    };
  }
  renderBankPager(total, start, pageRows.length, pages);
  $('bankList').innerHTML = pageRows.map((e) => {
    const kindText = kindLabel(e.kind);
    const lines = Array.isArray(e.lines) && e.lines.length
      ? `<div class="entry-ex">${e.lines.map((l) => `<div><b dir="ltr">${esc(l.en)}</b><br><span>${esc(l.ar)}</span></div>`).join('')}</div>`
      : '';
    const example = e.example_en
      ? `<div class="entry-ex"><b dir="ltr">${esc(e.example_en)}</b>${e.example_ar ? '<br>' + esc(e.example_ar) : ''}</div>`
      : '';
    return `
      <div class="entry ${bulkSel.has(e.id) ? 'picked' : ''}" data-id="${e.id}">
        <div class="entry-top">
          <span class="entry-art" aria-hidden="true">${entryArt(e)}</span>
          <label class="pick" title="اختار العنصر"><input type="checkbox" data-act="pick" ${bulkSel.has(e.id) ? 'checked' : ''}></label>
          <div>
            <div class="entry-en" dir="ltr">${esc(e.en)}</div>
            <div class="entry-ar">${esc(e.ar)}</div>
            ${(() => { const why = brokenReason(e); if (why) return `<span class="pill bad tiny">${esc(why)}</span>`; return e.arVerified ? '<span class="pill ok tiny">ترجمة صحيحة ✓</span>' : ''; })()}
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
          <span class="chip state-${stateOf(srsMap, e.id).key}">${esc(stateOf(srsMap, e.id).label)}</span>
          <span class="chip kind-${e.kind}">${esc(kindText)}</span>
          ${e.category ? `<span class="chip">${esc(e.category)}</span>` : ''}
          <span class="chip">${esc(sourceLabel(e.source))}</span>
          ${e.hits > 1 ? `<span class="chip">×${e.hits}</span>` : ''}
        </div>
      </div>`;
  }).join('');
}

function sourceLabel(s) {
  return { translate: 'ترجمة', ai: 'ذكاء اصطناعي', writing: 'كتابة', manual: 'يدوي', import: 'استيراد', pack: 'قاموس تقني', github: 'من شغلك' }[s] || s || '';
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
    bulkSel.delete(id);
    store.save(); renderBank(); renderStats(); toast('اتمسح');
  }
  if (act === 'edit') openEditEntry(entry);
});

['bankSearch', 'bankKind', 'bankCat', 'bankStar', 'bankMastered'].forEach((id) => {
  $(id).addEventListener('input', renderBank);
  $(id).addEventListener('change', renderBank);
});

/* ================= duplicates ================= */
let dupeGroups = null;
let dupeUndo = null;

function renderDupes() {
  const out = $('dupesOut');
  if (!out) return;
  const all = $('dupesRemoveAll');
  if (!dupeGroups) {
    out.innerHTML = '';
    if (all) all.hidden = true;
    return;
  }
  const undoHtml = dupeUndo && dupeUndo.length
    ? '<div class="row gap mt"><button class="btn sm" id="dupesUndo">↩ تراجع عن المسح</button></div>'
    : '';
  const wireUndo = () => { const u = $('dupesUndo'); if (u) u.addEventListener('click', undoDupes); };
  if (!dupeGroups.length) {
    out.innerHTML = '<div class="status ok">مفيش مكرر — المحصلة نضيفة 👌</div>' + undoHtml;
    if (all) all.hidden = true;
    wireUndo();
    return;
  }
  const totalRemove = dupeGroups.reduce((n, g) => n + (g.entries.length - 1), 0);
  if (all) { all.hidden = false; all.textContent = `امسح كل المكرر (${totalRemove})`; }
  out.innerHTML = dupeGroups.map((g, gi) => `
    <div class="dupe-group" data-g="${gi}">
      <div class="dupe-head">
        <span class="dupe-label" dir="ltr">${esc(g.label)}</span>
        <div class="row gap wrap">
          <span class="pill">${g.entries.length} نسخ</span>
          <button class="btn sm" data-dupe-remove="${gi}">امسح ${g.entries.length - 1} نسخة</button>
        </div>
      </div>
      ${g.entries.map((e) => {
        const inResults = resultsFor(e, store.state.results);
        return `<label class="dupe-row ${e.id === g.keepId ? 'keep' : ''}">
          <input type="radio" name="keep-${gi}" value="${esc(e.id)}" ${e.id === g.keepId ? 'checked' : ''} data-dupe-keep="${gi}">
          <span class="dupe-fields">
            <span class="dupe-en">${esc(e.en || '—')}</span>
            <span class="dupe-ar">${esc(e.ar || '(مفيش ترجمة)')}</span>
            <span class="dupe-meta">${esc(e.category || 'عام')}${e.hits > 1 ? ' · ×' + e.hits : ''} — ${e.id === g.keepId ? 'هتفضل: ' + esc(whyKeep(e)) : 'هتتمسح'}</span>
            ${inResults ? `<span class="dupe-warn">⚠ ظهرت في ${inResults} نتيجة — بعد المسح النتيجة هتفضل من غير الكلمة</span>` : ''}
          </span>
          <span class="pill">${esc(kindLabel(e.kind))}</span>
        </label>`;
      }).join('')}
    </div>`).join('')
    + undoHtml;

  out.querySelectorAll('[data-dupe-keep]').forEach((r) => r.addEventListener('change', () => {
    const gi = Number(r.dataset.dupeKeep);
    if (dupeGroups[gi]) { dupeGroups[gi].keepId = r.value; renderDupes(); }
  }));
  out.querySelectorAll('[data-dupe-remove]').forEach((b) => b.addEventListener('click', () => {
    removeDupes(Number(b.dataset.dupeRemove));
  }));
  wireUndo();
}

function removeDupes(groupIndex) {
  const groups = groupIndex === 'all' ? dupeGroups : [dupeGroups[groupIndex]];
  const removed = [];
  const keptForResults = [];
  for (const g of groups) {
    g.entries.forEach((e) => {
      if (e.id === g.keepId) return;
      // never delete a copy a stored result points at: the result would lose its word
      if (resultsFor(e, store.state.results) > 0) { keptForResults.push(e); return; }
      const at = store.state.bank.findIndex((x) => x.id === e.id);
      if (at < 0) return;
      removed.push({ entry: store.state.bank[at], at });
    });
  }
  if (keptForResults.length && !removed.length) {
    toast(`مش همسح ${keptForResults.length} نسخة ليها نتائج مسجلة`, 'bad');
  }
  if (!removed.length) { toast('مفيش حاجة تتمسح', 'bad'); return; }
  removed.sort((a, b) => a.at - b.at);
  for (const r of removed.slice().reverse()) store.state.bank.splice(r.at, 1);
  dupeUndo = removed;
  store.save();
  dupeGroups = findGroups(store.state.bank);
  renderBank();
  renderStats();
  renderDupes();
  toast(`اتمسح ${removed.length} نسخة مكررة`
    + (keptForResults.length ? ` · سيبت ${keptForResults.length} ليها نتائج` : ''));
}

function undoDupes() {
  if (!dupeUndo || !dupeUndo.length) { toast('مفيش مسح أتراجع عنه', 'bad'); return; }
  for (const r of dupeUndo.slice().sort((a, b) => a.at - b.at)) {
    store.state.bank.splice(Math.min(r.at, store.state.bank.length), 0, r.entry);
  }
  const n = dupeUndo.length;
  dupeUndo = null;
  store.save();
  dupeGroups = findGroups(store.state.bank);
  renderBank();
  renderStats();
  renderDupes();
  toast(`رجعت ${n} نسخة زي ما كانت`);
}

$('dupesFind').addEventListener('click', () => {
  dupeGroups = findGroups(store.state.bank);
  dupeUndo = null;
  renderDupes();
  const total = dupeGroups.reduce((n, g) => n + (g.entries.length - 1), 0);
  toast(total ? `لقيت ${dupeGroups.length} مجموعة فيها ${total} نسخة زيادة` : 'مفيش مكرر 👌');
});
$('dupesRemoveAll').addEventListener('click', () => {
  if (!dupeGroups || !dupeGroups.length) return;
  removeDupes('all');
});

/* ================= bulk translate / correct ================= */
const bulkSel = new Set();
const bulkRun = { running: false, stop: false };
let bulkRows = null;
let bulkUndo = null;
let bulkShownIds = [];
let bulkFilteredIds = [];
let bulkMeta = {};
let bankBulkUndo = null;

function bulkSelected() {
  return store.state.bank.filter((e) => bulkSel.has(e.id));
}

function renderBulkCount() {
  const n = bulkSelected().length;
  $('bulkCount').textContent = n ? `${n} محدّد` : 'مفيش تحديد';
  $('bulkAll').checked = bulkShownIds.length > 0 && bulkShownIds.every((id) => bulkSel.has(id));
  /* the select-all above the grid: on, off, or half — and it only ever means this page */
  const pageAll = $('bankPickAll');
  if (pageAll) {
    const picked = bulkShownIds.filter((id) => bulkSel.has(id)).length;
    pageAll.checked = bulkShownIds.length > 0 && picked === bulkShownIds.length;
    pageAll.indeterminate = picked > 0 && picked < bulkShownIds.length;
    pageAll.disabled = bulkShownIds.length === 0;
  }
  const gbt = $('gridBulkTranslate');
  if (gbt) {
    gbt.disabled = n === 0;
    gbt.textContent = n ? `ترجمة دفعية (${n})` : 'ترجمة دفعية';
  }
  /* the strip only shows up when he actually has something picked, so the grid
     stays quiet the rest of the time */
  const strip = $('bankBulkStrip');
  if (strip) strip.hidden = n === 0;
  const stripCount = $('bankBulkCount');
  if (stripCount) stripCount.textContent = n ? `${n} محدّد` : 'مفيش تحديد';
  const every = $('bankPickEvery');
  if (every) {
    const allFiltered = bulkFilteredIds.length > 0 && bulkFilteredIds.every((id) => bulkSel.has(id));
    every.textContent = allFiltered ? 'إلغاء تحديد الكل' : 'تحديد الكل';
    every.disabled = bulkFilteredIds.length === 0;
  }
  const undoBtn = $('bankBulkUndo');
  if (undoBtn) undoBtn.hidden = !bankBulkUndo;
}

/* ---------- bulk move / star / delete: one action over the whole pick ---------- */

function fillMoveCats(cats) {
  const sel = $('bankMoveCat');
  if (!sel) return;
  const keep = sel.value;
  const list = cats || bankCategories();
  sel.innerHTML = list.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')
    + '<option value="__new">تصنيف جديد…</option>';
  sel.value = list.includes(keep) ? keep : (list[0] || '__new');
}

function bankBulkSnapshot(kind) {
  const picked = bulkSelected();
  if (!picked.length) {
    toast('علّم العناصر اللي عايزها الأول — المربع اللي جنب كل عنصر', 'bad');
    return null;
  }
  return {
    kind,
    rows: picked.map((e) => ({ id: e.id, category: e.category, starred: !!e.starred })),
  };
}

function doBulkMove(cat) {
  const name = String(cat || '').trim();
  if (!name) { toast('اكتب اسم التصنيف', 'bad'); return; }
  const snap = bankBulkSnapshot('move');
  if (!snap) return;
  let moved = 0;
  snap.rows.forEach((r) => {
    const e = store.state.bank.find((x) => x.id === r.id);
    if (!e || e.category === name) return;
    e.category = name;
    moved += 1;
  });
  if (!moved) { toast('كله كان في نفس التصنيف'); return; }
  bankBulkUndo = snap;
  store.save();
  renderBank();
  renderStats();
  toast(`اتنقل ${moved} لتصنيف «${name}» — فيه تراجع`);
}

function doBulkStar() {
  const snap = bankBulkSnapshot('star');
  if (!snap) return;
  const allStarred = snap.rows.every((r) => r.starred);
  snap.rows.forEach((r) => {
    const e = store.state.bank.find((x) => x.id === r.id);
    if (e) e.starred = !allStarred;
  });
  bankBulkUndo = snap;
  store.save();
  renderBank();
  toast(allStarred ? `شيلت النجمة من ${snap.rows.length}` : `${snap.rows.length} بقوا في المفضلة`);
}

function doBulkDelete() {
  const snap = bankBulkSnapshot('delete');
  if (!snap) return;
  if (!confirm(`تمسح ${snap.rows.length} عنصر من المحصلة؟`)) return;
  const ids = new Set(snap.rows.map((r) => r.id));
  /* keep the whole entry, not just the id, so undo puts the word back exactly as it was */
  const kept = store.state.bank.filter((e) => ids.has(e.id)).map((e) => JSON.parse(JSON.stringify(e)));
  bankBulkUndo = { kind: 'delete', rows: snap.rows, entries: kept };
  store.state.bank = store.state.bank.filter((e) => !ids.has(e.id));
  ids.forEach((id) => bulkSel.delete(id));
  store.save();
  renderBank();
  renderStats();
  toast(`اتمسح ${kept.length} — فيه تراجع`);
}

function undoBankBulk() {
  const u = bankBulkUndo;
  if (!u) return;
  if (u.kind === 'delete') {
    (u.entries || []).forEach((e) => store.state.bank.push(e));
    (u.rows || []).forEach((r) => bulkSel.add(r.id));
  } else {
    (u.rows || []).forEach((r) => {
      const e = store.state.bank.find((x) => x.id === r.id);
      if (!e) return;
      if (u.kind === 'star') e.starred = r.starred;
      else e.category = r.category;
    });
  }
  bankBulkUndo = null;
  store.save();
  renderBank();
  renderStats();
  toast('رجّعت زي ما كان');
}

function bulkProgress(info) {
  const total = info.total || 1;
  $('bulkBar').style.width = Math.round(((info.done || 0) / total) * 100) + '%';
  if (info.phase === 'stopped') {
    $('bulkProgressText').textContent = `وقفت — ${info.done} من ${info.total} اتجهزوا، والباقي ماتبعتش`;
  } else if (info.phase === 'batch-start') {
    $('bulkProgressText').textContent = `بشتغل على الدفعة ${info.batch} من ${info.batches} — ${info.done} من ${info.total}`;
  } else {
    $('bulkProgressText').textContent = `${info.done} من ${info.total} اتجهزوا` + (info.failed ? ` · ${info.failed} فشلوا` : '');
  }
}

function setBulkRunning(on) {
  bulkRun.running = on;
  $('bulkProgress').hidden = !on;
  $('bulkTranslate').disabled = on;
  $('bulkCorrect').disabled = on;
  if (on) {
    $('bulkBar').style.width = '0%';
    $('bulkProgressText').textContent = 'بجهّز الطلب…';
  }
}

function bulkRowHtml(row) {
  const b = row.before;
  const a = row.after;
  const enChanged = !!a.en && a.en !== b.en;
  const arChanged = !!a.ar && a.ar !== b.ar;
  /* the translation that is going to be written, carried in its own badge so the
     right meaning stands out from the old one at a glance */
  const badge = a.ar
    ? `<span class="tr-badge${row.error ? ' bad' : ''}" title="الترجمة الصحيحة">
         <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4 10-10"/></svg>
         <b>${esc(a.ar)}</b>
         <em>الترجمة الصحيحة</em>
       </span>`
    : '';
  return `
    <div class="bulk-row ${row.picked ? 'picked' : ''}" data-bid="${esc(row.id)}">
      <label class="pick"><input type="checkbox" data-bulk-pick="${esc(row.id)}" ${row.picked ? 'checked' : ''}></label>
      <div class="bulk-body">
        <div class="b-en">${enChanged ? `<span class="b-old">${esc(b.en)}</span> ← <span class="b-new">${esc(a.en)}</span>` : esc(b.en)}</div>
        <div class="b-ar">
          ${arChanged ? `<span class="b-old">${esc(b.ar || '—')}</span><span class="b-arrow" aria-hidden="true">←</span>` : ''}
          ${badge}
        </div>
        ${row.note ? `<div class="b-note">${esc(row.note)}</div>` : ''}
        ${row.error ? `<div class="b-note bad">${esc(String(row.error.message || row.error))}</div>` : ''}
        ${row.edited ? '<div class="b-tag">✍ الكلمة دي معدّلة بإيدك — مش هتتغيّر غير لو علّمت عليها</div>' : ''}
      </div>
    </div>`;
}

function renderBulkPreview(meta = bulkMeta) {
  bulkMeta = meta || {};
  const box = $('bulkPreview');
  if (!bulkRows || !bulkRows.length) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  const changed = bulkRows.filter((r) => r.changed && !r.error);
  const same = bulkRows.filter((r) => !r.changed && !r.error);
  const failed = bulkRows.filter((r) => r.error);
  const pickedN = changed.filter((r) => r.picked).length;
  const title = (bulkMeta.mode === 'correct' ? 'تصحيح دفعي' : 'ترجمة دفعية')
    + ' — معاينة قبل الحفظ' + (bulkMeta.offline ? ' · من قاموس البرنامج (من غير مفتاح)' : '');
  const failList = failed.length
    ? `<details class="bulk-fail"><summary>${failed.length} عنصر فشلوا — التفاصيل</summary><ul>${failed.map((r) => `<li>${esc(r.before.en || r.id)} — ${esc(String((r.error && (r.error.message || r.error)) || ''))}</li>`).join('')}</ul></details>`
    : '';
  box.hidden = false;
  box.innerHTML = `
    <div class="bulk-head">
      <div>
        <b>${esc(title)}</b>
        <div class="muted">${changed.length} فيهم تغيير · ${same.length} زي ما هما · ${failed.length} فشلوا${bulkMeta.stopped ? ' · وقفت قبل ما تخلص' : ''}</div>
      </div>
      <div class="row gap wrap">
        <button class="btn sm" id="bulkPickAll">حدد الكل</button>
        <button class="btn sm" id="bulkPickNone">مفيش تحديد</button>
        <button class="btn primary sm" id="bulkApply" ${pickedN ? '' : 'disabled'}>طبّق ${pickedN} تغيير</button>
        <button class="btn sm" id="bulkCancel">إلغاء</button>
      </div>
    </div>
    ${changed.map(bulkRowHtml).join('')}
    ${failList}`;

  const applyBtn = $('bulkApply');
  const refreshApply = () => {
    const n = changed.filter((r) => r.picked).length;
    applyBtn.textContent = `طبّق ${n} تغيير`;
    applyBtn.disabled = !n;
  };
  box.querySelectorAll('[data-bulk-pick]').forEach((cb) => cb.addEventListener('change', () => {
    const row = bulkRows.find((r) => r.id === cb.dataset.bulkPick);
    if (!row) return;
    row.picked = cb.checked;
    cb.closest('.bulk-row')?.classList.toggle('picked', cb.checked);
    refreshApply();
  }));
  $('bulkPickAll').addEventListener('click', () => { changed.forEach((r) => { r.picked = true; }); renderBulkPreview(bulkMeta); });
  $('bulkPickNone').addEventListener('click', () => { changed.forEach((r) => { r.picked = false; }); renderBulkPreview(bulkMeta); });
  applyBtn.addEventListener('click', () => applyBulk());
  $('bulkCancel').addEventListener('click', () => { bulkRows = null; renderBulkPreview(); });
}

/* one item at a time, out of the app's own dictionary — the bulk run works
   without a key instead of stopping at the door */
async function offlineOne(item, mode) {
  if (mode === 'correct') {
    return { id: item.id, ok: false, error: 'التصحيح الدفعي محتاج مفتاح — الترجمة شغالة من غير مفتاح' };
  }
  try {
    const { ar, engine } = await wordMeaning(item.en);
    if (ar) return { id: item.id, ok: true, ar, note: engine === 'offline' ? 'من قاموس البرنامج' : 'ترجمة مجانية' };
  } catch (e) { /* fall through */ }
  return { id: item.id, ok: false, error: 'مفيش ترجمة محلية للكلمة دي — محتاج مفتاح' };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function startBulk(mode) {
  if (bulkRun.running) return;
  const picked = bulkSelected();
  if (!picked.length) {
    toast('علّم الكلمات اللي عايزها الأول — المربع اللي جنب كل كلمة', 'bad');
    return;
  }
  const keyed = hasKey();
  if (!keyed && mode === 'correct') {
    toast('التصحيح الدفعي محتاج مفتاح من الإعدادات. الترجمة الدفعية شغالة من غيره — جرّبها دلوقتي.', 'bad');
    return;
  }
  /* the preview fills one word at a time, so he follows the run instead of
     getting a wall of results at the end */
  bulkRows = [];
  bulkUndo = null;
  bulkMeta = { mode, offline: !keyed };
  bulkRun.stop = false;
  renderBulkPreview();
  setBulkRunning(true);
  $('bulkProgressText').textContent = keyed ? 'بجهّز الطلب…' : 'بترجم من قاموس البرنامج — من غير مفتاح';
  const items = picked.map((e) => ({ id: e.id, en: e.en, ar: e.ar, kind: e.kind }));

  const pushRow = (r) => {
    const e = store.state.bank.find((x) => x.id === r.id);
    if (!e) return;
    let row;
    if (!r.ok) {
      row = { id: r.id, before: { en: e.en, ar: e.ar }, after: { en: '', ar: '' }, changed: false, picked: false, edited: !!e.edited, error: r.error || 'فشلت' };
    } else {
      const nextEn = mode === 'correct' ? (r.en || e.en) : e.en;
      const nextAr = r.ar || e.ar;
      const changed = nextEn !== e.en || nextAr !== e.ar;
      row = { id: r.id, before: { en: e.en, ar: e.ar }, after: { en: nextEn, ar: nextAr }, note: r.note || '', changed, edited: !!e.edited, picked: changed && !e.edited };
    }
    bulkRows.push(row);
    renderBulkPreview(bulkMeta);
    const done = bulkRows.length;
    $('bulkBar').style.width = Math.round((done / Math.max(1, items.length)) * 100) + '%';
    const failed = bulkRows.filter((x) => x.error).length;
    $('bulkProgressText').textContent = `${done} من ${items.length} اتجهزوا` + (failed ? ` · ${failed} محتاجين مفتاح` : '');
  };

  try {
    if (keyed) {
      const { results, stopped } = await runBulk(items, {
        mode,
        onProgress: bulkProgress,
        shouldStop: () => bulkRun.stop,
      });
      for (const r of results) {
        if (bulkRun.stop && bulkRows.length >= 1) break;
        pushRow(r);
        await sleep(90);
      }
      if (stopped) toast('وقفت — اللي اتجهز قبل الوقفة موجود تحت');
    } else {
      for (const item of items) {
        if (bulkRun.stop) break;
        pushRow(await offlineOne(item, mode));
        await sleep(160);   /* one word at a time, so the run is followable */
      }
      if (bulkRun.stop) toast('وقفت — اللي اتجهز قبل الوقفة موجود تحت');
    }
    if (!bulkRows.some((r) => r.changed)) toast(keyed ? 'مفيش تغييرات مقترحة' : 'مفيش ترجمة جديدة من القاموس — جرّب مفتاح للترجمة الأدق');
  } catch (err) {
    toast(err.message || 'الطلب فشل', 'bad');
  } finally {
    setBulkRunning(false);
  }
}

function applyBulk() {
  const picks = (bulkRows || []).filter((r) => r.picked && r.changed && !r.error);
  if (!picks.length) { toast('مفيش حاجة محددة', 'bad'); return; }
  bulkUndo = picks.map((r) => {
    const e = store.state.bank.find((x) => x.id === r.id);
    return e ? { id: r.id, en: e.en, ar: e.ar } : null;
  }).filter(Boolean);
  let n = 0;
  for (const r of picks) {
    const e = store.state.bank.find((x) => x.id === r.id);
    if (!e) continue;
    if (r.after.en) e.en = r.after.en;
    if (r.after.ar) e.ar = r.after.ar;
    e.bulkAt = nowISO();
    e.edited = false;
    e.aiFixed = true;
    n++;
  }
  store.save();
  bulkRows = null;
  renderBank();
  renderStats();
  const box = $('bulkPreview');
  box.hidden = false;
  box.innerHTML = `<div class="bulk-head"><div class="status ok">اتغيّر ${n} عنصر في المحصلة.</div>
    <div class="row gap"><button class="btn sm" id="bulkUndo">↩ تراجع</button></div></div>`;
  $('bulkUndo').addEventListener('click', undoBulk);
  toast(`اتغيّر ${n} عنصر`);
}

function undoBulk() {
  if (!bulkUndo || !bulkUndo.length) { toast('مفيش تطبيق أتراجع عنه', 'bad'); return; }
  const n = bulkUndo.length;
  for (const snap of bulkUndo) {
    const e = store.state.bank.find((x) => x.id === snap.id);
    if (!e) continue;
    e.en = snap.en;
    e.ar = snap.ar;
    delete e.bulkAt;
    delete e.aiFixed;
  }
  bulkUndo = null;
  store.save();
  $('bulkPreview').hidden = true;
  $('bulkPreview').innerHTML = '';
  renderBank();
  renderStats();
  toast(`رجعت ${n} عنصر زي ما كانوا`);
}

$('bulkAll').addEventListener('change', () => {
  if ($('bulkAll').checked) bulkShownIds.forEach((id) => bulkSel.add(id));
  else bulkShownIds.forEach((id) => bulkSel.delete(id));
  renderBank();
});
$('bulkAllEvery').addEventListener('click', () => {
  store.state.bank.forEach((e) => bulkSel.add(e.id));
  renderBank();
});
$('bulkNone').addEventListener('click', () => { bulkSel.clear(); renderBank(); });
$('bankPickAll').addEventListener('change', () => {
  if ($('bankPickAll').checked) bulkShownIds.forEach((id) => bulkSel.add(id));
  else bulkShownIds.forEach((id) => bulkSel.delete(id));
  renderBank();
});
/* select-all over the whole filtered list, not just the page in front of him */
$('bankPickEvery').addEventListener('click', () => {
  const ids = bulkFilteredIds.length ? bulkFilteredIds : store.state.bank.map((e) => e.id);
  const all = ids.length > 0 && ids.every((id) => bulkSel.has(id));
  if (all) ids.forEach((id) => bulkSel.delete(id));
  else ids.forEach((id) => bulkSel.add(id));
  renderBank();
  toast(all ? 'اتشال التحديد' : `${bulkSel.size} عنصر محدّد`);
});
$('bankBulkClear').addEventListener('click', () => { bulkSel.clear(); renderBank(); });
$('bankMoveGo').addEventListener('click', () => {
  const sel = $('bankMoveCat');
  if (!sel) return;
  if (sel.value === '__new') {
    openModal({ title: 'تصنيف جديد', fields: [{ key: 'cat', label: 'اسم التصنيف', value: '' }], okText: 'انقل' }, (v) => doBulkMove(v.cat));
    return;
  }
  doBulkMove(sel.value);
});
$('bankStarGo').addEventListener('click', doBulkStar);
$('bankDeleteGo').addEventListener('click', doBulkDelete);
$('bankBulkUndo').addEventListener('click', undoBankBulk);
$('gridBulkTranslate').addEventListener('click', () => {
  startBulk('translate');
  setTimeout(() => {
    const p = $('bulkPreview');
    if (p && !p.hidden) p.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, 400);
});
$('bankPageSize').addEventListener('change', () => {
  const n = Number($('bankPageSize').value);
  bankPageSize = [30, 60, 100].includes(n) ? n : 30;
  settings().bankPageSize = bankPageSize;
  store.save();
  bankPage = 1;
  renderBank();
});
$('bankPager').addEventListener('click', (e) => {
  const b = e.target.closest('[data-page]');
  if (b && !b.disabled) goBankPage(Number(b.dataset.page));
});
$('bulkTranslate').addEventListener('click', () => startBulk('translate'));
$('bulkCorrect').addEventListener('click', () => startBulk('correct'));
$('bulkStop').addEventListener('click', () => {
  bulkRun.stop = true;
  $('bulkProgressText').textContent = 'بوقف بعد الدفعة الحالية…';
});
$('bankList').addEventListener('change', (e) => {
  const cb = e.target.closest('input[data-act="pick"]');
  if (!cb) return;
  const card = e.target.closest('.entry');
  const id = card?.dataset.id;
  if (!id) return;
  if (cb.checked) bulkSel.add(id); else bulkSel.delete(id);
  card.classList.toggle('picked', cb.checked);
  renderBulkCount();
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
    const items = parseJSONText(text);
    const res = applyItems(items);
    afterImport(res, items.length);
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
        ? `<select class="input" data-k="${f.key}">${f.options.map((o) => {
            const opt = typeof o === 'string' ? { value: o, label: o } : o;
            return `<option value="${esc(opt.value)}" ${opt.value === f.value ? 'selected' : ''}>${esc(opt.label)}</option>`;
          }).join('')}</select>`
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
      {
        key: 'kind', label: 'النوع', type: 'select', value: entry?.kind || 'word',
        options: [
          { value: 'word', label: 'كلمة / Word' },
          { value: 'phrase', label: 'عبارة / Phrase' },
          { value: 'sentence', label: 'جملة / Sentence' },
          { value: 'story', label: 'قصة / Story' },
        ],
      },
    ],
  }, (v) => {
    if (!v.en && !v.ar) { toast('اكتب كلمة أو جملة', 'bad'); return; }
    if (entry) {
      Object.assign(entry, v);
      entry.edited = true;          // touched by hand: bulk runs never overwrite it silently
      entry.editedAt = nowISO();
      store.save();
    } else {
      const dup = findDuplicate(v.en, v.ar);
      if (dup) {
        toast('الكلمة دي عندك بالفعل — فتحتهالك تعدّلها بدل ما تتكرر', 'bad');
        openEditEntry(dup);
        return;
      }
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
  const head = result.title_en
    ? `<div class="story-head"><b>${esc(result.title_en)}</b><span class="pill">${esc(result.title_ar || '')}</span></div>`
    : '';
  const body = head + result.items.map((it, i) => aiItemHTML(it, i)).join('');
  // one result panel inside the card, so the output has somewhere to live
  const panel = $('aiResultCard');
  if (panel) {
    panel.hidden = false;
    panel.innerHTML = `
      <div class="plan-head">
        <span class="plan-title">النتيجة <em>Result</em></span>
        <span class="pill">${result.items.length} عنصر</span>
      </div>
      ${body}`;
    panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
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
  const g = store.state.game;
  const xp = result.fromReady ? 6 : 10;
  g.counters.ai = (g.counters.ai || 0) + 1;
  store.save();
  game.award(xp, 'ai');
  game.progressMission('ai');
  game.xpFloat(xp);
  game.checkBadges();
  game.renderHud();
  renderHome();
}

$('aiResultCard').addEventListener('click', (e) => {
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
    showAiError($('aiStatus'), 'مش قادر أولّد جمل — ده رد المزوّد:', err);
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

function startDrill({ en, ar, unit }) {
  if (!en) { toast('مفيش جملة جاهزة دلوقتي — اختار «جملة جاهزة» أو «من المحصلة»', 'bad'); return; }
  const why = brokenReason({ en, ar });
  if (why) {
    // a placeholder like "translated_word" must never be the thing he is asked to type
    $('writeNote').className = 'status bad';
    $('writeNote').innerHTML = `الجملة دي مش صالحة (${why}) — افتح «سلامة الترجمة» في المحصلة وصلّحها، ودي جملة تانية بدالها.`;
    const alt = randomSentence();
    if (alt && alt.en) { en = alt.en; ar = alt.ar; } else return;
  }
  const h = game.hearts();
  if (h.n <= 0) {
    $('writeNote').className = 'status bad';
    $('writeNote').textContent = 'القلوب خلصت — كل ' + h.minutes + ' دقيقة يرجع قلب. تقدر تترجم أو تستورد لحد ما ترجع.';
    toast('القلوب خلصت — بترجع بعد ' + h.minutes + ' دقيقة. خد بريك، أو راجع كلمة واحدة من «المحصلة».', 'bad');
    return;
  }
  drill = { en: en.trim(), ar: (ar || '').trim(), tokens: tokenize(en), hintIdx: -1, checked: false, unit: unit || null };
  $('drillUnitTag').textContent = unit ? (unit.label || 'وحدة') : 'اكتب بالإنجليزي';
  $('writeNote').textContent = '';
  $('drillBox').hidden = false;
  $('drillEmpty').hidden = true;
  $('drillAr').textContent = drill.ar || '(مفيش ترجمة عربية)';
  $('drillResult').hidden = true;
  $('drillResult').innerHTML = '';
  $('drillInput').value = '';
  $('drillInput').disabled = false;
  renderDrill();
  startLetterDrill(drill.en);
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
  const len = String($('drillInput').value || '').length;
  // only move on by itself when he is typing forward, never when he is deleting
  syncLetters({ advance: len > lastTypedLen });
  /* the shared keyboard knows the next letter before he does */
  guideKeyboard($('drillInput'), drill.en);
});
$('drillInput').addEventListener('focus', () => {
  if (!drill) return;
  showKeyboard();
  guideKeyboard($('drillInput'), drill.en);
});
$('drillInput').addEventListener('blur', () => guideKeyboard(null));
$('drillInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); checkDrill(); }
});
$('drillSpeakSrc').addEventListener('click', () => drill && speakTracked(drill.en));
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
  startLetterDrill(drill.en);
  $('drillInput').focus();
});
$('drillNext').addEventListener('click', () => {
  const pool = store.state.bank.filter((e) => e.kind === 'sentence' && e.en && !brokenReason(e));
  if (!pool.length) { showReady('sentence'); }
  const pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : randomSentence();
  startDrill({ en: pick.en, ar: pick.ar });
});

/* ---------- letter by letter ---------- */
let letterDrill = null;
let letterHintIdx = -1;
let lastTypedLen = 0;

function letterModeOn() { return store.state.settings.letterMode !== false; }

/** Letter mode mirrors the textarea; full-text mode leaves it as it was. */
function applyDrillMode() {
  const on = letterModeOn();
  $('lettersWrap').hidden = !on;
  $('letterNow').hidden = !on;
  $('letterBarWrap').hidden = !on;
  $('drillCheck').hidden = on;
  $('modeLetters').classList.toggle('primary', on);
  $('modeWords').classList.toggle('primary', !on);
}

function startLetterDrill(text) {
  letterDrill = createLetterDrill(text);
  letterHintIdx = -1;
  lastTypedLen = String($('drillInput').value || '').length;
  applyDrillMode();
  syncLetters();
  guideKeyboard($('drillInput'), text);
}

/** The textarea is the only place he types: the strip is its live mirror. */
function syncLetters(opts) {
  if (!letterDrill || !drill) return;
  // the gap between words is typed for him, so a space he presses himself would
  // land on an already-filled gap: drop the extra before it can count as a mistake
  const box0 = $('drillInput');
  if (letterModeOn() && box0 && / {2,}/.test(box0.value) && !/ {2,}/.test(letterDrill.text)) {
    box0.value = box0.value.replace(/ {2,}/g, ' ');
  }
  let res = syncFromText(letterDrill, box0 ? box0.value : $('drillInput').value);
  // a finished word moves straight on to the next one: the gap between words is
  // filled in for him, so the caret never parks on the word he just finished
  if (letterModeOn() && !res.finished && (!opts || opts.advance !== false) && autoAdvanceWord(letterDrill)) {
    res = syncFromText(letterDrill, $('drillInput').value);
    renderDrill();
  }
  renderLetters();
  syncWordCursor();
  keepLetterInView();
  lastTypedLen = String($('drillInput').value || '').length;
  if (res && res.finished && letterModeOn() && $('drillResult').hidden) finishLetterDrill();
}

/** Type the space between words for him as soon as a word is complete and correct. */
function autoAdvanceWord(L) {
  const box = $('drillInput');
  if (!box || box.disabled) return false;
  let changed = false;
  for (let guard = 0; guard < 3; guard += 1) {
    const nx = nextExpected(L);
    if (!nx || nx.kind !== 'space') break;
    if (String(box.value).length !== L.pos) break;
    if (!L.status.slice(0, L.pos).every((s) => s === 'ok')) break;
    box.value = String(box.value) + nx.ch;
    syncFromText(L, box.value);
    changed = true;
  }
  return changed;
}

/** Keep the word bar under the exercise on the word he is writing right now. */
function syncWordCursor() {
  if (!letterDrill) return;
  const idx = letterDrill.chars.slice(0, letterDrill.pos).filter((c) => c.kind === 'space').length;
  try { setWordCursor(idx); } catch (e) { /* the bar is an aid, never a blocker */ }
}

function keepLetterInView() {
  const strip = $('letterStrip');
  if (!strip) return;
  const cell = strip.querySelector('.lt.cur');
  if (!cell) return;
  const r = cell.getBoundingClientRect();
  const s = strip.getBoundingClientRect();
  if (r.left < s.left || r.right > s.right) {
    strip.scrollLeft += (r.left - s.left) - s.width / 2 + r.width / 2;
  }
}

function letterCellHtml(cell, i) {
  const L = letterDrill;
  const st = L.status[i];
  const isCur = i === L.pos && !L.finished;
  const cls = ['lt', cell.kind === 'space' ? 'space' : '', st, isCur ? 'cur' : '', i === letterHintIdx ? 'reveal' : '']
    .filter(Boolean).join(' ');
  const label = cell.kind === 'space' ? 'مسافة' : cell.ch;
  if (st === 'wrong') {
    return `<span class="${cls}" data-i="${i}" title="الحرف ${i + 1} — انت كتبت ${esc(L.typed[i] || '')} والمطلوب ${esc(label)}"><s>${esc(L.typed[i] || '')}</s><b>${esc(cell.ch)}</b></span>`;
  }
  const shown = cell.kind === 'space' ? '<i>␣</i>' : esc(cell.ch);
  return `<span class="${cls}" data-i="${i}" title="الحرف ${i + 1}">${shown}</span>`;
}

function paintDrillRail(L) {
  const rail = $('drillRail');
  if (!rail) return;
  try {
    const target = L.chars.map((c) => c.ch).join('');
    const typed = L.typed.slice(0, L.pos).join('');
    const rest = target.slice(typed.length);
    const ar = ($('drillAr') && $('drillAr').innerText.trim()) || '';
    // the word the caret is inside right now, not just what is left of the sentence
    let pos = Math.max(0, Math.min(L.pos, target.length));
    const isWordChar = (ch) => /[A-Za-z']/.test(ch || '');
    let onSpace = false;
    // when the caret sits on the gap after a word, the word coming next is the one on duty
    if (pos < target.length && !isWordChar(target[pos])) {
      onSpace = true;
      while (pos < target.length && !isWordChar(target[pos])) pos += 1;
    }
    let wStart = pos;
    let wEnd = pos;
    while (wStart > 0 && isWordChar(target[wStart - 1])) wStart -= 1;
    while (wEnd < target.length && isWordChar(target[wEnd])) wEnd += 1;
    const wordNow = target.slice(wStart, wEnd);
    const typedInWord = Math.max(0, Math.min(pos - wStart, wordNow.length));
    const bank = store.state.bank || [];
    const norm = (x) => String(x || '').trim().toLowerCase();
    const hit = wordNow ? bank.find((e) => norm(e.en) === norm(wordNow)) : null;
    rail.innerHTML = `
      <div class="rail-block">
        <div class="rail-label">الجملة بالإنجليزي</div>
        <div class="rail-en" dir="ltr">${esc(target)}</div>
      </div>
      <div class="rail-block">
        <div class="rail-label">معناها بالمصري</div>
        <div class="rail-ar">${esc(ar || 'اختار جملة من المحصلة عشان يبان معناها هنا')}</div>
      </div>
      <div class="rail-block">
        <div class="rail-label">${onSpace ? 'الكلمة الجاية' : 'الكلمة اللي عليها الدور'}</div>
        <div class="rail-word" dir="ltr">${esc(wordNow || 'خلصت الجملة')}</div>
        <div class="rail-typed" dir="ltr">${esc(wordNow.slice(0, typedInWord))}<b>${esc(wordNow.slice(typedInWord))}</b></div>
        ${wordNow
          ? (hit && hit.ar
            ? `<div class="rail-ar">${esc(hit.ar)}</div>`
            : `<div class="rail-ar rail-missing">مش في محصلتك — ضيفها بعد التمرين عشان تفضل معاك</div>`)
          : ''}
      </div>
      <div class="rail-block">
        <div class="rail-label">فاضل تكتب</div>
        <div class="rail-rest" dir="ltr">${esc(rest.slice(0, 60) || 'خلصت 👏')}</div>
      </div>
      <div class="rail-block">
        <div class="rail-label">التقدّم</div>
        <div class="bar"><i style="width:${Math.round((L.pos / Math.max(1, L.chars.length)) * 100)}%"></i></div>
        <div class="rail-meta">${L.pos} / ${L.chars.length} حرف · أخطاء ${L.mistakes}</div>
      </div>`;
  } catch (e) { /* the rail is an aid: never let it break the drill */ }
}

function renderLetters() {
  if (!letterDrill) return;
  const L = letterDrill;
  const strip = $('letterStrip');
  if (!strip) return;
  strip.innerHTML = L.chars.map((c, i) => letterCellHtml(c, i)).join('');
  const p = letterProgress(L);
  paintDrillRail(L);
  $('letterPos').textContent = `${p.done} / ${p.total}`;
  $('letterMistakes').textContent = `أخطاء: ${L.mistakes}`;
  $('letterBar').style.width = p.pct + '%';
  const now = $('letterNow');
  if (L.finished) {
    now.innerHTML = 'خلصت الجملة كلها 👏';
    return;
  }
  if (L.lastWrong >= 0) {
    const exp = L.chars[L.lastWrong].ch;
    now.innerHTML = `الغلط في الحرف <b>${L.lastWrong + 1}</b>: كتبت <span class="miss">${esc(L.typed[L.lastWrong] || '')}</span> والمطلوب <b>${exp === ' ' ? 'مسافة' : esc(exp)}</b> — صحّحه في الخانة فوق.`;
    return;
  }
  const next = nextExpected(L);
  if (!next) return;
  if (next.kind !== 'space') highlightKey(next.ch);
  const label = next.kind === 'space' ? 'مسافة' : next.kind === 'punct' ? `علامة <b>${esc(next.ch)}</b>` : `<b>${esc(next.ch)}</b>`;
  now.innerHTML = `الحرف الجاي (${L.pos + 1} من ${L.chars.length}): ${label}`;
}

function finishLetterDrill() {
  const L = letterDrill;
  if (!L || !drill) return;
  const score = letterScore(L);
  const total = L.chars.length;
  setMascotMood(moodFor(score));
  const xp = grantDrillRewards(score, L.bestRun, { kind: 'letters', correct: total - L.mistakes, total, weak: [drill.en], label: drill.en });
  const stars = game.scoreStars(score);
  const verdict = score === 100 ? 'حرف بحرف من غير غلطة 👏' : score >= 80 ? 'قريب جدًا' : 'محتاجة مراجعة';
  const missed = L.chars.map((c, i) => ({ c, i })).filter((x) => L.status[x.i] === 'wrong');
  missed.forEach((x) => recordMistake({ correct: x.c.ch === ' ' ? 'مسافة' : x.c.ch, given: L.typed[x.i] || '', prompt: drill.en, source: 'letters' }));
  $('drillResult').innerHTML = `
    <div class="score"><b>${score}%</b><span>${verdict} — ${total} حرف · ${L.mistakes} غلطة · ${L.hints} تلميح</span></div>
    <div class="reward-line">
      <span class="pill ok"><span class="num">+${xp}</span> نقطة</span>
      <span class="pill">${game.starsHTML(stars)}</span>
      ${L.bestRun >= 5 ? `<span class="pill hot">🔥 أطول سلسلة ${L.bestRun}</span>` : ''}
      ${score >= 100 ? '<span class="pill ok">مثالي</span>' : score < 70 ? '<span class="pill bad">-قلب</span>' : ''}
    </div>
    <div class="correct-line" dir="ltr">${esc(drill.en)}</div>
    <div class="diff">${L.chars.map((c, i) => `<span class="${L.status[i] === 'ok' ? 'ok' : 'miss'}">${c.ch === ' ' ? '␣' : esc(c.ch)}</span>`).join('')}</div>
    ${missed.length ? `<div class="status bad">الحروف اللي غلطت فيها: ${missed.map((x) => esc(x.c.ch) + ' (حرف ' + (x.i + 1) + ')').join(' · ')}</div>` : ''}
    <div class="row wrap gap">
      <button class="btn sm" id="letterAgain">جرّب حرف بحرف تاني</button>
      <button class="btn sm" id="drillAgain">جرّب الكلمات تاني</button>
    </div>`;
  $('drillResult').hidden = false;
  $('drillInput').disabled = true;
  addToBank({
    kind: 'sentence', en: drill.en, ar: drill.ar, category: 'كتابة',
    source: 'writing', notes: `حرف بحرف: ${score}% (${L.mistakes} غلطة)`,
  });
  renderStats();
  $('letterAgain')?.addEventListener('click', () => {
    $('drillResult').hidden = true;
    $('drillInput').disabled = false;
    $('drillInput').value = '';
    renderDrill();
    startLetterDrill(drill.en);
    $('drillInput').focus();
  });
  $('drillAgain')?.addEventListener('click', () => {
    $('drillResult').hidden = true;
    $('drillInput').disabled = false;
    $('drillInput').value = '';
    renderDrill();
    startLetterDrill(drill.en);
    $('drillInput').focus();
  });
}

$('modeLetters').addEventListener('click', () => {
  store.state.settings.letterMode = true;
  store.save();
  applyDrillMode();
  syncLetters();
  $('drillInput').focus();
});
$('modeWords').addEventListener('click', () => {
  store.state.settings.letterMode = false;
  store.save();
  applyDrillMode();
  $('drillInput').focus();
});
$('letterStrip').addEventListener('click', (e) => {
  const cell = e.target.closest('[data-i]');
  if (!cell || !letterDrill) return;
  const i = Number(cell.dataset.i);
  letterHint(letterDrill, i);
  letterHintIdx = i;
  renderLetters();
  const ta = $('drillInput');
  ta.focus();
  try { ta.setSelectionRange(i, i); } catch (err) { /* ignore */ }
  setTimeout(() => { letterHintIdx = -1; if (letterDrill) renderLetters(); }, 2200);
});
$('letterHint').addEventListener('click', () => {
  if (!letterDrill || letterDrill.finished) return;
  const ch = letterHint(letterDrill, letterDrill.lastWrong >= 0 ? letterDrill.lastWrong : letterDrill.pos);
  if (!ch) return;
  letterHintIdx = letterDrill.lastWrong >= 0 ? letterDrill.lastWrong : letterDrill.pos;
  renderLetters();
  setTimeout(() => { letterHintIdx = -1; if (letterDrill) renderLetters(); }, 2200);
});

/** The XP, missions, hearts and HUD updates every drill shares. */
function grantDrillRewards(score, combo, info = {}) {
  const g = store.state.game;
  const xp = score >= 100 ? 25 : score >= 80 ? 18 : score >= 60 ? 10 : 3;
  g.counters.drills = (g.counters.drills || 0) + 1;
  if (score === 100) g.counters.perfect = (g.counters.perfect || 0) + 1;
  if (score > (g.bestScore || 0)) g.bestScore = score;
  if (combo > (g.comboBest || 0)) g.comboBest = combo;
  store.save();
  game.award(xp, 'drill');
  game.progressMission('drill');
  if (score >= 80) game.progressMission('drill80');
  if (score === 100) game.progressMission('perfect');
  if (score < 70) game.loseHeart(1); else if (combo >= 3) game.sfx.combo(combo); else game.sfx.correct();
  game.xpFloat(xp);
  game.checkBadges();
  game.renderHud();
  renderWriteBar();
  renderHome();
  recordResult({
    kind: info.kind || 'drill',
    score,
    correct: Number.isFinite(info.correct) ? info.correct : null,
    total: Number.isFinite(info.total) ? info.total : null,
    weak: Array.isArray(info.weak) ? info.weak : [],
    label: info.label || '',
  });
  renderResultsCard();
  return xp;
}

function checkDrill() {
  if (!drill) return;
  const typedRaw = $('drillInput').value.trim();
  if (!typedRaw) { toast('اكتب الترجمة الأول', 'bad'); return; }
  const typed = tokenize(typedRaw);
  const ops = compareWords(drill.tokens, typed);
  const ok = ops.filter((o) => o.type === 'ok').length;
  const score = Math.max(0, Math.round((ok / drill.tokens.length) * 100));
  const wrong = ops.filter((o) => o.type === 'sub' || o.type === 'del');
  wrong.forEach((o) => recordMistake({ correct: o.exp, given: o.got || '', prompt: drill.en, source: 'drill' }));
  const extra = ops.filter((o) => o.type === 'ins');
  const countNote = typed.length < drill.tokens.length
    ? `انت كتبت ${typed.length} كلمة والمطلوب ${drill.tokens.length} — ناقص ${drill.tokens.length - typed.length}`
    : typed.length > drill.tokens.length
      ? `انت كتبت ${typed.length} كلمة والمطلوب ${drill.tokens.length} — زيادة ${typed.length - drill.tokens.length}`
      : `${drill.tokens.length} كلمة زي المطلوب`;

  let run = 0;
  let combo = 0;
  for (const o of ops) {
    if (o.type === 'ok') { run += 1; combo = Math.max(combo, run); } else run = 0;
  }

  const chip = (o) => {
    if (o.type === 'ok') return `<span class="ok">${esc(o.exp)}</span>`;
    if (o.type === 'sub') return `<span class="bad">${esc(o.got)}</span><span class="miss">${esc(o.exp)}</span>`;
    if (o.type === 'del') return `<span class="miss">${esc(o.exp)}</span>`;
    return `<span class="bad">+${esc(o.got)}</span>`;
  };

  setMascotMood(moodFor(score));
  const xp = grantDrillRewards(score, combo, { kind: 'words', correct: ok, total: drill.tokens.length, weak: wrong.map((o) => o.exp), label: drill.en });

  const stars = game.scoreStars(score);
  let unitLine = '';
  if (drill.unit) {
    const u = game.recordUnitScore(drill.unit.id, drill.unit.idx, score);
    const row = u.scores.map((sc) => game.starsHTML(game.scoreStars(sc))).join(' ');
    unitLine = `<div class="unit-stars-line">نجوم الوحدة: <span class="stars-row">${row}</span></div>`;
  }

  const verdict = score === 100 ? 'تمام كده! 👏' : score >= 70 ? 'قريب جدًا' : 'محتاجة مراجعة';
  $('drillResult').innerHTML = `
    <div class="score"><b>${score}%</b><span>${verdict} — ${ok} من ${drill.tokens.length} كلمة صح · ${countNote}</span></div>
    <div class="reward-line">
      <span class="pill ok"><span class="num">+${xp}</span> نقطة</span>
      <span class="pill">${game.starsHTML(stars)}</span>
      ${combo >= 3 ? `<span class="pill hot">🔥 كومبو ${combo}</span>` : ''}
      ${score >= 100 ? '<span class="pill ok">مثالي</span>' : score < 70 ? '<span class="pill bad">-قلب</span>' : ''}
    </div>
    <div class="correct-line" dir="ltr">${esc(drill.en)}</div>
    <div class="diff">${ops.map(chip).join('')}</div>
    ${unitLine}
    ${wrong.length ? `<div class="status bad">الكلمات اللي محتاجة تركيز: ${wrong.map((o) => esc(o.exp) + (o.got ? ' (كتبت: ' + esc(o.got) + ')' : ' (ناقصة)')).join(' · ')}</div>` : ''}
    ${extra.length ? `<div class="status warn">كلمات زيادة مش في الجملة: ${extra.map((o) => esc(o.got)).join(' · ')}</div>` : ''}
    <div class="row wrap gap">
      <button class="btn sm" id="drillSaveWords">أضف الكلمات الغلط للمحصلة</button>
      <button class="btn sm" id="drillAgain">جرّب تاني</button>
      ${drill.unit ? '<button class="btn sm primary" id="drillNextInUnit">الجملة اللي بعدها ←</button>' : ''}
    </div>`;
  $('drillResult').hidden = false;
  $('drillInput').disabled = true;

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
      if (n) { game.award(n * 2, 'words'); game.progressMission('word', n); }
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
  $('drillNextInUnit')?.addEventListener('click', () => {
    const nextIdx = (drill.unit.idx + 1) % 5;
    startUnit(drill.unit.id, nextIdx);
  });
}

$('drillCheck').addEventListener('click', checkDrill);
$('drillFromReady').addEventListener('click', () => {
  const s = randomSentence();
  startDrill({ en: s.en, ar: s.ar });
});
$('drillFromBank').addEventListener('click', () => {
  const pool = store.state.bank.filter((e) => e.en && e.ar && e.kind !== 'story' && !brokenReason(e));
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

/* ================= full test + results ================= */
const quizCfg = { plan: { word: 3, phrase: 1, sentence: 1, story: 0 }, types: ['en2ar', 'ar2en', 'spell'], timer: true };
const QUIZ_KINDS = ['word', 'phrase', 'sentence', 'story'];
let quiz = null;

const KIND_TEXT = { quiz: 'اختبار كامل', words: 'تمرين كلمات', letters: 'حرف بحرف', drill: 'تمرين' };

function fmtWhen(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${mi}`;
}

function renderResultsCard() {
  const el = $('playResults');
  if (!el) return;
  const results = Array.isArray(store.state.results) ? store.state.results : [];
  const s = summarize(results);
  const weak = weakSpots(results, 6);
  if (!results.length) {
    el.innerHTML = `<div class="card">
      <h2>نتائجي <em>Results</em></h2>
      <p class="muted">لسه مفيش نتايج. اعمل اختبار كامل أو تمرين كتابة، وكل نتيجة بتتسجل هنا بتاريخها ودرجتها.</p>
    </div>`;
    return;
  }
  el.innerHTML = `<div class="card">
    <div class="row between wrap">
      <h2>نتائجي <em>Results</em></h2>
      <div class="row wrap gap">
        <span class="pill">${s.count} نتيجة</span>
        <span class="pill ok">متوسط ${s.avg}%</span>
        <span class="pill">أفضل ${s.best}%</span>
        <span class="pill">آخر ${s.last ? s.last.score : 0}%</span>
      </div>
    </div>
    <div class="res-list">
      ${results.slice(0, 12).map((r) => `
        <div class="res-row">
          <span class="res-kind">${esc(KIND_TEXT[r.kind] || r.kind || '')}</span>
          <b class="res-score ${r.score >= 80 ? 'ok' : r.score >= 60 ? '' : 'bad'}">${r.score}%</b>
          <span class="muted">${Number.isFinite(r.correct) && Number.isFinite(r.total) ? `${r.correct}/${r.total}` : ''}</span>
          <span class="muted res-when">${fmtWhen(r.at)}</span>
        </div>`).join('')}
    </div>
    ${weak.length ? `<div class="mt"><b>أكتر حاجة بتغلط فيها:</b> ${weak.map((w) => `<span class="chip bad-chip">${esc(w.word)} ×${w.n}</span>`).join(' ')}</div>` : ''}
  </div>`;
}

function quizPlanTotal() {
  const av = availability(store.state.bank);
  return QUIZ_KINDS.reduce((n, k) => {
    const want = Math.min(Number(quizCfg.plan[k]) || 0, av.by[k] || 0);
    return n + want;
  }, 0);
}

function renderQuizCard() {
  const el = $('playQuiz');
  if (!el) return;
  if (quiz) { renderQuizQuestion(); return; }
  const av = availability(store.state.bank);
  const total = quizPlanTotal();
  const typesOn = quizCfg.types.length;
  const ready = total > 0 && typesOn > 0;
  const kindRows = QUIZ_KINDS.map((k) => {
    const have = av.by[k] || 0;
    const want = Number(quizCfg.plan[k]) || 0;
    const capped = Math.min(want, have);
    return `<div class="quiz-kind-row">
      <span class="quiz-kind-name">${esc(QKIND_LABEL[k])}</span>
      <span class="pill">متاح ${have}</span>
      <input class="input quiz-kind-count" type="number" min="0" max="${have}" value="${capped}" data-kind="${k}" ${have ? '' : 'disabled'}>
      ${want > have ? `<span class="status warn">عندك ${have} بس، فهياخد ${capped}</span>` : ''}
      ${have === 0 ? '<span class="status warn">مفيش عناصر من النوع ده</span>' : ''}
    </div>`;
  }).join('');
  const typeRows = [['en2ar', 'إنجليزي ← عربي'], ['ar2en', 'عربي ← إنجليزي'], ['spell', 'اكتب الكلمة']].map(([t, label]) => `
    <label class="switch"><input type="checkbox" data-type="${t}" ${quizCfg.types.includes(t) ? 'checked' : ''}><span></span>${esc(label)}</label>`).join('');

  el.innerHTML = `<div class="card quiz-card" id="quizCardTop">
    <div class="row between wrap">
      <h2>اختبار كامل <em>Full test</em></h2>
      <span class="pill">${av.total} عنصر جاهز في المحصلة</span>
    </div>
    <p class="muted">اختار أنواع العناصر وعدد الأسئلة من كل نوع، وشكل السؤال، والمؤقت. الاختبار بياخد من محصلتك انت، وبيتصحح سؤال ورا سؤال، وفي الآخر تفصيلة كل غلطة.</p>
    <div class="quiz-builder">
      ${kindRows}
    </div>
    <div class="row wrap gap mt">${typeRows}
      <label class="switch"><input type="checkbox" id="quizTimer" ${quizCfg.timer ? 'checked' : ''}><span></span>مؤقت ٢٠ ثانية للسؤال</label>
    </div>
    <div class="row between wrap mt">
      <div class="status" id="quizTotal">
        ${ready
          ? `إجمالي الأسئلة: <b class="num">${total}</b>`
          : av.total === 0
            ? 'المحصلة فاضية — اترجم أو استورد كلمات الأول، وبعدها الاختبار بيشتغل من محصلتك.'
            : 'اختار نوع سؤال واحد على الأقل وعدد أسئلة أكبر من صفر.'}
      </div>
      <button class="btn primary" id="quizStart" ${ready ? '' : 'disabled'}>ابدأ الاختبار</button>
    </div>
  </div>`;

  el.querySelectorAll('[data-kind]').forEach((inp) => inp.addEventListener('change', () => {
    const k = inp.dataset.kind;
    const have = av.by[k] || 0;
    quizCfg.plan[k] = Math.max(0, Math.min(Number(inp.value) || 0, have));
    renderQuizCard();
  }));
  el.querySelectorAll('[data-type]').forEach((cb) => cb.addEventListener('change', () => {
    const t = cb.dataset.type;
    const set = new Set(quizCfg.types);
    if (cb.checked) set.add(t); else set.delete(t);
    quizCfg.types = ['en2ar', 'ar2en', 'spell'].filter((x) => set.has(x));
    renderQuizCard();
  }));
  $('quizTimer').addEventListener('change', (e) => { quizCfg.timer = e.target.checked; });
  $('quizStart').addEventListener('click', startQuiz);
}

function stopQuizTimer() {
  if (quiz && quiz.timerId) { clearInterval(quiz.timerId); quiz.timerId = null; }
}

function startQuiz() {
  const av = availability(store.state.bank);
  const plan = QUIZ_KINDS
    .map((k) => ({ kind: k, count: Math.min(Number(quizCfg.plan[k]) || 0, av.by[k] || 0) }))
    .filter((x) => x.count > 0);
  const questions = buildQuestions(store.state.bank, { plan, types: quizCfg.types });
  if (!questions.length) { toast('الاختبار محتاج ٣ عناصر على الأقل — ترجم كلمتين أو استورد قائمة، وبعدها ابدأ.', 'bad'); return; }
  quiz = {
    questions, idx: 0, answers: [], combo: 0, bestCombo: 0,
    startedAt: Date.now(), timerId: null, left: 0, locked: false, timed: quizCfg.timer,
  };
  renderQuizQuestion();
}

function startQuestionTimer() {
  stopQuizTimer();
  if (!quiz || !quiz.timed) return;
  quiz.left = 20000;
  const startedAt = Date.now();
  quiz.timerId = setInterval(() => {
    if (!quiz) { clearInterval(quiz.timerId); return; }
    quiz.left = 20000 - (Date.now() - startedAt);
    const bar = $('quizTimerBar');
    if (bar) bar.style.width = Math.max(0, Math.round((quiz.left / 20000) * 100)) + '%';
    if (quiz.left <= 0) {
      stopQuizTimer();
      if (!quiz.locked) answerQuiz('', true);
    }
  }, 100);
}

function renderQuizQuestion() {
  const el = $('playQuiz');
  if (!quiz) { renderQuizCard(); return; }
  const q = quiz.questions[quiz.idx];
  if (!q) { finishQuiz(); return; }
  const total = quiz.questions.length;
  const answered = quiz.answers[quiz.idx];
  const correctSoFar = quiz.answers.filter((x) => x && x.ok).length;
  const choiceHtml = q.choices && q.choices.length
    ? `<div class="quiz-choices">${q.choices.map((c) => {
        let cls = 'quiz-choice';
        if (answered) {
          if (c === q.answer) cls += ' right';
          else if (c === answered.given) cls += ' wrong';
        }
        return `<button class="${cls}" data-choice="${esc(c)}" ${answered ? 'disabled' : ''} dir="${q.answerKind === 'ar' ? 'rtl' : 'ltr'}">${esc(c)}</button>`;
      }).join('')}</div>`
    : `<div class="row gap wrap">
        <input class="input grow" id="quizSpell" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="اكتب الكلمة أو الجملة بالإنجليزي…" ${answered ? 'disabled' : ''} value="${answered ? esc(answered.given) : ''}">
        <button class="btn primary" id="quizSpellOk" ${answered ? 'disabled' : ''}>تحقق</button>
      </div>`;

  el.innerHTML = `<div class="card quiz-card">
    <div class="row between wrap">
      <div class="row gap wrap">
        <span class="pill">سؤال <span class="num">${quiz.idx + 1}</span> / <span class="num">${total}</span></span>
        <span class="pill">${esc(TYPE_LABEL[q.type] || '')}</span>
        <span class="pill ok">صح <span class="num">${correctSoFar}</span></span>
        ${quiz.combo >= 2 ? `<span class="pill hot">🔥 ${quiz.combo}</span>` : ''}
      </div>
      <button class="btn sm" id="quizQuit">اخرج</button>
    </div>
    ${quiz.timed && !answered ? '<div class="quiz-timer"><i id="quizTimerBar" style="width:100%"></i></div>' : ''}
    <div class="quiz-prompt" dir="${q.promptDir}">${esc(q.prompt)}</div>
    ${choiceHtml}
    ${answered ? `<div class="quiz-feedback ${answered.ok ? 'ok' : 'bad'}">
        ${answered.ok ? '✅ صح' : `❌ غلط — الصح: <b dir="${q.answerKind === 'ar' ? 'rtl' : 'ltr'}">${esc(q.answer)}</b>${answered.given ? ` · انت كتبت: <s>${esc(answered.given)}</s>` : ' · الوقت خلص'}`}
      </div>
      <div class="row wrap gap mt">
        <button class="btn primary" id="quizNext">${quiz.idx + 1 >= total ? 'شوف النتيجة' : 'السؤال اللي بعده →'}</button>
      </div>` : ''}
  </div>`;

  if (!answered) {
    el.querySelectorAll('[data-choice]').forEach((b) => b.addEventListener('click', () => answerQuiz(b.dataset.choice)));
    const spell = $('quizSpell');
    if (spell) {
      spell.focus();
      spell.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); answerQuiz(spell.value); } });
      $('quizSpellOk').addEventListener('click', () => answerQuiz(spell.value));
    }
    startQuestionTimer();
  } else {
    stopQuizTimer();
    $('quizNext').addEventListener('click', nextQuestion);
  }
  $('quizQuit').addEventListener('click', () => { stopQuizTimer(); quiz = null; renderQuizCard(); });
}

function answerQuiz(value, timedOut = false) {
  if (!quiz || quiz.locked) return;
  const q = quiz.questions[quiz.idx];
  if (!timedOut && q.type === 'spell' && !String(value || '').trim()) { toast('اكتب إجابتك الأول وبعدها «تحقق»', 'bad'); return; }
  quiz.locked = true;
  stopQuizTimer();
  const res = gradeAnswer(q, value);
  quiz.answers[quiz.idx] = { ...res, timedOut: !!timedOut };
  if (!res.ok) recordMistake({ correct: q.answer, given: value, prompt: q.prompt, source: 'quiz' });
  if (res.ok) {
    quiz.combo += 1;
    if (quiz.combo > quiz.bestCombo) quiz.bestCombo = quiz.combo;
    game.sfx.correct();
    setMascotMood('happy');
  } else {
    quiz.combo = 0;
    setMascotMood('sad');
  }
  renderQuizQuestion();
}

function nextQuestion() {
  if (!quiz) return;
  quiz.idx += 1;
  quiz.locked = false;
  if (quiz.idx >= quiz.questions.length) { finishQuiz(); return; }
  renderQuizQuestion();
}

function finishQuiz() {
  // clear the running quiz first: awarding XP re-renders the home view, and that
  // must not try to draw a question that no longer exists
  const current = quiz;
  quiz = null;
  const total = current.questions.length;
  const answers = current.answers;
  const correct = answers.filter((a) => a && a.ok).length;
  const score = Math.round((correct / total) * 100);
  const wrong = current.questions.filter((q, i) => !(answers[i] && answers[i].ok));
  const ms = Date.now() - current.startedAt;
  const bestCombo = current.bestCombo;
  const questions = current.questions;
  const xp = grantDrillRewards(score, bestCombo, {
    kind: 'quiz', correct, total, weak: wrong.map((q) => q.en), label: 'اختبار كامل',
  });
  setMascotMood(moodFor(score));

  const el = $('playQuiz');
  el.innerHTML = `<div class="card quiz-card quiz-done">
    <div class="score"><b>${score}%</b><span>${correct} من ${total} صح · ${Math.round(ms / 1000)} ثانية · ${xp} نقطة</span></div>
    <div class="reward-line">
      <span class="pill ok"><span class="num">+${xp}</span> نقطة</span>
      <span class="pill">${game.starsHTML(game.scoreStars(score))}</span>
      ${bestCombo >= 3 ? `<span class="pill hot">🔥 أطول سلسلة ${bestCombo}</span>` : ''}
      <span class="pill ${score >= 80 ? 'ok' : score >= 60 ? '' : 'bad'}">${score >= 80 ? 'ممتاز' : score >= 60 ? 'كويس' : 'محتاج مراجعة'}</span>
    </div>
    <div class="quiz-breakdown">
      ${questions.map((q, i) => {
        const a = answers[i] || { ok: false, given: '' };
        return `<div class="qb-row ${a.ok ? 'ok' : 'bad'}">
          <span class="qb-mark">${a.ok ? '✅' : '❌'}</span>
          <div class="qb-body">
            <div class="qb-q" dir="${q.promptDir}">${esc(q.prompt)}</div>
            <div class="qb-a" dir="${q.answerKind === 'ar' ? 'rtl' : 'ltr'}">${esc(q.answer)}</div>
            ${a.ok ? '' : `<div class="qb-got">${a.given ? 'انت: ' + esc(a.given) : 'مفيش إجابة'}</div>`}
          </div>
        </div>`;
      }).join('')}
    </div>
    <div class="row wrap gap mt">
      <button class="btn primary" id="quizAgain">اختبار تاني</button>
      <button class="btn" id="quizClose">قفل</button>
    </div>
  </div>`;
  $('quizAgain').addEventListener('click', () => { quiz = null; startQuiz(); });
  $('quizClose').addEventListener('click', () => { quiz = null; renderQuizCard(); renderResultsCard(); });
  renderResultsCard();
}

/* ================= settings ================= */

/** Show what Google actually said, plus a one-line fix hint. */
function aiErrorHtml(err) {
  const r = aiErrorReport(err);
  const tried = (r.tried && r.tried.length)
    ? `<details class="errTried"><summary>جرّبت ${r.tried.length} ${esc(r.triedLabel || 'طريقة')} — التفاصيل</summary><ul>`
      + r.tried.map((t) => `<li><b>${esc(t.label)}</b> — ${esc(t.detail)}</li>`).join('')
      + '</ul></details>'
    : '';
  return `<div class="errBox">`
    + `<div class="errHead">${esc(r.title)}</div>`
    + (r.message ? `<div class="errMsg" dir="ltr">${esc(r.message)}</div>` : '')
    + (r.hint ? `<div class="errHint">💡 ${esc(r.hint)}</div>` : '')
    + tried
    + '</div>';
}

function showAiError(el, prefix, err) {
  el.className = 'status bad';
  el.innerHTML = (prefix ? `<div class="errLead">${esc(prefix)}</div>` : '') + aiErrorHtml(err);
}
/** The النطق card says where the voice comes from: our clips, or the browser's. */
function renderVoiceLibNote() {
  const el = $('voiceLibNote');
  if (!el) return;
  const lib = libraryStatus();
  if (!lib) { el.textContent = 'بيتأكد من مكتبة الصوت…'; return; }
  if (!lib.count) {
    el.textContent = 'مكتبة الصوت لسه فاضية — الكلام بيتقرا بصوت المتصفح دلوقتي.';
    return;
  }
  const accent = lib.accent === 'en-GB' ? 'بريطاني' : lib.accent === 'en-AU' ? 'أسترالي' : 'أمريكي';
  el.innerHTML = `مكتبة الصوت: <b>${lib.count}</b> ملف جاهز (${accent}) — بتتقدم على صوت المتصفح وبتشتغل أوفلاين. `
    + 'الكلام اللي مش في المكتبة بس هو اللي بيتقرا بصوت المتصفح.';
}

function fillSettings() {
  const s = settings();
  renderVoiceLibNote();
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
  const gi = $('gameInfo');
  if (gi) {
    const info = game.levelInfo();
    const st = game.liveStreak();
    gi.innerHTML = `المستوى <span class="num">${info.level}</span> · <span class="num">${info.total}</span> نقطة · سلسلة <span class="num">${st.n}</span> · أفضل نتيجة <span class="num">${store.state.game.bestScore || 0}%</span>`;
  }
  const stg = $('soundToggle');
  if (stg) stg.checked = settings().sound !== false;
  const data = new Blob([localStorage.getItem('englishlab.v1') || '']).size;
  $('dataStatus').textContent = `${bankStats().total} عنصر محفوظ — حجم البيانات ${(data / 1024).toFixed(1)} كيلوبايت`;
  fillVoices();
  const acc = $('accentSel');
  if (acc) acc.value = s.accent || 'en-US';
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
    showAiError($('aiTestStatus'), 'مش قادر أجيب الموديلات من جوجل — ده اللي رجع بالظبط:', err);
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
      showAiError($('aiTestStatus'), 'المفتاح اتحفظ، بس مش قادر أجيب الموديلات — ده رد جوجل:', err);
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
    showAiError($('aiTestStatus'), 'الاختبار فشل — ده رد المزوّد:', err);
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

const accentSel = $('accentSel');
if (accentSel) {
  accentSel.addEventListener('change', (e) => {
    settings().accent = e.target.value;
    // a hand-picked voice from the other accent would win over the choice, so drop it
    settings().voiceURI = '';
    store.save();
    fillVoices();
    toast('اللهجة اتغيرت لـ ' + e.target.value);
    speak('This is how I sound now.');
  });
}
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

/* ================= GAME: home view ================= */
function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'سهران ليه يا زعيم؟';
  if (h < 12) return 'صباح الخير يا زعيم';
  if (h < 18) return 'مساء الخير يا زعيم';
  return 'ليلتك سعيدة يا زعيم';
}

function renderHome() {
  const host = $('view-play');
  if (!host) return;
  const info = game.levelInfo();
  const st = game.liveStreak();
  const h = game.hearts();
  const g = store.state.game;
  const m = game.missions();
  const nu = game.nextUnit();
  const todayXp = (g.log && g.log[game.todayKey()]) || 0;
  const b = bankStats();

  $('playHero').innerHTML = `
    <div class="game-hero">
      <div class="gh-main">
        <div class="gh-greet"><span>${greeting()} 👋</span>${heroScene()}</div>
        <div class="gh-level">
          <div class="gh-ring" style="--p:${info.pct}">
            <b>${info.level}</b>
            <small>مستوى</small>
          </div>
          <div class="gh-level-info">
            <div class="gh-title">${info.title.icon} ${info.title.name}</div>
            <div class="gh-xpbar"><i style="width:${info.pct}%"></i></div>
            <div class="gh-xptext"><span class="num">${info.into} / ${info.need}</span> نقطة للمستوى <span class="num">${info.level + 1}</span> · إجمالي <span class="num">${info.total}</span></div>
          </div>
        </div>
        <div class="gh-chips">
          <span class="gh-chip hot">🔥 سلسلة <span class="num">${st.n}</span> ${st.active ? '· مكمل النهارده' : st.alive ? '· كمّلها النهارده' : ''}</span>
          <span class="gh-chip">${game.heartsHTML()} <small>${h.n}/${h.max}</small></span>
          <span class="gh-chip">⭐ أفضل نتيجة <span class="num">${g.bestScore || 0}%</span></span>
          <span class="gh-chip"><span class="num">+${todayXp}</span> نقطة النهارده</span>
        </div>
      </div>
      <div class="gh-cta">
        ${nu
          ? `<button class="btn primary big" data-unit="${nu.unit.id}" data-idx="0">▶️ كمّل: ${nu.unit.icon} ${nu.unit.title}</button>`
          : `<button class="btn primary big" data-go="write">▶️ تمرين كتابة جديد</button>`}
        <div class="gh-cta-row">
          <button class="btn" id="heroQuiz">🧪 اختبار كامل</button>
          <button class="btn" data-go="translate">🌐 ترجم</button>
          <button class="btn" data-go="ai">🤖 جمل AI</button>
          <button class="btn" data-go="bank" data-scroll="paste">📥 استيراد JSON</button>
        </div>
      </div>
    </div>`;

  $('heroQuiz')?.addEventListener('click', () => {
    const target = $('quizCardTop') || $('playQuiz');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  renderQuizCard();
  renderResultsCard();

  const doneCount = m.list.filter((x) => x.done).length;
  $('playMissions').innerHTML = `
    <div class="card missions-card">
      <div class="row between">
        <h2>مهام النهارده <em>Daily missions</em></h2>
        <span class="pill ${doneCount === m.list.length ? 'ok' : ''}"><span class="num">${doneCount} / ${m.list.length}</span> ${m.bonus ? '· بونص ✅' : ''}</span>
      </div>
      <div class="missions">
        ${m.list.map((x) => `
          <div class="mission ${x.done ? 'done' : ''}">
            <div class="m-icon">${x.icon}</div>
            <div class="m-body">
              <div class="m-text">${esc(x.text)}</div>
              <div class="m-prog"><i style="width:${Math.round((x.progress / x.target) * 100)}%"></i></div>
              <div class="m-meta"><span class="num">${x.progress} / ${x.target}</span> · <span class="num">+${x.xp}</span> نقطة</div>
            </div>
            <div class="m-state">${x.done ? '✅' : ''}</div>
          </div>`).join('')}
      </div>
    </div>`;

  $('playMap').innerHTML = `
    <div class="card map-card">
      <div class="row between">
        <h2>خريطة التقدم <em>Units</em></h2>
        <span class="pill"><span class="num">${game.UNITS.filter((u) => game.unitState(u).done).length} / ${game.UNITS.length}</span> خلصوا</span>
      </div>
      <div class="map">
        ${mapPathSvg()}
        ${game.UNITS.map((u) => {
          const s = game.unitState(u);
          return `
            <button class="map-node ${s.unlocked ? '' : 'locked'} ${s.done ? 'done' : ''}" data-unit="${u.id}" data-idx="0" ${s.unlocked ? '' : 'disabled'}>
              <span class="mn-icon">${s.unlocked ? u.icon : '🔒'}</span>
              <span class="mn-body">
                <b>${u.n}. ${u.title}</b>
                <small>${s.unlocked ? u.sub : 'بتتفتح في المستوى ' + u.lvl}</small>
                <span class="stars-row">${s.stars.map((n) => game.starsHTML(n, 3)).join('')}</span>
              </span>
              <span class="mn-stars"><span class="num">${s.total}/15</span> ⭐</span>
            </button>`;
        }).join('')}
      </div>
    </div>`;

  const bs = game.badgeState();
  const got = bs.filter((x) => x.on).length;
  $('playBadges').innerHTML = `
    <div class="card badges-card">
      <div class="row between">
        <h2>الشارات <em>Badges</em></h2>
        <span class="pill"><span class="num">${got} / ${bs.length}</span></span>
      </div>
      <div class="badges-grid">
        ${bs.map((x) => `
          <div class="badge ${x.on ? 'on' : ''}" title="${esc(x.desc)}">
            <span class="b-icon">${x.icon}</span>
            <b>${esc(x.name)}</b>
            <small>${esc(x.desc)}</small>
          </div>`).join('')}
      </div>
    </div>`;

  $('playStats').innerHTML = `
    <div class="card">
      <h2>أرقامك <em>Stats</em></h2>
      <div class="stat-grid">
        <div class="stat"><b>${g.bestScore || 0}%</b><small>أفضل نتيجة</small></div>
        <div class="stat"><b>${g.counters.drills || 0}</b><small>تمارين كتابة</small></div>
        <div class="stat"><b>${g.counters.perfect || 0}</b><small>تمارين كاملة</small></div>
        <div class="stat"><b>${g.comboBest || 0}</b><small>أطول كومبو</small></div>
        <div class="stat"><b>${b.total}</b><small>عنصر في المحصلة</small></div>
        <div class="stat"><b>${g.counters.translations || 0}</b><small>ترجمات</small></div>
        <div class="stat"><b>${st.n}</b><small>سلسلة حاليًا</small></div>
        <div class="stat"><b>${g.bestStreak || 0}</b><small>أطول سلسلة</small></div>
        <div class="stat"><b>${g.counters.imported || 0}</b><small>عناصر مستوردة</small></div>
      </div>
    </div>`;

  $('playQuick').innerHTML = `
    <div class="quick-grid">
      <button class="quick" data-go="translate"><span>🌐</span><b>ترجمة</b><small>عربي ↔ إنجليزي</small></button>
      <button class="quick" data-go="bank"><span>📚</span><b>المحصلة</b><small>${b.total} عنصر</small></button>
      <button class="quick" data-go="bank" data-scroll="paste"><span>📥</span><b>استيراد JSON</b><small>الصق واضغط معاينة</small></button>
      <button class="quick" data-go="ai"><span>🤖</span><b>ذكاء اصطناعي</b><small>جمل وقصص</small></button>
      <button class="quick" data-go="write"><span>✍️</span><b>اكتب كلمة بكلمة</b><small>تمرين بالدرجة</small></button>
      <button class="quick" data-go="guide"><span>❓</span><b>الشرح</b><small>كل حاجة في ٥ دقايق</small></button>
    </div>`;
  renderPlan();
  renderWordGameCard();
  renderReport();
  renderChallenge();
  initProgress();
}


function renderWriteBar() {
  const h = game.hearts();
  const note = $('writeNote');
  if (note && h.n <= 0 && !note.textContent) {
    note.className = 'status bad';
    note.textContent = 'القلوب خلصت — كل ' + h.minutes + ' دقيقة يرجع قلب. تقدر تترجم أو تستورد لحد ما ترجع.';
  }
  const g = store.state.game;
  if ($('writeHearts')) $('writeHearts').innerHTML = `${'❤️'.repeat(h.n)}${'🤍'.repeat(h.max - h.n)} <span class="num">${h.n}/${h.max}</span>`;
  if ($('writeBest')) $('writeBest').innerHTML = 'أفضل نتيجة: <span class="num">' + (g.bestScore || 0) + '%</span>';
  if ($('writeCombo')) $('writeCombo').innerHTML = 'أطول كومبو: <span class="num">' + (g.comboBest || 0) + '</span>';
}

function startUnit(unitId, idx = 0) {
  const unit = game.UNITS.find((u) => u.id === unitId);
  if (!unit) return;
  const st = game.unitState(unit);
  if (!st.unlocked) { toast('الوحدة دي بتتفتح في المستوى ' + unit.lvl, 'bad'); return; }
  const list = game.unitSentences(unit);
  const i = Math.max(0, Math.min(4, idx));
  const item = list[i];
  showView('write');
  startDrill({
    en: item.en,
    ar: item.ar,
    unit: { id: unit.id, idx: i, label: unit.icon + ' ' + unit.title + ' · جملة ' + (i + 1) + ' من ٥' },
  });
}

/* play view clicks */
document.getElementById('view-play')?.addEventListener('click', (e) => {
  const unitBtn = e.target.closest('[data-unit]');
  if (unitBtn) {
    game.sfx.click();
    startUnit(unitBtn.dataset.unit, Number(unitBtn.dataset.idx || 0));
    return;
  }
  const go = e.target.closest('[data-go]');
  if (go) {
    game.sfx.click();
    showView(go.dataset.go);
    if (go.dataset.scroll === 'paste') {
      setTimeout(() => {
        const box = document.getElementById('pasteBox');
        if (box) { box.scrollIntoView({ behavior: 'smooth', block: 'center' }); box.focus({ preventScroll: true }); }
      }, 120);
    }
  }
});

/* ================= GAME: paste JSON import ================= */
const SAMPLE_JSON = `[
  { "en": "apple", "ar": "تفاحة" },
  { "word": "book", "translation": "كتاب" },
  { "sentence": "I drink tea every morning.", "meaning": "بشرب شاي كل صباح" },
  { "apple": "تفاحة" }
]`;

let parsedCache = null;

const STATUS_LABEL = {
  new: 'جديد',
  bank: 'موجود في المحصلة',
  text: 'مكرر في نفس النص',
};

function pasteError(msg) {
  $('pasteOut').innerHTML = `<div class="status bad">${esc(msg)}</div>`;
}

function renderPastePreview(items) {
  parsedCache = items;
  const pv = previewItems(items);
  const shown = pv.rows.slice(0, 30);
  const more = pv.rows.length - shown.length;
  const reasons = [];
  if (pv.dupBank) reasons.push(pv.dupBank + ' موجودين في المحصلة بالفعل');
  if (pv.dupText) reasons.push(pv.dupText + ' مكررين جوه نفس النص');
  if (pv.empty) reasons.push(pv.empty + ' من غير إنجليزي ولا عربي');
  if (pv.noAr) reasons.push(pv.noAr + ' من غير ترجمة عربية (هيتضافوا زي ما هما)');

  $('pasteOut').innerHTML = `
    <div class="paste-summary">
      <span class="pill ok"><span class="num">${pv.fresh}</span> هيتضاف</span>
      <span class="pill ${pv.dupBank + pv.dupText ? 'warn' : ''}"><span class="num">${pv.dupBank + pv.dupText}</span> هيتخطى</span>
      <span class="pill"><span class="num">${pv.total}</span> عنصر في النص</span>
    </div>
    ${reasons.length ? `<div class="status">ليه بيتخطى: ${reasons.join(' · ')}</div>` : ''}
    <div class="paste-rows">
      ${shown.map((r) => `
        <div class="paste-row ${r.status}">
          <span class="pr-kind">${r.kind === 'sentence' ? 'جملة' : r.kind === 'story' ? 'قصة' : 'كلمة'}</span>
          <span class="pr-en" dir="ltr">${esc(r.en || '—')}</span>
          <span class="pr-ar">${esc(r.ar || '—')}</span>
          <span class="pr-st">${STATUS_LABEL[r.status] || r.status}</span>
        </div>`).join('')}
      ${more > 0 ? `<div class="status">+ ${more} عنصر كمان مش ظاهرين في المعاينة</div>` : ''}
    </div>
    ${pv.fresh ? `<button class="btn primary mt" data-add="1">أضف ${pv.fresh} عنصر للمحصلة</button>` : '<div class="status warn mt">مفيش جديد يتضاف — كله موجود بالفعل.</div>'}`;
}

function afterImport(res, total) {
  const g = store.state.game;
  g.counters.imports = (g.counters.imports || 0) + 1;
  g.counters.imported = (g.counters.imported || 0) + res.added;
  store.save();
  const xp = Math.min(40, res.added * 2);
  if (res.added) {
    game.award(xp, 'import');
    game.progressMission('import', res.added);
    game.xpFloat(xp);
  }
  game.checkBadges();
  game.renderHud();
  renderBank();
  renderStats();
  renderHome();
  const why = [];
  if (res.reasons.inBank) why.push(res.reasons.inBank + ' موجودين قبل كده');
  if (res.reasons.inText) why.push(res.reasons.inText + ' مكررين في نفس النص');
  if (res.reasons.empty) why.push(res.reasons.empty + ' فاضيين');
  if (res.reasons.noArabic) why.push(res.reasons.noArabic + ' من غير ترجمة');
  $('pasteOut').innerHTML = `
    <div class="paste-summary">
      <span class="pill ok">اتضاف <span class="num">${res.added}</span> عنصر</span>
      <span class="pill ${res.skipped ? 'warn' : ''}">اتخطى <span class="num">${res.skipped}</span></span>
      <span class="pill"><span class="num">${total}</span> في النص</span>
    </div>
    ${why.length ? `<div class="status">اللي اتخطى: ${why.join(' · ')}</div>` : ''}
    ${res.added ? `<div class="status ok"><span class="num">+${xp}</span> نقطة · المحصلة بقت <span class="num">${bankStats().total}</span> عنصر</div>` : ''}`;
  toast(res.added ? 'اتضاف ' + res.added + ' عنصر' : 'مفيش جديد — كله موجود', res.added ? '' : 'bad');
  parsedCache = null;
}

$('pastePreview')?.addEventListener('click', () => {
  try {
    const items = parseJSONText($('pasteBox').value);
    renderPastePreview(items);
    game.sfx.click();
  } catch (err) {
    pasteError(err.message);
  }
});

$('pasteSample')?.addEventListener('click', () => {
  $('pasteBox').value = SAMPLE_JSON;
  $('pasteBox').focus();
});

$('pasteFormat')?.addEventListener('click', () => {
  const box = $('pasteBox');
  try {
    const data = JSON.parse(box.value.trim());
    box.value = JSON.stringify(data, null, 2);
    toast('اتظبط — أسهل في القراية دلوقتي');
  } catch (e) {
    toast('مش قادر يترتب النص — اتأكد من الأقواس والفواصل والعلامات', 'bad');
  }
});

$('pasteClear')?.addEventListener('click', () => {
  $('pasteBox').value = '';
  $('pasteOut').innerHTML = '';
  parsedCache = null;
});

$('pasteFile')?.addEventListener('click', () => $('pasteFileInput')?.click());
$('pasteFileInput')?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    $('pasteBox').value = await file.text();
    const items = parseJSONText($('pasteBox').value);
    renderPastePreview(items);
  } catch (err) {
    pasteError('الملف مش مفهوم: ' + err.message);
  }
  e.target.value = '';
});

$('pasteOut')?.addEventListener('click', (e) => {
  const add = e.target.closest('[data-add]');
  if (!add || !parsedCache) return;
  try {
    const res = applyItems(parsedCache);
    afterImport(res, parsedCache.length);
  } catch (err) {
    pasteError('مش قادر يضيف: ' + err.message);
  }
});

/* ================= GAME: settings + extra wiring ================= */
$('soundBtn')?.addEventListener('click', () => {
  settings().sound = settings().sound === false;
  store.save();
  game.renderHud();
  if (settings().sound) game.sfx.correct();
  toast(settings().sound ? 'الصوت شغال' : 'الصوت مقفول');
});

$('soundToggle')?.addEventListener('change', (e) => {
  settings().sound = e.target.checked;
  store.save();
  game.renderHud();
  if (e.target.checked) game.sfx.correct();
});

$('refillBtn')?.addEventListener('click', () => {
  game.refillHearts();
  game.renderHud();
  renderWriteBar();
  renderHome();
  toast('القلوب رجعت كاملة ❤️');
});

$('drillFromUnit')?.addEventListener('click', () => {
  const nu = game.nextUnit();
  if (!nu) { toast('كل الوحدات المفتوحة خلصت — كمّل مستويات', 'bad'); return; }
  startUnit(nu.unit.id, 0);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('levelUp') && !$('levelUp').hidden) $('levelUp').hidden = true;
});
$('levelUp')?.addEventListener('click', () => { $('levelUp').hidden = true; });


/* ================= sync settings ================= */
function paintSync() {
  const c = syncConfig();
  const on = document.getElementById('syncEnabled');
  if (on) on.checked = !!c.enabled;
  const u = document.getElementById('syncUrl'); if (u) u.value = c.url || '';
  const sec = document.getElementById('syncSecret'); if (sec) sec.value = c.secret || '';
  const n = document.getElementById('syncName'); if (n) n.value = c.name || 'default';
  const st = document.getElementById('syncStatus'); if (st) st.textContent = syncStatusLine();
  paintEnc();
}

function paintEnc() {
  const line = encStatusLine();
  const pill = document.getElementById('encState');
  if (pill) {
    pill.textContent = line.text;
    pill.className = 'pill ' + (line.tone === 'ok' ? 'ok' : line.tone === 'warn' ? 'warn' : 'bad');
  }
  const unlocked = isUnlocked();
  const pass = document.getElementById('encPass');
  const go = document.getElementById('encGo');
  const lock = document.getElementById('encLock');
  if (pass) pass.hidden = unlocked;
  if (go) go.hidden = unlocked;
  if (lock) lock.hidden = !unlocked;
}

function encNote(text) {
  const n = document.getElementById('encNote');
  if (n) n.textContent = text || '';
}

function initSyncUI() {
  const save = document.getElementById('syncSave');
  if (save) {
    save.onclick = () => {
      saveSyncConfig({
        enabled: !!document.getElementById('syncEnabled')?.checked,
        url: (document.getElementById('syncUrl')?.value || '').trim(),
        secret: (document.getElementById('syncSecret')?.value || '').trim(),
        name: (document.getElementById('syncName')?.value || 'default').trim() || 'default',
      });
      paintSync();
      toast('إعدادات التزامن اتحفظت');
    };
  }
  const gen = document.getElementById('syncGen');
  if (gen) {
    gen.onclick = () => {
      const bytes = new Uint8Array(18);
      crypto.getRandomValues(bytes);
      const key = [...bytes].map((b) => b.toString(36).padStart(2, '0')).join('').slice(0, 26);
      const field = document.getElementById('syncSecret');
      if (field) field.value = key;
      saveSyncConfig({ secret: key });
      toast('المفتاح اتولد — انسخه للجهاز التاني');
      paintSync();
    };
  }
  const now = document.getElementById('syncNow');
  if (now) now.onclick = async () => { await syncNow(); paintSync(); };

  /* ---- the passphrase ---- */
  const go = document.getElementById('encGo');
  if (go) {
    go.onclick = async () => {
      const field = document.getElementById('encPass');
      const pass = (field?.value || '').trim();
      if (pass.length < 8) { toast('العبارة قصيرة — ٨ حروف على الأقل', 'bad'); return; }
      const firstTime = !isEncrypted();
      if (firstTime) {
        const okGo = confirm(`العبارة دي هي مفتاح النسخة المشفرة، ومش بتتحفظ في أي مكان.
لو نسيتها: النسخة اللي على السيرفر مش هتتقدر تتفتح تاني، ومفيش استرجاع ولا كلمة سر بديلة.
بياناتك على الجهاز ده مش بتتأثر.

اكتبها في مكان آمن الأول، وبعدين كمل.`);
        if (!okGo) return;
      }
      const label = go.textContent;
      go.disabled = true;
      go.textContent = 'بيفتح…';
      encNote('');
      try {
        const r = await unlockOrSetup(pass);
        if (!r.ok) { toast(r.reason || 'مش عارف أفتح', 'bad'); encNote(r.reason || ''); return; }
        if (field) field.value = '';
        const s = await syncNow({ silent: true });
        paintSync();
        if (s.ok) {
          encNote(s.migrated ? 'اتقفلت النسخة القديمة اللي كانت مكشوفة ✓' : 'التشفير شغال والتزامن تمام ✓');
          toast(s.migrated ? 'اتشفرت النسخة القديمة ✓' : 'التشفير شغال ✓');
        } else if (s.reason === 'not-configured') {
          encNote('التشفير اتظبط — ناقص رابط الـWorker ومفتاحه عشان التزامن يشتغل');
          toast('التشفير اتظبط ✓ — كمّل رابط الـWorker');
        } else {
          encNote(s.reason || '');
        }
      } catch (e) {
        toast('فشل: ' + String(e && e.message || e), 'bad');
      } finally {
        go.disabled = false;
        go.textContent = label || 'فعّل / افتح';
        paintSync();
      }
    };
  }

  const lock = document.getElementById('encLock');
  if (lock) {
    lock.onclick = () => {
      lockNow();
      paintSync();
      encNote('الجهاز ده مقفول — التزامن واقف لحد ما تكتب العبارة تاني');
      toast('اتقفل — التزامن واقف على الجهاز ده');
    };
  }

  const exp = document.getElementById('encExport');
  if (exp) {
    exp.onclick = async () => {
      const label = exp.textContent;
      exp.disabled = true;
      exp.textContent = 'بجهز…';
      try {
        const r = await exportEncrypted();
        encNote(`${r.name} — ${r.from === 'remote' ? 'النسخة اللي على السيرفر' : 'نسخة من الجهاز ده'}`);
        toast('نزلت نسخة مشفرة — احفظها مع العبارة');
      } catch (e) {
        toast(String(e && e.message || e), 'bad');
      } finally {
        exp.disabled = false;
        exp.textContent = label || 'نزّل نسخة مشفرة';
      }
    };
  }

  const restore = document.getElementById('encRestore');
  const file = document.getElementById('encFile');
  if (restore && file) {
    restore.onclick = () => file.click();
    file.onchange = async () => {
      const f = file.files && file.files[0];
      file.value = '';
      if (!f) return;
      if (!confirm('الملف ده هيستبدل النسخة المشفرة اللي على السيرفر. كمل؟')) return;
      try {
        const text = await f.text();
        const r = await restoreEncrypted(text);
        paintSync();
        if (r.locked) {
          encNote('اترفعت — اكتب عبارة المرور اللي الملف ده اتشفر بيها');
          toast('اترفعت — اكتب عبارة المرور بتاعته');
        } else {
          const s = await syncNow({ silent: true });
          encNote(s.ok ? 'اتسترجع ✓' : (s.reason || ''));
          toast(s.ok ? 'اتسترجع ✓' : 'اترفع بس التزامن فيه مشكلة');
        }
      } catch (e) {
        toast(String(e && e.message || e), 'bad');
      }
    };
  }

  paintSync();
}

/* ================= GAME boot ================= */
game.initGame();
initReview();
initNotebook();
initPacks();
initSpeech();
initAudio();
loadLibrary().then(renderVoiceLibNote).catch(() => {});
initSyncUI();
initInstall();
initPwaUI();
if ($('tabs')) $('tabs').dataset.ready = '1';
document.body.dataset.ready = '1';
trackMinutes();
window.__showView = showView;

/* ================= weekly backup ================= */
/* every seven days the app saves a copy to his downloads by itself, and if it has
   been more than fourteen days since the last one it says so out loud */
function maybeAutoBackup() {
  try {
    const st = settings();
    const last = Number(st.lastBackupAt || 0);
    const days = last ? Math.floor((Date.now() - last) / 864e5) : 999;
    if (days >= 14) {
      setTimeout(() => toast(`آخر نسخة احتياطية كانت من ${days} يوم — نزّلت واحدة دلوقتي`, 'bad'), 2600);
    }
    if (days < 7) return;
    exportJSON();
    st.lastBackupAt = Date.now();
    store.save();
    setTimeout(() => toast('نسخة احتياطية أسبوعية نزلت على جهازك', 'ok'), 1800);
  } catch (e) { /* a blocked download must never stop the app */ }
}
maybeAutoBackup();

/* ================= the dock: the OS taskbar under every screen ================= */
/* the dock, in the design's order: the twelve sections, nothing else */
const DOCK_ITEMS = ['play', 'translate', 'train', 'read', 'write', 'practice', 'chat', 'ai', 'review', 'notebook', 'bank', 'games', 'settings'];
function renderDock() {
  const host = $('dock');
  if (!host || host.dataset.wired) return;
  host.innerHTML = `
    ${DOCK_ITEMS.map((id) => {
      const s = SECTIONS.find((x) => x.id === id);
      if (!s) return '';
      return `<button class="dock-app" data-dock="${esc(s.id)}" data-g="${esc(s.glyph)}" title="${esc(s.name)}">
        <span class="dock-art"><svg viewBox="0 0 24 24" aria-hidden="true">${GLYPH[s.glyph] || GLYPH.dashboard}</svg></span>
        <span class="dock-tip">${esc(s.name)}</span>
      </button>`;
    }).join('')}`;
  host.dataset.wired = '1';
  host.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-dock]');
    if (!b) return;
    showView(b.dataset.dock);
  });
}
renderDock();

/* ================= the pinned bars ================= */
/* The top bar and the «رجوع / الرئيسية» row stay put while the work area moves.
   Two things need measuring for that: how tall the pinned rows actually are (so the
   sub-tabs can sit right under them) and whether he has started scrolling (so the
   bar can tighten up on a phone). */
(function pinBars() {
  const root = document.documentElement;
  const bar = document.getElementById('secbar');
  const tabs = document.getElementById('subTabs');
  const measure = () => {
    if (bar && !bar.hidden) root.style.setProperty('--secbar-h', Math.round(bar.getBoundingClientRect().height) + 'px');
    else root.style.setProperty('--secbar-h', '0px');
    if (tabs && !tabs.hidden) root.style.setProperty('--subtabs-h', Math.round(tabs.getBoundingClientRect().height) + 'px');
    else root.style.setProperty('--subtabs-h', '0px');
  };
  const onScroll = (el) => {
    const y = el ? el.scrollTop : window.scrollY;
    root.classList.toggle('scrolled', y > 36);
  };
  window.addEventListener('scroll', () => onScroll(null), { passive: true });
  const mainEl = document.querySelector('main');
  if (mainEl) mainEl.addEventListener('scroll', () => onScroll(mainEl), { passive: true });
  document.addEventListener('el:view', () => { measure(); requestAnimationFrame(measure); });
  window.addEventListener('resize', measure, { passive: true });
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(measure);
    if (bar) ro.observe(bar);
    if (tabs) ro.observe(tabs);
  }
  measure();
  setTimeout(measure, 400);
})();

const hashView = location.hash.slice(1);
if (hashView && SEC_TITLES[hashView]) showView(hashView, { stack: false });
else showView('launcher', { stack: false });
initKeyboard();
initNav();
wireWelcomeButton();
maybeWelcome();
buildMobileNav();
initAiKey();
initGhKey();
initPack();
const kbBtn = $('kbBtn');
if (kbBtn) kbBtn.addEventListener('click', () => toggleKeyboard());
renderHome();
renderWriteBar();
if ($('soundToggle')) $('soundToggle').checked = settings().sound !== false;
if ($('newPerDaySel')) $('newPerDaySel').value = String(settings().newPerDay || 8);

/* guide: every card's "افتح الشاشة" jumps to that screen */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-guide-go]');
  if (!b) return;
  e.preventDefault();
  showView(b.dataset.guideGo);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/* ================= right-click context menu =================
   A Windows-style menu for every surface of the shell. One menu,
   built per target, so the items always match what is under the
   cursor. The browser's own menu never opens inside the app. */
(function initContextMenu() {
  let menu = null;
  let items = [];
  let idx = -1;
  let openFor = null;

  const host = () => {
    if (menu) return menu;
    menu = document.createElement('div');
    menu.id = 'ctxMenu';
    menu.className = 'ctx-menu';
    menu.hidden = true;
    menu.setAttribute('role', 'menu');
    menu.setAttribute('tabindex', '-1');
    document.body.appendChild(menu);
    return menu;
  };

  function close() {
    if (!menu || menu.hidden) return;
    const hadFocus = menu.contains(document.activeElement);
    menu.hidden = true;
    menu.innerHTML = '';
    items = []; idx = -1; openFor = null;
    document.removeEventListener('keydown', onKey, true);
    /* closing with the keyboard puts the cursor back where it was */
    if (hadFocus && opener && document.contains(opener) && opener.focus) {
      try { opener.focus({ preventScroll: true }); } catch (e) {}
    }
    opener = null;
  }

  function paint() {
    const m = host();
    m.innerHTML = items.map((it, i) => (it.sep
      ? '<div class="ctx-sep" role="separator"></div>'
      : `<button class="ctx-item${i === idx ? ' on' : ''}" role="menuitem" data-i="${i}"${it.disabled ? ' disabled' : ''}>
           <span class="ctx-ico" aria-hidden="true">${it.icon || ''}</span>
           <span class="ctx-label">${esc(it.label)}</span>${it.kbd ? `<span class="ctx-kbd">${esc(it.kbd)}</span>` : ''}
         </button>`)).join('');
  }

  let opener = null;

  function open(x, y, list, target) {
    const m = host();
    items = list.filter(Boolean);
    idx = -1;
    openFor = target;
    opener = document.activeElement;
    m.hidden = false;
    paint();
    const pad = 8;
    const r = m.getBoundingClientRect();
    let left = x; let top = y;
    if (left + r.width > innerWidth - pad) left = Math.max(pad, x - r.width);
    if (top + r.height > innerHeight - pad) top = Math.max(pad, y - r.height);
    m.style.left = left + 'px';
    m.style.top = top + 'px';
    document.addEventListener('keydown', onKey, true);
    const first = m.querySelector('.ctx-item:not([disabled])');
    if (first) first.focus({ preventScroll: true });
  }

  function run(i) {
    const it = items[i];
    if (!it || it.disabled || !it.run) return;
    const target = openFor;
    close();
    it.run(target);
  }

  function step(dir) {
    const usable = items.map((it, i) => (it.sep || it.disabled ? -1 : i)).filter((i) => i >= 0);
    if (!usable.length) return;
    const at = usable.indexOf(idx);
    const next = at < 0 ? (dir > 0 ? 0 : usable.length - 1) : (at + dir + usable.length) % usable.length;
    idx = usable[next];
    paint();
    const b = menu.querySelector(`[data-i="${idx}"]`);
    if (b) b.focus({ preventScroll: true });
  }

  function onKey(e) {
    if (!menu || menu.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); step(1); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); step(-1); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); run(idx); return; }
    if (e.key === 'Home') { e.preventDefault(); idx = -1; step(1); return; }
    if (e.key === 'End') { e.preventDefault(); idx = -1; step(-1); }
  }

  menu = null;
  document.addEventListener('contextmenu', (e) => {
    if (!e.target.closest('body')) return;
    e.preventDefault();
    const list = itemsFor(e.target);
    if (!list || !list.length) return;
    open(e.clientX, e.clientY, list, e.target);
  });
  document.addEventListener('pointerdown', (e) => {
    if (!menu || menu.hidden) return;
    /* a right-click fires pointerdown around the same time as contextmenu,
       so only a left click or a touch counts as "clicked outside" */
    if (e.button !== 0) return;
    if (e.target.closest('#ctxMenu')) return;
    close();
  }, true);
  document.addEventListener('scroll', () => close(), true);
  addEventListener('resize', () => close());

  /* a touch screen: a long press opens the same menu, and the browser's own
     long-press menu never appears inside the shell */
  let pressTimer = null;
  document.addEventListener('touchstart', (e) => {
    if (e.target.closest('input, textarea, select')) return;
    const t = e.touches[0];
    const target = e.target;
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => {
      const list = itemsFor(target);
      if (list && list.length) open(t.clientX, t.clientY, list, target);
    }, 550);
  }, { passive: true });
  const cancelPress = () => clearTimeout(pressTimer);
  document.addEventListener('touchend', cancelPress);
  document.addEventListener('touchmove', cancelPress, { passive: true });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#ctxMenu .ctx-item');
    if (!b) return;
    e.preventDefault();
    run(Number(b.dataset.i));
  });

  /* ---------- the menu's own glyphs: one stroke language, no emoji ---------- */
  const MI = {
    refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4h-4"/>',
    image: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 15l4-4 4 4 3-3 4 4"/>',
    theme: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16"/>',
    grid: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2M6.5 6.5l1.5 1.5M16 16l1.5 1.5M17.5 6.5L16 8M8 16l-1.5 1.5"/>',
    info: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8h.01"/>',
    back: '<path d="M14 6l-6 6 6 6"/>',
    home: '<path d="M4 11l8-6 8 6"/><path d="M6 10v9h12v-9"/>',
    minimize: '<path d="M5 12h14"/>',
    maximize: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    open: '<path d="M14 5h5v5"/><path d="M19 5l-8 8"/><path d="M5 9v10h10"/>',
    newwin: '<rect x="3" y="7" width="13" height="13" rx="2"/><path d="M8 3h13v13"/>',
    pin: '<path d="M9 4h6l-1 6 4 3v2H6v-2l4-3z"/><path d="M12 15v5"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    cut: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8 16L18 4M16 16L6 4"/>',
    paste: '<rect x="6" y="5" width="12" height="15" rx="2"/><path d="M9 5V3h6v2"/>',
    selectAll: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/>',
    title: '<path d="M4 7V5h16v2"/><path d="M12 5v14"/><path d="M9 19h6"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
    edit: '<path d="M5 19l1-4 8-8 3 3-8 8z"/><path d="M14 6l2-2 3 3-2 2"/>',
    speak: '<path d="M4 10v4h3l4 3V7L7 10z"/><path d="M15 9a4 4 0 0 1 0 6"/>',
    write: '<path d="M4 19h16"/><path d="M8 15l1-3 7-7 2 2-7 7z"/>',
    star: '<path d="M12 4l2.4 5 5.6.8-4 4 1 5.6-5-2.7-5 2.7 1-5.6-4-4 5.6-.8z"/>',
    swap: '<path d="M4 8h12l-3-3M20 16H8l3 3"/>',
    calendar: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 3v4M16 3v4M4 11h16"/>',
    trash: '<path d="M5 7h14"/><path d="M9 7V5h6v2"/><path d="M7 7l1 12h8l1-12"/>',
  };
  const mi = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${MI[n] || ''}</svg>`;

  /* ---------- the items, per surface ---------- */
  const themeLabel = () => (document.documentElement.dataset.theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي');

  function itemsFor(target) {
    if (target.closest('input[type=checkbox], input[type=radio], input[type=file], input[type=range]')) return shellItems();
    const field = target.closest('input, textarea, [contenteditable="true"]');
    if (field) return fieldItems(field);
    if (target.closest('.dock-app, [data-dock]')) return dockItems(target.closest('.dock-app, [data-dock]'));
    if (target.closest('.secbar')) return windowItems();
    if (target.closest('#bankList .entry')) return entryItems(target.closest('#bankList .entry'));
    if (target.closest('.rail-item')) return railItems(target.closest('.rail-item'));
    const card = target.closest('.card, .hero, .entry, .tile');
    if (card) return cardItems(card);
    return shellItems();
  }

  /* a card or a row: what you can do with the thing under the cursor */
  function cardItems(card) {
    const title = (card.querySelector('h1, h2, h3, .plan-title, .entry-en') || {}).textContent || '';
    const text = (card.innerText || '').trim();
    return [
      { label: 'نسخ نص البطاقة', icon: mi('copy'), run: () => copyText(text) },
      { label: 'نسخ العنوان', icon: mi('title'), run: () => copyText(title.trim()) },
      { sep: true },
      { label: 'تحديث البطاقة', icon: mi('refresh'), run: () => { renderBank(); renderStats(); toast('اتحدّثت'); } },
      { label: 'ابحث عن نصها', icon: mi('search'), run: () => { const b = $('cmdBtn'); if (b) b.click(); } },
    ];
  }

  function shellItems() {
    return [
      { label: 'تحديث', icon: mi('refresh'), kbd: 'F5', run: () => location.reload() },
      { label: 'تغيير الخلفية', icon: mi('image'), run: () => cycleWallpaper() },
      { label: themeLabel(), icon: mi('theme'), run: () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark') },
      { sep: true },
      { label: 'ترتيب الأيقونات', icon: mi('grid'), run: () => { renderHome(); toast('اتظبطت أيقونات الشاشة'); } },
      { label: 'الإعدادات', icon: mi('gear'), run: () => showView('settings') },
      { sep: true },
      { label: 'حول البرنامج', icon: mi('info'), run: () => showAbout() },
    ];
  }

  function windowItems() {
    return [
      { label: 'رجوع', icon: mi('back'), run: () => { const b = $('secBack'); if (b) b.click(); } },
      { label: 'الرئيسية', icon: mi('home'), run: () => showView('launcher', { stack: false }) },
      { sep: true },
      { label: 'تصغير النافذة', icon: mi('minimize'), run: () => { document.body.classList.toggle('win-min'); toast('اتصغرت'); } },
      { label: document.body.classList.contains('win-max') ? 'استعادة الحجم' : 'تكبير النافذة', icon: mi('maximize'), run: () => { document.body.classList.toggle('win-max'); } },
      { sep: true },
      { label: 'إغلاق', icon: mi('close'), kbd: 'Esc', run: () => showView('launcher', { stack: false }) },
    ];
  }

  function dockItems(app) {
    const g = app.dataset.dock || app.dataset.g;
    const pinned = (settings().pinned || []).includes(g);
    return [
      { label: 'فتح', icon: mi('open'), run: () => showView(g) },
      { label: 'فتح في نافذة جديدة', icon: mi('newwin'), run: () => window.open(location.pathname + '#' + g, '_blank') },
      { sep: true },
      { label: pinned ? 'إزالة من الدوك' : 'تثبيت في الدوك', icon: mi('pin'), run: () => {
        const list = new Set(settings().pinned || []);
        if (pinned) list.delete(g); else list.add(g);
        settings().pinned = [...list];
        store.save();
        document.querySelectorAll('.dock-app,[data-dock]').forEach((b) => {
          const id = b.dataset.dock || b.dataset.g;
          b.classList.toggle('pinned', list.has(id));
        });
        toast(pinned ? 'اتشالت من المثبت' : 'اتثبتت في الدوك');
      } },
      { label: 'إغلاق', icon: mi('close'), run: () => showView('launcher', { stack: false }) },
    ];
  }

  function railItems(item) {
    const g = item.dataset.go || item.dataset.view || item.dataset.rail || item.dataset.dock;
    return [
      { label: 'فتح', icon: mi('open'), run: () => g && showView(g) },
      { label: 'نسخ اسم القسم', icon: mi('copy'), run: () => copyText((item.textContent || '').trim()) },
      { sep: true },
      { label: 'أوامر سريعة', icon: mi('search'), kbd: 'Ctrl K', run: () => { const b = $('cmdBtn'); if (b) b.click(); } },
    ];
  }

  function entryItems(card) {
    const entry = store.state.bank.find((x) => x.id === card.dataset.id);
    if (!entry) return shellItems();
    const text = entry.kind === 'story' && entry.lines?.length
      ? entry.lines.map((l) => `${l.en} — ${l.ar}`).join('\n')
      : `${entry.en} — ${entry.ar}`;
    return [
      { label: 'فتح وتعديل', icon: mi('edit'), run: () => openEditEntry(entry) },
      { label: 'اسمعها', icon: mi('speak'), run: () => speak(entry.kind === 'story' && entry.lines ? entry.lines.map((l) => l.en).join('. ') : entry.en) },
      { label: 'اكتبها كلمة بكلمة', icon: mi('write'), run: () => {
        const en = entry.kind === 'story' && entry.lines?.length ? entry.lines[0].en : entry.en;
        const ar = entry.kind === 'story' && entry.lines?.length ? entry.lines[0].ar : entry.ar;
        showView('write');
        startDrill({ en, ar });
      } },
      { label: entry.starred ? 'شيل من المفضلة' : 'ضيف للمفضلة', icon: mi('star'), run: () => { entry.starred = !entry.starred; store.save(); renderBank(); } },
      { sep: true },
      { label: 'نسخ النص', icon: mi('copy'), kbd: 'Ctrl C', run: () => copyText(text) },
      { label: 'نسخ الكلمة وترجمتها', icon: mi('swap'), run: () => copyText(`${entry.en} — ${entry.ar}`) },
      { sep: true },
      { label: 'إضافة للمراجعة', icon: mi('calendar'), run: () => {
        if (!store.state.srs || typeof store.state.srs !== 'object') store.state.srs = {};
        store.state.srs[entry.id] = { stage: 'learning', due: new Date().toISOString().slice(0, 10), interval: 0, ease: 2.5, reps: 0, lapses: 0, last: '' };
        store.save();
        toast('ضفته لمراجعة النهاردة');
      } },
      { label: 'حذف', icon: mi('trash'), run: () => {
        if (!confirm('تمسح العنصر ده؟')) return;
        store.state.bank = store.state.bank.filter((x) => x.id !== entry.id);
        store.save(); renderBank(); toast('اتمسح');
      } },
    ];
  }

  function fieldItems(field) {
    return [
      { label: 'قص', icon: mi('cut'), kbd: 'Ctrl X', run: () => document.execCommand('cut') },
      { label: 'نسخ', icon: mi('copy'), kbd: 'Ctrl C', run: () => document.execCommand('copy') },
      { label: 'لصق', icon: mi('paste'), kbd: 'Ctrl V', run: async () => {
        try {
          const t = await navigator.clipboard.readText();
          if (document.activeElement !== field) field.focus();
          document.execCommand('insertText', false, t);
        } catch (err) {
          toast('المتصفح مانع الوصول للحافظة — استخدم Ctrl+V');
        }
      } },
      { sep: true },
      { label: 'تحديد الكل', icon: mi('selectAll'), kbd: 'Ctrl A', run: () => { field.focus(); field.select ? field.select() : document.execCommand('selectAll'); } },
    ];
  }

  function copyText(text) {
    navigator.clipboard.writeText(text).then(() => toast('اتنسخ')).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('اتنسخ'); } catch (e) { toast('مقدرتش أنسخ'); }
      ta.remove();
    });
  }

  const WALLS = ['', 'wall-2', 'wall-3'];
  function cycleWallpaper() {
    const cur = document.documentElement.dataset.wall || '';
    const next = WALLS[(WALLS.indexOf(cur) + 1) % WALLS.length];
    if (next) document.documentElement.dataset.wall = next; else delete document.documentElement.dataset.wall;
    settings().wall = next || '';
    store.save();
    toast('اتغيرت الخلفية');
  }

  function showAbout() {
    const card = document.createElement('div');
    card.className = 'modal ctx-about';
    card.innerHTML = `<div class="modal-card">
      <div class="row between"><b>English Lab</b><button class="btn sm" id="aboutClose">تمام</button></div>
      <p class="muted">مصمم إنجليزيتك — تطبيق ويب شغال على جهازك، وكل بياناتك محفوظة عندك.</p>
      <p class="muted">${esc(String(store.state.bank?.length || 0))} عنصر في المحصلة</p>
    </div>`;
    document.body.appendChild(card);
    const done = () => card.remove();
    card.querySelector('#aboutClose').onclick = done;
    card.addEventListener('click', (e) => { if (e.target === card) done(); });
  }

  /* pinned apps keep their mark after a reload */
  const pins = settings().pinned || [];
  if (pins.length) {
    document.querySelectorAll('.dock-app,[data-dock]').forEach((b) => {
      const id = b.dataset.dock || b.dataset.g;
      if (pins.includes(id)) b.classList.add('pinned');
    });
  }
})();
