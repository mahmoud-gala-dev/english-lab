// sync.js — optional multi-device sync through a Cloudflare Worker + Workers KV.
// The app stays fully usable on the device alone: if the Worker is not configured,
// or the network fails, every call returns a reason and nothing is lost.
//
// What leaves this device is always sealed first: AES-GCM with a key derived from
// his own passphrase (PBKDF2-SHA256). The Worker and the KV store only ever hold
// ciphertext, a salt and a timestamp — never one word of his bank.
import { store, toast } from './core.js';
import {
  AAD, ENVELOPE, ITERATIONS, b64, unb64, deriveKey, exportKeyRaw, importKey,
  isEnvelope, isLegacyPlain, openJson, randomBytes, sealJson,
} from './synccrypto.js';

function settings() {
  if (!store.state.settings.sync || typeof store.state.settings.sync !== 'object') {
    store.state.settings.sync = { url: '', secret: '', name: 'default', enabled: false, last: 0, lastError: '' };
  }
  const c = store.state.settings.sync;
  if (c.enc === undefined) c.enc = true;         // encryption is the only mode now
  if (!c.iter) c.iter = ITERATIONS;
  if (!c.salt) c.salt = '';
  if (!c.keyB64) c.keyB64 = '';
  return c;
}

export function syncConfig() {
  return settings();
}

export function saveSyncConfig(patch) {
  Object.assign(settings(), patch || {});
  store.save();
  return settings();
}

/* ---------- the key ---------- */
let keyObj = null;

/** Is the passphrase key loaded on this device right now? */
export function isUnlocked() {
  return !!(keyObj || settings().keyB64);
}

/** Has a passphrase ever been set (a salt exists)? */
export function isEncrypted() {
  return !!settings().salt;
}

async function key() {
  if (keyObj) return keyObj;
  const c = settings();
  if (!c.keyB64) return null;
  keyObj = await importKey(c.keyB64);
  return keyObj;
}

export function syncReady() {
  const c = settings();
  return !!(c.enabled && c.url && c.secret && c.salt && isUnlocked());
}

const endpoint = () => {
  const c = settings();
  const base = String(c.url || '').replace(/\/+$/, '');
  const name = encodeURIComponent(c.name || 'default');
  return `${base}/?u=${name}`;
};

