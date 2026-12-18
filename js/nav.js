// nav.js — sub-tabs inside each section, a short guided tour per section,
// and the context menu that carries the per-item actions.
import { store, esc, toast } from './core.js';

const $ = (id) => document.getElementById(id);

/** Each section, split into a few groups. A card id that is not listed here
    stays visible in every group, so nothing can disappear by accident. */
export const GROUPS = {
  play: [
    { id: 'today', name: 'النهاردة', desc: 'خطة اليوم واللي مستني منك دلوقتي وهدف الأسبوع.', cards: ['planCard', 'dueCard', 'goalCard'] },
    { id: 'progress', name: 'تقدّمك', desc: 'خريطة السنة، رسم المستوى، وتقرير الأسبوع.', cards: ['heatCard', 'lvlChartCard', 'reportCard'] },
    { id: 'train', name: 'خطة وتدريب', desc: 'خطة الأسبوع الجاهزة، مراجعة قبل النوم، ولعبة المطابقة.', cards: ['studentCard', 'bedCard', 'wgCard', 'challengeCard'] },
    { id: 'reports', name: 'تقارير', desc: 'تقرير الشهر جاهز للتنزيل PDF أو الطباعة.', cards: ['pdfCard'] },
  ],
  train: [
    {
      id: 'gen', name: 'توليد', desc: 'توليد جمل وعبارات جديدة بالـAI من كلمة أو موضوع.',
      cards: ['mqCard', 'sbCard', 'wwCard', 'lgCard'],
      sets: [
        { id: 'gen-ai', name: 'من كلمة أو سؤال', cards: ['mqCard', 'sbCard'] },
        { id: 'gen-build', name: 'بناء جملة', cards: ['wwCard', 'lgCard'] },
      ],
    },
    {
      id: 'tests', name: 'اختبارات', desc: 'اختبار كامل، تحديد مستوى مستقل، وسؤال قصير.',
      cards: ['pcCard', 'placeCard', 'ltCard', 'curCard'],
      sets: [
        { id: 'tests-full', name: 'اختبار ومستوى', cards: ['pcCard', 'placeCard'] },
        { id: 'tests-short', name: 'أسئلة قصيرة', cards: ['ltCard', 'curCard'] },
      ],
    },
    {
      id: 'skills', name: 'مهارات', desc: 'قواعد، أرقام وتواريخ، إصلاح إيميلات، وتدريب على الكلمات.',
      cards: ['efCard', 'dictCard', 'numCard', 'gramCard'],
      sets: [
        { id: 'skills-gram', name: 'قواعد وإيميلات', cards: ['efCard', 'gramCard'] },
        { id: 'skills-words', name: 'كلمات وأرقام', cards: ['dictCard', 'numCard'] },
      ],
    },
    {
      id: 'work', name: 'شغلك', desc: 'كلماتك من GitHub، كاتب الشغل، ظلّ الكلام، وتعلّم من صورة.',
      cards: ['cmCard', 'ghCard', 'ww2Card', 'shadowCard', 'lrealCard', 'llibCard', 'llongCard', 'photoCard', 'saCard', 'lsCard'],
      sets: [
        { id: 'work-github', name: 'من GitHub', cards: ['cmCard', 'ghCard'] },
        { id: 'work-sound', name: 'صوتك وكلامك', cards: ['shadowCard', 'lrealCard', 'llongCard'] },
        { id: 'work-listen', name: 'استماع وصور', cards: ['llibCard', 'photoCard'] },
        { id: 'work-write', name: 'كتابة وسير ذاتية', cards: ['ww2Card', 'saCard', 'lsCard'] },
      ],
    },
  ],
  review: [
    {
      id: 'session', name: 'الجلسة', desc: 'اقعد ١٠ دقايق بس: الكلمة اللي تغلط فيها بترجع أقرب، واللي تعرفها بتبعد.',
      cards: ['tenCard'],
    },
    {
      id: 'flash', name: 'فلاش', desc: 'جولة سريعة على الكلمات المستحقة: تفتكر المعنى قبل ما تقلب الكارت.',
      cards: ['czCard'],
    },
    {
      id: 'setup', name: 'إعداد المراجعة', desc: 'اختار النوع والتصنيف قبل ما تبدأ، وشوف أرقامك ومستحقك النهاردة.',
      cards: ['srsSetupCard'],
    },
  ],

  games: [
    { id: 'quick', name: 'ألعاب سريعة', desc: 'الذاكرة، التهجئة، وستين ثانية — جولات قصيرة.', cards: ['memCard', 'mlCard', 'rfCard'] },
    { id: 'challenge', name: 'تحديات', desc: 'إملاء، فيه غلطة، وسلسلة كلمات.', cards: ['dicCard', 'fteCard', 'wcCard'] },
    { id: 'roleplay', name: 'تمثيل وبوت', desc: 'تمثيل موقف شغل، تحدي البوت، والتعبيرات.', cards: ['rpCard', 'botCard', 'idmCard', 'wodCard'] },
    { id: 'bests', name: 'نتايجك', desc: 'أحسن نتيجة في كل لعبة، عشان تنافس نفسك.', cards: ['bestCard'] },
  ],
  write: [
    { id: 'type', name: 'اكتب', desc: 'العربي قدامك وانت بتكتب الإنجليزي كلمة بكلمة، بالتصحيح والدرجة.', cards: ['typingCard', 'writeBarCard'] },
    { id: 'drill', name: 'جمل كاملة', desc: 'جملة كاملة بحرف بحرف: من المحصلة، من الخريطة، أو جملة بتاعتك.', cards: ['drillBox', 'drillEmpty', 'writeBarCard'] },
    { id: 'stats', name: 'نتايجك', desc: 'أفضل نتيجة، أطول كومبو، وعدد الجمل اللي كتبتها.', cards: ['writeStatsCard'] },
  ],
  bank: [
    { id: 'words', name: 'الكلمات', desc: 'كل الكلمات اللي حفظتها، ومعاها معناها وحالتها في المراجعة.', cards: ['bankListCard'], kind: 'word' },
    { id: 'sentences', name: 'الجمل', desc: 'الجمل والعبارات الكاملة، بمعناها ومثالها.', cards: ['bankListCard'], kind: 'sentence' },
    { id: 'stories', name: 'القصص', desc: 'القصص القصيرة اللي اتولدت أو حفظتها.', cards: ['bankListCard'], kind: 'story' },
    { id: 'import', name: 'استيراد وتصدير', desc: 'محتوى جاهز، ملف CSV، حزم شغل، وتصدير المحصلة.', cards: ['bankFixCard', 'starterCard', 'csvCard', 'packsCard', 'exportCard', 'speechCard'] },
  ],
};

