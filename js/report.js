// report.js — the weekly report: what he did, what he keeps missing, and what next week looks like
import { store, esc } from './core.js';

const dayKey = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dayKey(d);
};

/** Everything the report needs, computed from the stored state. */
export function weeklyStats(now = new Date()) {
  const from = daysAgo(6);
  const results = (store.state.results || []).filter((r) => String(r.at || '').slice(0, 10) >= from);
  const mistakes = (store.state.mistakes || []).filter((m) => String(m.at || '').slice(0, 10) >= from);
  const byType = {};
  for (const r of results) byType[r.type || 'test'] = (byType[r.type || 'test'] || 0) + 1;
  const scores = results.filter((r) => Number.isFinite(Number(r.score))).map((r) => Number(r.score));
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const weakMap = new Map();
  for (const m of mistakes) {
    const k = String(m.correct || '').trim();
    if (!k) continue;
    weakMap.set(k, (weakMap.get(k) || 0) + 1);
  }
  const weak = [...weakMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const srs = Object.values(store.state.srs || {});
  const due = srs.filter((s) => s && s.due && s.due <= dayKey(now)).length;
  const scheduled = srs.filter((s) => s && s.stage && s.stage !== 'new').length;
  const xpWeek = (() => {
    const log = (store.state.game && store.state.game.log) || {};
    let sum = 0;
    for (let i = 0; i < 7; i += 1) sum += Number(log[daysAgo(i)] || 0);
    return sum;
  })();
  return { from, results: results.length, byType, avg, weak, due, scheduled, xpWeek, mistakes: mistakes.length };
}

/** Two or three lines of "what to do next week", from the numbers above. */
export function nextWeekPlan(s) {
  const plan = [];
  if (s.due > 0) plan.push(`ابدأ الأسبوع بـ ${s.due} مراجعة مستنية قبل أي حاجة جديدة.`);
  if (s.weak.length) plan.push(`أكتر ${s.weak.length} كلمات بتتكرر في غلطاتك: ${s.weak.map((w) => w[0]).slice(0, 3).join(' · ')} — اعملهم اختبار مخصوص.`);
  if (s.results < 4) plan.push('النتايج قليلة الأسبوع ده — خلي هدفك ٤ جلسات على الأقل.');
  else plan.push(`كمّل على نفس الإيقاع: ${s.results} جلسة الأسبوع اللي فات.`);
  if (s.avg && s.avg < 80) plan.push('الدقة تحت ٨٠٪ — جرّب جلسات أقصر ومراجعة أكتر بدل اختبارات طويلة.');
  if (s.scheduled < (store.state.bank || []).length * 0.5) plan.push('نص المحصلة لسه ما دخلش جدول المراجعة — افتح «مراجعة» مرة واحدة عشان يدخلوا كلهم.');
  return plan;
}

export function renderReport() {
  const host = document.getElementById('reportOut');
  if (!host) return;
  const s = weeklyStats();
  const plan = nextWeekPlan(s);
  const typeLine = Object.entries(s.byType).map(([k, n]) => `${labelOf(k)} ${n}`).join(' · ') || 'مفيش جلسات مسجلة';
  host.innerHTML = `
    <div class="row gap wrap">
      <span class="pill">جلسات: <b>${s.results}</b></span>
      <span class="pill">متوسط الدقة: <b>${s.avg}%</b></span>
      <span class="pill">نقاط: <b>${s.xpWeek}</b></span>
      <span class="pill">غلطات مسجلة: <b>${s.mistakes}</b></span>
      <span class="pill">مستني مراجعة: <b>${s.due}</b></span>
    </div>
    <div class="muted mt">${esc(typeLine)} — من ${s.from} لحد النهاردة</div>
    ${s.weak.length ? `<div class="mt"><b>أكتر حاجة بتتكرر:</b> ${s.weak.map(([w, n]) => `<span class="chip bad-chip">${esc(w)} ×${n}</span>`).join(' ')}</div>` : ''}
    <div class="mt"><b>خطة الأسبوع الجاي:</b><ul class="plan-list">${plan.map((p) => `<li><span class="plan-ico">•</span><span class="plan-txt">${esc(p)}</span></li>`).join('')}</ul></div>`;
}

function labelOf(t) {
  return ({ quiz: 'اختبار', review: 'مراجعة', wordgame: 'لعبة', typing: 'كتابة', drill: 'تمرين' })[t] || t;
}
