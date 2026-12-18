// shell.js — the app window around the app: sidebar on a desktop, bottom tabs on a phone,
// a command palette for the keyboard, and sheets for everything that used to be a hidden tab.
// It never re-renders a view; it only decides where you can go and keeps the chrome in sync.
import { esc } from './core.js';
import { SECTIONS, GROUPS } from './launcher.js';
import { searchAll } from './usearch.js';

const $ = (id) => document.getElementById(id);

/* one line icon per section, same stroke language as the launcher glyphs */
const ICON = {
  dashboard: '<path d="M4 13h7V4H4zM13 20h7v-9h-7zM4 20h7v-4H4zM13 8h7V4h-7z"/>',
  translate: '<path d="M4 7h9M8 5v2c0 4-2 6-5 7M6 12c1 2 3 3 5 3"/><path d="M13 19l3-7 3 7M14 17h4"/>',
  train: '<path d="M4 18V9M10 18V5M16 18v-6M22 18v-9"/>',
  write: '<path d="M5 19l1-4 8-8 3 3-8 8z"/><path d="M14 6l2-2 3 3-2 2z"/>',
  chat: '<path d="M4 6h16v9H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
  ai: '<path d="M12 4l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
  review: '<path d="M6 4h12v16H6z"/><path d="M9 9h6M9 13h6M9 17h3"/>',
  notebook: '<path d="M7 4h10v16H7z"/><path d="M10 8l4 4M14 8l-4 4"/>',
  bank: '<path d="M4 8l8-4 8 4"/><path d="M6 10v7M12 10v7M18 10v7M4 19h16"/>',
  games: '<path d="M7 9h10a4 4 0 014 4 3 3 0 01-5 2l-2-2H10l-2 2a3 3 0 01-5-2 4 4 0 014-4z"/><path d="M8 13h3M9.5 11.5v3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2M6.5 6.5l1.5 1.5M16 16l1.5 1.5M17.5 6.5L16 8M8 16l-1.5 1.5"/>',
  guide: '<circle cx="12" cy="12" r="8"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.8.6-1.5 1-1.5 2"/><path d="M12 17h.01"/>',
  launcher: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
};

const GROUP_ORDER = [
  { id: 'today', name: 'النهاردة' },
  { id: 'learn', name: 'تعلّم' },
  { id: 'keep', name: 'راجع واحفظ' },
  { id: 'play', name: 'العب' },
  { id: 'system', name: 'النظام' },
];

/* the five things a thumb reaches for */
const MOBILE_TABS = [
  { view: 'launcher', name: 'الرئيسية', icon: 'launcher' },
  { view: 'train', name: 'تدريب', icon: 'train' },
  { view: 'write', name: 'اكتب', icon: 'write' },
  { view: 'chat', name: 'محادثة', icon: 'chat' },
  { view: '__more', name: 'المزيد', icon: 'more' },
];

