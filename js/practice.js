// practice.js — «الجلسة»: a standalone work session over his own words.
// One word at a time: the Arabic is in front of him, he types the English, and a word
// he finishes leaves the queue for good (unless he asks for it back). The clock, the
// target and the finished words all survive a reload, and a word can never be counted twice.
import { store, esc, toast, speak } from './core.js';
import { guide as guideKeyboard } from './keyboard.js';
import { hasKey, chatText, providerLabel, currentConfig } from './ai.js';
import { wordMeaning } from './translate.js';

const $ = (id) => document.getElementById(id);

/* Written IPA comes from CMUdict only (data/ipa.json, built by scripts/build-ipa.mjs).
   A word the dictionary does not list gets nothing — never a guessed transcription. */
let ipaMap = null;
let ipaLoading = false;
function ipaOf(word) {
  if (!ipaMap) return '';
  const w = String(word || '').toLowerCase().trim();
  if (!w) return '';
  if (ipaMap[w]) return ipaMap[w];
  /* a phrase is only spelled out from the dictionary's own entries — if any word in it
     is missing, the whole phrase stays without IPA rather than guessing */
  const rawParts = String(word).trim().split(/[\s\-/]+/).filter(Boolean);
  if (rawParts.length < 2) return '';
  const got = rawParts.map((part) => {
    const low = part.toLowerCase();
    if (ipaMap[low]) return ipaMap[low];
    /* an acronym like API or GPU is read letter by letter, and the letter names come
       from the dictionary too — anything else stays blank */
    if (/^[A-Z]{2,5}$/.test(part)) {
      const letters = part.toLowerCase().split('').map((ch) => ipaMap[ch]);
      if (letters.every(Boolean)) return letters.join('');
    }
    return '';
  });
  if (got.some((x) => !x)) return '';
  return got.join(' ');
}
const AR_V = {
  'iː': 'ي', 'i': 'ي', 'ɪ': 'ي', 'e': 'ي', 'ɛ': 'ي', 'eɪ': 'ي', 'æ': 'ا', 'a': 'ا', 'ɑː': 'ا', 'ɑ': 'ا',
  'ʌ': 'ا', 'ə': 'ِ', 'ɜː': 'ر', 'ɜ': 'ر', 'ɝ': 'ر', 'ɚ': 'ر', 'ɒ': 'و', 'ɔː': 'و', 'ɔ': 'و', 'oʊ': 'و', 'o': 'و',
  'uː': 'و', 'u': 'و', 'ʊ': 'و', 'aɪ': 'اي', 'aʊ': 'او', 'ɔɪ': 'وي', 'ɪə': 'ير', 'eə': 'ير', 'ʊə': 'ور',
};
const AR_C = {
  p: 'پ', b: 'ب', t: 'ت', d: 'د', k: 'ك', 'ɡ': 'ج', g: 'ج', f: 'ف', v: 'ڤ', 'θ': 'ث', 'ð': 'ذ',
  s: 'س', z: 'ز', 'ʃ': 'ش', 'ʒ': 'چ', 'tʃ': 'تش', 'dʒ': 'ج', m: 'م', n: 'ن', 'ŋ': 'نج', l: 'ل',
  'ɹ': 'ر', r: 'ر', j: 'ي', w: 'و', h: 'ه', 'ʔ': 'ء',
};
const AR_KEYS = [...Object.keys(AR_V), ...Object.keys(AR_C)].sort((a, b) => b.length - a.length);

/** The IPA in Arabic letters, the way he would say it out loud («براند»، «جاردريل»).
    A reading aid built from the dictionary's own transcription; the IPA itself stays
    behind a toggle for anyone who reads it. */
export function arabicPron(ipa) {
  const src = String(ipa || '').replace(/[/ˈˌ]/g, '').trim();
  let out = '';
  let i = 0;
  while (i < src.length) {
    const hit = AR_KEYS.find((k) => src.startsWith(k, i));
    if (!hit) { i += 1; continue; }
    out += AR_V[hit] || AR_C[hit];
    i += hit.length;
  }
  out = out.replace(/ِ+/g, 'ِ').replace(/^ِ|ِ$/g, '');
  out = out.replace(/(.)\1+/g, '$1');
  return out;
}

async function ensureIpa() {
  if (ipaMap || ipaLoading) return;
  ipaLoading = true;
  try {
    const res = await fetch('data/ipa.json');
    if (res.ok) ipaMap = await res.json();
  } catch (e) { /* offline or blocked: the page still works, just without IPA */ }
  ipaLoading = false;
  if (ipaMap) renderPractice();
}

const DEFAULT = {
  target: 10, minutes: 0, queue: [], done: [], skipped: [],
  startedAt: 0, pausedAt: 0, pausedTotal: 0,
  ok: 0, miss: 0, fastest: null, finished: null, active: false,
  activeMs: 0, lastKeyAt: 0, lastTick: 0, hidden: false, explain: {}, sent: {}, pick: {}, own: {},
};

function st() {
  const s = store.state;
  if (!s.practice || typeof s.practice !== 'object') s.practice = JSON.parse(JSON.stringify(DEFAULT));
  for (const k of Object.keys(DEFAULT)) if (s.practice[k] === undefined) s.practice[k] = DEFAULT[k];
  if (!Array.isArray(s.practice.queue)) s.practice.queue = [];
  if (!Array.isArray(s.practice.done)) s.practice.done = [];
  return s.practice;
}

const bankWords = () => (store.state.bank || []).filter((e) => e.kind === 'word' && e.en && e.ar);
const byId = (id) => (store.state.bank || []).find((e) => e.id === id);

function save() { store.save(); }

