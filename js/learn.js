// learn.js — curriculum, email corrector, personal dictionary, achievements
import { store, esc, toast, normEn } from './core.js';
import { chat, chatText, hasKey } from './ai.js';
import { PACKS } from './packs.js';
import { award } from './game.js';

const $ = (id) => document.getElementById(id);
const dayKey = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

/* ==================== 11) weekly-theme curriculum ==================== */
const THEMES = [
  {
    id: 'work', title: 'الشغل', en: 'Work week', pack: 'standup',
    days: [
      ['اتعلم باقة الستانداب', 'أضف باقة Standup من تبويب المحصلة'],
      ['راجع كلمات الشغل', 'افتح «مراجعة» وخلّص اللي مستني'],
      ['تمرين نطق', 'من «تدريب» → قارن نطقك على ٥ كلمات'],
      ['إملاء بالسماع', 'من «ألعاب» → إملاء جملة واحدة على الأقل'],
      ['تمثيل ستانداب', 'من «ألعاب» → تمثيل شغل مع AI (Standup)'],
      ['اكتب إيميل شغل', 'من «تدريب» → مصحح الإيميل'],
      ['اختبار الأسبوع', 'من «تدريب» → اختبار المستوى'],
    ],
  },
  {
    id: 'travel', title: 'السفر', en: 'Travel week', pack: 'email',
    days: [
      ['كلمات السفر', 'أضف ٨ كلمات سفر من «كلمات من شغلك» أو يدوي'],
      ['راجع الجديد', 'افتح «مراجعة»'],
      ['لعبة الذاكرة', 'من «ألعاب» → لعبة الذاكرة'],
      ['سرعة الكتابة', 'من «اكتب» → سرعة الكتابة على جملة سفر'],
      ['لعبة السماع', 'من «تدريب» → لعبة السماع'],
      ['جملة اليوم', 'من «ألعاب» → كلمة اليوم واكتب جملة'],
      ['اختبار الأسبوع', 'من «تدريب» → اختبار الغلطات'],
    ],
  },
  {
    id: 'interview', title: 'الانترفيو', en: 'Interview week', pack: 'interview',
    days: [
      ['باقة الانترفيو', 'أضف باقة Interview من «المحصلة»'],
      ['راجعها', 'افتح «مراجعة» وخلّص المستني'],
      ['تمثيل انترفيو', 'من «ألعاب» → تمثيل شغل (Interview)'],
      ['قولها بصوتك', 'من «تدريب» → قارن نطقك'],
      ['ستين ثانية', 'من «ألعاب» → rapid fire'],
      ['إيميل شكر', 'من «تدريب» → مصحح الإيميل'],
      ['اختبار المستوى', 'من «تدريب» → اختبار المستوى'],
    ],
  },
];

function curState() {
  const s = store.state;
  if (!s.curriculum || typeof s.curriculum !== 'object') s.curriculum = { theme: 'work', week: '', done: {} };
  if (!s.curriculum.done) s.curriculum.done = {};
  const today = dayKey();
  if (s.curriculum.week !== today.slice(0, 8)) { s.curriculum.week = today.slice(0, 8); s.curriculum.done = {}; }
  return s.curriculum;
}