const state = () => {
  const s = store.state.settings;
  if (!s.ui || typeof s.ui !== 'object') s.ui = { groups: {}, tours: {} };
  if (!s.ui.groups) s.ui.groups = {};
  if (!s.ui.sets) s.ui.sets = {};
  if (!s.ui.tours) s.ui.tours = {};
  return s.ui;
};

const cardsOf = (view) => [...document.querySelectorAll(`#view-${view} > .card`)];

function activeGroup(view) {
  const gs = GROUPS[view];
  if (!gs || !gs.length) return null;
  const chosen = state().groups[view];
  return gs.find((g) => g.id === chosen) || gs[0];
}

/** The small set of tools inside a group, or null for «كل الأدوات». */
function activeSet(view, group) {
  if (!group || !group.sets || !group.sets.length) return null;
  const chosen = state().sets[view];
  return group.sets.find((s) => s.id === chosen) || null;
}

export function renderSubTabs(view) {
  const host = $('subTabs');
  if (!host) return;
  const gs = GROUPS[view];
  const cards = cardsOf(view);
  if (!gs || gs.length < 2 || !cards.length) { host.hidden = true; host.innerHTML = ''; return; }
  const cur = activeGroup(view);
  host.hidden = false;
  const set = activeSet(view, cur);
  host.innerHTML = `
    <div class="sub-tabs">
      ${gs.map((g) => `<button class="sub-tab ${g.id === cur.id ? 'on' : ''}" data-group="${esc(g.id)}">${esc(g.name)}</button>`).join('')}
    </div>
    ${cur.sets ? `<div class="sub-sets">
      <button class="sub-set ${set ? '' : 'on'}" data-set="all">كل الأدوات (${cur.cards.length})</button>
      ${cur.sets.map((s) => `<button class="sub-set ${set && set.id === s.id ? 'on' : ''}" data-set="${esc(s.id)}">${esc(s.name)} <b>${s.cards.length}</b></button>`).join('')}
    </div>` : ''}
    <div class="sub-desc">${esc(cur.desc)}</div>`;
  host.querySelectorAll('[data-group]').forEach((b) => {
    b.onclick = () => {
      state().groups[view] = b.dataset.group;
      // a new tab starts on its first set, so the screen is never the full shelf
      const g = (GROUPS[view] || []).find((x) => x.id === b.dataset.group);
      state().sets[view] = g && g.sets && g.sets.length ? g.sets[0].id : '';
      store.save();
      renderSubTabs(view);
    };
  });
  host.querySelectorAll('[data-set]').forEach((b) => {
    b.onclick = () => {
      state().sets[view] = b.dataset.set === 'all' ? '' : b.dataset.set;
      store.save();
      renderSubTabs(view);
    };
  });
  applyGroup(view, cur, set);
}

