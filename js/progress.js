// progress.js — the year heatmap, the level trend chart, and the smart due-word notification
import { store, esc, toast } from './core.js';

const $ = (id) => document.getElementById(id);
const key = (d) => { const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

/** Sessions per day for the last 365 days, from the results log and the XP log. */
export function yearCounts() {
  const counts = new Map();
  for (const r of store.state.results || []) {
    const d = String(r.at || '').slice(0, 10);
    if (d) counts.set(d, (counts.get(d) || 0) + 1);
  }
  const log = (store.state.game && store.state.game.log) || {};
  for (const [d, xp] of Object.entries(log)) {
    if (!counts.has(d) && Number(xp) > 0) counts.set(d, 1);
  }
  return counts;
}

export function renderHeatmap() {
  const host = $('heatCard');
  if (!host) return;
  const counts = yearCounts();
  const days = [];
  const today = new Date();
  const start = new Date(today);
  start.setDate(start.getDate() - 364);
  // align to the start of the week (Saturday in Egypt)
  const shift = (start.getDay() + 1) % 7;
  start.setDate(start.getDate() - shift);
  for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
    const k = key(d);
    days.push({ k, n: counts.get(k) || 0 });
  }
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  const level = (n) => (n === 0 ? 0 : n === 1 ? 1 : n === 2 ? 2 : n <= 4 ? 3 : 4);
  const total = days.reduce((a, b) => a + b.n, 0);
  const active = days.filter((d) => d.n > 0).length;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">خريطة السنة <em>Year heatmap</em></span>
      <span class="pill">${active} يوم نشاط · ${total} جلسة</span>
    </div>
    <p class="muted">كل مربع يوم. الغامق يعني جلسات أكتر. آخر ١٢ شهر.</p>
    <div class="heat-wrap mt">
      <div class="heat">${weeks.map((w) => `<div class="heat-col">${w.map((d) => `<span class="heat-cell l${level(d.n)}" title="${esc(d.k)} — ${d.n}"></span>`).join('')}</div>`).join('')}</div>
    </div>`;
}

/** Level trend: every level-test result in order, with the level letter. */
export function renderLevelChart() {
  const host = $('lvlChartCard');
  if (!host) return;
  const tests = (store.state.results || []).filter((r) => r.type === 'leveltest').slice().reverse();
  if (!tests.length) {
    host.innerHTML = `
      <div class="plan-head"><span class="plan-title">مستواك عبر الوقت <em>Level trend</em></span></div>
      <p class="muted">اعمل «اختبار المستوى» من تبويب تدريب مرة كل شهر، وهنا هتشوف خط مستواك بيتحرك.</p>`;
    return;
  }
  const w = 320; const h = 120; const pad = 24;
  const pts = tests.map((t, i) => {
    const x = pad + (i * (w - pad * 2)) / Math.max(1, tests.length - 1);
    const y = h - pad - (Number(t.score) / 100) * (h - pad * 2);
    return { x, y, t };
  });
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const first = tests[0];
  const last = tests[tests.length - 1];
  const delta = Number(last.score) - Number(first.score);
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">مستواك عبر الوقت <em>Level trend</em></span>
      <span class="pill ${delta >= 0 ? 'ok' : 'bad'}">${delta >= 0 ? '+' : ''}${delta} نقطة</span>
    </div>
    <svg class="lvl-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="level trend">
      <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="rgba(255,255,255,.2)"/>
      <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${h - pad}" stroke="rgba(255,255,255,.2)"/>
      <path d="${path}" fill="none" stroke="#4fc3f7" stroke-width="2"/>
      ${pts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" fill="#4fc3f7"/>`).join('')}
    </svg>
    <div class="row gap wrap">
      <span class="pill">أول قياس: ${esc(first.level || '')} · ${first.score}%</span>
      <span class="pill ok">آخر قياس: ${esc(last.level || '')} · ${last.score}%</span>
      <span class="pill">${tests.length} قياس</span>
    </div>`;
}

/* ==================== 3) notification driven by what is actually due ==================== */
export function dueToday() {
  const today = key(new Date());
  return Object.entries(store.state.srs || {})
    .filter(([, s]) => s && s.stage && s.stage !== 'new' && s.due && s.due <= today)
    .map(([id]) => id);
}

export function renderDueNotify() {
  const host = $('dueCard');
  if (!host) return;
  const due = dueToday().length;
  const pwa = (store.state.settings && store.state.settings.pwa) || {};
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">تنبيه باللي مستني فعلًا <em>Due alert</em></span>
      <span class="pill">${due} مستني دلوقتي</span>
    </div>
    <p class="muted">التنبيه اليومي بيتظبط على عدد العناصر اللي وصلت ميعادها فعلًا، مش رسالة عامة. لو مفيش حاجة مستنية، مفيش إشعار.</p>
    <div class="row gap wrap mt">
      <button class="btn sm" id="dueTest">جرّب التنبيه دلوقتي</button>
      <span class="muted">${pwa.on ? 'التنبيه اليومي مفعّل من الإعدادات' : 'فعّل «تذكير يومي» من الإعدادات الأول'}</span>
    </div>`;
  $('dueTest').onclick = async () => {
    if (!('Notification' in window)) { toast('المتصفح مابيدعمش الإشعارات', 'bad'); return; }
    if (Notification.permission !== 'granted') {
      const p = await Notification.requestPermission();
      if (p !== 'granted') { toast('الإشعارات مقفولة', 'bad'); return; }
    }
    const body = due ? `${due} عنصر وصل ميعاد مراجعته` : 'مفيش حاجة مستنية دلوقتي — افتح مراجعة عشان تدخل كلمات جديدة';
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg && reg.showNotification) await reg.showNotification('English Lab — مراجعة', { body, icon: './icon.svg', tag: 'due' });
      else new Notification('English Lab — مراجعة', { body, icon: './icon.svg' });
    } catch (e) { toast('مقدرتش أبعت الإشعار', 'bad'); }
  };
}

export function initProgress() {
  renderHeatmap();
  renderLevelChart();
  renderDueNotify();
}