export function renderCurriculum() {
  const host = $('curCard');
  if (!host) return;
  const c = curState();
  const theme = THEMES.find((t) => t.id === c.theme) || THEMES[0];
  const doneCount = theme.days.filter((_, i) => c.done[theme.id + ':' + i]).length;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">منهج الأسبوع <em>Weekly theme</em></span>
      <span class="pill">${doneCount} / ${theme.days.length}</span>
    </div>
    <p class="muted">بدل كلمات متفرقة: أسبوع كامل على موضوع واحد، وكل يوم خطوة صغيرة من أدوات التطبيق نفسه.</p>
    <div class="row gap wrap mt">
      ${THEMES.map((t) => `<button class="btn sm ${t.id === theme.id ? 'primary' : ''}" data-theme="${t.id}">${esc(t.title)}</button>`).join('')}
    </div>
    <ul class="plan-list mt">
      ${theme.days.map((d, i) => {
        const key = theme.id + ':' + i;
        const on = !!c.done[key];
        return `<li><span class="plan-ico">${on ? '✅' : '◻️'}</span><span class="plan-txt"><b>يوم ${i + 1}: ${esc(d[0])}</b><small>${esc(d[1])}</small></span><button class="btn sm" data-day="${key}">${on ? 'شيل' : 'خلصته'}</button></li>`;
      }).join('')}
    </ul>`;
  host.querySelectorAll('[data-theme]').forEach((b) => {
    b.onclick = () => { c.theme = b.dataset.theme; store.save(); renderCurriculum(); };
  });
  host.querySelectorAll('[data-day]').forEach((b) => {
    b.onclick = () => {
      const k = b.dataset.day;
      if (c.done[k]) delete c.done[k]; else { c.done[k] = dayKey(); award(5, 'curriculum'); }
      store.save();
      renderCurriculum();
    };
  });
}

/* ==================== 12) email corrector ==================== */
export function renderEmailFix() {
  const host = $('efCard');
  if (!host) return;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">مصحح الإيميل <em>Email fixer</em></span>
      <span class="pill">${hasKey() ? 'AI جاهز' : 'محتاج مفتاح AI'}</span>
    </div>
    <p class="muted">اكتب إيميل شغل بالإنجليزي، وهترجع نسخة مصححة وكل تغيير متفسر بالعربي.</p>
    <textarea class="input mt" id="efText" rows="5" dir="ltr" placeholder="Hi team, i wanted to ask about the deployement..."></textarea>
    <div class="row gap wrap mt">
      <button class="btn primary" id="efGo" ${hasKey() ? '' : 'disabled'}>صحّح الإيميل</button>
      <span class="muted" id="efStatus"></span>
    </div>
    <div id="efOut" class="mt"></div>`;
  $('efGo').onclick = fixEmail;
}

async function fixEmail() {
  const text = ($('efText')?.value || '').trim();
  if (text.length < 10) { toast('اكتب إيميل أطول شوية', 'bad'); return; }
  const st = $('efStatus');
  st.textContent = 'بصحح…';
  try {
    const raw = await chatText(
      'Correct this work email written by an Egyptian learner. Reply in this exact shape:\n'
      + 'FIXED:\n<the corrected email in English, ready to send>\n'
      + 'CHANGES:\n- <each change, in Egyptian Arabic, one per line>\n\nEmail:\n' + text.slice(0, 4000),
      { maxOutputTokens: 900 },
    );
    st.textContent = '';
    const out = String(raw || '');
    const fixed = (out.split(/CHANGES:/i)[0] || '').replace(/FIXED:\s*/i, '').trim();
    const changes = (out.split(/CHANGES:/i)[1] || '').trim();
    $('efOut').innerHTML = `
      <div class="status ok">النسخة المصححة:</div>
      <pre class="ch-summary mt" dir="ltr">${esc(fixed)}</pre>
      <div class="mt"><b>التغييرات:</b><pre class="ch-summary mt" dir="rtl">${esc(changes)}</pre></div>
      <div class="row gap wrap mt"><button class="btn sm" id="efCopy">انسخ النسخة المصححة</button></div>`;
    $('efCopy').onclick = async () => {
      try { await navigator.clipboard.writeText(fixed); toast('اتنسخت'); } catch (e) { toast('مقدرتش أنسخ', 'bad'); }
    };
  } catch (e) {
    st.textContent = '';
    toast('فشل التصحيح: ' + (e.message || e), 'bad');
  }
}