/* ---------- the clock: elapsed minus every pause ---------- */
function elapsedMs(p) {
  if (!p.startedAt) return 0;
  const now = Date.now();
  const pausedNow = p.pausedAt ? now - p.pausedAt : 0;
  return Math.max(0, now - p.startedAt - (p.pausedTotal || 0) - pausedNow);
}
function mmss(ms) {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

let ticker = null;
function startTicker() {
  stopTicker();
  ticker = setInterval(() => {
    const p = st();
    const clock = $('prClock');
    if (clock) clock.textContent = mmss(elapsedMs(p));
    if (p.active && p.minutes > 0 && elapsedMs(p) >= p.minutes * 60000) { finishSession('time'); return; }
    /* focused time only counts while he is actually typing: 30s without a key is idle */
    if (p.active && !p.pausedAt) {
      const now = Date.now();
      const dt = now - (p.lastTick || now);
      if (now - (p.lastKeyAt || now) <= 30000) p.activeMs = (p.activeMs || 0) + dt;
      p.lastTick = now;
      const fp = $('prFocus');
      if (fp) fp.textContent = mmss(p.activeMs || 0);
      /* the focused counter has to survive a reload without writing the whole state every tick */
      if (!p._saveTick || now - p._saveTick > 5000) { p._saveTick = now; save(); }
    }
  }, 500);
}
function stopTicker() { if (ticker) { clearInterval(ticker); ticker = null; } }

/* ---------- the page ---------- */
export function renderPractice() {
  const hero = $('practiceStats');
  const words = bankWords();
  const sentences = (store.state.bank || []).filter((e) => e.kind === 'sentence').length;
  const phrases = (store.state.bank || []).filter((e) => e.kind === 'phrase').length;
  if (hero) {
    hero.innerHTML = `
      <span class="pill">كلمات <b>${words.length}</b></span>
      <span class="pill">جمل <b>${sentences}</b></span>
      <span class="pill">عبارات <b>${phrases}</b></span>`;
  }
  const p = st();
  const card = $('practiceCard');
  if (!card) return;
  if (p.finished) renderSummary(card, p);
  else if (p.active && p.queue.length) renderSession(card, p);
  else renderSetup(card, p);
  renderList();
}

function renderSetup(card, p) {
  stopTicker();
  const words = bankWords();
  const openDone = (p.done || []).length;
  card.innerHTML = `
    <div class="plan-head"><span class="plan-title">ابدأ جلسة <em>Start a session</em></span>
      <span class="pill">${words.length} كلمة جاهزة</span></div>
    <p class="muted">كل كلمة بتكتبها صح بتخرج من الجلسة ومش بترجع تاني غير لما تطلبها. الساعة بتقف لما توقف، والتارجت انت اللي تحدده.</p>
    ${openDone ? `<div class="row gap wrap mt"><span class="pill ok">عندك ${openDone} كلمة خلصتها في جلسة قبل كده</span><button class="btn sm" id="prResumeOld">كمّل على اللي خلصته</button></div>` : ''}
    <div class="row gap wrap mt">
      <label class="field"><span>التارجت <em>words</em></span>
        <select class="input" id="prTarget">
          ${[5, 10, 20, 30].map((n) => `<option value="${n}" ${p.target === n ? 'selected' : ''}>${n} كلمة</option>`).join('')}
          <option value="0" ${p.target === 0 ? 'selected' : ''}>كل الكلمات (${words.length})</option>
        </select>
      </label>
      <label class="field"><span>الوقت <em>time</em></span>
        <select class="input" id="prMinutes">
          <option value="0" ${!p.minutes ? 'selected' : ''}>من غير وقت</option>
          <option value="5" ${p.minutes === 5 ? 'selected' : ''}>٥ دقايق</option>
          <option value="10" ${p.minutes === 10 ? 'selected' : ''}>١٠ دقايق</option>
          <option value="15" ${p.minutes === 15 ? 'selected' : ''}>١٥ دقيقة</option>
        </select>
      </label>
      <button class="btn primary" id="prStart">ابدأ الجلسة</button>
      <button class="btn" id="prPickSome">جرّب ٥ كلمات بس</button>
    </div>`;
  $('prStart').onclick = () => begin(Number($('prTarget').value), Number(($('prMinutes') || {}).value || 0));
  $('prPickSome').onclick = () => begin(5, 0);
  const old = $('prResumeOld');
  if (old) old.onclick = () => { p.finished = null; p.active = true; save(); renderPractice(); };
}

function begin(target, minutes) {
  const p = st();
  const pool = bankWords();
  if (!pool.length) { toast('مفيش كلمات في المحصلة — احفظ كام كلمة الأول', 'bad'); return; }
  const want = target > 0 ? target : pool.length;
  const ids = pool.map((e) => e.id).filter((id) => !(p.done || []).some((d) => d.id === id));
  /* shuffled, never repeated inside one session */
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  p.queue = ids.slice(0, Math.max(1, Math.min(want, ids.length)));
  p.done = [];
  p.skipped = [];
  p.target = target;
  p.minutes = minutes || 0;
  p.startedAt = Date.now();
  p.activeMs = 0;
  p.lastKeyAt = Date.now();
  p.lastTick = Date.now();
  p.pausedAt = 0;
  p.pausedTotal = 0;
  p.ok = 0;
  p.miss = 0;
  p.fastest = null;
  p.finished = null;
  p.active = true;
  p.wordAt = Date.now();
  save();
  renderPractice();
}

/* ---------- «اشرحها»: what the word means and how it is used ----------
   With a key saved the model writes it; with no key (or when the call fails) the
   built-in dictionary answers instead, and the panel always says which one answered.
   Answers are cached per word, so the second open is instant, and none of this ever
   touches the typing field: it only fills the panel under it. */
const EXPLAIN_WAIT_MS = 12000;

function explainPrompt(word) {
  return `Explain the English word "${word}" to an Arabic-speaking absolute beginner.
Reply in Egyptian Arabic as plain text, exactly three short lines:
المعنى: the meaning in a few words.
مثال: one short English sentence with the word, then " = " and its Arabic translation.
استعمال: one short line on when people use it.
No title, no notes, no markdown.`;
}

async function fetchExplain(word) {
  const p = st();
  const key = String(word || '').toLowerCase().trim();
  if (!key) return null;
  if (p.explain && p.explain[key] && p.explain[key].text) return p.explain[key];
  const entry = byId(p.queue[0]);
  let out = null;
  if (hasKey()) {
    try {
      const text = await Promise.race([
        chatText(explainPrompt(word), {
          system: 'You are a patient English teacher for Egyptian Arabic speakers. Short, simple, everyday language.',
          maxTokens: 400,
          temperature: 0.3,
        }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), EXPLAIN_WAIT_MS)),
      ]);
      const clean = String(text || '').trim();
      if (clean) out = { text: clean, engine: providerLabel(currentConfig().provider), at: Date.now() };
    } catch (e) { out = null; }
  }
  if (!out) {
    const wm = await wordMeaning(word).catch(() => ({ ar: '', engine: 'none' }));
    const ar = (entry && entry.ar) || wm.ar || '';
    const lines = [];
    if (ar) lines.push('المعنى: ' + ar);
    if (wm.ar && ar && wm.ar !== ar) lines.push('معنى تاني: ' + wm.ar);
    if (entry && entry.example_en) {
      lines.push('مثال: ' + entry.example_en + (entry.example_ar ? ' = ' + entry.example_ar : ''));
    } else {
      lines.push('مثال: مفيش مثال محفوظ للكلمة دي — اكتبها في جملة من عندك.');
    }
    out = { text: lines.join('\n'), engine: 'القاموس', at: Date.now(), needsKey: !hasKey() };
  }
  p.explain = p.explain || {};
  p.explain[key] = out;
  save();
  return out;
}