async function call(method, body) {
  const c = settings();
  if (!c.url || !c.secret) throw new Error('مفيش رابط ولا مفتاح — املأهم في الإعدادات');
  const res = await fetch(endpoint(), {
    method,
    headers: { 'x-sync-key': c.secret, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) throw new Error('مفتاح الـWorker غلط — راجع اللي حطيته في الـWorker');
  if (!res.ok) throw new Error('الـWorker رد بـ ' + res.status);
  return res.json();
}

/* ---------- sealing ---------- */
async function seal(payload) {
  const c = settings();
  const k = await key();
  if (!k) throw new Error('مقفول — اكتب عبارة المرور الأول');
  const box = await sealJson(k, payload, AAD);
  return {
    el: ENVELOPE,
    v: 1,
    kdf: { n: 'PBKDF2', h: 'SHA-256', i: c.iter || ITERATIONS, s: c.salt },
    iv: box.iv,
    ct: box.ct,
    savedAt: Date.now(),
  };
}

async function unseal(envelope) {
  const k = await key();
  if (!k) throw new Error('مقفول — اكتب عبارة المرور الأول');
  return openJson(k, envelope, AAD);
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
 * Exactly what leaves the device. His AI provider keys, the sync secret, the
 * passphrase and the derived key never go in: they stay in this browser only.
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

/* ---------- passphrase: set once, or open again after a lock ---------- */
async function rememberKey(passphrase, salt, iterations) {
  const derived = await deriveKey(passphrase, salt, iterations);
  const raw = await exportKeyRaw(derived);
  keyObj = await importKey(raw);
  Object.assign(settings(), { salt, iter: iterations || ITERATIONS, keyB64: raw });
  settings().check = await sealJson(keyObj, 'englishlab-check', AAD + '|check');
  settings().encAt = settings().encAt || Date.now();
  store.save();
  return keyObj;
}

/** True when the passphrase he typed is the one this device was set up with. */
async function checkLocal(passphrase) {
  const c = settings();
  if (!c.salt || !c.check) return false;
  const derived = await deriveKey(passphrase, c.salt, c.iter || ITERATIONS);
  try {
    const v = await openJson(derived, c.check, AAD + '|check');
    return v === 'englishlab-check';
  } catch (e) {
    return false;
  }
}

/**
 * One entry point for both cases:
 *  - first device: makes the salt and the key;
 *  - a device that already has a salt (or a sealed blob on the server): opens it.
 * Returns {ok} or {ok:false, reason} — never throws at the caller.
 */
export async function unlockOrSetup(passphrase) {
  const pass = String(passphrase || '');
  if (pass.length < 8) return { ok: false, reason: 'العبارة قصيرة — ٨ حروف على الأقل' };
  const c = settings();

  // 1) this device knows the salt: check against it, works offline
  if (c.salt && await checkLocal(pass)) {
    await rememberKey(pass, c.salt, c.iter || ITERATIONS);
    return { ok: true, mode: 'unlocked' };
  }

  // 2) no usable local salt: the sealed blob on the server carries its own salt
  let remote = null;
  try { remote = await call('GET'); } catch (e) { remote = null; }

  if (isEnvelope(remote)) {
    const salt = remote.kdf.s;
    const iter = Number(remote.kdf.i) || ITERATIONS;
    const derived = await deriveKey(pass, salt, iter);
    try {
      await openJson(derived, remote, AAD);
    } catch (e) {
      return { ok: false, reason: 'العبارة دي مش اللي النسخة اللي على السيرفر اتشفرت بيها' };
    }
    await rememberKey(pass, salt, iter);
    return { ok: true, mode: 'opened' };
  }

  // 3) this device already has a salt, so it is not a fresh setup: a wrong
  //    passphrase must never be allowed to make a new one and orphan the sealed
  //    copy on the server.
  if (c.salt) {
    if (c.check) {
      return { ok: false, reason: remote ? 'العبارة غلط — جرب تاني' : 'مفيش شبكة، والعبارة دي مش اللي على الجهاز ده' };
    }
    await rememberKey(pass, c.salt, c.iter || ITERATIONS);
    return { ok: true, mode: 'unlocked' };
  }

  // 4) first setup on any device: the old plaintext blob, if there is one, is
  //    migrated by the sync that follows.
  const salt = b64(randomBytes(16));
  await rememberKey(pass, salt, ITERATIONS);
  return { ok: true, mode: 'created', hadPlaintext: isLegacyPlain(remote) };
}

/** Forget the key on this device. The sealed copy on the server stays readable with the passphrase. */
export function lockNow() {
  const c = settings();
  keyObj = null;
  c.keyB64 = '';
  store.save();
}

/* ---------- the two directions ---------- */
export async function pullOnly() {
  const remote = await call('GET');
  if (isEnvelope(remote)) return await unseal(remote);
  if (isLegacyPlain(remote)) return remote.data;
  return null;
}

export async function syncNow({ silent = false } = {}) {
  const c = settings();
  if (!c.enabled || !c.url || !c.secret) {
    if (!silent) toast('التزامن مقفول — فعّله وحط رابط الـWorker والمفتاح', 'bad');
    return { ok: false, reason: 'not-configured' };
  }
  if (!c.salt) {
    if (!silent) toast('حدّد عبارة مرور للتشفير الأول — التزامن مش بيطلع من غير تشفير', 'bad');
    return { ok: false, reason: 'no-passphrase' };
  }
  if (!isUnlocked()) {
    if (!silent) toast('التزامن مقفول على الجهاز ده — اكتب عبارة المرور', 'bad');
    return { ok: false, reason: 'locked' };
  }
  try {
    const remote = await call('GET');
    let payload = null;
    let migrated = false;
    if (isEnvelope(remote)) {
      try {
        payload = await unseal(remote);
      } catch (e) {
        throw new Error('النسخة اللي على السيرفر مش بتتفتح بالمفتاح اللي على الجهاز ده — اكتب عبارة المرور تاني');
      }
    } else if (isLegacyPlain(remote)) {
      // an old unencrypted copy: take its data, then overwrite it sealed
      payload = remote.data;
      migrated = true;
    }

    const before = (store.state.bank || []).length;
    if (payload) {
      const merged = mergeStates(store.state, payload);
      store.state.bank = merged.bank;
      store.state.results = merged.results;
      store.state.mistakes = merged.mistakes;
      store.state.srs = merged.srs;
      store.state.game = merged.game;
      const localKeys = store.state.settings.keys || {};
      const localSync = store.state.settings.sync;
      store.state.settings = { ...merged.settings, keys: localKeys, sync: localSync };
    }
    const sealed = await seal(syncPayload());
    await call('PUT', sealed);
    settings().last = sealed.savedAt;
    settings().lastError = '';
    store.save();
    const after = (store.state.bank || []).length;
    if (!silent) {
      const note = migrated ? ' — والنسخة القديمة اللي كانت مكشوفة اتشفرت' : '';
      toast(`اتزامن ✅ — المحصلة ${after} عنصر${after !== before ? ' (اتغيرت)' : ''}${note}`);
    }
    return { ok: true, bank: after, added: after - before, savedAt: sealed.savedAt, migrated };
  } catch (e) {
    const msg = String(e && e.message || e);
    settings().lastError = msg;
    store.save();
    if (!silent) toast('التزامن فشل: ' + msg, 'bad');
    return { ok: false, reason: msg };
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
  if (c.enabled && c.url && c.secret && isUnlocked()) {
    setTimeout(() => { syncNow({ silent: true }); }, 1500);
  }
}

function schedulePush() {
  if (!syncReady()) return;
  clearTimeout(timer);
  timer = setTimeout(() => { syncNow({ silent: true }); }, 20000);
}

/* ---------- backup of the sealed blob ---------- */
function download(name, text, type) {
  const blob = new Blob([text], { type: type || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
  return name;
}

/**
 * Save the sealed copy he can keep. Prefers what is on the server (that is the
 * copy another device would need); if the Worker is unreachable, seals what is
 * on this device right now. Never writes plaintext to disk.
 */
export async function exportEncrypted() {
  const c = settings();
  if (!c.salt) throw new Error('فعّل التشفير الأول');
  let envelope = null;
  let from = 'remote';
  try {
    const remote = await call('GET');
    if (isEnvelope(remote)) envelope = remote;
  } catch (e) { /* offline: fall through to a local seal */ }
  if (!envelope) {
    if (!isUnlocked()) throw new Error('الجهاز مقفول — اكتب عبارة المرور الأول');
    envelope = await seal(syncPayload());
    from = 'local';
  }
  const day = new Date().toISOString().slice(0, 10);
  const name = download(`english-lab-sync-${day}.json`, JSON.stringify(envelope, null, 2), 'application/json');
  return { name, from };
}

/**
 * Put an exported file back on the server. If it was sealed with a different
 * passphrase, this device drops its key and asks for that one.
 */
export async function restoreEncrypted(text) {
  let env = null;
  try { env = JSON.parse(String(text || '')); } catch (e) { throw new Error('الملف مش JSON صالح'); }
  if (!isEnvelope(env)) throw new Error('الملف ده مش نسخة مشفرة من English Lab');
  const c = settings();
  const salt = env.kdf.s;
  if (salt !== c.salt) {
    // a different setup: adopt its salt and forget this device's key
    c.salt = salt;
    c.iter = Number(env.kdf.i) || ITERATIONS;
    c.keyB64 = '';
    c.check = null;
    keyObj = null;
    store.save();
  }
  await call('PUT', env);
  return { locked: !isUnlocked(), savedAt: env.savedAt || 0 };
}

/** One line for the settings card. */
export function syncStatusLine() {
  const c = settings();
  if (!c.enabled) return 'مقفول — التطبيق شغال على الجهاز ده لوحده';
  if (!c.url || !c.secret) return 'ناقص رابط الـWorker أو المفتاح';
  if (!c.salt) return 'ناقص عبارة المرور — التزامن مش بيطلع من غير تشفير';
  if (!isUnlocked()) return 'مقفول على الجهاز ده — اكتب عبارة المرور';
  if (c.lastError) return 'آخر محاولة فشلت: ' + c.lastError;
  if (c.last) return 'آخر تزامن: ' + new Date(c.last).toLocaleString('ar-EG');
  return 'جاهز — لسه ما اتزامنش';
}

export function encStatusLine() {
  const c = settings();
  if (!c.salt) return { text: 'لسه مش مفعّل', tone: 'bad' };
  if (!isUnlocked()) return { text: 'مقفول على الجهاز ده', tone: 'warn' };
  return { text: 'مفعّل — اللي بيطلع مشفر', tone: 'ok' };
}
