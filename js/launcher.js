// launcher.js — the home screen: a grid of drawn section icons, grouped by job.
// Every section is its own page; this is the way in and the way back.
import { store, esc, speak } from './core.js';

const $ = (id) => document.getElementById(id);

/* one drawn glyph per section, in the same visual world as the app icon:
   a rounded tile with a gradient wash and a simple line mark */
export const GLYPH = {
  dashboard: '<path d="M4 9h7v7H4zM13 9h7v4h-7zM13 15h7v4h-7zM4 18h7v1H4z"/>',
  translate: '<path d="M5 7h8M9 5v2c0 4-2 6-5 7M6 12c1 2 3 3 5 3"/><path d="M13 19l3-7 3 7M14 17h4"/>',
  train: '<path d="M5 18V9M12 18V5M19 18v-6"/>',
  write: '<path d="M5 19l1-4 8-8 3 3-8 8z"/><path d="M14 6l2-2 3 3-2 2z"/>',
  chat: '<path d="M4 6h16v9H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
  ai: '<path d="M12 4l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
  review: '<path d="M6 4h12v16H6z"/><path d="M9 9h6M9 13h6M9 17h3"/>',
  notebook: '<path d="M7 4h10v16H7z"/><path d="M10 8l4 4M14 8l-4 4"/>',
  bank: '<path d="M4 8l8-4 8 4"/><path d="M6 10v7M12 10v7M18 10v7M4 19h16"/>',
  games: '<path d="M7 9h10a4 4 0 014 4 3 3 0 01-5 2l-2-2H10l-2 2a3 3 0 01-5-2 4 4 0 014-4z"/><path d="M8 13h3M9.5 11.5v3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2M6.5 6.5l1.5 1.5M16 16l1.5 1.5M17.5 6.5L16 8M8 16l-1.5 1.5"/>',
  guide: '<circle cx="12" cy="12" r="8"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.8.6-1.5 1-1.5 2"/><path d="M12 17h.01"/>',
};

export const SECTIONS = [
  { id: 'play', name: 'لوحتي', en: 'Dashboard', desc: 'خطة النهاردة، هدف الأسبوع، وتقدّمك في صورة واحدة.', group: 'today', glyph: 'dashboard' },
  { id: 'translate', name: 'ترجمة', en: 'Translate', desc: 'اكتب عربي أو إنجليزي، وترجم، وتمرّن كلمة بكلمة.', group: 'learn', glyph: 'translate' },
  { id: 'train', name: 'تدريب', en: 'Train', desc: 'توليد جمل، اختبارات، قواعد، وكلمات من شغلك.', group: 'learn', glyph: 'train' },
  { id: 'read', name: 'قراءة', en: 'Read', desc: 'الصق أي نص بتقراه، علّم الكلمات الجديدة، وجاوب أسئلة فهم.', group: 'learn', glyph: 'review' },
  { id: 'practice', name: 'الجلسة', en: 'Session', desc: 'جلسة شغل على كلماتك: تكتبها، تخلصها، وتشوف نتيجتك في الآخر.', group: 'learn', glyph: 'review' },
  { id: 'write', name: 'اكتب', en: 'Write', desc: 'مدرّب حرف بحرف وسرعة الكتابة، بترجمة جانبية.', group: 'learn', glyph: 'write' },
  { id: 'chat', name: 'محادثة', en: 'Chat', desc: 'اتكلم مع شريك AI على مستوى مستواك، وتقييم في الآخر.', group: 'learn', glyph: 'chat' },
  { id: 'ai', name: 'ذكاء اصطناعي', en: 'AI', desc: 'ولّد جمل، لخّص اجتماع، واصلح إيميلاتك.', group: 'learn', glyph: 'ai' },
  { id: 'review', name: 'مراجعة', en: 'Review', desc: 'اللي مستني النهاردة بالجدول، واملأ الفراغ من جملك.', group: 'keep', glyph: 'review' },
  { id: 'notebook', name: 'أخطائي', en: 'Mistakes', desc: 'كل غلطة اتسجلت، عشان تعرف تكرر على إيه.', group: 'keep', glyph: 'notebook' },
  { id: 'bank', name: 'المحصلة', en: 'Bank', desc: 'كل كلمة وجملة حفظتها، مع بحث وتصدير ومحتوى جاهز.', group: 'keep', glyph: 'bank' },
  { id: 'games', name: 'ألعاب', en: 'Games', desc: 'جولات قصيرة تنافس فيها نفسك، وأحسن نتيجة لكل لعبة.', group: 'play', glyph: 'games' },
  { id: 'settings', name: 'الإعدادات', en: 'Settings', desc: 'المفتاح، الصوت واللهجة، والخط وحجم الواجهة.', group: 'system', glyph: 'settings' },
  { id: 'guide', name: 'شرح', en: 'Guide', desc: 'شرح سريع لكل حاجة في التطبيق، وإزاي تستخدمها.', group: 'system', glyph: 'guide' },
];

