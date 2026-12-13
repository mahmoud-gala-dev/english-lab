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
      <button class="btn primary" id="planStart">ابدأ الخطة</button>
      <span class="muted">خطوة ورا خطوة، وانت اللي بتقفل كل واحدة</span>
    </div>`;
  const btn = document.getElementById('planStart');
  if (btn) {
    btn.onclick = () => {
      const first = steps[0];
      if (!first) return;
      runStep(first.id);
    };
  }
}
