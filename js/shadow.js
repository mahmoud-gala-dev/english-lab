// shadow.js — «ظلّ الكلام»: real listening practice on text he cares about.
// Paste a transcript, hear each line at three speeds, repeat it out loud, and see which
// words the browser's recogniser did not catch. It is not pronunciation scoring - it is
// "did your speech land" - and it says so.
import { store, esc, toast, speak } from './core.js';
import { listenOnce, scoreSpeech } from './speech.js';

const $ = (id) => document.getElementById(id);

const RATES = [
  { label: 'بطيء', rate: 0.72 },
  { label: 'عادي', rate: 0.9 },
  { label: 'سريع', rate: 1.08 },
];

let run = null;

export function renderShadow() {
  const host = $('shadowCard');
  if (!host) return;
  run = null;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">ظلّ الكلام <em>Shadowing</em></span>
      <span class="pill">استماع ونطق</span>
    </div>
    <p class="muted">الصق نص إنجليزي (نص فيديو، README، أو إيميل)، وهتسمع كل جملة بثلاث سرعات وتكررها بصوتك. اللي بيتقاس إن كلامك وصل للميكروفون كويس — مش تقييم نطق احترافي، وده مكتوب هنا عشان يبقى واضح.</p>
    <textarea class="input mt" id="shText" rows="5" dir="ltr" spellcheck="false" placeholder="Paste the English text you want to shadow…"></textarea>
    <div class="row gap wrap mt">
      <button class="btn primary" id="shGo">ابدأ</button>
      <button class="btn" id="shBank">من محصلتي</button>
      <span class="status" id="shStatus"></span>
    </div>
    <div id="shArea" class="mt"></div>`;
  $('shGo').onclick = start;
  $('shBank').onclick = fromBank;
}

function fromBank() {
  const bank = (store.state.bank || []).filter((e) => String(e.en || '').split(/\s+/).length >= 4);
  if (!bank.length) { toast('مفيش جمل كفاية في المحصلة', 'bad'); return; }
  const text = bank.slice(0, 12).map((e) => String(e.en).trim()).join('. ');
  $('shText').value = text;
  start();
}

function start() {
  const text = ($('shText')?.value || '').trim();
  if (text.length < 20) { toast('الصق نص أطول شوية', 'bad'); return; }
  const lines = text.split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter((x) => x.split(/\s+/).length >= 3).slice(0, 12);
  if (!lines.length) { toast('مفيش جمل كاملة في النص ده', 'bad'); return; }
  run = { lines, at: 0, results: [] };
  paint();
}

function paint() {
  if (!run) return;
  const area = $('shArea');
  if (!area) return;
  const line = run.lines[run.at];
  const res = run.results[run.at];
  area.innerHTML = `
    <div class="sh-progress">جملة ${run.at + 1} من ${run.lines.length}</div>
    <div class="sh-line" dir="ltr">${esc(line)}</div>
    <div class="row gap wrap mt">
      ${RATES.map((r) => `<button class="btn sm" data-rate="${r.rate}">🔊 ${esc(r.label)}</button>`).join('')}
      <button class="btn primary" id="shRec">🎙️ سجّل وكرّر</button>
    </div>
    <div id="shFb" class="mt">${res ? resultHtml(res) : ''}</div>
    <div class="row gap wrap mt">
      <button class="btn sm" id="shPrev" ${run.at === 0 ? 'disabled' : ''}>اللي قبله</button>
      <button class="btn sm primary" id="shNext">${run.at + 1 >= run.lines.length ? 'الملخص' : 'اللي بعده'}</button>
    </div>`;
  area.querySelectorAll('[data-rate]').forEach((b) => {
    b.onclick = () => speak(line, Number(b.dataset.rate));
  });
  $('shRec').onclick = record;
  const prev = $('shPrev');
  if (prev) prev.onclick = () => { run.at = Math.max(0, run.at - 1); paint(); };
  $('shNext').onclick = next;
}

function resultHtml(r) {
  if (!r) return '';
  const cls = r.score >= 85 ? 'ok' : r.score >= 60 ? '' : 'bad';
  return `<div class="status ${cls}">سمع ${r.score}% من الجملة${r.off.length ? ' — ناقص: ' + r.off.map((w) => `<span class="pill" dir="ltr">${esc(w)}</span>`).join(' ') : ''}</div>
    <div class="sh-heard" dir="ltr">${esc(r.heard || '')}</div>`;
}

function record() {
  if (!run) return;
  const line = run.lines[run.at];
  const fb = $('shFb');
  if (fb) fb.innerHTML = '<span class="muted">بسمع… اتكلم دلوقتي</span>';
  try {
    listenOnce((res) => {
      const r = scoreSpeech(line, (res && res.text) || '');
      run.results[run.at] = r;
      paint();
    });
  } catch (e) {
    if (fb) fb.innerHTML = `<div class="status bad">${esc(e.message || 'المتصفح مش بيدعم الميكروفون')}</div>`;
  }
}

function next() {
  if (!run) return;
  if (run.at + 1 >= run.lines.length) { summary(); return; }
  run.at += 1;
  paint();
}

function summary() {
  const area = $('shArea');
  const done = run.results.filter(Boolean);
  const avg = done.length ? Math.round(done.reduce((a, r) => a + r.score, 0) / done.length) : 0;
  const weak = [];
  run.results.forEach((r, i) => { if (r && r.score < 70) weak.push(run.lines[i]); });
  area.innerHTML = `
    <div class="ten-summary">
      <div class="row between wrap">
        <div><div class="wb-word" style="font-size:1.3rem">${avg}%</div><div class="wb-ar">متوسط اللي اتسمع من ${done.length} جملة</div></div>
      </div>
      ${weak.length ? `<div class="mt"><b>جمل محتاجة إعادة:</b><div class="row gap wrap mt">${weak.slice(0, 4).map((w) => `<span class="pill" dir="ltr">${esc(w.slice(0, 40))}…</span>`).join(' ')}</div></div>` : '<p class="muted mt">كل الجمل وصلت واضحة 👌</p>'}
      <div class="row gap wrap mt"><button class="btn primary" id="shAgain">تاني</button></div>
    </div>`;
  $('shAgain').onclick = () => { run.at = 0; run.results = []; paint(); };
}

export function initShadow() {
  renderShadow();
}
