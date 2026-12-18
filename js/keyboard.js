// keyboard.js — an on-screen keyboard that lights up as he types and can be tapped.
// It writes into whatever text field has focus, so it works everywhere in the app:
// the letter-by-letter trainer, the typing screen, cloze, short answers, the level test.
import { store, toast } from './core.js';
import * as keysound from './keysound.js';

const ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

const HINT = {
  q: 'ض', w: 'ص', e: 'ث', r: 'ق', t: 'ف', y: 'غ', u: 'ع', i: 'ه', o: 'خ', p: 'ح',
  a: 'ش', s: 'س', d: 'ي', f: 'ب', g: 'ل', h: 'ا', j: 'ت', k: 'ن', l: 'م',
  z: 'ئ', x: 'ء', c: 'ؤ', v: 'ر', b: 'لا', n: 'ى', m: 'ة',
};

let panel = null;
let target = null;
let shift = false;
let auto = true;
let nextChar = null;

const isText = (el) => {
  if (!el) return false;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName !== 'INPUT') return false;
  const t = (el.type || 'text').toLowerCase();
  return ['text', 'search', 'email', 'url', 'tel', ''].includes(t);
};

function build() {
  if (panel) return panel;
  panel = document.createElement('div');
  panel.className = 'kb';
  panel.id = 'onScreenKb';
  panel.innerHTML = `
    <div class="kb-head">
      <b>كيبورد على الشاشة — دوس على الحرف</b>
      <span class="kb-next" id="kbNext" aria-live="polite"></span>
      <div class="row gap">
        <button class="btn sm" data-kb="hide">إخفاء</button>
      </div>
    </div>
    ${ROWS.map((row) => `<div class="kb-row">${row.map((k) => `<button class="kb-key" data-key="${k}"><b>${k}</b><i>${HINT[k] || ''}</i></button>`).join('')}</div>`).join('')}
    <div class="kb-row">
      <button class="kb-key wide" data-kb="shift"><b>Shift</b></button>
      <button class="kb-key" data-key=","><b>,</b></button>
      <button class="kb-key space" data-key=" "><b>مسافة</b></button>
      <button class="kb-key" data-key="."><b>.</b></button>
      <button class="kb-key wide" data-kb="back"><b>⌫</b></button>
    </div>`;
  document.body.appendChild(panel);

  // taps must not steal focus from the field he is typing in
  panel.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    e.preventDefault();
    const k = btn.dataset.key;
    keysound.click();
    if (btn.dataset.kb === 'hide') { hide(); return; }
    if (btn.dataset.kb === 'shift') { shift = !shift; paintShift(); return; }
    if (btn.dataset.kb === 'back') { typeKey('back'); return; }
    if (k != null) typeKey(k);
  });
  return panel;
}

function paintShift() {
  const b = panel && panel.querySelector('[data-kb="shift"]');
  if (!b) return;
  b.classList.toggle('hit', shift);
  for (const key of panel.querySelectorAll('[data-key]')) {
    const c = key.dataset.key;
    const b = key.querySelector('b');
    if (b) b.textContent = shift && /^[a-z]$/.test(c) ? c.toUpperCase() : c === ' ' ? 'مسافة' : c;
    else key.textContent = shift && /^[a-z]$/.test(c) ? c.toUpperCase() : c === ' ' ? 'مسافة' : c;
  }
}

function field() {
  const el = document.activeElement;
  if (isText(el) && el.dataset.kb !== 'off' && !el.disabled && !el.readOnly) return el;
  if (target && document.contains(target) && isText(target)) return target;
  return null;
}

function typeKey(k) {
  const el = field();
  if (!el) { toast('دوس على خانة الكتابة الأول', 'bad'); return; }
  el.focus();
  const start = el.selectionStart == null ? el.value.length : el.selectionStart;
  const end = el.selectionEnd == null ? el.value.length : el.selectionEnd;

  if (k === 'back') {
    if (start === end && start === 0) return;
    const from = start === end ? start - 1 : start;
    el.value = el.value.slice(0, from) + el.value.slice(end);
    el.setSelectionRange(from, from);
  } else {
    const ch = shift && /^[a-z]$/.test(k) ? k.toUpperCase() : k;
    el.value = el.value.slice(0, start) + ch + el.value.slice(end);
    const at = start + ch.length;
    el.setSelectionRange(at, at);
    if (shift) { shift = false; paintShift(); }
  }
  // the app listens for input, so a tap behaves exactly like a keystroke
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true }));
}

