// exportlab.js — take the bank with him: a printable sheet (save as PDF) and an offline listening playlist
import { store, esc, speakWait, stopSpeaking, toast } from './core.js';

const entries = () => (store.state.bank || []).filter((e) => String(e.en || '').trim());

/** Open a clean printable sheet in a new window; the browser's print dialog saves it as PDF. */
export function printBank() {
  const list = entries();
  if (!list.length) { toast('المحصلة فاضية', 'bad'); return; }
  const rows = list.map((e, i) => `
    <tr>
      <td class="n">${i + 1}</td>
      <td class="en" dir="ltr">${esc(e.en)}</td>
      <td class="ar" dir="rtl">${esc(e.ar || '')}</td>
      <td class="cat">${esc(e.category || '')}</td>
    </tr>
    ${e.example_en ? `<tr class="ex"><td></td><td colspan="3" dir="ltr">${esc(e.example_en)}</td></tr>` : ''}`).join('');
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
    <title>English Lab — محصلتي</title>
    <style>
      body { font-family: system-ui, "Segoe UI", Tahoma, sans-serif; margin: 24px; color: #111; }
      h1 { font-size: 20px; margin: 0 0 4px; }
      .meta { color: #666; font-size: 12px; margin-bottom: 16px; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; }
      th, td { border-bottom: 1px solid #ddd; padding: 6px 4px; vertical-align: top; }
      th { text-align: right; background: #f4f4f4; }
      .n { color: #999; width: 28px; }
      .en { font-weight: 600; }
      .cat { color: #777; font-size: 11px; }
      tr.ex td { color: #555; font-size: 11px; padding-top: 0; border-bottom: 0; }
      @media print { @page { margin: 14mm; } }
    </style></head><body>
    <h1>English Lab — محصلتي</h1>
    <div class="meta">${list.length} عنصر · ${new Date().toLocaleDateString('ar-EG')}</div>
    <table><thead><tr><th>#</th><th>English</th><th>العربي</th><th>التصنيف</th></tr></thead><tbody>${rows}</tbody></table>
    <script>window.onload = () => setTimeout(() => window.print(), 300);</script>
    </body></html>`;
  const w = window.open('', '_blank');
  if (!w) { toast('المتصفح منع النافذة — اسمح بالنوافذ المنبثقة', 'bad'); return; }
  w.document.write(html);
  w.document.close();
}

/* ---------- offline listening playlist ---------- */
let pl = null;

export function renderExport() {
  const host = document.getElementById('exportCard');
  if (!host) return;
  const list = entries();
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">خد المحصلة معاك <em>Export</em></span>
      <span class="pill">${list.length} عنصر</span>
    </div>
    <p class="muted">ورقة مطبوعة (تحفظها PDF من نافذة الطباعة)، أو قائمة سماع بتشتغل ورا بعضها للمراجعة بدون ما تبص على الشاشة.</p>
    <div class="row gap wrap mt">
      <button class="btn sm primary" id="exPdf" ${list.length ? '' : 'disabled'}>اطبع / احفظ PDF</button>
      <button class="btn sm" id="exPlay" ${list.length ? '' : 'disabled'}>▶️ اسمع المحصلة كلها</button>
      <button class="btn sm" id="exStop" hidden>⏹ وقف</button>
      <span class="muted" id="exNow"></span>
    </div>`;
  const pdf = document.getElementById('exPdf');
  if (pdf) pdf.onclick = printBank;
  const play = document.getElementById('exPlay');
  if (play) play.onclick = startPlaylist;
  const stop = document.getElementById('exStop');
  if (stop) stop.onclick = stopPlaylist;
}

export function startPlaylist() {
  const list = entries().slice(0, 200);
  if (!list.length) return;
  stopPlaylist();
  pl = { list, at: 0, stopped: false };
  document.getElementById('exStop').hidden = false;
  document.getElementById('exPlay').hidden = true;
  step();
}

function step() {
  if (!pl || pl.stopped) return;
  if (pl.at >= pl.list.length) { stopPlaylist(); toast('خلصت المحصلة كلها 👏'); return; }
  const e = pl.list[pl.at];
  const now = document.getElementById('exNow');
  if (now) now.textContent = `${pl.at + 1} / ${pl.list.length} — ${e.en}`;
  // wait for the clip itself to end, then leave a short breath before the next one
  speakWait(String(e.en)).then(() => {
    if (!pl || pl.stopped) return;
    pl.timer = setTimeout(() => {
      if (!pl || pl.stopped) return;
      pl.at += 1;
      step();
    }, 350);
  });
}

export function stopPlaylist() {
  if (pl && pl.timer) clearTimeout(pl.timer);
  pl = null;
  stopSpeaking();
  const play = document.getElementById('exPlay');
  const stop = document.getElementById('exStop');
  const now = document.getElementById('exNow');
  if (play) play.hidden = false;
  if (stop) stop.hidden = true;
  if (now) now.textContent = '';
}
