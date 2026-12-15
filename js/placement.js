// placement.js — a level test that does not ask his own bank.
// A fixed item bank from A1 to C1, stepping up after a right answer and down after a wrong
// one, so a dozen questions land on a level. Ends with the grammar areas to work on.
import { store, esc, recordResult } from './core.js';
import { award } from './game.js';

const $ = (id) => document.getElementById(id);

/* four items per band; tag is what the item actually tests */
const ITEMS = [
  // A1
  { band: 0, q: 'I ___ from Egypt.', opts: ['am', 'is', 'are', 'be'], a: 0, tag: 'فعل be' },
  { band: 0, q: 'She ___ two brothers.', opts: ['have', 'has', 'is', 'are'], a: 1, tag: 'المضارع البسيط' },
  { band: 0, q: 'There ___ a book on the table.', opts: ['is', 'are', 'be', 'have'], a: 0, tag: 'There is/are' },
  { band: 0, q: 'This is ___ car.', opts: ['I', 'my', 'me', 'mine car'], a: 1, tag: 'ضمائر الملكية' },
  // A2
  { band: 1, q: 'Yesterday I ___ to the office by bus.', opts: ['go', 'went', 'gone', 'going'], a: 1, tag: 'الماضي البسيط' },
  { band: 1, q: 'I have lived here ___ 2020.', opts: ['for', 'since', 'from', 'during'], a: 1, tag: 'since / for' },
  { band: 1, q: 'She is ___ than her sister.', opts: ['tall', 'taller', 'tallest', 'more tall'], a: 1, tag: 'المقارنة' },
  { band: 1, q: 'We ___ finish the report today.', opts: ['must', 'must to', 'are must', 'musting'], a: 0, tag: 'الأفعال الناقصة' },
  // B1
  { band: 2, q: 'If it rains tomorrow, we ___ the meeting online.', opts: ['will hold', 'would hold', 'held', 'are holding'], a: 0, tag: 'الشرط الأول' },
  { band: 2, q: 'The bug ___ by the QA team last night.', opts: ['found', 'was found', 'has found', 'is finding'], a: 1, tag: 'المبني للمجهول' },
  { band: 2, q: 'I am looking forward to ___ you.', opts: ['meet', 'meeting', 'met', 'be meet'], a: 1, tag: 'حرف جر + ing' },
  { band: 2, q: 'He asked me ___ the report was ready.', opts: ['that', 'if', 'what', 'which'], a: 1, tag: 'الكلام المنقول' },
  // B2
  { band: 3, q: 'By the time we arrived, the deploy ___.', opts: ['already finished', 'had already finished', 'has already finished', 'was already finishing'], a: 1, tag: 'الماضي التام' },
  { band: 3, q: 'The feature is ___ behind schedule because of the migration.', opts: ['slightly', 'slight', 'slighter', 'slightness'], a: 0, tag: 'الظروف' },
  { band: 3, q: 'We should ___ the risk before we commit to a date.', opts: ['assess', 'access', 'assist', 'assert'], a: 0, tag: 'اختيار الكلمة' },
  { band: 3, q: 'She is responsible ___ the release process.', opts: ['of', 'for', 'to', 'with'], a: 1, tag: 'حروف الجر مع الصفات' },
  // C1
  { band: 4, q: 'Had we tested earlier, we ___ this outage.', opts: ['would avoid', 'would have avoided', 'will avoid', 'had avoided'], a: 1, tag: 'الشرط الثالث' },
  { band: 4, q: 'The team ___ the issue down to a race condition.', opts: ['narrowed', 'traced', 'tracked', 'trailed'], a: 1, tag: 'أفعال مركبة' },
  { band: 4, q: '___ the deadline, the scope was reduced.', opts: ['In light of', 'In light', 'Lighting', 'On light of'], a: 0, tag: 'تعبيرات ربط' },
  { band: 4, q: 'This approach is preferable ___ rewriting the module.', opts: ['than', 'to', 'over than', 'from'], a: 1, tag: 'تركيبات متقدمة' },
];

const BANDS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const TOTAL_Q = 12;

let run = null;

