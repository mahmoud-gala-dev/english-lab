// notebook.js — the error notebook: every wrong answer, grouped by what it should have been
import { store, esc, normEn, normAr } from './core.js';

/** Newest first, capped. Kept in core so every screen can add to it. */
export function listMistakes() {
  const s = store.state;
  if (!Array.isArray(s.mistakes)) s.mistakes = [];
  return s.mistakes;
}

const keyOf = (m) => {
  const en = normEn(m.correct || '');
  if (en) return 'en:' + en;
  const ar = normAr(m.correct || '');
  return ar ? 'ar:' + ar : '';
};

/** One row per thing he gets wrong, with how often and what he wrote instead. */
export function groups(list = listMistakes()) {
  const map = new Map();
  for (const m of list) {
    const k = keyOf(m);
    if (!k) continue;
    if (!map.has(k)) map.set(k, { key: k, correct: m.correct, count: 0, last: '', given: new Map(), sources: new Set(), prompt: m.prompt || '' });
    const g = map.get(k);
    g.count += 1;
    if (!g.last || String(m.at) > String(g.last)) g.last = m.at;
    const w = String(m.given || '').trim();
    if (w) g.given.set(w, (g.given.get(w) || 0) + 1);
    if (m.source) g.sources.add(m.source);
  }
  return [...map.values()]
    .map((g) => ({ ...g, sources: [...g.sources], given: [...g.given.entries()].sort((a, b) => b[1] - a[1]) }))
    .sort((a, b) => b.count - a.count || String(b.last).localeCompare(String(a.last)));
}

const SOURCE_LABELS = { quiz: 'اختبار', drill: 'تمرين كتابة', letters: 'حرف بحرف', review: 'مراجعة' };

export function renderNotebook() {
  const out = document.getElementById('nbOut');
  if (!out) return;
  const list = listMistakes();
  const head = document.getElementById('nbStats');
  const gs = groups(list);
  if (head) {
    head.innerHTML = `
      <span class="pill">إجمالي الغلطات: <b>${list.length}</b></span>
      <span class="pill">حاجات مختلفة: <b>${gs.length}</b></span>`;
  }
  if (!gs.length) {
    out.innerHTML = '<div class="status ok">مفيش غلطات مسجلة — لسه ما غلطتش في حاجة 👌</div>';
    return;
  }
  out.innerHTML = gs.map((g) => `
    <div class="nb-row">
      <div class="nb-head">
        <span class="nb-word" dir="auto">${esc(g.correct)}</span>
        <span class="pill">${g.count} غلطة</span>
      </div>
      ${g.given.length ? `<div class="nb-given">كتبت: ${g.given.map(([w, n]) => `<span class="chip bad-chip">${esc(w)}${n > 1 ? ' ×' + n : ''}</span>`).join(' ')}</div>` : '<div class="nb-given">سبتها فاضية أو الوقت خلص</div>'}
      <div class="nb-meta">${g.sources.map((s) => SOURCE_LABELS[s] || s).join(' · ')}${g.last ? ' — آخر مرة ' + esc(String(g.last).slice(0, 10)) : ''}</div>
    </div>`).join('');
}

export function clearNotebook() {
  store.state.mistakes = [];
  store.save();
  renderNotebook();
}

export function initNotebook() {
  const b = document.getElementById('nbClear');
  if (b) b.onclick = clearNotebook;
}