function showExplain(word, data) {
  const panel = $('prExplainPanel');
  const btn = $('prExplain');
  if (!panel || !data) return;
  const body = String(data.text || '').split('\n').map((l) => l.trim()).filter(Boolean)
    .map((l) => `<div class="pr-explain-line">${esc(l)}</div>`).join('');
  panel.innerHTML = `<div class="pr-explain-head">
      <span class="pill pr-engine" title="مين اللي جاوب">${esc(data.engine || 'القاموس')}</span>
      <span class="pr-explain-word" dir="ltr">${esc(word)}</span>
    </div>${body}
    ${data.needsKey ? '<div class="pr-needkey"><span>الشرح الكامل (امتى تستعملها وفرقها عن اللي زيها) محتاج مفتاح AI.</span><button class="btn sm pr-go-settings" data-go="settings">افتح الإعدادات</button></div>' : ''}`;
  panel.hidden = false;
  delete panel.dataset.loading;
  wireSettings(panel);
  if (btn) { btn.setAttribute('aria-expanded', 'true'); btn.classList.add('on'); }
  /* bring the answer into view without touching the typing field */
  try { panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* older engines */ }
}

async function openExplain(word) {
  const panel = $('prExplainPanel');
  const btn = $('prExplain');
  if (!panel || !btn) return;
  if (!panel.hidden && !panel.dataset.loading) {
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    btn.classList.remove('on');
    return;
  }
  const cached = (st().explain || {})[String(word).toLowerCase().trim()];
  if (cached && cached.text) { showExplain(word, cached); return; }
  panel.hidden = false;
  panel.dataset.loading = '1';
  panel.innerHTML = '<div class="pr-explain-load"><span class="pr-dots"></span> بجيب الشرح…</div>';
  btn.setAttribute('aria-expanded', 'true');
  btn.classList.add('on');
  const data = await fetchExplain(word);
  if (!data) {
    delete panel.dataset.loading;
    panel.innerHTML = '<div class="pr-explain-load">مش قادر أجيب الشرح دلوقتي — جرّب تاني.</div>';
    return;
  }
  /* he may have moved to another word while we waited: only paint this one if it is still up */
  const nowWord = String((byId(st().queue[0]) || {}).en || '').toLowerCase().trim();
  if (nowWord === String(word).toLowerCase().trim()) showExplain(word, data);
}

/* ---------- «جملة»: three graded sentences, pick one, or write your own ----------
   Words only. With a key the model writes three graded sentences and splits each into
   parts; with no key the sentences he already has (his saved example, or any sentence in
   his bank that uses the word) stand in, and the panel says which source answered.
   Everything is cached per word, and the typing field is never touched. */
const SENT_WAIT_MS = 20000;
const SENT_LEVELS = ['سهلة', 'متوسطة', 'استعمال حقيقي'];

