// backup.js — get his learning out of one browser profile: an Anki-ready CSV,
// a full JSON backup, and a restore that tells him what it will replace first.
import { store, esc, toast, download, normEn } from './core.js';

const $ = (id) => document.getElementById(id);

const stamp = () => new Date().toISOString().slice(0, 10);
const csvCell = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';

export function renderBackup() {
  const host = $('backupCard');
  if (!host) return;
  const bank = store.state.bank || [];
  const srs = store.state.srs || {};
  const scheduled = Object.keys(srs).length;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">نسخة احتياطية وتصدير <em>Backup</em></span>
      <span class="pill">${bank.length} عنصر · ${scheduled} مجدول</span>
    </div>
    <p class="muted">كل حاجة عندك على الجهاز ده. لو المتصفح اتمسح أو غيّرت جهاز، ده اللي بيرجّعك. صدّر Anki لو بتحب تراجع بره التطبيق.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="bkJson">نزّل نسخة كاملة (JSON)</button>
      <button class="btn" id="bkAnki">تصدير Anki (CSV)</button>
      <button class="btn" id="bkRestore">استرجع من ملف</button>
      <input type="file" id="bkFile" accept=".json,application/json" hidden>
    </div>
    <div class="status mt" id="bkStatus"></div>`;
  $('bkJson').onclick = exportFull;
  $('bkAnki').onclick = exportAnki;
  $('bkRestore').onclick = () => $('bkFile').click();
  $('bkFile').onchange = restore;
}

function exportFull() {
  const s = store.state;
  const data = {
    app: 'english-lab',
    version: 2,
    exportedAt: new Date().toISOString(),
    settings: { ...(s.settings || {}), keys: {}, models: {}, modelLists: {} },
    bank: s.bank || [],
    srs: s.srs || {},
    results: s.results || [],
    mistakes: s.mistakes || [],
    game: s.game || {},
    github: { user: (s.github || {}).user || '' },
  };
  download(`english-lab-backup-${stamp()}.json`, JSON.stringify(data, null, 2), 'application/json');
  const st = $('bkStatus');
  if (st) st.textContent = 'نزلت نسخة كاملة. خليها في مكان آمن — مفاتيح الـAI مش جواها بالقصد.';
}

function exportAnki() {
  const rows = [['Front', 'Back', 'Tags']];
  for (const e of store.state.bank || []) {
    const en = String(e.en || '').trim();
    const ar = String(e.ar || '').trim();
    if (!en && !ar) continue;
    const front = ar || en;
    const back = [ar ? en : '', e.example_en ? `<br><i>${e.example_en}</i>` : '', e.example_ar ? `<br>${e.example_ar}` : '']
      .filter(Boolean).join('');
    const tags = [e.kind, e.category, e.source].filter(Boolean).map((t) => String(t).replace(/\s+/g, '_')).join(' ');
    rows.push([front, back || en, tags]);
  }
  const csv = '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  download(`english-lab-anki-${stamp()}.csv`, csv, 'text/csv');
  const st = $('bkStatus');
  if (st) st.textContent = 'ملف Anki جاهز: عمود Front عربي، وBack الإنجليزي مع المثال. استورده من Anki → File → Import.';
}

function restore(ev) {
  const file = ev.target.files && ev.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    let data = null;
    try { data = JSON.parse(String(reader.result)); } catch (e) { toast('الملف مش JSON صالح', 'bad'); return; }
    if (!data || !Array.isArray(data.bank)) { toast('الملف ده مش نسخة من التطبيق', 'bad'); return; }
    const before = (store.state.bank || []).length;
    const ok = window.confirm(`الملف فيه ${data.bank.length} عنصر. الاسترجاع هيضيفهم لمحصلة عندها ${before} عنصر، وهيدمج الجدول والأخطاء. تكمل؟`);
    if (!ok) return;
    const seen = new Set((store.state.bank || []).map((e) => normEn(e.en || '') || String(e.ar || '')));
    let added = 0;
    for (const row of data.bank) {
      const key = normEn(row.en || '') || String(row.ar || '');
      if (!key || seen.has(key)) continue;
      seen.add(key);
      store.state.bank.unshift(row);
      added += 1;
    }
    if (data.srs && typeof data.srs === 'object') {
      store.state.srs = { ...(store.state.srs || {}), ...data.srs };
    }
    if (Array.isArray(data.results)) store.state.results = (data.results || []).concat(store.state.results || []).slice(0, 2000);
    if (Array.isArray(data.mistakes)) store.state.mistakes = (data.mistakes || []).concat(store.state.mistakes || []).slice(0, 300);
    store.save();
    const st = $('bkStatus');
    if (st) st.textContent = `اتضاف ${added} عنصر جديد. المحصلة بقت ${(store.state.bank || []).length}.`;
    toast('الاسترجاع خلص ✅', 'ok');
    renderBackup();
  };
  reader.readAsText(file);
  ev.target.value = '';
}

export function initBackup() {
  renderBackup();
}
