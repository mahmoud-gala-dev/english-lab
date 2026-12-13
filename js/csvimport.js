// csvimport.js — bring a CSV (or an Excel sheet saved as CSV) into the bank
import { store, esc, toast, addToBank } from './core.js';

const $ = (id) => document.getElementById(id);

/** Split a CSV line, honouring quotes and escaped quotes. */
export function splitLine(line, sep = ',') {
  const out = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === sep) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

const EN_KEYS = ['en', 'english', 'word', 'term', 'english word', 'الانجليزي', 'إنجليزي'];
const AR_KEYS = ['ar', 'arabic', 'translation', 'meaning', 'العربي', 'عربي', 'الترجمة'];

/** Parse CSV text into rows of {en, ar, category}. */
export function parseCSV(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!clean) return [];
  const lines = clean.split('\n').filter((l) => l.trim());
  const sep = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ';' : (lines[0].includes('\t') ? '\t' : ',');
  const head = splitLine(lines[0], sep).map((h) => h.toLowerCase());
  let enAt = head.findIndex((h) => EN_KEYS.includes(h));
  let arAt = head.findIndex((h) => AR_KEYS.includes(h));
  let catAt = head.findIndex((h) => ['category', 'type', 'التصنيف', 'النوع'].includes(h));
  const hasHeader = enAt >= 0 || arAt >= 0;
  if (!hasHeader) { enAt = 0; arAt = 1; catAt = 2; }
  const rows = (hasHeader ? lines.slice(1) : lines).map((l) => {
    const cells = splitLine(l, sep);
    return {
      en: enAt >= 0 ? (cells[enAt] || '') : '',
      ar: arAt >= 0 ? (cells[arAt] || '') : '',
      category: catAt >= 0 ? (cells[catAt] || '') : '',
    };
  }).filter((r) => r.en || r.ar);
  return rows;
}

let parsed = null;

export function renderCsvCard() {
  const host = $('csvCard');
  if (!host) return;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">استيراد من Excel / CSV <em>Import file</em></span>
      <span class="pill">CSV</span>
    </div>
    <p class="muted">لو الملف Excel، اعمله Save as CSV الأول. الأعمدة: إنجليزي وعربي (والتصنيف اختياري) — والعناوين بتتقرأ لوحدها.</p>
    <div class="row gap wrap mt">
      <input type="file" id="csvFile" accept=".csv,text/csv,text/plain">
      <button class="btn sm primary" id="csvAdd" hidden>أضف للمحصلة</button>
      <span class="muted" id="csvStatus"></span>
    </div>
    <div id="csvPreview" class="mt"></div>`;
  const file = $('csvFile');
  file.onchange = async () => {
    const f = file.files && file.files[0];
    if (!f) return;
    const text = await f.text();
    parsed = parseCSV(text);
    $('csvStatus').textContent = `${parsed.length} صف`;
    $('csvAdd').hidden = !parsed.length;
    $('csvPreview').innerHTML = parsed.slice(0, 8).map((r) => `
      <div class="nb-row"><div class="nb-head"><span class="nb-word" dir="ltr">${esc(r.en || '—')}</span><span class="muted" dir="rtl">${esc(r.ar || '')}</span></div>
      ${r.category ? `<div class="nb-meta">${esc(r.category)}</div>` : ''}</div>`).join('')
      + (parsed.length > 8 ? `<div class="muted mt">… و${parsed.length - 8} صف كمان</div>` : '');
  };
  const add = $('csvAdd');
  add.onclick = () => {
    if (!parsed || !parsed.length) return;
    let added = 0;
    for (const r of parsed) {
      const before = store.state.bank.length;
      addToBank({ kind: r.en.split(/\s+/).length > 2 ? 'sentence' : 'word', en: r.en, ar: r.ar, category: r.category || 'استيراد ملف', source: 'csv' });
      if (store.state.bank.length > before) added += 1;
    }
    store.save();
    toast(`اتضاف ${added} من ${parsed.length} (المكرر اتخطى)`);
    parsed = null;
    $('csvAdd').hidden = true;
    $('csvPreview').innerHTML = '';
    $('csvStatus').textContent = '';
    file.value = '';
  };
}

export function initCsv() {
  renderCsvCard();
}
