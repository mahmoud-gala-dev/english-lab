// launcher.js — the home screen: a grid of drawn section icons, grouped by job.
// Every section is its own page; this is the way in and the way back.
import { store, esc } from './core.js';

const $ = (id) => document.getElementById(id);

/* one drawn glyph per section, in the same visual world as the app icon:
   a rounded tile with a gradient wash and a simple line mark */
const GLYPH = {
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

export function renderLauncher() {
  const host = $('launcherGrid');
  if (!host) return;
  const bank = (store.state.bank || []).length;
  const due = (() => {
    try {
      const srs = store.state.srs || {};
      const today = new Date().toISOString().slice(0, 10);
      return Object.values(srs).filter((x) => x && x.due && String(x.due) <= today).length;
    } catch (e) { return 0; }
  })();
  host.innerHTML = `
    <div class="launcher-hero">
      <div>
        <h1>عايز تعمل إيه النهاردة؟</h1>
        <p>${bank ? `${bank} عنصر في محصلتك${due ? ` · ${due} مستني مراجعة` : ''}` : 'المحصلة فاضية — ابدأ بمحتوى جاهز من المحصلة، أو ترجم كلمة.'}</p>
      </div>
    </div>
    ${GROUPS.map((g) => {
      const items = SECTIONS.filter((s) => s.group === g.id);
      if (!items.length) return '';
      return `
        <section class="launcher-group">
          <div class="group-head"><b>${esc(g.name)}</b><span>${esc(g.desc)}</span></div>
          <div class="tile-grid">${items.map(tile).join('')}</div>
        </section>`;
    }).join('')}`;
  host.querySelectorAll('[data-open]').forEach((b) => {
    b.onclick = () => {
      const go = window.__showView;
      if (typeof go === 'function') go(b.dataset.open);
      else location.hash = b.dataset.open;
    };
  });
}