const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name] || ICON.dashboard}</svg>`;
const sectionOf = (id) => SECTIONS.find((s) => s.id === id) || { id, name: id, en: id, desc: '', glyph: 'dashboard' };

function go(view) {
  const fn = window.__showView;
  if (typeof fn === 'function') fn(view);
  else location.hash = view;
  closeSheet();
}

/* ================= sidebar ================= */
function buildRail() {
  const rail = $('rail');
  if (!rail) return;
  rail.innerHTML = `
    <div class="rail-brand">
      <span class="mark">EL</span>
      <div><b>English Lab</b><small>معمل الإنجليزي</small></div>
    </div>
    <div class="rail-scroll" id="railScroll">
      <div class="rail-group">
        <span>ابدأ</span>
        <button class="rail-item" data-go="launcher">${svg('launcher')}<span class="rl">الأقسام</span><span class="rn">⌘K</span></button>
      </div>
      ${GROUP_ORDER.map((g) => {
        const items = SECTIONS.filter((s) => s.group === g.id);
        if (!items.length) return '';
        return `<div class="rail-group">
          <span>${esc(g.name)}</span>
          ${items.map((s) => `<button class="rail-item" data-go="${esc(s.id)}" title="${esc(s.desc)}">${svg(s.glyph)}<span class="rl">${esc(s.name)}</span></button>`).join('')}
        </div>`;
      }).join('')}
    </div>
    <div class="rail-foot">
      <button class="rail-item" data-palette="1">${svg('ai')}<span class="rl">أوامر سريعة</span><span class="rn">⌘K</span></button>
      <div class="rail-user">
        <span class="av">م</span>
        <div><b>محمود</b><small id="railMeta">جاهز للتمرين</small></div>
      </div>
    </div>`;
  rail.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => go(b.dataset.go); });
  rail.querySelector('[data-palette]').onclick = () => openPalette();
}

/* ================= bottom tabs ================= */
function buildMobileNav() {
  let nav = $('mnav');
  if (!nav) {
    nav = document.createElement('nav');
    nav.className = 'mnav';
    nav.id = 'mnav';
    document.body.appendChild(nav);
  }
  nav.innerHTML = MOBILE_TABS.map((t) => `
    <button data-mgo="${t.view}">${svg(t.icon)}<span>${esc(t.name)}</span></button>`).join('');
  nav.querySelectorAll('[data-mgo]').forEach((b) => {
    b.onclick = () => {
      if (b.dataset.mgo === '__more') { openMoreSheet(); return; }
      go(b.dataset.mgo);
    };
  });
}

/* ================= sheets ================= */
function ensureSheet() {
  let wrap = $('sheetWrap');
  if (wrap) return wrap;
  wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.id = 'sheetWrap';
  wrap.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><div class="sheet-grab"></div><div id="sheetBody"></div></div>';
  wrap.addEventListener('click', (e) => { if (e.target === wrap) closeSheet(); });
  document.body.appendChild(wrap);
  return wrap;
}

export function closeSheet() {
  const wrap = $('sheetWrap');
  if (wrap) wrap.classList.remove('on');
}

export function openSheet(html) {
  const wrap = ensureSheet();
  $('sheetBody').innerHTML = html;
  wrap.classList.add('on');
  return $('sheetBody');
}

function openMoreSheet() {
  const body = openSheet(`
    <h3>كل الأقسام</h3>
    <div class="sheet-list">
      ${SECTIONS.map((s) => `<button class="sheet-row" data-sheet-go="${esc(s.id)}">${svg(s.glyph)}<span>${esc(s.name)}<small>${esc(s.desc)}</small></span></button>`).join('')}
    </div>
    <h3 class="mt">النظام</h3>
    <div class="sheet-list">
      <button class="sheet-row" data-sheet-act="theme">🌙<span>الوضع الليلي / النهاري</span></button>
      <button class="sheet-row" data-sheet-act="sound">🔊<span>الصوت</span></button>
      <button class="sheet-row" data-sheet-act="font">A±<span>حجم الخط</span></button>
      <button class="sheet-row" data-sheet-act="kb">⌨️<span>كيبورد على الشاشة</span></button>
    </div>`);
  body.querySelectorAll('[data-sheet-go]').forEach((b) => { b.onclick = () => go(b.dataset.sheetGo); });
  body.querySelectorAll('[data-sheet-act]').forEach((b) => {
    b.onclick = () => {
      const map = { theme: 'themeBtn', sound: 'soundBtn', font: 'fontBtn', kb: 'kbBtn' };
      const btn = $(map[b.dataset.sheetAct]);
      if (btn) btn.click();
      if (b.dataset.sheetAct !== 'kb') closeSheet();
    };
  });
}

/* ================= command palette ================= */
const COMMANDS = [
  ...SECTIONS.map((s) => ({ label: s.name, hint: s.en, run: () => go(s.id), keys: s.name + ' ' + s.en + ' ' + s.id })),
  { label: 'وضع ليلي / نهاري', hint: 'theme', run: () => $('themeBtn')?.click(), keys: 'theme dark light وضع ليلي نهاري' },
  { label: 'حجم الخط', hint: 'font', run: () => $('fontBtn')?.click(), keys: 'font حجم الخط' },
  { label: 'الصوت', hint: 'sound', run: () => $('soundBtn')?.click(), keys: 'sound صوت' },
  { label: 'مراجعة النهاردة', hint: 'review', run: () => go('review'), keys: 'مراجعة review srs' },
  { label: 'تقرير الشهر PDF', hint: 'pdf', run: () => go('play'), keys: 'pdf تقرير report' },
];

let palIdx = 0;
let palItems = COMMANDS;

function ensurePalette() {
  let wrap = $('paletteWrap');
  if (wrap) return wrap;
  wrap = document.createElement('div');
  wrap.className = 'palette-wrap';
  wrap.id = 'paletteWrap';
  wrap.innerHTML = `
    <div class="palette" role="dialog" aria-modal="true" aria-label="أوامر سريعة">
      <input id="palInput" type="text" placeholder="دوّر على كلمة، جملة، قصة، ملاحظة، أو إعداد…" autocomplete="off" spellcheck="false">
      <ul id="palList"></ul>
    </div>`;
  wrap.addEventListener('click', (e) => { if (e.target === wrap) closePalette(); });
  document.body.appendChild(wrap);
  const input = $('palInput');
  input.addEventListener('input', () => { palIdx = 0; paintPalette(input.value); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closePalette(); return; }
    if (e.key === 'ArrowDown') { palIdx = Math.min(palIdx + 1, palItems.length - 1); paintPalette(input.value); e.preventDefault(); return; }
    if (e.key === 'ArrowUp') { palIdx = Math.max(palIdx - 1, 0); paintPalette(input.value); e.preventDefault(); return; }
    if (e.key === 'Enter') { e.preventDefault(); palItems[palIdx]?.run(); closePalette(); }
  });
  return wrap;
}

function paintPalette(q) {
  const query = String(q || '').trim().toLowerCase();
  const cmds = query
    ? COMMANDS.filter((c) => c.keys.toLowerCase().includes(query) || c.label.toLowerCase().includes(query))
    : COMMANDS.slice(0, 12);
  const hits = query ? searchAll(q) : [];
  palItems = [...cmds, ...hits];
  const list = $('palList');
  if (!palItems.length) { list.innerHTML = '<li class="p-empty">مفيش حاجة بالاسم ده</li>'; return; }
  palIdx = Math.min(palIdx, palItems.length - 1);
  let lastGroup = '';
  list.innerHTML = palItems.map((c, i) => {
    const head = c.group && c.group !== lastGroup ? `<li class="p-group">${esc(c.group)}</li>` : '';
    lastGroup = c.group || lastGroup;
    return head + `<li role="option" aria-selected="${i === palIdx}" data-i="${i}">${esc(c.label)}<small>${esc(c.hint)}</small></li>`;
  }).join('');
  list.querySelectorAll('[data-i]').forEach((li) => {
    li.onclick = () => { palItems[Number(li.dataset.i)]?.run(); closePalette(); };
  });
}

export function openPalette() {
  const wrap = ensurePalette();
  wrap.classList.add('on');
  const input = $('palInput');
  input.value = '';
  paintPalette('');
  setTimeout(() => input.focus(), 30);
}

export function closePalette() {
  const wrap = $('paletteWrap');
  if (wrap) wrap.classList.remove('on');
}

/* ================= sync with the app ================= */
let current = 'launcher';

document.addEventListener('el:view', (e) => paintActive(e.detail));

/* one pill, moved to the item you opened, instead of the highlight jumping */
function moveRailIndicator(view) {
  const scroll = $('railScroll');
  if (!scroll) return;
  let ind = $('railInd');
  if (!ind) {
    ind = document.createElement('span');
    ind.id = 'railInd';
    ind.className = 'rail-ind';
    ind.setAttribute('aria-hidden', 'true');
    scroll.appendChild(ind);
  }
  const active = scroll.querySelector(`[data-go="${view}"]`);
  if (!active) { ind.style.opacity = '0'; return; }
  const r = active.getBoundingClientRect();
  const sr = scroll.getBoundingClientRect();
  ind.style.height = r.height + 'px';
  ind.style.transform = `translateY(${Math.round(r.top - sr.top + scroll.scrollTop)}px)`;
  ind.style.opacity = '1';
}

function paintActive(view) {
  current = view;
  document.querySelectorAll('#rail [data-go]').forEach((b) => b.classList.toggle('on', b.dataset.go === view));
  document.querySelectorAll('#mnav [data-mgo]').forEach((b) => b.classList.toggle('on', b.dataset.mgo === view));
  moveRailIndicator(view);
  const sec = sectionOf(view);
  document.title = view === 'launcher' ? 'English Lab | معمل الإنجليزي' : `${sec.name} · English Lab`;
  const meta = $('railMeta');
  if (meta) {
    const bank = (window.__elState?.bank || []).length;
    meta.textContent = bank ? `${bank} عنصر في محصلتك` : 'ابدأ بمحتوى جاهز';
  }
  // a phone keeps the last view; a desktop window remembers the section too
  try { localStorage.setItem('el.lastView', view); } catch (e) {}
}

function wrapShowView() {  const fn = window.__showView;
  if (typeof fn !== 'function' || fn.__wrapped) return;
  const wrapped = function (name, opts) {
    const r = fn(name, opts);
    paintActive(name);
    closePalette();
    closeSheet();
    return r;
  };
  wrapped.__wrapped = true;
  window.__showView = wrapped;
}

/* ================= keyboard ================= */
function onKey(e) {
  const tag = (e.target && e.target.tagName) || '';
  const typing = /INPUT|TEXTAREA|SELECT/.test(tag) || e.target?.isContentEditable;
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return; }
  if (e.key === 'Escape') { closePalette(); closeSheet(); return; }
  if (typing || mod || e.altKey) return;
  if (e.key === '/') { e.preventDefault(); openPalette(); return; }
  if (e.key === '?') { e.preventDefault(); openShortcuts(); return; }
}

function openShortcuts() {
  openSheet(`
    <h3>اختصارات الكيبورد</h3>
    <div class="sheet-list">
      <div class="sheet-row"><span class="kbd">⌘K</span><span>أوامر سريعة وكل الأقسام</span></div>
      <div class="sheet-row"><span class="kbd">/</span><span>بحث سريع</span></div>
      <div class="sheet-row"><span class="kbd">Esc</span><span>اقفل النافذة</span></div>
      <div class="sheet-row"><span class="kbd">?</span><span>الشاشة دي</span></div>
    </div>`);
}

/* ================= boot ================= */
function boot() {
  buildRail();
  buildMobileNav();
  ensureSheet();
  ensurePalette();
  // a search button in the top bar, before the icon buttons
  const top = document.querySelector('.top');
  if (top && !$('cmdBtn')) {
    const b = document.createElement('button');
    b.className = 'btn icon';
    b.id = 'cmdBtn';
    b.title = 'أوامر سريعة (⌘K)';
    b.textContent = '⌕';
    const first = $('themeBtn');
    try {
      if (first && first.parentElement === top) top.insertBefore(b, first);
      else top.appendChild(b);
    } catch (e) { top.appendChild(b); }
    b.onclick = () => openPalette();
  }
  wrapShowView();
  // app.js already picked the first view before this module ran
  paintActive(location.hash.slice(1) || 'launcher');
  document.addEventListener('keydown', onKey);
  /* the pill follows the layout when the rail scrolls or the window changes size */
  const scroll = $('railScroll');
  if (scroll) scroll.addEventListener('scroll', () => moveRailIndicator(current), { passive: true });
  addEventListener('resize', () => moveRailIndicator(current));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveRailIndicator(current)).catch(() => {});
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
