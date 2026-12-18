// usearch.js — one box that finds anything: a word, a phrase, a sentence, a story,
// a note, a setting, or a command. Results are grouped by where the hit lives, and
// opening one lands on that screen with the item in front of him.
import { store, esc } from './core.js';
import { READY_STORIES } from './data.js';

/* Arabic and English in one shape: no tashkeel, alef/ya/ta-marbuta folded, case ignored */
export function norm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\w\u0600-\u06FF ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const KIND_AR = { word: 'كلمة', phrase: 'عبارة', sentence: 'جملة', story: 'قصة' };

/* where a setting lives, so a hit scrolls to it instead of dumping him on the screen */
const SETTINGS_INDEX = [
  { label: 'مفتاح الذكاء الاصطناعي', hint: 'API key · Gemini', sel: '#aiKey' },
  { label: 'الثيم: ليلي / نهاري / تلقائي', hint: 'theme · dark · light', sel: '#themeSeg' },
  { label: 'حجم الخط', hint: 'font', sel: '#fontBtn' },
  { label: 'الصوت', hint: 'sound', sel: '#soundBtn' },
  { label: 'الكيبورد الشاشي', hint: 'keyboard', sel: '#kbBtn' },
  { label: 'النسخ الاحتياطي', hint: 'backup', sel: '#exportJson' },
  { label: 'التصدير والاستيراد', hint: 'export · import', sel: '#exportJson' },
];

function bankHits(q, limit) {
  const bank = (store.state && store.state.bank) || [];
  const out = [];
  for (const e of bank) {
    if (!e) continue;
    const en = norm(e.en);
    const ar = norm(e.ar);
    if (!en && !ar) continue;
    if (en.startsWith(q) || ar.startsWith(q)) out.unshift(e);
    else if (en.includes(q) || ar.includes(q)) out.push(e);
    if (out.length >= limit * 6) break;
  }
  return out.slice(0, limit);
}

function noteHits(q, limit) {
  const ms = (store.state && store.state.mistakes) || [];
  return ms
    .filter((m) => m && (norm(m.correct).includes(q) || norm(m.note || '').includes(q) || norm(m.given || '').includes(q)))
    .slice(0, limit);
}

function storyHits(q, limit) {
  return READY_STORIES
    .filter((s) => norm(s.title_en).includes(q) || norm(s.title_ar).includes(q) || norm((s.lines || []).map((l) => l.en).join(' ')).includes(q))
    .slice(0, limit);
}

function settingHits(q, limit) {
  return SETTINGS_INDEX.filter((s) => norm(s.label).includes(q) || norm(s.hint).includes(q)).slice(0, limit);
}

/* ---------------- opening a hit ---------------- */
function flash(el) {
  if (!el) return;
  el.classList.add('us-flash');
  setTimeout(() => el.classList.remove('us-flash'), 1600);
  try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
}

function go(view) {
  const dock = document.querySelector(`#dock [data-dock="${view}"]`);
  if (dock) { dock.click(); return; }
  location.hash = view;
}

export function openBankItem(entry) {
  go('bank');
  setTimeout(() => {
    const input = document.getElementById('bankSearch');
    if (input) {
      input.value = entry.en || entry.ar || '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    setTimeout(() => {
      const rows = [...document.querySelectorAll('#bankList .entry')];
      const hit = rows.find((r) => r.textContent.includes(entry.en || entry.ar));
      flash(hit || rows[0]);
    }, 450);
  }, 350);
}

function openNote(m) {
  go('notebook');
  setTimeout(() => {
    const cards = [...document.querySelectorAll('#view-notebook .nbc')];
    const hit = cards.find((c) => c.textContent.includes(m.correct));
    flash(hit || cards[0]);
  }, 450);
}

function openStory(s) {
  go('read');
  setTimeout(() => {
    const host = document.getElementById('view-read');
    const btn = [...host.querySelectorAll('button, .chip, option')].find((b) => (b.textContent || '').includes(s.title_ar) || (b.textContent || '').includes(s.title_en));
    if (btn) { btn.click(); flash(btn); return; }
    flash(host.querySelector('.card'));
  }, 500);
}

function openSetting(s) {
  go('settings');
  setTimeout(() => {
    const el = document.querySelector(s.sel);
    flash(el);
    if (el && el.focus) { try { el.focus({ preventScroll: true }); } catch (e) {} }
  }, 450);
}

/* ---------------- the search itself ---------------- */
export function searchAll(raw, limits = {}) {
  const q = norm(raw);
  if (!q || q.length < 2) return [];
  const cap = limits.each || 5;
  const out = [];
  for (const e of bankHits(q, cap)) {
    out.push({
      group: 'المحصلة',
      label: e.ar ? `${e.en} — ${e.ar}` : e.en,
      hint: KIND_AR[e.kind] || 'كلمة',
      run: () => openBankItem(e),
    });
  }
  for (const m of noteHits(q, cap)) {
    out.push({
      group: 'ملاحظاتك وأخطاؤك',
      label: m.correct,
      hint: m.given ? `كتبت: ${m.given}` : 'من المراجعة',
      run: () => openNote(m),
    });
  }
  for (const s of storyHits(q, Math.min(cap, 3))) {
    out.push({
      group: 'القصص',
      label: s.title_ar || s.title_en,
      hint: s.title_en || '',
      run: () => openStory(s),
    });
  }
  for (const s of settingHits(q, 3)) {
    out.push({ group: 'الإعدادات', label: s.label, hint: s.hint, run: () => openSetting(s) });
  }
  return out;
}
