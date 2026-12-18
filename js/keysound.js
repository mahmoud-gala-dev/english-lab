// keysound.js — the keyboard's own click, and a short right/wrong note.
// All of it is generated in the page with the Web Audio API: no files, no latency, and
// every sound is a few hundredths of a second long. One shared context and a hard
// rate limit mean a fast typist never stacks voices or waits on a queue.
import { store } from './core.js';

let ctx = null;
let master = null;
let lastAt = 0;

const enabled = () => {
  const s = store.state && store.state.settings;
  return !s || s.sound !== false;
};

function ensure() {
  if (!enabled()) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.09;
      master.connect(ctx.destination);
    } catch (e) { return null; }
  }
  if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
  return ctx;
}

/* one short tone; `when` is an offset from now so two notes can make a pair */
function tone(freq, dur, type, gain, when = 0) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.01);
}

/* the tick of a key: 12ms, low, quiet, and skipped if another one just played */
export function click() {
  if (!enabled()) return;
  const now = performance.now();
  if (now - lastAt < 22) return;
  lastAt = now;
  tone(196, 0.022, 'triangle', 0.16);
}

/* the right letter: a small rising pair */
export function right() {
  if (!enabled()) return;
  tone(880, 0.05, 'sine', 0.12, 0);
  tone(1320, 0.06, 'sine', 0.09, 0.05);
}

/* the wrong letter: one low, short buzz */
export function wrong() {
  if (!enabled()) return;
  tone(150, 0.07, 'square', 0.1);
}

/* a small confirm for a finished word */
export function done() {
  if (!enabled()) return;
  tone(660, 0.06, 'sine', 0.1, 0);
  tone(990, 0.07, 'sine', 0.08, 0.06);
  tone(1320, 0.08, 'sine', 0.06, 0.12);
}