/** Jump to one group of a section (used by the in-card shortcuts). */
export function setGroup(view, id) {
  state().groups[view] = id;
  // a shortcut wants a specific card: show the whole tab, not one set
  state().sets[view] = '';
  store.save();
  renderSubTabs(view);
}

function applyGroup(view, group, set) {
  const listed = new Set();
  for (const g of GROUPS[view] || []) for (const c of g.cards) listed.add(c);
  const keep = new Set(set ? set.cards : (group ? group.cards : []));
  for (const card of cardsOf(view)) {
    if (!listed.has(card.id)) { card.hidden = false; continue; }
    const keepIt = keep.has(card.id);
    // the drill card shows itself only when a sentence is running, so a group
    // switch must not force it open
    if (card.id === 'drillBox' && keepIt) continue;
    card.hidden = !keepIt;
  }
  // elements outside the card grid that belong to one group only
  document.querySelectorAll(`#view-${view} [data-only]`).forEach((el) => {
    const [v, gid] = String(el.dataset.only || '').split(':');
    if (v !== view) return;
    const active = !!(group && group.id === gid);
    if (!active) { el.hidden = true; return; }
    if (gid === 'drill') {
      // inside the drill tab the hint belongs only to "nothing started yet"
      const box = $('drillBox');
      el.hidden = !!(box && !box.hidden);
      return;
    }
    el.hidden = false;
  });
  // the bulk tools belong with the list they act on: he ticks words on «الكلمات»
  // and translates them right there, and they also live with import/export
  if (view === 'bank') {
    const toolsPage = !!(group && (group.id === 'import' || group.id === 'words'));
    ['bulkCard', 'dupesCard'].forEach((id) => {
      const el = $(id);
      if (el) el.hidden = !toolsPage;
    });
  }
  // a bank page filters the list itself instead of showing a different card
  if (view === 'bank' && group && group.kind) {
    const sel = $('bankKind');
    if (sel) {
      sel.value = group.kind;
      const go = window.__renderBank;
      if (typeof go === 'function') go();
      else sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
}

/* ---------------- guided tour ---------------- */
let tour = null;

const TOUR_STEPS = {
  play: [
    { sel: '#secbar', text: 'ده عنوان القسم: من هنا ترجع للقسم اللي قبله أو تنط للرئيسية في أي وقت.' },
    { sel: '#subTabs', text: 'كل قسم متقسم تابات صغيرة، وكل تاب فيه سطر بيقول فيه إيه. دوس على أي تاب تشوف محتواه.' },
    { sel: '#planCard', text: 'خطة النهاردة: أول حاجة تبدأ بيها، وبعدها المهام.' },
  ],
  train: [
    { sel: '#subTabs', text: 'التدريب متقسم: توليد، اختبارات، مهارات، وشغلك. ابدأ من اللي محتاجه.' },
    { sel: '#gramCard', text: 'القواعد: ١٢ قاعدة بشرح مصري وتمارين، ونسبة لكل قاعدة.' },
    { sel: '#saCard', text: 'الإجابة القصيرة: بتكتب الإنجليزي بنفسك من غير اختيارات.' },
  ],
  bank: [
    { sel: '#subTabs', text: 'المحصلة متقسمة: إضافة ومحتوى، وتصدير ونطق.' },
    { sel: '#starterCard', text: 'محتوى جاهز: ٥٥٠ كلمة و٣٠ جملة بضغطة واحدة، والمكرر بيتخطى.' },
    { sel: '#bankList', text: 'كليك يمين على أي عنصر يفتح قائمة فيها: تعديل، سماع، نسخ، مراجعة، ومسح.' },
  ],
  write: [
    { sel: '#subTabs', text: 'الكتابة متقسمة تلات حاجات: اكتب كلمة بكلمة، جمل كاملة حرف بحرف، ونتايجك.' },
    { sel: '#typingCard', text: 'هنا بتكتب الإنجليزي والعربي قدامك، والتصحيح بيجي كلمة بكلمة.' },
    { sel: '#writeBarCard', text: 'من هنا تختار تبدأ من إيه: المحصلة، جملة جاهزة، الذكاء الاصطناعي، أو جملة بتاعتك.' },
  ],
  games: [
    { sel: '#subTabs', text: 'الألعاب متقسمة: سريعة، تحديات، وتمثيل.' },
    { sel: '#bestCard', text: 'أحسن نتيجة لكل لعبة محفوظة، عشان تنافس نفسك.' },
  ],
};

export function startTour(view) {
  if (GROUPS[view]) { state().sets[view] = ''; renderSubTabs(view); }
  const steps = (TOUR_STEPS[view] || []).filter((s) => document.querySelector(s.sel));
  if (!steps.length) { toast('مفيش جولة للقسم ده'); return; }
  tour = { view, i: 0, steps };
  showTourStep();
}

function showTourStep() {
  const box = $('tourBox');
  if (!tour || !box) return;
  if (tour.i >= tour.steps.length) { endTour(true); return; }
  const step = tour.steps[tour.i];
  const el = document.querySelector(step.sel);
  if (!el) { tour.i += 1; showTourStep(); return; }
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  document.querySelectorAll('.tour-target').forEach((x) => x.classList.remove('tour-target'));
  el.classList.add('tour-target');
  const r = el.getBoundingClientRect();
  box.hidden = false;
  box.innerHTML = `
    <div class="tour-step">${tour.i + 1} / ${tour.steps.length}</div>
    <p>${esc(step.text)}</p>
    <div class="row gap wrap">
      <button class="btn sm primary" id="tourNext">${tour.i + 1 === tour.steps.length ? 'خلص' : 'اللي بعده'}</button>
      <button class="btn sm" id="tourSkip">تخطي</button>
    </div>`;
  // On a phone the box is a bottom sheet: it sits above the tab bar and the target is
  // scrolled into the space above it, so the card never covers the thing it describes.
  const phone = window.matchMedia('(max-width: 520px)').matches;
  box.classList.toggle('tour-sheet', phone);
  if (phone) {
    box.style.top = '';
    window.scrollTo({ top: Math.max(0, window.scrollY + r.top - 84), behavior: 'smooth' });
  } else {
    const top = Math.min(window.innerHeight - 190, Math.max(70, r.bottom + 12));
    box.style.top = top + 'px';
  }
  $('tourNext').onclick = () => { tour.i += 1; showTourStep(); };
  $('tourSkip').onclick = () => endTour(true);
}

function endTour(mark) {
  document.querySelectorAll('.tour-target').forEach((x) => x.classList.remove('tour-target'));
  const box = $('tourBox');
  if (box) box.hidden = true;
  if (mark && tour) {
    state().tours[tour.view] = true;
    store.save();
  }
  tour = null;
}

/** First visit to a section: run the tour once, and let him replay it from the bar. */
export function maybeTour(view) {
  if (tour) endTour(false);
  const done = state().tours[view];
  if (done) return;
  if (!TOUR_STEPS[view]) return;
  setTimeout(() => { if (!tour) startTour(view); }, 700);
}

/* ---------------- context menu ---------------- */
/* the bank rows use the one menu in js/app.js (one menu for every surface),
   so there is nothing to build here any more */
export function initNav() {}
