// coverage.js — «تغطيتك»: where he actually stands, category by category.
import { store, esc } from './core.js';
import { stateOf } from './srs.js';

const $ = (id) => document.getElementById(id);

/* A1 words: the ones a beginner meets first. Everything else is graded by shape,
   which is a rough but honest rule of thumb until a real frequency list lands. */
const A1 = new Set(('time day week month year today tomorrow yesterday morning night hour minute money price cost name work job '
  + 'home house room door water food bread milk tea coffee meat rice fruit apple book word name number phone car bus train '
  + 'street city country school teacher student friend family mother father brother sister son daughter man woman boy girl '
  + 'good bad big small new old hot cold easy hard fast slow happy sad open close start stop help ask answer go come see look '
  + 'eat drink sleep read write speak listen buy sell pay send take give make do get put say tell know think want need like love'
).split(/\s+/));

export function levelOf(en) {
  const w = String(en || '').trim().toLowerCase();
  if (!w) return '';
  if (w.includes(' ')) return w.split(/\s+/).length > 3 ? 'B1' : 'A2';
  if (A1.has(w)) return 'A1';
  if (w.length <= 4) return 'A1';
  if (w.length <= 6) return 'A2';
  if (w.length <= 9) return 'B1';
  return 'B2';
}

export function renderCoverage() {
  const host = $('coverageCard');
  if (!host) return;
  const bank = store.state.bank || [];
  const srs = store.state.srs || {};
  const byCat = new Map();
  for (const e of bank) {
    const cat = e.category || 'عام';
    const st = stateOf(srs, e.id);
    const row = byCat.get(cat) || { cat, total: 0, known: 0, learning: 0, fresh: 0, levels: {} };
    row.total += 1;
    if (st.key === 'known') row.known += 1;
    else if (st.key === 'new') row.fresh += 1;
    else row.learning += 1;
    const lv = levelOf(e.en);
    if (lv) row.levels[lv] = (row.levels[lv] || 0) + 1;
    byCat.set(cat, row);
  }
  const rows = [...byCat.values()].sort((a, b) => b.total - a.total);
  const covered = rows.filter((r) => r.total >= 5 && r.known / r.total >= 0.8).length;
  const allKnown = rows.reduce((n, r) => n + r.known, 0);
  const lvTotals = {};
  rows.forEach((r) => Object.entries(r.levels).forEach(([k, v]) => { lvTotals[k] = (lvTotals[k] || 0) + v; }));
  const lvLine = ['A1', 'A2', 'B1', 'B2'].filter((k) => lvTotals[k]).map((k) => `${k}: ${lvTotals[k]}`).join(' · ');

  host.innerHTML = `
    <div class="cov-head">
      <div>
        <h2 class="cov-title">تغطيتك <em>Coverage</em></h2>
        <p class="cov-sub">كل تصنيف: كام كلمة متقنة، وكام بتتعلم، وكام لسه جديدة. التصنيف اللي يوصل ٨٠٪ متقنة بيتعلّم «مغطى».</p>
      </div>
      <span class="cov-stat">${covered} تصنيف مغطى · ${allKnown} كلمة متقنة</span>
    </div>
    <div class="cov-levels">مستويات المحصلة: ${lvLine || '—'}</div>
    <div class="cov-table">
      ${rows.map((r) => {
        const pct = Math.round((r.known / r.total) * 100);
        const done = r.total >= 5 && pct >= 80;
        return `
          <div class="cov-row${done ? ' done' : ''}">
            <span class="cov-cat">${esc(r.cat)}${done ? '<em>مغطى ✓</em>' : ''}</span>
            <span class="cov-bar"><i style="width:${pct}%"></i></span>
            <span class="cov-nums">${r.known} / ${r.total}</span>
            <span class="cov-tags">${r.learning ? `<b class="t-learn">${r.learning} بتتعلم</b>` : ''}${r.fresh ? `<b class="t-new">${r.fresh} جديدة</b>` : ''}</span>
          </div>`;
      }).join('') || '<div class="muted">المحصلة فاضية لسه.</div>'}
    </div>`;
}
