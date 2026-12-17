// core.js — storage, text utils, speech, small UI helpers
// (republished 2026-12-14: a CDN edge was serving this file as an empty 200)
import * as audio from './audio.js';

audio.setMissHandler((t, r) => speakBrowser(t, r));

export const LS_KEY = 'englishlab.v1';

export const KIND_LABELS = {
  word: 'كلمة / Word',
  phrase: 'عبارة / Phrase',
  sentence: 'جملة / Sentence',
  story: 'قصة / Story',
};

/** Bilingual label for a bank kind. The stored value never changes. */
export function kindLabel(kind) {
  return KIND_LABELS[kind] || kind || '';
}

export const PROVIDER_KEY_URL = {
  gemini: 'https://aistudio.google.com/apikey',
  groq: 'https://console.groq.com/keys',
  openrouter: 'https://openrouter.ai/keys',
  openai: 'https://platform.openai.com/api-keys',
  custom: '',
};

const DEFAULT_GAME = {
  xp: 0,
  level: 1,
  streak: 0,
  bestStreak: 0,
  lastDay: '',
  hearts: 5,
  heartAt: '',
  bestScore: 0,
  comboBest: 0,
  missions: { day: '', list: [], bonus: false },
  badges: {},
  units: {},
  counters: {
    translations: 0, words: 0, sentences: 0, ai: 0, listens: 0,
    drills: 0, perfect: 0, imports: 0, imported: 0, days: 0,
  },
  log: {},
};

const DEFAULT = {
  version: 2,
  settings: {
    theme: 'system',   /* system | light | dark — system follows prefers-color-scheme */
    fontScale: 1,
    autoSave: true,
    sound: true,
    provider: 'gemini',
    keys: {},
    models: {},
    modelLists: {},
    baseUrl: '',
    voiceURI: '',
    accent: 'en-US',
    rate: 0.9,
  },
  bank: [],
  results: [],
  mistakes: [],
  srs: {},
  daily: { date: '', done: 0 },
  game: clone(DEFAULT_GAME),
};

function clone(v) { return JSON.parse(JSON.stringify(v)); }

export const store = {
  state: clone(DEFAULT),
  load() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.state = {
          ...clone(DEFAULT),
          ...parsed,
          settings: { ...clone(DEFAULT.settings), ...(parsed.settings || {}) },
        };
        this.state.settings.keys = { ...(parsed.settings?.keys || {}) };
        this.state.settings.models = { ...(parsed.settings?.models || {}) };
        this.state.settings.modelLists = { ...(parsed.settings?.modelLists || {}) };
        this.state.bank = Array.isArray(parsed.bank) ? parsed.bank : [];
        this.state.results = Array.isArray(parsed.results) ? parsed.results : [];
        // v1 -> v2: every old save gets a fresh game layer, nothing is dropped
        const g = parsed.game || {};
        this.state.game = {
          ...clone(DEFAULT_GAME),
          ...g,
          counters: { ...clone(DEFAULT_GAME.counters), ...(g.counters || {}) },
          missions: { ...clone(DEFAULT_GAME.missions), ...(g.missions || {}) },
          badges: { ...(g.badges || {}) },
          units: { ...(g.units || {}) },
          log: { ...(g.log || {}) },
        };
        if (!Array.isArray(this.state.game.missions.list)) this.state.game.missions.list = [];
        this.state.version = 2;
      }
    } catch (e) {
      console.warn('load failed', e);
    }
    return this.state;
  },
  save() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(this.state));
    } catch (e) {
      toast('المساحة في المتصفح امتلت — صدّر المحصلة وامسح شوية', 'bad');
    }
  },
  get settings() { return this.state.settings; },
  get bank() { return this.state.bank; },
};

