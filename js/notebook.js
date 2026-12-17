// notebook.js — the error notebook: every wrong answer, grouped by what it should have been
import { store, esc, normEn, normAr, speak, addToBank, toast } from './core.js';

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

let filter = '';
let sortBy = 'count';

function sorted(list) {
  const gs = groups(list).filter((g) => {
    if (!filter) return true;
    const hay = [g.correct, ...g.given.map(([w]) => w)].join(' ').toLowerCase();
    return hay.includes(filter.toLowerCase());
  });
  if (sortBy === 'last') gs.sort((a, b) => String(b.last).localeCompare(String(a.last)));
  else if (sortBy === 'alpha') gs.sort((a, b) => String(a.correct).localeCompare(String(b.correct)));
  return gs;
}

export function renderNotebook() {
  const out = document.getElementById('nbOut');
  if (!out) return;
  const list = listMistakes();
  const head = document.getElementById('nbStats');
  const gs = sorted(list);
  if (head) {
    const worst = gs[0];
    head.innerHTML = `
      <div class="st"><b>${list.length}</b><small>إجمالي الغلطات</small></div>
      <div class="st"><b>${groups(list).length}</b><small>حاجات مختلفة</small></div>
      <div class="st"><b>${worst ? worst.count : 0}</b><small>أكتر حاجة اتكررت</small></div>`;
  }
  if (!gs.length) {
    out.innerHTML = filter
      ? '<div class="empty">مفيش غلطة فيها الكلام ده. جرّب كلمة تانية.</div>'
      : '<div class="empty">مفيش غلطات مسجلة — لسه ما غلطتش في حاجة 👌</div>';
    return;
  }
  out.innerHTML = gs.map((g) => `
    <article class="nbc" data-key="${esc(g.key)}">
      <div class="nbc-top">
        <div class="nbc-correct" dir="auto">${esc(g.correct)}</div>
        <span class="pill">${g.count} ${g.count === 1 ? 'غلطة' : 'غلطات'}</span>
      </div>
      ${g.given.length
        ? `<div class="nbc-given"><span class="nbc-lab">كتبت</span>${g.given.map(([w, n]) => `<span class="chip bad-chip">${esc(w)}${n > 1 ? ' ×' + n : ''}</span>`).join(' ')}</div>`
        : '<div class="nbc-given"><span class="nbc-lab">كتبت</span><span class="muted">سبتها فاضية أو الوقت خلص</span></div>'}
      <div class="nbc-meta">${g.sources.map((s) => SOURCE_LABELS[s] || s).join(' · ')}${g.last ? ' — آخر مرة ' + esc(String(g.last).slice(0, 10)) : ''}</div>
      <div class="nbc-actions">
        <button class="btn sm" data-nb="say" data-t="${esc(g.correct)}">🔊 اسمعها</button>
        <button class="btn sm" data-nb="bank">💾 احفظها صح</button>
        <button class="btn sm" data-nb="del">🗑 امسحها</button>
      </div>
    </article>`).join('');
}

/** Remove every logged mistake that belongs to one card. */
function dropGroup(key) {
  const s = store.state;
  if (!Array.isArray(s.mistakes)) return;
  s.mistakes = s.mistakes.filter((m) => keyOf(m) !== key);
  store.save();
  renderNotebook();
}

export function initNotebook() {
  const b = document.getElementById('nbClear');
  if (b) b.onclick = () => {
    if (!listMistakes().length) { toast('الدفتر فاضي أصلاً'); return; }
    if (!confirm('هتمسح كل الغلطات المسجلة. متأكد؟')) return;
    clearNotebook();
    toast('الدفتر اتفضى');
  };
  const q = document.getElementById('nbSearch');
  if (q) q.oninput = () => { filter = q.value.trim(); renderNotebook(); };
  const sort = document.getElementById('nbSort');
  if (sort) {
    sort.value = sortBy;
    sort.onchange = () => { sortBy = sort.value; renderNotebook(); };
  }
  const out = document.getElementById('nbOut');
  if (out && !out.dataset.wired) {
    out.dataset.wired = '1';
    out.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-nb]');
      if (!btn) return;
      const card = btn.closest('.nbc');
      const key = card && card.dataset.key;
      const act = btn.dataset.nb;
      if (act === 'say') { speak(btn.dataset.t || ''); return; }
      if (act === 'bank') {
        const g = groups(listMistakes()).find((x) => x.key === key);
        if (!g) return;
        const isAr = String(g.correct).trim() && !/[a-zA-Z]/.test(String(g.correct));
        const before = (store.state.bank || []).length;
        addToBank(isAr
          ? { kind: 'word', en: '', ar: g.correct, source: 'mistakes' }
          : { kind: String(g.correct).trim().split(/\s+/).length > 3 ? 'sentence' : 'word', en: g.correct, ar: '', source: 'mistakes' });
        const added = (store.state.bank || []).length > before;
        toast(added ? 'اتحفظت في المحصلة' : 'موجودة في المحصلة بالفعل', added ? 'ok' : '');
        return;
      }
      if (act === 'del') { dropGroup(key); toast('اتمسحت'); }
    });
  }
}
