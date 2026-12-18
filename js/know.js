// know.js — «الكلمة دي أعرفها»: one quick pass over the bank so the 548 words
// stop being a load and start being a queue.
import { store, esc, toast, speak } from './core.js';
import { markKnown, stateOf } from './srs.js';
import { knowArt, setKnowMood } from './knowart.js';

const $ = (id) => document.getElementById(id);
const map = () => {
  if (!store.state.srs || typeof store.state.srs !== 'object') store.state.srs = {};
  return store.state.srs;
};

let run = null;

export function initKnow() {
  const host = $('knowCard');
  if (!host) return;
  const bank = store.state.bank || [];
  const srs = map();
  const unknown = bank.filter((e) => {
    const st = stateOf(srs, e.id);
    return st.key === 'new' || st.key === 'learning';
  });
  const known = bank.filter((e) => stateOf(srs, e.id).key === 'known').length;
  host.innerHTML = `
    <div class="know-head">
      <div class="know-fig" id="knowFig">${knowArt('think')}</div>
      <div class="know-copy">
        <h2 class="know-title">الكلمة دي أعرفها <em>Do I know it?</em></h2>
        <p class="know-sub">جولة واحدة سريعة: كلمة واحدة في النص وتحت منها تلات أزرار. اللي تعرفه بيبعد شهر، واللي مش عارفه يبدأ من النهاردة.</p>
      </div>
      <span class="know-stat">${known} متقنة · ${unknown.length} لسه</span>
    </div>
    <div class="know-body" id="knowBody">
      ${unknown.length
        ? `<button class="btn primary" id="knowStart">ابدأ الجولة (${unknown.length})</button>`
        : `<div class="status ok">خلصت الجولة — كل كلمة عندها حالة دلوقتي.</div>`}
    </div>`;
  const start = $('knowStart');
  if (start) start.onclick = () => startKnow(unknown);
}

function startKnow(list) {
  run = { list: list.slice(), at: 0, know: 0, unsure: 0, no: 0 };
  paintKnow();
}

function paintKnow() {
  const body = $('knowBody');
  if (!body || !run) return;
  if (run.at >= run.list.length) {
    setKnowMood(document.getElementById('knowFig'), 'know');
    const done = run.know + run.unsure + run.no;
    body.innerHTML = `
      <div class="status ok">خلصت ${done} كلمة: ${run.know} أعرفها · ${run.unsure} مش متأكد · ${run.no} مش عارفها.</div>
      <div class="row gap wrap mt"><button class="btn sm" id="knowAgain">جولة تانية</button></div>`;
    const again = $('knowAgain');
    if (again) again.onclick = () => initKnow();
    run = null;
    return;
  }
  const e = run.list[run.at];
  body.innerHTML = `
    <div class="know-progress">
      <span class="know-pos">${run.at + 1} / ${run.list.length}</span>
      <span class="know-bar"><i style="width:${Math.round((run.at / run.list.length) * 100)}%"></i></span>
      <button class="btn sm" id="knowStop">وقّف</button>
    </div>
    <div class="know-word" dir="ltr">${esc(e.en)}</div>
    ${e.ar ? `<div class="know-ar">${esc(e.ar)}</div>` : ''}
    <div class="know-actions">
      <button class="btn know-yes" data-know="know">أعرفها</button>
      <button class="btn know-mid" data-know="unsure">مش متأكد</button>
      <button class="btn know-no" data-know="no">مش عارفها</button>
      <button class="btn sm" id="knowSpeak" title="اسمعها">🔊</button>
    </div>`;
  setKnowMood(document.getElementById('knowFig'), 'think');
  body.querySelectorAll('[data-know]').forEach((b) => {
    b.onclick = () => {
      if (b.disabled) return;
      const verdict = b.dataset.know;
      // the drawing answers first: the face and the badge change with his answer,
      // and the next word waits for that change to land
      setKnowMood(document.getElementById('knowFig'), verdict);
      body.querySelectorAll('[data-know]').forEach((x) => { x.disabled = true; });
      body.classList.add('answered');
      markKnown(map(), e.id, verdict);
      store.save();
      if (verdict === 'know') run.know += 1;
      else if (verdict === 'unsure') run.unsure += 1;
      else run.no += 1;
      const mine = run;
      setTimeout(() => {
        if (run !== mine) return;
        run.at += 1;
        paintKnow();
      }, 560);
    };
  });
  const sp = $('knowSpeak');
  if (sp) sp.onclick = () => speak(e.en);
  const stop = $('knowStop');
  if (stop) stop.onclick = () => {
    store.save();
    toast(`اتحفظ: ${run.know + run.unsure + run.no} كلمة`);
    run = null;
    initKnow();
  };
}