function pickJSON(text) {
  let t = String(text || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  const a = t.indexOf('{');
  const z = t.lastIndexOf('}');
  if (a >= 0 && z > a) t = t.slice(a, z + 1);
  try { return JSON.parse(t); } catch (e) { return null; }
}

function sentPrompt(word, ar) {
  return `Give three example sentences for the English word "${word}" (Arabic meaning: ${ar}) for an Egyptian Arabic speaker learning English.
Easy first, then medium, then how people really say it.
Reply with JSON only, no markdown, exactly this shape:
{"items":[{"level":"سهلة","en":"...","ar":"...","parts":[{"en":"I","role":"فاعل"},{"en":"save","role":"فعل"}]},{"level":"متوسطة","en":"...","ar":"...","parts":[]},{"level":"استعمال حقيقي","en":"...","ar":"...","parts":[]}]}
Every sentence must contain the word exactly as written. Parts must list every word of the sentence in order, with its role in Arabic (فاعل، فعل، مفعول به، حرف جر، صفة، ظرف، أداة، ضمير).`;
}

function normalItems(raw) {
  const list = (raw && Array.isArray(raw.items) ? raw.items : []).filter((it) => it && it.en);
  return list.slice(0, 3).map((it, i) => ({
    level: String(it.level || SENT_LEVELS[i] || '').trim(),
    en: String(it.en).trim(),
    ar: String(it.ar || '').trim(),
    parts: (Array.isArray(it.parts) ? it.parts : []).filter((p) => p && p.en).map((p) => ({ en: String(p.en), role: String(p.role || '') })),
  }));
}

/* what he already has: his saved example, then any saved sentence that uses the word */
function libraryItems(entry) {
  const word = String(entry.en || '').toLowerCase();
  const out = [];
  if (entry.example_en) out.push({ level: 'من مكتبتك', en: entry.example_en, ar: entry.example_ar || '', parts: [] });
  const re = new RegExp('(^|[^a-z])' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z]|$)', 'i');
  for (const e of (store.state.bank || [])) {
    if (out.length >= 3) break;
    if (!e || e.id === entry.id || !e.en || !re.test(e.en)) continue;
    if (e.kind !== 'sentence' && e.kind !== 'phrase') continue;
    if (out.some((x) => x.en === e.en)) continue;
    out.push({ level: 'من مكتبتك', en: e.en, ar: e.ar || '', parts: [] });
  }
  return out;
}

async function fetchSent(entry) {
  const p = st();
  const key = String(entry.en || '').toLowerCase().trim();
  if (!key) return null;
  if (p.sent && p.sent[key] && p.sent[key].items) return p.sent[key];
  let out = null;
  if (hasKey()) {
    try {
      const text = await Promise.race([
        chatText(sentPrompt(entry.en, entry.ar || ''), {
          system: 'You write example sentences for Egyptian Arabic learners of English. Plain JSON only.',
          maxTokens: 900,
          temperature: 0.4,
        }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), SENT_WAIT_MS)),
      ]);
      const items = normalItems(pickJSON(text));
      if (items.length) out = { items, engine: providerLabel(currentConfig().provider), at: Date.now() };
    } catch (e) { out = null; }
  }
  if (!out) {
    const items = libraryItems(entry);
    out = { items, engine: 'من مكتبتك', at: Date.now(), empty: items.length === 0 };
  }
  p.sent = p.sent || {};
  p.sent[key] = out;
  save();
  return out;
}

function chosenOf(entry) {
  if (!entry) return null;
  const key = String(entry.en || '').toLowerCase().trim();
  const pack = (st().sent || {})[key];
  if (!pack || !pack.items || !pack.items.length) return null;
  const i = Number((st().pick || {})[key] || 0);
  return pack.items[i] || pack.items[0];
}

function paintChosen(entry) {
  const box = $('prChosen');
  if (!box) return;
  const s = chosenOf(entry);
  if (!s) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = `<span class="pr-chosen-lbl">جملتك</span>
    <span class="pr-chosen-en" dir="ltr">${esc(s.en)}</span>
    ${s.ar ? `<span class="pr-chosen-ar">${esc(s.ar)}</span>` : ''}
    <button class="btn sm ghost" id="prChosenSay" title="اسمع الجملة">🔊</button>`;
  const say = $('prChosenSay');
  if (say) say.onclick = () => speak(s.en);
}

function showSent(entry, data) {
  const panel = $('prSentPanel');
  const btn = $('prSentBtn');
  if (!panel || !data) return;
  const key = String(entry.en || '').toLowerCase().trim();
  const picked = Number((st().pick || {})[key] || 0);
  const items = (data.items || []).map((it, i) => `
    <button class="pr-sent-item${i === picked ? ' on' : ''}" data-sent="${i}">
      <span class="pr-sent-head"><span class="pr-sent-level">${esc(it.level || '')}</span>${i === picked ? '<span class="pr-sent-tick">✓ مختارة</span>' : ''}</span>
      <span class="pr-sent-en" dir="ltr">${esc(it.en)}</span>
      ${it.ar ? `<span class="pr-sent-ar">${esc(it.ar)}</span>` : ''}
      ${it.parts && it.parts.length ? `<span class="pr-parts">${it.parts.map((p) => `<span class="pr-part"><b dir="ltr">${esc(p.en)}</b><i>${esc(p.role)}</i></span>`).join('')}</span>` : ''}
    </button>`).join('');
  const own = (st().own || {})[key];
  panel.innerHTML = `<div class="pr-explain-head">
      <span class="pill pr-engine" title="مين اللي كتب الجمل">${esc(data.engine || '')}</span>
      <span class="pr-explain-word" dir="ltr">${esc(entry.en)}</span>
    </div>
    ${items || `<div class="pr-needkey"><span>مفيش جمل محفوظة للكلمة دي. حط مفتاح AI وأنا هجيب ٣ جمل متدرجة، أو اكتب جملتك انت تحت.</span><button class="btn sm pr-go-settings" data-go="settings">افتح الإعدادات</button></div>`}
    <div class="pr-own">
      <div class="pr-own-lbl">أو اكتب جملتك انت:</div>
      <div class="row gap wrap">
        <input class="input grow" id="prOwnIn" dir="ltr" autocomplete="off" spellcheck="false" placeholder="اكتب جملة فيها الكلمة…" value="${own ? esc(own.text) : ''}">
        <button class="btn sm" id="prOwnCheck">صحّحها</button>
      </div>
      <div class="pr-own-out" id="prOwnOut">${own && own.verdict ? esc(own.verdict) : ''}</div>
    </div>`;
  panel.hidden = false;
  delete panel.dataset.loading;
  if (btn) { btn.setAttribute('aria-expanded', 'true'); btn.classList.add('on'); }
  panel.querySelectorAll('[data-sent]').forEach((b) => {
    b.onclick = () => {
      const s = st();
      s.pick = s.pick || {};
      s.pick[key] = Number(b.dataset.sent) || 0;
      save();
      showSent(entry, data);
      paintChosen(entry);
    };
  });
  const ci = $('prOwnCheck');
  if (ci) ci.onclick = () => checkOwn(entry);
  wireSettings(panel);
  /* the first sentence stands as his sentence until he picks another */
  paintChosen(entry);
  try { panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* older engines */ }
}