export function uid() {
  return 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function nowISO() { return new Date().toISOString(); }

/* ---------- text helpers ---------- */
export function normAr(s) {
  return (s || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function normEn(s) {
  return (s || '')
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(s) {
  return (s || '').trim().split(/\s+/).filter(Boolean);
}

export function detectLang(text) {
  const ar = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const en = (text.match(/[A-Za-z]/g) || []).length;
  return ar > en ? 'ar' : 'en';
}

export function sameWord(a, b) {
  return normEn(a) === normEn(b) && normEn(a) !== '';
}

/* Compare expected vs typed words position by position (the way a learner types).
   returns ops: {type:'ok'|'sub'|'del'|'ins', exp, got} */
export function compareWords(expected, typed) {
  const n = expected.length, m = typed.length;
  const ops = [];
  for (let i = 0; i < Math.max(n, m); i++) {
    if (i < n && i < m) {
      ops.push(sameWord(typed[i], expected[i])
        ? { type: 'ok', exp: expected[i], got: typed[i] }
        : { type: 'sub', exp: expected[i], got: typed[i] });
    } else if (i < n) {
      ops.push({ type: 'del', exp: expected[i], got: '' });
    } else {
      ops.push({ type: 'ins', exp: '', got: typed[i] });
    }
  }
  return ops;
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- bank ---------- */
/** The entry that already holds this word, if any. English decides when there is
    English (case, punctuation and spacing ignored); otherwise the Arabic does. */
export function findDuplicate(en, ar) {
  const keyEn = normEn(en || '');
  const keyAr = normAr(ar || '');
  return store.state.bank.find((e) => {
    if (keyEn) return normEn(e.en || '') === keyEn;
    return !normEn(e.en || '') && !!keyAr && normAr(e.ar || '') === keyAr;
  }) || null;
}

export function addToBank(entry) {
  const s = store.state;
  const en = (entry.en || '').trim();
  const ar = (entry.ar || '').trim();
  if (!en && !ar) return null;
  const hit = findDuplicate(en, ar);
  if (hit) {
    hit.hits = (hit.hits || 1) + 1;
    hit.lastSeen = nowISO();
    if (!hit.ar && ar) hit.ar = ar;
    if (!hit.example_en && entry.example_en) hit.example_en = entry.example_en;
    if (!hit.example_ar && entry.example_ar) hit.example_ar = entry.example_ar;
    if (entry.notes) hit.notes = entry.notes;
    store.save();
    return hit;
  }
  const row = {
    id: uid(),
    kind: entry.kind || 'word',
    en,
    ar,
    example_en: entry.example_en || '',
    example_ar: entry.example_ar || '',
    category: entry.category || 'عام',
    source: entry.source || 'manual',
    notes: entry.notes || '',
    starred: !!entry.starred,
    hits: 1,
    createdAt: nowISO(),
    lastSeen: nowISO(),
  };
  s.bank.unshift(row);
  store.save();
  return row;
}

export function bankStats() {
  const b = store.state.bank;
  return {
    words: b.filter((e) => e.kind === 'word').length,
    phrases: b.filter((e) => e.kind === 'phrase').length,
    sentences: b.filter((e) => e.kind === 'sentence').length,
    stories: b.filter((e) => e.kind === 'story').length,
    total: b.length,
  };
}

/** Keep one test/drill result. Newest first, capped so storage stays small. */
export function recordResult(entry) {
  const s = store.state;
  s.results = Array.isArray(s.results) ? s.results : [];
  s.results.unshift({
    id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    at: nowISO(),
    ...entry,
  });
  if (s.results.length > 60) s.results.length = 60;
  // personal best per exercise type, so he competes with himself
  const type = entry && entry.type;
  if (type && typeof entry.score === 'number') {
    if (!s.game) s.game = {};
    if (!s.game.bests || typeof s.game.bests !== 'object') s.game.bests = {};
    const prev = Number(s.game.bests[type]) || 0;
    if (entry.score > prev) s.game.bests[type] = entry.score;
  }
  store.save();
  return s.results[0];
}

/** One wrong answer, kept so he can see what he keeps getting wrong. */
export function recordMistake(m) {
  const s = store.state;
  if (!Array.isArray(s.mistakes)) s.mistakes = [];
  const correct = String((m && m.correct) || '').trim();
  if (!correct) return null;
  s.mistakes.unshift({
    id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    at: nowISO(),
    correct,
    given: String((m && m.given) || '').trim(),
    prompt: String((m && m.prompt) || '').trim(),
    source: String((m && m.source) || '').trim(),
  });
  if (s.mistakes.length > 300) s.mistakes.length = 300;
  try { scheduleMistake(s, correct, m); } catch (e) { /* the notebook still keeps it */ }
  store.save();
  return s.mistakes[0];
}

/* A mistake is also a card: it goes into the review schedule today, with the sentence
   he got wrong kept as its note. Arabic-only fragments stay in the notebook. */
function scheduleMistake(s, correct, m) {
  if (!/[A-Za-z]{3}/.test(correct)) return;
  const src = String((m && m.source) || '');
  if (src === 'chat' || src === 'chat-eval') return;
  if (!s.srs || typeof s.srs !== 'object') s.srs = {};
  let row = findDuplicate(correct, '');
  if (!row) {
    row = addToBank({
      kind: correct.split(/\s+/).length > 2 ? 'sentence' : 'word',
      en: correct,
      ar: '',
      source: 'mistake',
      category: 'من الأخطاء',
    });
  }
  if (!row || !row.id) return;
  const note = String((m && m.prompt) || '').trim();
  if (note && !row.notes) row.notes = 'غلطة: ' + note.slice(0, 140);
  const prev = s.srs[row.id];
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  s.srs[row.id] = {
    stage: 'learning',
    due: today,
    interval: 0,
    ease: (prev && prev.ease) || 2.3,
    reps: (prev && prev.reps) || 0,
    lapses: ((prev && prev.lapses) || 0) + 1,
    last: '',
  };
}

export function exportJSON() {
  const data = {
    app: 'english-lab',
    version: 1,
    exportedAt: nowISO(),
    settings: { ...store.state.settings, keys: {} },
    bank: store.state.bank,
  };
  download('english-lab-' + dateStamp() + '.json', JSON.stringify(data, null, 2), 'application/json');
}

export function exportCSV() {
  const rows = [['kind', 'english', 'arabic', 'example_en', 'example_ar', 'category', 'source', 'starred', 'created']];
  for (const e of store.state.bank) {
    rows.push([e.kind, e.en, e.ar, e.example_en, e.example_ar, e.category, e.source, e.starred ? '1' : '', e.createdAt]);
  }
  const csv = '\uFEFF' + rows.map((r) => r.map((c) => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');
  download('english-lab-' + dateStamp() + '.csv', csv, 'text/csv;charset=utf-8');
}

export function importJSON(text) {
  const data = JSON.parse(text);
  const incoming = Array.isArray(data) ? data : data.bank;
  if (!Array.isArray(incoming)) throw new Error('الملف مش فيه محصلة');
  let added = 0;
  for (const e of incoming) {
    const before = store.state.bank.length;
    addToBank({
      kind: e.kind, en: e.en, ar: e.ar, example_en: e.example_en, example_ar: e.example_ar,
      category: e.category, source: e.source || 'import', starred: e.starred, notes: e.notes,
    });
    if (store.state.bank.length > before) added++;
  }
  store.save();
  return added;
}

function dateStamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

export function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(a.href); } catch (e) { /* ignore */ } }, 2000);
}

/* ---------- speech ---------- */
let voicesCache = [];
export function loadVoices() {
  if (!('speechSynthesis' in window)) return [];
  voicesCache = window.speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
  return voicesCache;
}
export function englishVoices() { return voicesCache.length ? voicesCache : loadVoices(); }

// The app's own clips win; the browser voice is only the fallback for text the
// library does not have (his own imported words, generated sentences, long text).
export function speak(text, rateOverride) {
  if (!text) return;
  const s0 = store.state.settings;
  const rate = rateOverride || s0.rate || 0.9;
  const t = String(text);
  if (audio.playClip(t, rate, null, () => speakBrowser(t, rate))) return;
  speakBrowser(t, rate);
}

/** The device's own voice. Used when the text is not in the audio library. */
export function speakBrowser(text, rateOverride) {
  if (!text) return null;
  if (!('speechSynthesis' in window)) { toast('المتصفح ده مش بيدعم النطق', 'bad'); return null; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const s = store.state.settings;
  const accent = s.accent || 'en-US';
  u.lang = accent;
  u.rate = rateOverride || s.rate || 0.9;
  const voices = englishVoices();
  // a voice he picked by hand wins; otherwise the first voice for his accent
  const picked = voices.find((x) => x.voiceURI === s.voiceURI);
  const byAccent = voices.find((x) => String(x.lang || '').replace('_', '-').toLowerCase() === accent.toLowerCase())
    || voices.find((x) => String(x.lang || '').toLowerCase().startsWith(accent.slice(0, 2)));
  const v = picked || byAccent;
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
  return u;
}

/** Stop both voices: the app's own player and the browser's speech. */
export function stopSpeaking() {
  audio.stop();
  try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) { /* nothing playing */ }
}

/** Like speak(), but resolves when the sound has finished — for playlists. */
export function speakWait(text, rateOverride) {
  if (!text) return Promise.resolve();
  const rate = rateOverride || store.state.settings.rate || 0.9;
  const t = String(text);
  return new Promise((resolve) => {
    let done = false;
    let guard = null;
    const finish = () => {
      if (done) return;
      done = true;
      if (guard) clearTimeout(guard);
      resolve();
    };
    const byVoice = () => {
      const u = speakBrowser(t, rate);
      if (u) { u.onend = finish; u.onerror = finish; }
      else setTimeout(finish, 900 + t.length * 90);
    };
    // a player that never reports an end must not stall a list: cap the wait at the
    // clip's own length (at this speed) plus slack
    const clip = audio.findClip(t);
    const speed = Math.min(1.5, Math.max(0.5, rate));
    const len = clip ? clip.dur * 1000 : 1200 + t.length * 90;
    guard = setTimeout(finish, Math.min(20000, len / speed + 4000));
    if (audio.playClip(t, rate, finish, byVoice)) return;
    byVoice();
  });
}

/* ---------- toast ---------- */
let toastTimer = null;
export function toast(msg, kind) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.className = 'toast show' + (kind === 'bad' ? ' bad' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = 'toast' + (kind === 'bad' ? ' bad' : ''); }, 2400);
}

/* ---------- theme / font ---------- */
/** The mode actually painted: his pick, or what the system asks for. */
export function resolvedTheme() {
  const pref = (store.state.settings && store.state.settings.theme) || 'system';
  if (pref === 'light' || pref === 'dark') return pref;
  try { return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
  catch (e) { return 'dark'; }
}

export function applyTheme() {
  const s = store.state.settings;
  const pref = s.theme === 'light' || s.theme === 'dark' ? s.theme : 'system';
  const mode = resolvedTheme();
  const root = document.documentElement;
  root.dataset.theme = mode;
  root.dataset.themePref = pref;
  root.style.setProperty('--fs', s.fontScale || 1);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', mode === 'dark' ? '#0B0E14' : '#E9EEF7');
  const btn = document.getElementById('themeBtn');
  if (btn) btn.textContent = mode === 'dark' ? '🌙' : '☀️';
  document.querySelectorAll('[data-theme-set]').forEach((b) => {
    const on = (b.dataset.themeSet || 'system') === pref;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

/** Set the preference (system | light | dark) and repaint. */
export function setTheme(pref) {
  store.state.settings.theme = pref === 'light' || pref === 'dark' ? pref : 'system';
  store.save();
  applyTheme();
}

/** Cycle system → light → dark, for the keyboard shortcut and the sheet row. */
export function cycleTheme() {
  const order = ['system', 'light', 'dark'];
  const cur = store.state.settings.theme || 'system';
  const next = order[(order.indexOf(cur) + 1) % order.length];
  setTheme(next);
  return next;
}
