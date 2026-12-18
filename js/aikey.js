// aikey.js — the key, in two steps, with a state he can see without guessing.
// Step 1 is the link to get a key; step 2 is paste + test. The result of every test is
// saved in settings.keyState and painted again on every visit, so the card never looks
// the same whether the key works or not.
import { store } from './core.js';

const STATE = () => (store.state.settings && store.state.settings.keyState) || null;

const fmtTime = (iso) => {
  try {
    return new Date(iso).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  } catch (e) { return ''; }
};

function stateText(st) {
  if (!st) return { cls: 'idle', text: 'لسه ما اتفحصش — الصق المفتاح واضغط «اختبر المفتاح»' };
  if (st.ok) return { cls: 'ok', text: `متصل ✓${st.model ? ' — ' + st.model : ''}${st.at ? ' · آخر فحص ' + fmtTime(st.at) : ''}` };
  if (st.kind === 'offline') return { cls: 'warn', text: 'مفيش اتصال بالنت — المفتاح متحفظ، جرّب تاني لما النت يرجع' };
  return { cls: 'bad', text: `المفتاح مش شغال${st.at ? ' · ' + fmtTime(st.at) : ''} — جرّب مفتاح تاني من نفس المزوّد` };
}

export function paintKeyState() {
  const st = STATE();
  const { cls, text } = stateText(st);
  for (const id of ['keyState', 'aiKeyState']) {
    const el = document.getElementById(id);
    if (!el) continue;
    el.className = 'key-state ' + cls;
    el.textContent = text;
  }
}

function save(ok, extra = {}) {
  store.state.settings.keyState = Object.assign({ ok, at: new Date().toISOString() }, extra);
  store.save();
  paintKeyState();
}

/* Read the outcome of the app's own test line instead of testing a second time. */
function watchTestLine() {
  const line = document.getElementById('aiTestStatus');
  if (!line || line.dataset.keyWatched) return;
  line.dataset.keyWatched = '1';
  const look = () => {
    const t = (line.textContent || '').trim();
    const cls = line.className || '';
    if (!t || /بيختبر|بجيب موديلات|بجيب/.test(t)) return;
    if (/شغال|اتحفظ|موديل شغال/.test(t) && /ok|warn/.test(cls)) {
      const m = /([a-z0-9.-]*(?:gemini|gpt|llama|mixtral|claude|qwen)[a-z0-9.\-:]*)/i.exec(t);
      save(true, { model: m ? m[1] : '', note: cls.includes('warn') ? 'warn' : '' });
      return;
    }
    if (/فشل|مش قادر|مرفوض|401|403|400|مفتاح/.test(t) && !/ok/.test(cls)) {
      save(false, { kind: /fetch|network|نت|Failed/i.test(t) ? 'offline' : 'bad' });
    }
  };
  new MutationObserver(look).observe(line, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
}

function buildSteps() {
  const key = document.getElementById('aiKey');
  if (!key) return;
  const card = key.closest('.card') || key.parentElement;
  if (!card || card.querySelector('.key-steps')) return;
  const steps = document.createElement('div');
  steps.className = 'key-steps';
  steps.innerHTML = `
    <div class="key-step"><b>١</b><span>هات مفتاح من مزوّدك — الزرار اللي تحت «هات مفتاح من هنا» بيفتحلك صفحة المفتاح على طول.</span></div>
    <div class="key-step"><b>٢</b><span>الصق المفتاح في الخانة، واضغط «اختبر المفتاح». الحالة بتتحفظ وتفضل باينة هنا.</span></div>
    <div class="key-state idle" id="keyState">لسه ما اتفحصش</div>`;
  card.insertBefore(steps, card.firstChild);

  const aiBadge = document.getElementById('aiBadge');
  if (aiBadge && !document.getElementById('aiKeyState')) {
    const chip = document.createElement('span');
    chip.id = 'aiKeyState';
    chip.className = 'key-state idle';
    chip.textContent = 'لسه ما اتفحصش';
    aiBadge.insertAdjacentElement('afterend', chip);
  }
}

export function initAiKey() {
  buildSteps();
  watchTestLine();
  paintKeyState();
  // repaint whenever a screen opens, so the state is never stale on screen
  document.addEventListener('el:view', () => setTimeout(paintKeyState, 120));
  const key = document.getElementById('aiKey');
  if (key) key.addEventListener('change', () => { setTimeout(paintKeyState, 60); });
}
