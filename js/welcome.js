// welcome.js — the first run, once: pick a starting path and go.
// Shown one time, skippable, remembered in settings.welcomeSeen, and reachable again
// from «شرح» so he can change the path later.
import { store, esc } from './core.js';

const CHOICES = [
  {
    id: 'write',
    view: 'write',
    label: 'ابدأ بـ«اكتب»',
    desc: 'جملة واحدة كل مرة: العربي قدامك، والحرف اللي عليه الدور بيضيء.',
  },
  {
    id: 'translate',
    view: 'translate',
    label: 'ابدأ بـ«ترجمة»',
    desc: 'اكتب جملة وشوف معناها، وكل كلمة تدوس عليها تتحفظ لوحدها في المحصلة.',
  },
  {
    id: 'review',
    view: 'review',
    label: '«مراجعة» ١٠ دقايق',
    desc: 'لو عندك كلمات محفوظة: جلسة قصيرة على اللي مستحق، وبعدها بيرجع بعد فترة.',
  },
];

const seen = () => !!(store.state.settings && store.state.settings.welcomeSeen);

function mark(choice) {
  store.state.settings.welcomeSeen = { at: new Date().toISOString(), choice: String(choice || 'skip') };
  store.save();
}

function go(view) {
  const dock = document.querySelector(`[data-dock="${view}"]`);
  if (dock) { dock.click(); return; }
  const tile = document.querySelector(`[data-tile="${view}"], [data-go="${view}"]`);
  if (tile) tile.click();
}

function close() {
  const el = document.getElementById('welcome');
  if (el) el.remove();
  document.body.classList.remove('welcome-open');
}

export function openWelcome() {
  if (document.getElementById('welcome')) return;
  const el = document.createElement('div');
  el.className = 'welcome';
  el.id = 'welcome';
  el.innerHTML = `
    <div class="welcome-card" role="dialog" aria-modal="true" aria-labelledby="welcomeTitle">
      <div class="welcome-head">
        <span class="pill">English Lab</span>
        <button class="btn sm" id="welcomeSkip" aria-label="تخطي">تخطي</button>
      </div>
      <h2 id="welcomeTitle">أهلاً يا محمود — اختار تبدأ منين</h2>
      <p class="muted">مش محتاج تفتح كل حاجة. اختار طريق واحد، وكل يوم ١٠ دقايق تكفي. وتقدر تغيّره في أي وقت من «شرح».</p>
      <div class="welcome-choices">
        ${CHOICES.map((c) => `
          <button class="welcome-choice" data-welcome="${esc(c.id)}">
            <b>${esc(c.label)}</b>
            <span>${esc(c.desc)}</span>
          </button>`).join('')}
      </div>
      <div class="welcome-foot muted">الشاشة دي بتظهر مرة واحدة بس.</div>
    </div>`;
  document.body.appendChild(el);
  document.body.classList.add('welcome-open');
  el.querySelector('#welcomeSkip').onclick = () => { mark('skip'); close(); };
  el.querySelectorAll('[data-welcome]').forEach((b) => {
    b.onclick = () => {
      const c = CHOICES.find((x) => x.id === b.dataset.welcome);
      mark(b.dataset.welcome);
      close();
      if (c) go(c.view);
    };
  });
  const first = el.querySelector('[data-welcome]');
  if (first) first.focus();
}

export function maybeWelcome() {
  if (seen()) return;
  /* a deep link is a request for one page: #settings must land on Settings, not behind
     a dialog. It is not marked as seen, so a plain open still shows it once. */
  const deep = String(location.hash || '').replace(/^#/, '').split(/[?&]/)[0];
  if (deep && deep !== 'launcher') return;
  setTimeout(() => { if (!seen()) openWelcome(); }, 1200);
}

/** The «شرح» screen carries a button to see this again. */
export function wireWelcomeButton() {
  const b = document.getElementById('welcomeAgain');
  if (b && !b.dataset.wired) {
    b.dataset.wired = '1';
    b.onclick = () => openWelcome();
  }
}