/* ==================== 14) personal dictionary ==================== */
export function renderDictionary() {
  const host = $('dictCard');
  if (!host) return;
  const bank = store.state.bank || [];
  const withMine = bank.filter((e) => String(e.mine || '').trim());
  const missing = bank.filter((e) => !String(e.mine || '').trim());
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">قاموسي الشخصي <em>My dictionary</em></span>
      <span class="pill">${withMine.length} / ${bank.length} فيها جملة من شغلك</span>
    </div>
    <p class="muted">كل كلمة ومعاها جملة من شغلك انت — مش مثال من كتاب. الكلمة اللي مالهاش جملة بتفضل ناقصة.</p>
    ${missing.length ? `
      <div class="row gap wrap mt">
        <input class="input grow" id="dictFilter" placeholder="دوّر على كلمة…">
      </div>
      <div id="dictList" class="mt"></div>` : '<div class="status ok mt">كل كلمة عندها جملة من شغلك 👌</div>'}`;
  const filter = $('dictFilter');
  const paint = () => {
    const q = String(filter?.value || '').trim().toLowerCase();
    const rows = missing.filter((e) => !q || String(e.en).toLowerCase().includes(q)).slice(0, 8);
    $('dictList').innerHTML = rows.map((e) => `
      <div class="nb-row">
        <div class="nb-head"><span class="nb-word" dir="ltr">${esc(e.en)}</span><span class="muted" dir="rtl">${esc(e.ar || '')}</span></div>
        <div class="row gap wrap mt">
          <input class="input grow" data-mine="${esc(e.id)}" dir="ltr" placeholder="جملة من شغلك فيها الكلمة…">
          <button class="btn sm primary" data-save="${esc(e.id)}">احفظ</button>
        </div>
      </div>`).join('') || '<div class="status">مفيش نتايج</div>';
    $('dictList').querySelectorAll('[data-save]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.save;
        const input = $('dictList').querySelector(`[data-mine="${id}"]`);
        const val = String(input?.value || '').trim();
        if (!val) { toast('اكتب الجملة', 'bad'); return; }
        const e = (store.state.bank || []).find((x) => x.id === id);
        if (!e) return;
        e.mine = val;
        store.save();
        award(4, 'dictionary');
        toast('اتحفظت في القاموس');
        renderDictionary();
      };
    });
  };
  if (filter) { filter.oninput = paint; paint(); }
}

/* ==================== 15) achievements ==================== */
const BADGES = [
  { id: 'first100', name: 'أول ١٠٠ كلمة', icon: '💯', test: (s) => (s.bank || []).length >= 100 },
  { id: 'sessions10', name: '١٠ جلسات', icon: '🎯', test: (s) => (s.results || []).length >= 10 },
  { id: 'sessions50', name: '٥٠ جلسة', icon: '🏅', test: (s) => (s.results || []).length >= 50 },
  { id: 'review50', name: '٥٠ مراجعة', icon: '📅', test: (s) => Object.values(s.srs || {}).reduce((n, x) => n + (Number(x && x.reps) || 0), 0) >= 50 },
  { id: 'streak7', name: 'أسبوع متواصل', icon: '🔥', test: (s) => (s.game && Number(s.game.bestStreak) >= 7) },
  { id: 'perfect5', name: '٥ نتايج كاملة', icon: '⭐', test: (s) => (s.results || []).filter((r) => Number(r.score) >= 100).length >= 5 },
  { id: 'nobook', name: 'دفتر أخطاء نضيف', icon: '🧹', test: (s) => (s.mistakes || []).length === 0 && (s.results || []).length >= 5 },
  { id: 'mine10', name: '١٠ جمل من شغلك', icon: '💼', test: (s) => (s.bank || []).filter((e) => String(e.mine || '').trim()).length >= 10 },
  { id: 'games10', name: '١٠ ألعاب', icon: '🎮', test: (s) => (s.results || []).filter((r) => ['memory', 'rapid', 'chain', 'bot', 'listen', 'wordgame'].includes(r.type)).length >= 10 },
  { id: 'levelB1', name: 'مستوى B1', icon: '🚀', test: (s) => (s.results || []).some((r) => r.type === 'leveltest' && ['B1', 'B2'].includes(r.level)) },
];

export function renderAchievements() {
  const host = $('achCard');
  if (!host) return;
  const s = store.state;
  const earned = BADGES.filter((b) => { try { return b.test(s); } catch (e) { return false; } });
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">الإنجازات <em>Achievements</em></span>
      <span class="pill">${earned.length} / ${BADGES.length}</span>
    </div>
    <p class="muted">شارات مبنية على أرقامك الحقيقية — مش على عدد الدخول.</p>
    <div class="ach-grid mt">
      ${BADGES.map((b) => {
        const on = earned.includes(b);
        return `<div class="ach ${on ? 'on' : ''}"><span class="ach-ico">${b.icon}</span><b>${esc(b.name)}</b><small>${on ? 'اتحققت' : 'لسه'}</small></div>`;
      }).join('')}
    </div>`;
}

export function initLearn() {
  renderCurriculum();
  renderEmailFix();
  renderDictionary();
  renderAchievements();
}