function flash(key) {
  if (!panel || !key) return;
  const k = String(key);
  const sel = k === ' ' ? '[data-key=" "]' : `[data-key="${k.toLowerCase()}"]`;
  const btn = panel.querySelector(sel);
  if (!btn) return;
  btn.classList.add('hit');
  setTimeout(() => btn.classList.remove('hit'), 130);
}

export function show() {
  build().classList.add('on');
  document.body.classList.add('kb-open');
  // the panel takes the bottom of the screen: keep the field he is typing in sight
  const el = field();
  if (el) setTimeout(() => {
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { el.scrollIntoView(); }
  }, 120);
}

export function hide() {
  if (panel) panel.classList.remove('on');
  document.body.classList.remove('kb-open');
}

export function toggle() {
  if (panel && panel.classList.contains('on')) hide();
  else show();
}

export function isOpen() {
  return !!(panel && panel.classList.contains('on'));
}

/** Light a key without typing it — used when the app shows the next expected letter. */
export function highlight(ch) {
  flash(ch);
}

/** The next letter he has to type: it pulses on the keyboard and is named above it.
    Pass null (or nothing) to clear it — a field with no target just types freely. */
export function setNext(ch) {
  nextChar = ch == null || ch === '' ? null : String(ch);
  if (!panel) return;
  panel.querySelectorAll('.kb-key.next').forEach((k) => k.classList.remove('next'));
  const label = panel.querySelector('#kbNext');
  if (!nextChar) { if (label) { label.textContent = ''; label.hidden = true; } return; }
  const sel = nextChar === ' ' ? '[data-key=" "]' : `[data-key="${nextChar.toLowerCase()}"]`;
  const btn = panel.querySelector(sel);
  if (btn) btn.classList.add('next');
  if (label) {
    label.hidden = false;
    label.innerHTML = `الجاي: <b dir="ltr">${nextChar === ' ' ? 'مسافة' : nextChar}</b>`;
  }
}

/** Guide a field through a target text: call on every input, it works out the next letter. */
export function guide(el, text) {
  if (!el) { setNext(null); return; }
  const at = String(el.value || '').length;
  setNext(String(text || '')[at] || null);
}

export function initKeyboard() {
  build();
  if (store.state.settings.kbAuto === undefined) store.state.settings.kbAuto = true;
  // on a phone the system keyboard is the right one; the on-screen one is opt-in there
  const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  auto = store.state.settings.kbAuto !== false && !touch;

  document.addEventListener('focusin', (e) => {
    const el = e.target;
    if (!isText(el) || el.dataset.kb === 'off') return;
    target = el;
    // only the practice fields summon the keyboard on their own; elsewhere it
    // would sit under the page as a slab the moment any box is focused
    if (auto && el.dataset.kb === 'on') show();
  });
  document.addEventListener('focusout', () => {
    // keep the panel open while he taps it; only the pointerdown on a key matters
    setTimeout(() => {
      const el = document.activeElement;
      if (!isText(el) && !(panel && panel.contains(el))) { /* stay open, he may tap back */ }
    }, 0);
  });

  // every physical keystroke lights the matching key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { hide(); return; }
    const el = document.activeElement;
    if (!isText(el) || el.dataset.kb === 'off') return;
    if (e.key.length === 1) { keysound.click(); flash(e.key); if (nextChar && e.key.toLowerCase() === nextChar.toLowerCase()) setNext(null); }
    else if (e.key === 'Backspace') { keysound.click(); flashKey('back'); }
    else if (e.key === ' ') { keysound.click(); flash(' '); }
  });
}

function flashKey(kind) {
  if (!panel) return;
  const b = panel.querySelector(`[data-kb="${kind}"]`);
  if (!b) return;
  b.classList.add('hit');
  setTimeout(() => b.classList.remove('hit'), 130);
}

export { HINT };
