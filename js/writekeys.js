// writekeys.js — drive the write screen from the keyboard.
// Left/right move a cursor word by word through the sentence, Enter drops the current word
// into the input, and one menu holds every control of the exercise so nothing is out of reach.
import { esc, speak, toast } from './core.js';
import { openSheet, closeSheet } from './shell.js';

const $ = (id) => document.getElementById(id);

let cursor = 0;
let words = [];
let bound = false;

const input = () => $('drillInput');
const stripWords = () => [...document.querySelectorAll('#strip .w')];

function readWords() {
  words = stripWords().map((el) => el.textContent.trim()).filter(Boolean);
  if (cursor >= words.length) cursor = Math.max(0, words.length - 1);
}

function paint() {
  const els = stripWords();
  els.forEach((el, i) => el.classList.toggle('wcursor', i === cursor));
  const pos = $('wkPos');
  if (pos) pos.textContent = words.length ? `${cursor + 1} / ${words.length}` : '—';
  const cur = $('wkWord');
  if (cur) cur.textContent = words[cursor] || '';
}

function move(delta, quiet) {
  readWords();
  if (!words.length) return;
  cursor = Math.max(0, Math.min(words.length - 1, cursor + delta));
  paint();
  if (!quiet && words[cursor]) speak(words[cursor]);
}

/** Put the current word into the answer box, the way typing it would. */
function insertWord() {
  const box = input();
  if (!box || box.disabled) return;
  readWords();
  const w = words[cursor];
  if (!w) return;
  const val = box.value;
  box.value = (val && !/\s$/.test(val) ? val + ' ' : val) + w + ' ';
  box.dispatchEvent(new Event('input', { bubbles: true }));
  cursor = Math.min(words.length - 1, cursor + 1);
  paint();
  box.focus();
}

function clearAnswer() {
  const box = input();
  if (!box) return;
  box.value = '';
  box.dispatchEvent(new Event('input', { bubbles: true }));
  cursor = 0;
  paint();
  box.focus();
}

function click(id) {
  const el = $(id);
  if (el) el.click();
}

export function openWriteMenu() {
  const body = openSheet(`
    <h3>كل أوامر التمرين</h3>
    <div class="sheet-list">
      <button class="sheet-row" data-act="next">⬅<span>الكلمة اللي بعدها<small>أو سهم الشمال</small></span></button>
      <button class="sheet-row" data-act="prev">➡<span>الكلمة اللي قبلها<small>أو سهم اليمين</small></span></button>
      <button class="sheet-row" data-act="insert">⏎<span>حط الكلمة الحالية في الإجابة<small>أو Enter</small></span></button>
      <button class="sheet-row" data-act="sayWord">🔊<span>اسمع الكلمة الحالية</span></button>
      <button class="sheet-row" data-act="hint">💡<span>تلميح للكلمة الجاية</span></button>
      <button class="sheet-row" data-act="check">✅<span>تحقق من الإجابة<small>Ctrl + Enter</small></span></button>
      <button class="sheet-row" data-act="clear">🧹<span>امسح اللي كتبته</span></button>
      <button class="sheet-row" data-act="saySentence">🔊<span>اسمع الجملة كلها</span></button>
      <button class="sheet-row" data-act="letters">🔤<span>وضع حرف بحرف</span></button>
      <button class="sheet-row" data-act="words">📝<span>وضع النص الكامل</span></button>
      <button class="sheet-row" data-act="restart">↺<span>ابدأ الجملة من الأول</span></button>
      <button class="sheet-row" data-act="next_sentence">➡<span>جملة تانية</span></button>
      <button class="sheet-row" data-act="bank">📚<span>اختار جملة من المحصلة</span></button>
    </div>`);
  body.querySelectorAll('[data-act]').forEach((b) => {
    b.onclick = () => {
      const act = b.dataset.act;
      closeSheet();
      switch (act) {
        case 'next': move(1); break;
        case 'prev': move(-1); break;
        case 'insert': insertWord(); break;
        case 'sayWord': if (words[cursor]) speak(words[cursor]); break;
        case 'hint': click('drillHint'); break;
        case 'check': click('drillCheck'); break;
        case 'clear': clearAnswer(); break;
        case 'saySentence': click('drillSpeakSrc'); break;
        case 'letters': click('modeLetters'); break;
        case 'words': click('modeWords'); break;
        case 'restart': click('drillRestart'); break;
        case 'next_sentence': click('drillNext'); break;
        case 'bank': click('drillFromBank'); break;
        default: break;
      }
    };
  });
}

