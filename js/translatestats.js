// translatestats.js — what sits under the translate panes instead of dead space:
// the translations he already made (one tap loads them back), his counters, and a
// quick drill on a sentence he saved. Nothing here is decoration: every block is a door.
import { store, esc, speak } from './core.js';

const $ = (id) => document.getElementById(id);

const saved = () => (store.state.bank || []).filter((e) => String(e.en || '').trim() && String(e.ar || '').trim());

function recent() {
  const list = saved().slice();
  list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  return list.slice(0, 8);
}

function counters() {
  const c = (store.state.game && store.state.game.counters) || {};
  return [
    ['ترجمات', c.translations || 0],
    ['كلمات', c.words || 0],
    ['جمل', c.sentences || 0],
    ['أيام', c.days || 0],
  ];
}

function drillInto(en, ar) {
  const go = window.__showView;
  if (go) go('write');
  setTimeout(() => {
    const inp = $('drillCustom');
    const btn = $('drillCustomBtn');
    if (inp && btn) { inp.value = `${en} | ${ar}`; btn.click(); }
  }, 80);
}

export function renderTranslateExtras() {
  const host = $('trLower');
  if (!host) return;
  const list = recent();
  const stats = counters();
  const pick = list[0];
  host.innerHTML = `
    <div class="card tr-recent-card">
      <div class="plan-head">
        <span class="plan-title">آخر الترجمات <em>Recent</em></span>
        <span class="pill">${list.length ? list.length + ' من محصلتك' : 'لسه فاضية'}</span>
      </div>
      ${list.length ? `<div class="tr-recent">
        ${list.map((e, i) => `<button class="tr-recent-row" data-i="${i}">
          <b dir="ltr">${esc(e.en)}</b>
          <span>${esc(e.ar)}</span>
          <i class="tr-say" data-say="${esc(e.en)}">🔊</i>
        </button>`).join('')}
      </div>` : `<p class="muted">أول ترجمة تعملها هتظهر هنا، وتقدر ترجع لها بضغطة بدل ما تعيد كتابتها.</p>
      <div class="row gap wrap mt"><button class="btn sm" id="trSeed">حمّل محتوى جاهز</button></div>`}
    </div>
    <div class="card">
      <div class="plan-head"><span class="plan-title">أرقامك <em>Stats</em></span></div>
      <div class="home-stats tr-stats">
        ${stats.map(([label, n]) => `<div class="home-stat"><b>${esc(String(n))}</b><span>${esc(label)}</span></div>`).join('')}
      </div>
      <div class="plan-head mt"><span class="plan-title" style="font-size:.86rem">تمرين سريع</span></div>
      ${pick ? `<div class="wb-quote" dir="ltr">${esc(pick.en)}<small>${esc(pick.ar)}</small></div>
        <div class="wb-actions">
          <button class="btn sm primary" id="trDrill">اكتبها كلمة بكلمة</button>
          <button class="btn sm" id="trSay">🔊</button>
        </div>`
        : `<p class="muted">احفظ جملة واحدة وهتلاقي هنا تمرين جاهز عليها.</p>`}
    </div>`;

  host.querySelectorAll('[data-i]').forEach((b) => {
    b.onclick = (ev) => {
      const e = list[Number(b.dataset.i)];
      if (!e) return;
      if (ev.target.classList.contains('tr-say')) { speak(e.en); return; }
      const src = $('srcText');
      const dst = $('dstText');
      if (src) src.value = e.ar || e.en;
      if (dst) dst.innerHTML = `<span dir="auto">${esc(e.en)}</span>`;
      const st = $('trStatus');
      if (st) st.textContent = 'رجّعت ترجمة محفوظة — عدّلها وترجم تاني.';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });
  const drill = $('trDrill');
  if (drill && pick) drill.onclick = () => drillInto(pick.en, pick.ar);
  const say = $('trSay');
  if (say && pick) say.onclick = () => speak(pick.en);
  const seed = $('trSeed');
  if (seed) seed.onclick = () => { const go = window.__showView; if (go) go('bank'); };
}

export function initTranslateExtras() {
  renderTranslateExtras();
}