export function renderPlacement() {
  const host = $('placeCard');
  if (!host) return;
  const last = (store.state.results || []).find((r) => r.type === 'placement');
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">اختبار تحديد المستوى <em>Placement</em></span>
      <span class="pill">${last ? 'آخر نتيجة: ' + esc(last.level || '') : 'مستقل عن محصلتك'}</span>
    </div>
    <p class="muted">اختبار ثابت من A1 لـC1، مش مبني على كلماتك، فبيقولك انت فين فعلاً. ١٢ سؤال، وبيسهل ويصعّب حسب إجابتك.</p>
    <div class="row gap wrap mt"><button class="btn primary" id="plStart">ابدأ الاختبار</button></div>
    <div id="plArea" class="mt"></div>`;
  $('plStart').onclick = start;
}

function start() {
  run = { band: 2, asked: [], right: 0, wrong: 0, history: [] };
  ask();
}

function pickItem() {
  const pool = ITEMS.filter((it) => it.band === run.band && !run.asked.includes(it.q));
  if (!pool.length) {
    // nothing left in this band: drift to the nearest band with items
    for (let d = 1; d <= BANDS.length; d += 1) {
      for (const b of [run.band - d, run.band + d]) {
        if (b < 0 || b >= BANDS.length) continue;
        const alt = ITEMS.filter((it) => it.band === b && !run.asked.includes(it.q));
        if (alt.length) { run.band = b; return alt[Math.floor(Math.random() * alt.length)]; }
      }
    }
    return null;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

function ask() {
  if (run.asked.length >= TOTAL_Q) { finish(); return; }
  const it = pickItem();
  if (!it) { finish(); return; }
  run.current = it;
  const area = $('plArea');
  area.innerHTML = `
    <div class="sh-progress">سؤال ${run.asked.length + 1} من ${TOTAL_Q} · مستوى ${BANDS[it.band]}</div>
    <div class="pl-q" dir="ltr">${esc(it.q)}</div>
    <div class="rd-opts">
      ${it.opts.map((o, i) => `<button class="rd-opt" data-i="${i}" dir="ltr">${esc(o)}</button>`).join('')}
    </div>
    <div id="plFb" class="mt"></div>`;
  area.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => answer(Number(b.dataset.i)); });
}

function answer(i) {
  const it = run.current;
  if (!it) return;
  run.asked.push(it.q);
  const ok = i === it.a;
  run.history.push({ tag: it.tag, ok, band: it.band });
  if (ok) { run.right += 1; run.band = Math.min(BANDS.length - 1, run.band + 1); }
  else { run.wrong += 1; run.band = Math.max(0, run.band - 1); }
  const fb = $('plFb');
  fb.innerHTML = `
    <div class="status ${ok ? 'ok' : 'bad'}">${ok ? 'صح ✅' : 'الصح: ' + esc(it.opts[it.a])}</div>
    <div class="row gap wrap mt"><button class="btn primary" id="plNext">${run.asked.length >= TOTAL_Q ? 'النتيجة' : 'السؤال اللي بعده'}</button></div>`;
  $('plArea').querySelectorAll('.rd-opt').forEach((b) => {
    b.disabled = true;
    if (Number(b.dataset.i) === it.a) b.classList.add('ok');
    else if (Number(b.dataset.i) === i) b.classList.add('no');
  });
  $('plNext').onclick = ask;
}

function finish() {
  const byBand = {};
  for (const h of run.history) {
    byBand[h.band] = byBand[h.band] || { ok: 0, n: 0 };
    byBand[h.band].n += 1;
    if (h.ok) byBand[h.band].ok += 1;
  }
  let level = 0;
  for (let b = 0; b < BANDS.length; b += 1) {
    const r = byBand[b];
    if (r && r.ok / r.n >= 0.5) level = Math.max(level, b + 1);
  }
  const pct = Math.round((run.right / Math.max(1, run.history.length)) * 100);
  const weak = [...new Set(run.history.filter((h) => !h.ok).map((h) => h.tag))].slice(0, 5);
  recordResult({ type: 'placement', score: pct, total: run.history.length, correct: run.right, weak, label: 'تحديد المستوى', level: BANDS[Math.max(0, level - 1)] });
  award(6, 'placement');
  store.save();
  $('plArea').innerHTML = `
    <div class="ten-summary">
      <div class="row between wrap">
        <div>
          <div class="wb-word" style="font-size:1.5rem">${BANDS[Math.max(0, level - 1)]}</div>
          <div class="wb-ar">مستواك التقريبي · ${pct}% صح</div>
        </div>
        <div class="row gap wrap">
          <span class="pill ok">صح ${run.right}</span>
          <span class="pill ${run.wrong ? 'bad' : ''}">غلط ${run.wrong}</span>
        </div>
      </div>
      ${weak.length ? `<p class="muted mt">أضعف النقط: ${weak.map((w) => `<span class="pill">${esc(w)}</span>`).join(' ')}</p>` : '<p class="muted mt">مفيش نقطة ضعف واضحة في الأسئلة دي.</p>'}
      <div class="row gap wrap mt">
        <button class="btn primary" id="plAgain">اختبار تاني</button>
        <button class="btn" id="plGrammar">افتح القواعد</button>
      </div>
    </div>`;
  $('plAgain').onclick = start;
  $('plGrammar').onclick = () => { const go = window.__showView; if (go) go('train'); };
}

export function initPlacement() {
  renderPlacement();
}
