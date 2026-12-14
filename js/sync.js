// sync.js — optional multi-device sync through a Cloudflare Worker + Workers KV.
// The app stays fully usable on the device alone: if the Worker is not configured,
// or the network fails, every call returns a reason and nothing is lost.
import { store, toast } from './core.js';

const KEY = 'englishlab.sync.v1';

function settings() {
  if (!store.state.settings.sync || typeof store.state.settings.sync !== 'object') {
    store.state.settings.sync = { url: '', secret: '', name: 'default', enabled: false, last: 0, lastError: '' };
  }
  return store.state.settings.sync;
}

export function syncConfig() {
  return settings();
}

export function saveSyncConfig(patch) {
  Object.assign(settings(), patch || {});
  store.save();
  return settings();
}

export function syncReady() {
  const c = settings();
  return !!(c.enabled && c.url && c.secret);
}

const endpoint = () => {
  const c = settings();
  const base = String(c.url || '').replace(/\/+$/, '');
  const name = encodeURIComponent(c.name || 'default');
  return `${base}/?u=${name}`;
};

async function call(method, body) {
  const c = settings();
  if (!c.url || !c.secret) throw new Error('مفيش رابط ولا سر — املأهم في الإعدادات');
  const res = await fetch(endpoint(), {
    method,
    headers: { 'x-sync-key': c.secret, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) throw new Error('السر غلط — راجع المفتاح اللي حطيته في الـWorker');
  if (!res.ok) throw new Error('الـWorker رد بـ ' + res.status);
  return res.json();
}

/* ---------- merging: newest wins, per record ---------- */
const stamp = (x) => String((x && (x.editedAt || x.updatedAt || x.createdAt || x.at || x.last)) || '');

function mergeById(mine, theirs) {
  const out = new Map();
  for (const x of mine || []) if (x && x.id) out.set(x.id, x);
  for (const x of theirs || []) {
    if (!x || !x.id) continue;
    const have = out.get(x.id);
    if (!have) { out.set(x.id, x); continue; }
    // keep the copy that was touched last, never drop fields the other side lacks
    const win = stamp(x) > stamp(have) ? { ...have, ...x } : { ...x, ...have };
    out.set(x.id, win);
  }
  return [...out.values()];
}

function mergeSrs(mine, theirs) {
  const out = { ...(mine || {}) };
  for (const [id, s] of Object.entries(theirs || {})) {
    const have = out[id];
    if (!have) { out[id] = s; continue; }
    const pick = (Number(s.reps) || 0) > (Number(have.reps) || 0) || String(s.last || '') > String(have.last || '') ? s : have;
    out[id] = { ...have, ...pick };
  }
  return out;
}

function mergeGame(mine, theirs) {
  const a = mine || {}; const b = theirs || {};
  const counters = { ...(a.counters || {}) };
  for (const [k, v] of Object.entries(b.counters || {})) counters[k] = Math.max(Number(counters[k]) || 0, Number(v) || 0);
  return {
    ...b, ...a,
    xp: Math.max(Number(a.xp) || 0, Number(b.xp) || 0),
    level: Math.max(Number(a.level) || 1, Number(b.level) || 1),
    bestScore: Math.max(Number(a.bestScore) || 0, Number(b.bestScore) || 0),
    bestStreak: Math.max(Number(a.bestStreak) || 0, Number(b.bestStreak) || 0),
    counters,
    badges: { ...(b.badges || {}), ...(a.badges || {}) },
    units: { ...(b.units || {}), ...(a.units || {}) },
  };
}

/** Merge a remote state into the local one without losing either side. */
export function mergeStates(local, remote) {
  if (!remote) return local;
  const out = { ...local };
  out.bank = mergeById(local.bank, remote.bank);
  out.results = mergeById(local.results, remote.results);
  out.mistakes = mergeById(local.mistakes, remote.mistakes);
  out.srs = mergeSrs(local.srs, remote.srs);
  out.game = mergeGame(local.game, remote.game);
  out.settings = { ...(remote.settings || {}), ...(local.settings || {}) };
  out.settings.sync = { ...((remote.settings || {}).sync || {}), ...((local.settings || {}).sync || {}) };
  return out;
}

/**
 * Exactly what leaves the device. His AI provider keys, the sync key itself and
 * anything else credential-shaped never go in: they stay in this browser only.
 * Keep this list explicit, never send store.state wholesale.
 */
export function syncPayload() {
  const s = store.state;
  const local = s.settings || {};
  const sync = local.sync || {};
  return {
    version: s.version,
    bank: s.bank || [],
    results: s.results || [],
    mistakes: s.mistakes || [],
    srs: s.srs || {},
    game: s.game || {},
    plan7: s.plan7 || null,
    grammar: s.grammar || {},
    meetings: s.meetings || [],
    github: s.github || null,
    settings: {
      theme: local.theme,
      fontScale: local.fontScale,
      autoSave: local.autoSave,
      sound: local.sound,
      provider: local.provider,
      models: local.models || {},
      baseUrl: '',
      voiceURI: local.voiceURI,
      accent: local.accent,
      rate: local.rate,
      weeklyMinutes: local.weeklyMinutes,
      weeklySessions: local.weeklySessions,
      kbAuto: local.kbAuto,
      sync: { name: sync.name || 'default' },
    },
  };
}

/* ---------- the two directions ---------- */
export async function pullOnly() {
  const remote = await call('GET');
  return remote;
}

export async function syncNow({ silent = false } = {}) {
  const c = settings();
  if (!syncReady()) {
    if (!silent) toast('التزامن مقفول — فعّله وحط رابط الـWorker والسر', 'bad');
    return { ok: false, reason: 'not-configured' };
  }
  try {
    const remote = await call('GET');
    const before = (store.state.bank || []).length;
    if (remote && remote.data) {
      const merged = mergeStates(store.state, remote.data);
      store.state.bank = merged.bank;
      store.state.results = merged.results;
      store.state.mistakes = merged.mistakes;
      store.state.srs = merged.srs;
      store.state.game = merged.game;
      const localKeys = store.state.settings.keys || {};
      const localSync = store.state.settings.sync;
      store.state.settings = { ...merged.settings, keys: localKeys, sync: localSync };
    }
    const savedAt = Date.now();
    await call('PUT', { data: syncPayload(), savedAt });
    settings().last = savedAt;
    settings().lastError = '';
    store.save();
    const after = (store.state.bank || []).length;
    if (!silent) toast(`اتزامن ✅ — المحصلة ${after} عنصر${after !== before ? ' (اتغيرت)' : ''}`);
    return { ok: true, bank: after, added: after - before, savedAt };
  } catch (e) {
    settings().lastError = String(e.message || e);
    store.save();
    if (!silent) toast('التزامن فشل: ' + settings().lastError, 'bad');
    return { ok: false, reason: settings().lastError };
  }
}

/* ---------- automatic push after a save, debounced ---------- */
let timer = null;
let patched = false;

export function initSync() {
  const c = settings();
  if (!patched) {
    const original = store.save.bind(store);
    store.save = (...args) => {
      const r = original(...args);
      schedulePush();
      return r;
    };
    patched = true;
  }
  if (c.enabled && c.url && c.secret) {
    setTimeout(() => { syncNow({ silent: true }); }, 1500);
  }
}

function schedulePush() {
  if (!syncReady()) return;
  clearTimeout(timer);
  timer = setTimeout(() => { syncNow({ silent: true }); }, 20000);
}

/** One line for the settings card. */
export function syncStatusLine() {
  const c = settings();
  if (!c.enabled) return 'مقفول — التطبيق شغال على الجهاز ده لوحده';
  if (!c.url || !c.secret) return 'ناقص رابط الـWorker أو السر';
  if (c.lastError) return 'آخر محاولة فشلت: ' + c.lastError;
  if (c.last) return 'آخر تزامن: ' + new Date(c.last).toLocaleString('ar-EG');
  return 'جاهز — لسه ما اتزامنش';
}