async function checkOwn(entry) {
  const input = $('prOwnIn');
  const out = $('prOwnOut');
  if (!input || !out) return;
  const text = input.value.trim();
  const key = String(entry.en || '').toLowerCase().trim();
  if (!text) { out.textContent = 'اكتب جملة الأول.'; return; }
  if (!text.toLowerCase().includes(key)) { out.textContent = 'الجملة مفيهاش الكلمة (' + entry.en + ').'; return; }
  const s = st();
  s.own = s.own || {};
  if (!hasKey()) {
    s.own[key] = { text, verdict: 'الجملة اتخزنت. التصحيح بالـAI محتاج مفتاح.', at: Date.now() };
    save();
    out.innerHTML = '';
    out.append(s.own[key].verdict + ' ');
    const go = document.createElement('button');
    go.className = 'btn sm pr-go-settings';
    go.dataset.go = 'settings';
    go.textContent = 'افتح الإعدادات';
    out.appendChild(go);
    wireSettings(out);
    return;
  }
  out.textContent = 'بصحّح…';
  try {
    const reply = await Promise.race([
      chatText(`Correct this English sentence by an Arabic-speaking beginner: "${text}".
Reply in Egyptian Arabic in two short lines: أولاً «صح» أو «فيها غلط» مع تصحيح مختصر لو محتاج، وتاني سطر الترجمة العربية للجملة.`, {
        system: 'You are a patient English teacher for Egyptian Arabic speakers.', maxTokens: 300, temperature: 0.2,
      }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 15000)),
    ]);
    const verdict = String(reply || '').trim();
    s.own[key] = { text, verdict: verdict || 'مفيش رد.', at: Date.now() };
    save();
    out.textContent = s.own[key].verdict;
  } catch (e) {
    s.own[key] = { text, verdict: 'مش قادر أصحّح دلوقتي — الجملة اتخزنت زي ما هي.', at: Date.now() };
    save();
    out.textContent = s.own[key].verdict;
  }
}

async function openSent(entry) {
  const panel = $('prSentPanel');
  const btn = $('prSentBtn');
  if (!panel || !btn) return;
  if (!panel.hidden && !panel.dataset.loading) {
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    btn.classList.remove('on');
    return;
  }
  const key = String(entry.en || '').toLowerCase().trim();
  const cached = (st().sent || {})[key];
  if (cached && cached.items) { showSent(entry, cached); return; }
  panel.hidden = false;
  panel.dataset.loading = '1';
  panel.innerHTML = '<div class="pr-explain-load"><span class="pr-dots"></span> بجيب جمل…</div>';
  btn.setAttribute('aria-expanded', 'true');
  btn.classList.add('on');
  const data = await fetchSent(entry);
  if (!data) {
    delete panel.dataset.loading;
    panel.innerHTML = '<div class="pr-explain-load">مش قادر أجيب جمل دلوقتي.</div>';
    return;
  }
  const nowWord = String((byId(st().queue[0]) || {}).en || '').toLowerCase().trim();
  if (nowWord === key) showSent(entry, data);
}

/* ---------- one way to reach the settings from anywhere inside the panels ---------- */
function wireSettings(scope) {
  if (!scope) return;
  scope.querySelectorAll('[data-go="settings"]').forEach((b) => {
    b.onclick = () => {
      if (window.__showView) window.__showView('settings');
      else location.hash = 'settings';
    };
  });
}

