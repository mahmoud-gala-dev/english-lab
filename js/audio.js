// audio.js — the app's own voice: real audio files that ship with the app.
//
// Why this exists: the browser voice sounds like a robot and is different on every
// device. Every word and sentence the app ships has a clip in ./audio, listed in
// ./audio/manifest.json. Nothing here calls a speech API — the files are made once,
// stored in the repo, and played from the page (offline too).
//
// The lookup key is the text itself, normalised (lower-case, no punctuation), so any
// entry the app shows finds its clip without storing an id on the entry.

const MANIFEST = './audio/manifest.json';

let lib = null;      // { items, byText, count, accent, engine }
let loading = null;
let el = null;       // one shared <audio>: a new tap stops the clip that is playing
let stamp = 0;

/** The same key the build script uses: lower-case, straight quotes, no punctuation. */
export function normText(t) {
  return String(t || '')
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Load the manifest once. A missing or broken manifest leaves the app working. */
export function loadLibrary() {
  if (lib) return Promise.resolve(lib);
  if (loading) return loading;
  loading = fetch(MANIFEST, { cache: 'force-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((json) => {
      const byText = new Map();
      const items = (json && json.items) || {};
      for (const id of Object.keys(items)) {
        const it = items[id] || {};
        if (!it.f || !it.t || !it.b) continue; // no file on disk yet → not in the library
        const key = normText(it.t);
        if (key && !byText.has(key)) byText.set(key, { id, text: it.t, file: it.f, dur: Number(it.d) || 0 });
      }
      lib = {
        items,
        byText,
        count: byText.size,
        accent: (json && json.accent) || 'en-US',
        engine: (json && json.engine) || '',
      };
      return lib;
    })
    .catch(() => {
      lib = { items: {}, byText: new Map(), count: 0, accent: 'en-US', engine: '' };
      return lib;
    });
  return loading;
}

/** What is in the library right now (null before the manifest lands). */
export function libraryStatus() { return lib; }

export function findClip(text) {
  if (!lib) return null;
  return lib.byText.get(normText(text)) || null;
}

export function hasClip(text) { return !!findClip(text); }

/** Called when a queued lookup finds nothing, so the caller can use the browser voice. */
export let onMiss = null;
export function setMissHandler(fn) { onMiss = fn; }

function audioEl() {
  if (!el) {
    el = new Audio();
    el.preload = 'none';
    el.setAttribute('playsinline', '');
    if ('preservesPitch' in el) el.preservesPitch = true; // slow playback stays natural
  }
  return el;
}

/** The shared player, for diagnostics and for the guide screens. */
export function player() { return el; }

/** Stop whatever is playing. */
export function stop() {
  stamp += 1;
  if (!el) return;
  try { el.pause(); el.currentTime = 0; } catch (e) { /* nothing playing */ }
}

/**
 * Play the clip for this text.
 *   'file'    — the clip is playing (or about to)
 *   'pending' — the manifest is still loading; it plays (or misses) when it lands
 *   null      — the library has no clip, the caller may fall back to the browser voice
 * onEnded, when given, runs once when the clip finishes (playlists use it to pace).
 * onFail, when given, runs if the browser refuses to start the clip (no gesture yet,
 * or a file that will not load), so the caller can use the browser voice instead.
 */
export function playClip(text, rate, onEnded, onFail) {
  const wanted = String(text || '');
  if (!wanted.trim()) return null;
  const clip = findClip(wanted);
  if (!clip) {
    if (!lib && loading) {
      loading.then(() => {
        if (findClip(wanted)) playClip(wanted, rate, onEnded, onFail);
        else if (onMiss) onMiss(wanted, rate);
      });
      return 'pending';
    }
    return null;
  }
  const a = audioEl();
  const speed = Math.min(1.5, Math.max(0.5, Number(rate) || 1));
  const mine = ++stamp;
  try { a.pause(); } catch (e) { /* not playing */ }
  a.src = new URL(clip.file, new URL(MANIFEST, location.href)).href;
  a.playbackRate = speed;
  a.onended = onEnded ? () => { if (mine === stamp) onEnded(); } : null;
  const p = a.play();
  if (p && p.catch) {
    p.catch(() => {
      // refused or missing: hand it back to the caller (or to the plain fallback),
      // and always let whoever is waiting for the end know this clip produced no sound
      if (mine !== stamp) return;
      if (onFail) onFail();
      else if (onMiss) onMiss(wanted, rate);
    });
  }
  return 'file';
}

/** Warm the manifest early so a tap plays immediately. Never plays anything. */
export function initAudio() {
  loadLibrary().catch(() => {});
}