export const GROUPS = [
  { id: 'today', name: 'النهاردة', desc: 'ابدأ من هنا: خطة اليوم وتقدّمك.' },
  { id: 'learn', name: 'تعلّم', desc: 'الترجمة والتدريب والكتابة والمحادثة.' },
  { id: 'keep', name: 'راجع واحفظ', desc: 'المراجعة، الأخطاء، والمحصلة.' },
  { id: 'play', name: 'العب', desc: 'ألعاب قصيرة للممارسة.' },
  { id: 'system', name: 'النظام', desc: 'الإعدادات والشرح.' },
];

function tile(s) {
  return `
    <button class="tile" data-open="${esc(s.id)}">
      <span class="tile-art"><svg viewBox="0 0 24 24" aria-hidden="true">${GLYPH[s.glyph] || GLYPH.dashboard}</svg></span>
      <span class="tile-name">${esc(s.name)} <em>${esc(s.en)}</em></span>
      <span class="tile-desc">${esc(s.desc)}</span>
    </button>`;
}

function statChip(label, value, hint) {
  return `<div class="home-stat"><b>${esc(String(value))}</b><span>${esc(label)}</span><small>${esc(hint || '')}</small></div>`;
}

export function renderLauncher() {
  const host = $('launcherGrid');
  if (!host) return;
  const st = store.state;
  const bank = st.bank || [];
  const srs = st.srs || {};
  const today = new Date().toISOString().slice(0, 10);
  const due = Object.values(srs).filter((x) => x && x.due && String(x.due) <= today).length;
  const g = st.game || {};
  const streak = g.streak || 0;
  const level = g.level || 1;
  const levelName = ['A1', 'A2', 'B1', 'B1+', 'B2', 'C1', 'C2', 'C2'][Math.min(7, Math.max(0, level - 1))];
  const daily = st.daily && st.daily.date === today ? (st.daily.done || 0) : 0;
  const goalPct = Math.min(100, Math.round((daily / 3) * 100));
  const recent = bank.slice(0, 4);
  const clock = (() => {
    try {
      const d = new Date();
      const t = d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
      const day = d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
      return { t, day };
    } catch (e) { return { t: '', day: '' }; }
  })();

  /* the same data, drawn as the Stitch screen: one window, a title bar, the
     greeting card with its four tiles, the ten-minute card, the last saved list.
     The phone keeps the icon grid below, because the Stitch project has no
     phone screen and the grid is how a phone gets around. */
  host.innerHTML = `
    <div class="oswin">
      <header class="oswin-bar">
        <div class="oswin-side">
          <button class="oswin-back" id="homeBack" type="button">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6l-6 6 6 6"/></svg>
            <span>رجوع</span>
          </button>
          <span class="oswin-name">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/></svg>
            <b>الرئيسية</b>
          </span>
        </div>
        <div class="oswin-lights" aria-hidden="true"><i class="g"></i><i class="y"></i><i class="r"></i></div>
      </header>

      <div class="oswin-body">
        <article class="greet-card">
          <header class="greet-head">
            <div>
              <h2>أهلاً يا محمود</h2>
              <p>جاهز تكمل رحلتك اليوم؟ مستواك في تقدم مستمر.</p>
            </div>
            <span class="goal-chip">هدف اليوم: ${goalPct}%</span>
          </header>
          <div class="stat-grid">
            <article class="stat-tile">
              <header><h3>يوم متتالي</h3><span class="st-ico hot"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c2.5 3 4 5 4 8a4 4 0 01-8 0c0-1 .3-2 .9-3C9.6 9.4 10.6 11 12 11c0-3 .5-5 0-8z"/></svg></span></header>
              <p>${streak}</p>
            </article>
            <article class="stat-tile">
              <header><h3>مستواك</h3><span class="st-ico sec"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="10" r="5"/><path d="M9 14l-1 7 4-2 4 2-1-7"/></svg></span></header>
              <p dir="ltr">${esc(levelName)}</p>
            </article>
            <article class="stat-tile">
              <header><h3>مستحق مراجعة</h3><span class="st-ico acc"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16l-6-4-6 4z"/></svg></span></header>
              <p>${due}</p>
            </article>
            <article class="stat-tile">
              <header><h3>في المحصلة</h3><span class="st-ico sec"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v16l-5-4-5 4z"/></svg></span></header>
              <p>${bank.length}</p>
            </article>
          </div>
        </article>

        <button class="ten-card" id="homeTen" type="button">
          <span class="ten-main">
            <span class="ten-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3L5 14h6l-1 7 8-11h-6z"/></svg></span>
            <span class="ten-txt"><b>١٠ دقايق</b><small>جلسة مركّزة للمراجعة السريعة وتثبيت النطق</small></span>
          </span>
          <span class="ten-go"><span>ابدأ الآن</span><span class="ten-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></span></span>
        </button>

        ${recent.length ? `<section class="saved-block">
          <div class="saved-head"><h3>آخر اللي حفظته</h3><span>${recent.length} كلمات</span></div>
          <ul class="saved-list">
            ${recent.map((e) => `<li>
              <span class="sv-txt">
                <span class="sv-line"><b dir="ltr">${esc(e.en)}</b>${e.phonetic ? `<i dir="ltr">${esc(e.phonetic)}</i>` : ''}</span>
                <span class="sv-ar">${esc(e.ar || '')}</span>
              </span>
              <button class="sv-say" data-say="${esc(e.en)}" type="button" aria-label="نطق ${esc(e.en)}">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10v4h3l4 3V7l-4 3H5z"/><path d="M16 9a4 4 0 010 6"/></svg>
              </button>
            </li>`).join('')}
          </ul>
        </section>` : `<div class="saved-empty">المحصلة فاضية — ابدأ بمحتوى جاهز أو ترجم كلمة.</div>`}
      </div>
    </div>

    <div class="desk phone-only">
      <div class="desk-bar">
        <span class="desk-brand"><i>EL</i> English Lab</span>
        <span class="desk-clock">${esc(clock.day)}${clock.day && clock.t ? ' · ' : ''}${esc(clock.t)}</span>
      </div>
      <div class="desk-body">
        <div class="desk-icons">
          ${SECTIONS.map((s) => `
            <button class="dico" data-open="${esc(s.id)}" data-g="${esc(s.glyph)}" title="${esc(s.desc)}">
              <span class="dico-art"><svg viewBox="0 0 24 24" aria-hidden="true">${GLYPH[s.glyph] || GLYPH.dashboard}</svg></span>
              <span class="dico-name">${esc(s.name)}</span>
            </button>`).join('')}
        </div>
        <aside class="desk-widgets">
          <div class="dw dw-hello">
            <b>أهلاً يا محمود</b>
            <p>${bank.length ? `${bank.length} عنصر في محصلتك${due ? ` · ${due} مستحق مراجعة النهاردة` : ''}` : 'المحصلة فاضية — ابدأ بمحتوى جاهز أو ترجم كلمة.'}</p>
            <div class="home-stats">
              ${statChip('يوم متتالي', streak, 'سلسلة')}
              ${statChip('مستواك', level, 'مستوى')}
              ${statChip('مستحق مراجعة', due, 'النهاردة')}
              ${statChip('في المحصلة', bank.length, 'عنصر')}
            </div>
          </div>
          <button class="home-ten" id="homeTenM" type="button">
            <span class="hc-ico">⏱</span>
            <span class="hc-txt"><b>١٠ دقايق</b><small>جلسة جاهزة: مراجعة بإجابة مكتوبة، مهمة إنتاج، واستماع</small></span>
            <span class="hc-go">ابدأ ←</span>
          </button>
          ${recent.length ? `<div class="dw dw-recent">
            <div class="dw-head"><b>آخر اللي حفظته</b><span>من محصلتك</span></div>
            <div class="home-recent">
              ${bank.slice(0, 6).map((e) => `<div class="home-word" data-say="${esc(e.en)}">
                <b dir="ltr">${esc(e.en)}</b><span>${esc(e.ar || '')}</span><i>🔊</i>
              </div>`).join('')}
            </div>
          </div>` : ''}
        </aside>
      </div>
    </div>`;

  host.querySelectorAll('[data-open]').forEach((b) => {
    b.onclick = () => {
      const go = window.__showView;
      if (typeof go === 'function') go(b.dataset.open);
      else location.hash = b.dataset.open;
    };
  });
  const startTen = () => {
    const go = window.__showView;
    if (go) go('review');
    setTimeout(() => { const b = document.getElementById('tenStart'); if (b) b.click(); }, 120);
  };
  ['homeTen', 'homeTenM'].forEach((id) => { const b = host.querySelector('#' + id); if (b) b.onclick = startTen; });
  const back = host.querySelector('#homeBack');
  if (back) back.onclick = () => { try { history.back(); } catch (e) { /* first screen */ } };
  // the same speak() the rest of the app uses: the app's own clip wins, the
  // browser voice is only the fallback for text that has no clip
  host.querySelectorAll('[data-say]').forEach((b) => {
    b.onclick = (ev) => { ev.stopPropagation(); speak(b.dataset.say); };
  });
}