function renderSession(card, p) {
  const cur = byId(p.queue[0]);
  if (!cur) { finishSession(); return; }
  const total = Math.max(p.queue.length + p.done.length, 1);
  const pct = Math.round((p.done.length / total) * 100);
  card.innerHTML = `
    <div class="row between wrap pr-top">
      <div class="row gap wrap">
        <span class="pill" id="prClock">${mmss(elapsedMs(p))}</span>
        <button class="btn sm" id="prPause">${p.pausedAt ? '▶ كمّل' : '⏸ وقّف الساعة'}</button>
        <span class="pill"><span dir="ltr">${p.done.length}</span> من <span dir="ltr">${total}</span></span>
        ${p.minutes ? `<span class="pill">⏱ <span dir="ltr">${p.minutes}</span> دقيقة</span>` : ''}
        <span class="pill" title="الوقت المركّز = الوقت اللي كنت بتكتب فيه">مركّز <span dir="ltr" id="prFocus">${mmss(p.activeMs || 0)}</span></span>
      </div>
      <div class="row gap wrap">
        <button class="btn sm" id="prFinish">خلّص الجلسة</button>
        <button class="btn sm" id="prExit">↩ رجوع</button>
      </div>
    </div>
    <div class="pr-progress mt">
      <span class="pr-pct" dir="ltr">${pct}%</span>
      <div class="bulk-bar"><i id="prBar" style="width:${pct}%"></i></div>
    </div>
    <div class="pr-card mt">
      <div class="pr-ar" dir="rtl">${esc(cur.ar)}</div>
      <div class="pr-meta">${cur.category ? `<span class="pill">${esc(cur.category)}</span>` : ''}<span class="pill">${esc(String(cur.en).length)} حرف</span>${ipaOf(cur.en) ? `<span class="pill pr-say-pill"><span class="pr-say">${esc(arabicPron(ipaOf(cur.en)))}</span></span>` : ''}</div>
      <div class="pr-chosen" id="prChosen" ${chosenOf(cur) ? '' : 'hidden'}></div>
      <div class="pr-wordline mt">
        <div class="pr-target" dir="ltr" id="prChars">${p.hidden ? '<span class="pr-mask">•••</span>' : charSpans(cur.en, '')}</div>
        <button class="btn sm" id="prToggle" title="اخفي الكلمة عشان تحفظها">${p.hidden ? '👁 أظهر الكلمة' : '🙈 اخفي الكلمة'}</button>
        <button class="btn sm" id="prHear" title="اسمع الكلمة">🔊 اسمع</button>
        ${ipaOf(cur.en) ? `<button class="btn sm ghost" id="prIpaToggle" aria-expanded="false" title="النطق الدولي المكتوب">النطق الدولي</button>
        <span class="pr-ipa-wrap" id="prIpaWrap" hidden dir="ltr">/${esc(ipaOf(cur.en))}/</span>` : ''}
      </div>
      <div class="row gap wrap mt">
        <input class="input grow" id="prInput" data-kb="on" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="اكتب الكلمة بالإنجليزي…">
        <button class="btn primary" id="prCheck">تحقّق</button>
        <button class="btn sm" id="prSkip">عدّيها</button>
      </div>
      <div class="status mt" id="prFb"></div>
      <div class="row gap wrap mt pr-explain-row">
        <button class="btn sm" id="prExplain" aria-expanded="false" aria-controls="prExplainPanel">💡 اشرحها</button>
        ${cur.kind === 'word' ? '<button class="btn sm" id="prSentBtn" aria-expanded="false" aria-controls="prSentPanel">📝 جملة</button>' : ''}
      </div>
      <div class="pr-explain" id="prExplainPanel" hidden></div>
      <div class="pr-sent" id="prSentPanel" hidden></div>
    </div>
    ${p.done.length ? `<div class="pr-lane mt">
      <div class="row between wrap"><span class="muted">خلصتها في الجلسة دي (دوس ✕ ترجّعها)</span></div>
      <div class="row gap wrap mt">${p.done.map((d) => {
        const e = byId(d.id);
        return e ? `<button class="chip pr-done" data-undo="${esc(d.id)}" title="ارجّعها للجلسة">${esc(e.en)} ✕</button>` : '';
      }).join('')}</div>
    </div>` : ''}`;
  startTicker();
  const input = $('prInput');
  input.focus();
  input.onkeydown = (ev) => { const pp = st(); pp.lastKeyAt = Date.now(); if (ev.key === 'Enter') check(); };
  input.oninput = () => {
    const pp = st(); pp.lastKeyAt = Date.now();
    paintChars(input.value);
    guideKeyboard(input, cur.en);
  };
  input.onfocus = () => guideKeyboard(input, cur.en);
  guideKeyboard(input, cur.en);
  const tg = $('prToggle');
  if (tg) tg.onclick = () => { const pp = st(); pp.hidden = !pp.hidden; save(); renderPractice(); const i2 = $('prInput'); if (i2) i2.focus(); };
  const hear = $('prHear');
  if (hear) hear.onclick = () => speak(cur.en);
  const ipaBtn = $('prIpaToggle');
  if (ipaBtn) ipaBtn.onclick = () => {
    const wrap = $('prIpaWrap');
    if (!wrap) return;
    wrap.hidden = !wrap.hidden;
    ipaBtn.setAttribute('aria-expanded', String(!wrap.hidden));
    ipaBtn.classList.toggle('on', !wrap.hidden);
  };
  const exBtn = $('prExplain');
  if (exBtn) exBtn.onclick = () => openExplain(cur.en);
  const sBtn = $('prSentBtn');
  if (sBtn) sBtn.onclick = () => openSent(cur);
  paintChosen(cur);
  $('prCheck').onclick = check;
  $('prSkip').onclick = () => { const q = st().queue; q.push(q.shift()); save(); renderPractice(); };
  $('prPause').onclick = () => {
    const s = st();
    if (s.pausedAt) { s.pausedTotal += Date.now() - s.pausedAt; s.pausedAt = 0; }
    else s.pausedAt = Date.now();
    save(); renderPractice();
  };
  $('prFinish').onclick = () => finishSession();
  $('prExit').onclick = () => { if (window.__showView) window.__showView('launcher'); };
  card.querySelectorAll('[data-undo]').forEach((b) => {
    b.onclick = () => {
      const s = st();
      const id = b.dataset.undo;
      s.done = s.done.filter((d) => d.id !== id);
      if (!s.queue.includes(id)) s.queue.unshift(id);
      s.ok = Math.max(0, s.ok - 1);
      save(); renderPractice();
    };
  });
}


/** The word as letters: typed ones go green, the next one is the hotspot. */
function charSpans(word, typed) {
  const t = String(typed || '').toLowerCase();
  return String(word || '').split('').map((c, i) => {
    const cls = i < t.length ? (t[i] === c.toLowerCase() ? 'done' : 'miss') : (i === t.length ? 'next' : '');
    return `<span class="pr-ch ${cls}${c === ' ' ? ' space' : ''}">${c === ' ' ? '&nbsp;' : esc(c)}</span>`;
  }).join('');
}

