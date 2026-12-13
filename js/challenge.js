// challenge.js — the weekly streak challenge, the weekly goal, and a Telegram-ready summary
import { store, esc, toast } from './core.js';
import { weeklyStats } from './report.js';

const dayKey = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const AR_DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];

function goal() {
  const s = store.state.settings;
  if (!s.weeklyGoal) s.weeklyGoal = 4;
  return Number(s.weeklyGoal) || 4;
}

export function setWeeklyGoal(n) {
  store.state.settings.weeklyGoal = Math.max(1, Math.min(14, Number(n) || 4));
  store.save();
  renderChallenge();
}

/** Sessions per day for the last seven days, from the results log. */
export function weekGrid() {
  const results = store.state.results || [];
  const out = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    const n = results.filter((r) => String(r.at || '').slice(0, 10) === key).length;
    out.push({ key, label: AR_DAYS[d.getDay()], n, today: i === 0 });
  }
  return out;
}

/** The plain-text summary the main agent can paste into Telegram. */
export function telegramSummary() {
  const s = weeklyStats();
  const g = goal();
  const grid = weekGrid();
  const done = grid.reduce((n, d) => n + d.n, 0);
  const lines = [];
  lines.push('تقرير الأسبوع — English Lab');
  lines.push(`• جلسات: ${s.results}${done !== s.results ? ` (${done} نشاط مسجل)` : ''} · هدفك ${g} — ${done >= g ? 'وصلته ✅' : `فاضل ${g - done}`}`);
  lines.push(`• متوسط الدقة: ${s.avg}% · نقاط الأسبوع: ${s.xpWeek}`);
  lines.push(`• أيام نشطة: ${grid.filter((d) => d.n > 0).length} من 7`);
  if (s.weak.length) lines.push(`• أكتر حاجة بتتكرر في غلطاتك: ${s.weak.slice(0, 4).map(([w, n]) => `${w} (${n})`).join(' · ')}`);
  if (s.due) lines.push(`• مستني مراجعة دلوقتي: ${s.due}`);
  lines.push(`• خطة الأسبوع الجاي: ${(s.weak.length ? 'ثبّت الكلمات اللي بتتكرر، ' : '')}${s.results < g ? `كمّل ${g} جلسات على الأقل، ` : 'كمّل على نفس الإيقاع، '}وخلّي المراجعة قبل أي جديد.`);
  return lines.join('\n');
}

export function renderChallenge() {
  const host = document.getElementById('challengeCard');
  if (!host) return;
  const grid = weekGrid();
  const done = grid.reduce((n, d) => n + d.n, 0);
  const g = goal();
  const pct = Math.min(100, Math.round((done / g) * 100));
  const best = grid.reduce((m, d) => Math.max(m, d.n), 0);
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">تحدي الأسبوع <em>Weekly challenge</em></span>
      <span class="pill">${done} / ${g} جلسة</span>
    </div>
    <div class="ch-bar"><i style="width:${pct}%"></i></div>
    <div class="ch-grid mt">
      ${grid.map((d) => `<div class="ch-day ${d.n ? 'on' : ''} ${d.today ? 'today' : ''}"><b>${d.n || '·'}</b><small>${esc(d.label)}</small></div>`).join('')}
    </div>
    <div class="row gap wrap mt">
      <span class="pill">أحسن يوم: ${best} جلسة</span>
      <span class="pill ${done >= g ? 'ok' : ''}">${done >= g ? 'الهدف اتحقق ✅' : 'لسه مكمل'}</span>
      <label class="row gap" style="align-items:center">هدف الأسبوع
        <input class="input" id="chGoal" type="number" min="1" max="14" value="${g}" style="width:80px">
      </label>
    </div>
    <div class="row gap wrap mt">
      <button class="btn sm" id="chCopy">انسخ ملخص تيليجرام</button>
    </div>
    <pre class="ch-summary mt" id="chSummary">${esc(telegramSummary())}</pre>`;
  const gi = document.getElementById('chGoal');
  if (gi) gi.onchange = () => setWeeklyGoal(gi.value);
  const cp = document.getElementById('chCopy');
  if (cp) cp.onclick = async () => {
    const text = telegramSummary();
    try { await navigator.clipboard.writeText(text); toast('الملخص اتنسخ'); }
    catch (e) { toast('مقدرتش أنسخ — حدد النص وانسخه يدوي', 'bad'); }
  };
}