function onKey(e) {
  if (!document.getElementById('view-write')?.classList.contains('on')) return;
  const box = input();
  if (!box) return;
  const typing = e.target === box || /INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '');
  const mod = e.metaKey || e.ctrlKey;

  if (mod && e.key === 'Enter') { e.preventDefault(); click('drillCheck'); return; }
  if (!typing) return;

  if (e.key === 'ArrowLeft' && !mod) { e.preventDefault(); move(-1); return; }
  if (e.key === 'ArrowRight' && !mod) { e.preventDefault(); move(1); return; }
  if (e.key === 'Enter' && !e.shiftKey) {
    // Enter alone: if the word cursor is off the end, check; otherwise drop the word in
    readWords();
    if (cursor < words.length) { e.preventDefault(); insertWord(); }
  }
}

function paintBar() {
  const host = $('wkBar');
  if (!host) return;
  host.innerHTML = `
    <div class="wk-row">
      <button class="btn sm" id="wkPrev" title="الكلمة اللي قبلها (سهم اليمين)">→</button>
      <button class="btn sm" id="wkNext" title="الكلمة اللي بعدها (سهم الشمال)">←</button>
      <span class="pill" id="wkPos">—</span>
      <span class="wk-word" id="wkWord" dir="ltr"></span>
      <button class="btn sm" id="wkInsert">حط الكلمة</button>
      <button class="btn sm" id="wkMenu">☰ كل الأوامر</button>
    </div>`;
  $('wkPrev').onclick = () => move(-1);
  $('wkNext').onclick = () => move(1);
  $('wkInsert').onclick = insertWord;
  $('wkMenu').onclick = openWriteMenu;
}

export function initWriteKeys() {
  const drill = $('drillBox');
  if (drill && !$('wkBar')) {
    const bar = document.createElement('div');
    bar.id = 'wkBar';
    bar.className = 'wk-bar';
    // sit right above the typing box, whatever the drill markup looks like
    const anchor = [...drill.children].find((el) => el.id === 'drillInput') || null;
    try {
      if (anchor) drill.insertBefore(bar, anchor);
      else drill.appendChild(bar);
    } catch (e) {
      drill.appendChild(bar);
    }
    paintBar();
  }
  // hover marks the word he is on, and a click moves the cursor to that word,
  // so he can drive the sentence with the mouse as well as the arrows
  const stripEl = $('strip');
  if (stripEl && !stripEl.dataset.hoverBound) {
    stripEl.dataset.hoverBound = '1';
    stripEl.addEventListener('click', (ev) => {
      const w = ev.target.closest('.w');
      if (!w) return;
      readWords();
      const i = stripWords().indexOf(w);
      if (i < 0) return;
      cursor = i;
      paint();
      if (words[cursor]) speak(words[cursor]);
    });
    stripEl.addEventListener('mousemove', (ev) => {
      const w = ev.target.closest('.w');
      stripWords().forEach((el) => el.classList.toggle('wnext', el === w));
    });
    stripEl.addEventListener('mouseleave', () => stripWords().forEach((el) => el.classList.remove('wnext')));
  }
  // a right click (or long press) anywhere on the exercise opens the same menu
  if (drill && !drill.dataset.menuBound) {
    drill.dataset.menuBound = '1';
    drill.addEventListener('contextmenu', (e) => {
      if (e.target.closest('textarea, input')) return;
      e.preventDefault();
      openWriteMenu();
    });
    let press = null;
    drill.addEventListener('touchstart', (e) => {
      press = setTimeout(() => openWriteMenu(), 600);
    }, { passive: true });
    drill.addEventListener('touchend', () => clearTimeout(press));
    drill.addEventListener('touchmove', () => clearTimeout(press), { passive: true });
  }
  // the strip is re-rendered by the app on every keystroke and every new sentence
  const strip = $('strip');
  if (strip && !strip.dataset.wkBound) {
    strip.dataset.wkBound = '1';
    new MutationObserver(() => {
      const before = words.length;
      readWords();
      if (before !== words.length) cursor = Math.min(cursor, Math.max(0, words.length - 1));
      paint();
    }).observe(strip, { childList: true });
  }
  if (!bound) {
    document.addEventListener('keydown', onKey);
    document.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'drillInput') { readWords(); paint(); }
    });
    bound = true;
  }
  readWords();
  paint();
}

export function setWordCursor(i) {
  readWords();
  if (!words.length) return;
  cursor = Math.max(0, Math.min(words.length - 1, Number(i) || 0));
  paint();
}

export function resetWriteCursor() {
  cursor = 0;
  readWords();
  paint();
}