function paintChars(typed) {
  const host = $('prChars');
  const p = st();
  const cur = byId(p.queue[0]);
  if (!host || !cur || p.hidden) return;
  host.innerHTML = charSpans(cur.en, typed);
}

function norm(s) {
  return String(s || '').toLowerCase().replace(/[^a-z' ]/g, '').replace(/\s+/g, ' ').trim();
}

function check() {
  const p = st();
  const input = $('prInput');
  const fb = $('prFb');
  const cur = byId(p.queue[0]);
  if (!cur || !input) return;
  const typed = input.value;
  if (!norm(typed)) return;
  if (norm(typed) === norm(cur.en)) {
    const ms = Date.now() - (p.wordAt || Date.now());
    p.done.push({ id: cur.id, ms });
    p.ok += 1;
    if (!p.fastest || ms < p.fastest.ms) p.fastest = { w: cur.en, ms };
    p.queue.shift();
    p.wordAt = Date.now();
    save();
    if (!p.queue.length) { finishSession(); return; }
    renderPractice();
    const i2 = $('prInput'); if (i2) i2.focus();
    const cb = $('prCheck');
    if (cb) { cb.classList.add('pulse'); setTimeout(() => cb.classList.remove('pulse'), 400); }
    return;
  }
  p.miss += 1;
  save();
  if (fb) {
    const n = norm(cur.en).length;
    const head = norm(cur.en).slice(0, 2);
    fb.className = 'status bad';
    fb.textContent = `مش دي — تبدأ بـ ${head}… و${n} حرف`;
  }
  input.select();
}

function finishSession() {
  const p = st();
  stopTicker();
  const mins = elapsedMs(p) / 60000;
  p.finished = {
    at: Date.now(),
    words: p.done.length,
    minutes: Math.round(mins * 10) / 10,
    accuracy: p.ok + p.miss ? Math.round((p.ok / (p.ok + p.miss)) * 100) : 100,
    focused: Math.round(((p.activeMs || 0) / 60000) * 10) / 10,
    idle: Math.round((Math.max(0, elapsedMs(p) - (p.activeMs || 0)) / 60000) * 10) / 10,
    fastest: p.fastest || null,
  };
  p.active = false;
  p.pausedAt = 0;
  save();
  renderPractice();
}

function renderSummary(card, p) {
  stopTicker();
  const f = p.finished;
  card.innerHTML = `
    <div class="plan-head"><span class="plan-title">خلاص الجلسة <em>Session done</em></span>
      <span class="pill ok">${f.words} كلمة</span></div>
    <div class="row gap wrap mt">
      <span class="pill">الوقت <b>${f.minutes}</b> دقيقة</span>
      <span class="pill">مركّز <b>${f.focused != null ? f.focused : f.minutes}</b> دقيقة</span>
      <span class="pill">ضايع <b>${f.idle != null ? f.idle : 0}</b> دقيقة</span>
      <span class="pill">الدقة <b>${f.accuracy}%</b></span>
      ${f.fastest ? `<span class="pill">أسرع كلمة <b dir="ltr">${esc(f.fastest.w)}</b> في ${(f.fastest.ms / 1000).toFixed(1)} ث</span>` : ''}
    </div>
    <p class="muted mt">الكلمات اللي خلصتها بقت محفوظة ومش هترجع في الجلسة الجاية غير لو رجّعتها بنفسك.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="prAgain">جلسة جديدة</button>
      <button class="btn" id="prQuiz">اختبر نفسك على اللي خلصته</button>
      <button class="btn" id="prReview">راجع اللي خلصته</button>
    </div>
    ${(p.done || []).length ? `<div class="row gap wrap mt">${p.done.map((d) => { const e = byId(d.id); return e ? `<span class="chip">${esc(e.en)}</span>` : ''; }).join('')}</div>` : ''}`;
  $('prAgain').onclick = () => { const s = st(); s.finished = null; s.done = []; save(); renderPractice(); };
  $('prReview').onclick = () => { const s = st(); s.finished = null; s.active = true; save(); renderPractice(); };
  const qz = $('prQuiz');
  if (qz) qz.onclick = () => startQuiz();
}


/* ---------- a short quiz over the words the session finished ---------- */
let quiz = null;

function startQuiz() {
  const p = st();
  const pool = bankWords();
  const doneIds = (p.done || []).map((d) => d.id);
  const items = doneIds.map((id) => byId(id)).filter(Boolean).slice(0, 10).map((e) => {
    const others = pool.filter((x) => x.id !== e.id && x.ar && x.ar !== e.ar);
    const opts = [e.ar];
    while (opts.length < 4 && others.length) {
      const pick = others.splice(Math.floor(Math.random() * others.length), 1)[0];
      if (!opts.includes(pick.ar)) opts.push(pick.ar);
    }
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    return { id: e.id, en: e.en, ar: e.ar, opts };
  });
  if (!items.length) { toast('لسه مخلصتش كلمات في الجلسة دي', 'bad'); return; }
  quiz = { items, i: 0, score: 0, done: false };
  renderQuiz();
}

function renderQuiz() {
  const card = $('practiceCard');
  if (!card || !quiz) return;
  stopTicker();
  if (quiz.done) {
    const pct = Math.round((quiz.score / quiz.items.length) * 100);
    card.innerHTML = `
      <div class="plan-head"><span class="plan-title">نتيجة الاختبار <em>Quiz</em></span>
        <span class="pill ${pct >= 70 ? 'ok' : 'bad'}">${quiz.score} من ${quiz.items.length}</span></div>
      <p class="muted mt">${pct >= 70 ? 'مستواك في اللي خلصته كويس — كمّل على نفس الطريقة.' : 'فيه كلمات محتاجة مراجعة تاني — ارجعها للجلسة وكرر عليها.'}</p>
      <div class="row gap wrap mt"><button class="btn primary" id="prQuizAgain">اختبار تاني</button><button class="btn" id="prBackSum">رجوع للملخص</button></div>`;
    $('prQuizAgain').onclick = () => startQuiz();
    $('prBackSum').onclick = () => { quiz = null; renderPractice(); };
    return;
  }
  const q = quiz.items[quiz.i];
  card.innerHTML = `
    <div class="row between wrap">
      <span class="pill">سؤال <span dir="ltr">${quiz.i + 1}</span> من <span dir="ltr">${quiz.items.length}</span></span>
      <span class="pill ok">${quiz.score} صح</span>
    </div>
    <div class="pr-card mt">
      <div class="pr-panel-en" dir="ltr">${esc(q.en)}</div>
      <div class="muted">إيه معناها؟</div>
      <div class="row gap wrap mt" id="prOpts">
        ${q.opts.map((o, i) => `<button class="btn" data-opt="${i}">${esc(o)}</button>`).join('')}
      </div>
      <div class="status mt" id="prQuizFb"></div>
    </div>`;
  card.querySelectorAll('[data-opt]').forEach((b) => {
    b.onclick = () => {
      const picked = q.opts[Number(b.dataset.opt)];
      const fb = $('prQuizFb');
      if (picked === q.ar) { quiz.score += 1; if (fb) { fb.className = 'status ok'; fb.textContent = 'صح ✓'; } }
      else if (fb) { fb.className = 'status bad'; fb.textContent = 'الصح: ' + q.ar; }
      card.querySelectorAll('[data-opt]').forEach((x) => { x.disabled = true; if (x.textContent === q.ar) x.classList.add('primary'); });
      setTimeout(() => {
        quiz.i += 1;
        if (quiz.i >= quiz.items.length) quiz.done = true;
        renderQuiz();
      }, 700);
    };
  });
}

/* ---------- every word, with its meaning and its pronunciation ---------- */
let listQuery = '';
function renderList() {
  const card = $('practiceListCard');
  if (!card) return;
  const all = bankWords();
  const q = listQuery.trim().toLowerCase();
  const rows = (q ? all.filter((e) => (e.en + ' ' + e.ar).toLowerCase().includes(q)) : all).slice(0, 60);
  card.innerHTML = `
    <div class="plan-head"><span class="plan-title">كل الكلمات <em>All words</em></span>
      <span class="pill">${all.length}</span></div>
    ${ipaMap ? `<div class="row gap wrap mt"><span class="pill">النطق المكتوب متاح لـ <b>${all.filter((e) => ipaOf(e.en)).length}</b> من <b>${all.length}</b> كلمة</span></div>` : ''}
    <p class="muted">دوس على أي كلمة تشوف معناها وتسمع نطقها.</p>
    <input class="input mt" id="prSearch" placeholder="دوّر على كلمة أو معنى…" value="${esc(listQuery)}">
    <div class="pr-list mt" id="prRows">
      ${rows.map((e) => `<button class="pr-row" data-w="${esc(e.id)}"><b dir="ltr">${esc(e.en)}</b>${ipaOf(e.en) ? `<i class="pr-ipa">${esc(arabicPron(ipaOf(e.en)))}</i>` : ''}<span>${esc(e.ar)}</span></button>`).join('') || '<div class="muted">مفيش كلمة مطابقة.</div>'}
    </div>
    <div class="pr-word-panel" id="prWordPanel" hidden></div>`;
  const search = $('prSearch');
  if (search) {
    search.oninput = () => { listQuery = search.value; renderList(); const s = $('prSearch'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } };
  }
  card.querySelectorAll('[data-w]').forEach((b) => {
    b.onclick = () => showWord(b.dataset.w);
  });
}

function showWord(id) {
  const e = byId(id);
  const host = $('prWordPanel');
  if (!e || !host) return;
  host.hidden = false;
  host.innerHTML = `
    <div class="pr-panel-in">
      <div class="row between wrap">
        <div>
          <div class="pr-panel-en" dir="ltr">${esc(e.en)}</div>
          ${ipaOf(e.en) ? `<div class="pr-panel-say">${esc(arabicPron(ipaOf(e.en)))} <span class="pr-ipa-mini" dir="ltr">/${esc(ipaOf(e.en))}/</span></div>` : ''}
          <div class="pr-panel-ar">${esc(e.ar)}</div>
        </div>
        <div class="row gap">
          <button class="btn sm" id="prSay">🔊 نطق</button>
          <button class="btn sm" id="prAdd">ضيفه للجلسة</button>
        </div>
      </div>
      ${e.example_en ? `<div class="wc-meta" dir="ltr">${esc(e.example_en)}</div>` : ''}
    </div>`;
  const say = $('prSay');
  if (say) say.onclick = () => speak(e.en);
  const add = $('prAdd');
  if (add) add.onclick = () => {
    const p = st();
    if (!p.active) { toast('ابدأ جلسة الأول', 'bad'); return; }
    if (p.queue.includes(id) || p.done.some((d) => d.id === id)) { toast('الكلمة دي في الجلسة خلاص'); return; }
    p.queue.unshift(id); save(); renderPractice();
    toast('اتضافت لأول الجلسة');
  };
}

export function initPractice() {
  renderPractice();
  ensureIpa();
}
