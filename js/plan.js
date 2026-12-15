// plan.js — the ten-minute daily plan: one card, one button, three steps
import { store, esc } from './core.js';
import { overview } from './srs.js';
import { startReview } from './review.js';

const NEW_CAP = 8;

/** What today should contain, in the order he should do it. */
export function planSteps() {
  const o = overview(store.state.bank || [], store.state.srs || {});
  const steps = [];
  if (o.due > 0) {
    steps.push({ id: 'review', icon: '📅', title: `راجع ${o.due} عنصر مستني`, note: 'الكلمات اللي الجدول قال إنها على وشك تتنسي', mins: 4 });
  }
  if (o.fresh > 0) {
    const n = Math.min(o.fresh, NEW_CAP);
    steps.push({ id: 'new', icon: '🌱', title: `اتعلم ${n} جديد`, note: 'عناصر لسه ما دخلتش جدول المراجعة', mins: 3 });
  }
  steps.push({ id: 'test', icon: '🧪', title: 'اختبار قصير', note: 'خمس دقايق على اللي ذاكرته النهاردة', mins: 3 });
  return steps;
}

/** Total minutes, and whether there is anything worth doing at all. */
export function planSummary() {
  const steps = planSteps();
  return { steps, mins: steps.reduce((n, s) => n + s.mins, 0) };
}

function runStep(id) {
  if (id === 'review' || id === 'new') {
    const tab = document.querySelector('[data-view="review"]');
    if (tab) tab.click();
    startReview();
    return;
  }
  const tab = document.querySelector('[data-view="play"]');
  if (tab) tab.click();
  setTimeout(() => {
    const start = [...document.querySelectorAll('button')].find((b) => /ابدأ الاختبار/.test(b.textContent || '') && b.offsetParent);
    if (start) start.click();
  }, 250);
}

/* ---- a running plan: steps complete and it carries him to the next one ---- */
let active = null;

export function startPlanRun(steps) {
  active = (steps || []).map((s) => s.id);
}

export function planActive() {
  return !!(active && active.length);
}

/** Called when a step finishes; runs the next one if the plan is still going. */
export function planAdvance(doneIds) {
  if (!active) return false;
  const done = Array.isArray(doneIds) ? doneIds : [doneIds];
  active = active.filter((id) => !done.includes(id));
  // the review queue already covers the new items, so that step counts as done
  if (done.includes('review')) active = active.filter((id) => id !== 'new');
  if (!active.length) { active = null; return false; }
  const next = active[0];
  setTimeout(() => runStep(next), 900);
  return true;
}

document.addEventListener('plan:step-done', (e) => {
  planAdvance((e.detail && e.detail.ids) || (e.detail && e.detail.id) || []);
});

export function renderPlan() {
  const host = document.getElementById('planCard');
  if (!host) return;
  const { steps, mins } = planSummary();
  const total = (store.state.bank || []).length;
  if (!total) {
    host.innerHTML = `
      <div class="plan-head">
        <span class="plan-title">خطة النهاردة <em>Today</em></span>
      </div>
      <p class="muted">المحصلة فاضية — استورد أو ترجم كام كلمة الأول، وبعدها الخطة بتبني نفسها.</p>`;
    return;
  }
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">خطة النهاردة <em>Today</em></span>
      <span class="pill">حوالي ${mins} دقيقة</span>
    </div>
    <ul class="plan-list">
      ${steps.map((s) => `<li><span class="plan-ico">${s.icon}</span><span class="plan-txt"><b>${esc(s.title)}</b><small>${esc(s.note)}</small></span><span class="pill">${s.mins}د</span></li>`).join('')}
    </ul>
    <div class="row gap wrap">
      <button class="btn" id="planStart">خطة النهاردة خطوة بخطوة</button>
      <span class="muted">تمشي معاك خطوة ورا خطوة — الزرار اللي فوق بيدخّلك في جلسة واحدة كاملة</span>
    </div>`;
  const btn = document.getElementById('planStart');
  if (btn) {
    btn.onclick = () => {
      const first = steps[0];
      if (!first) return;
      startPlanRun(steps);
      runStep(first.id);
    };
  }
}
