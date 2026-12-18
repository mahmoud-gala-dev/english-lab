// ghkey.js — the GitHub token, in settings, with a check that proves the limit rose.
// The token is never written back into a field or a log: the input is always empty, and
// the state line only ever shows a masked tail.
import { store, toast } from './core.js';

const settings = () => store.state.settings;
const saved = () => String(settings().ghTok || '').trim();

export function ghTok() { return saved(); }

const mask = (t) => (t ? '••••••••' + String(t).slice(-4) : '');

function chip(state) {
  if (!state) {
    return saved()
      ? { cls: 'idle', text: 'توكن محفوظ ' + mask(saved()) + ' — اضغط «اختبر التوكن» يتأكد' }
      : { cls: 'idle', text: 'مفيش توكن — الحد ٦٠ طلب في الساعة (بيخلص بسرعة)' };
  }
  if (state.ok) return { cls: 'ok', text: `متصل ✓ — الحد ${state.limit} طلب/ساعة · ${state.masked}` };
  if (state.kind === 'offline') return { cls: 'warn', text: 'مفيش اتصال بالنت — جرّب تاني' };
  return { cls: 'bad', text: `التوكن مش مقبول${state.limit ? ' — الحد لسه ' + state.limit : ''}` };
}

export function paintGh() {
  const el = document.getElementById('ghTokState');
  if (!el) return;
  const { cls, text } = chip(settings().ghTokState || null);
  el.className = 'key-state ' + cls;
  el.textContent = text;
  const clear = document.getElementById('ghTokClear');
  if (clear) clear.hidden = !saved();
}

function saveState(ok, extra = {}) {
  settings().ghTokState = Object.assign({ ok, at: new Date().toISOString() }, extra);
  store.save();
  paintGh();
}

async function check() {
  const input = document.getElementById('ghTok');
  const typed = (input && input.value ? input.value : '').trim();
  const tok = typed || saved();
  const line = document.getElementById('ghTokState');
  if (line) { line.className = 'key-state idle'; line.textContent = 'بيفحص…'; }
  if (!tok) { saveState(false, { kind: 'none' }); return; }
  try {
    const r = await fetch('https://api.github.com/rate_limit', {
      headers: tok ? { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' } : { Accept: 'application/vnd.github+json' },
    });
    let limit = 0;
    try { const j = await r.json(); limit = (j && j.resources && j.resources.core && j.resources.core.limit) || (j && j.rate && j.rate.limit) || 0; } catch (e) {}
    if (!r.ok) { saveState(false, { limit, masked: mask(tok) }); return; }
    if (typed) { settings().ghTok = typed; if (input) input.value = ''; }
    saveState(true, { limit, masked: mask(tok) });
    toast(limit >= 5000 ? 'التوكن شغال — الحد بقى ' + limit + ' في الساعة' : 'التوكن اتقبل، بس الحد لسه ' + (limit || '؟'), 'ok');
  } catch (e) {
    saveState(false, { kind: 'offline', masked: mask(tok) });
  }
}

function buildCard() {
  const key = document.getElementById('aiKey');
  if (!key) return;
  const keyCard = key.closest('.card');
  if (!keyCard || document.getElementById('ghKeyCard')) return;
  const card = document.createElement('div');
  card.className = 'card';
  card.id = 'ghKeyCard';
  card.innerHTML = `
    <div class="row between wrap">
      <div>
        <b>GitHub — كلمات من شغلك</b>
        <div class="muted" style="font-size:.9rem">من غير توكن GitHub بيسمح بـ٦٠ طلب في الساعة، وبعدها بيرفض. التوكن بيرفع الحد لـ٥٠٠٠.</div>
      </div>
      <span class="key-badge" id="ghTokBadge">توكن GitHub</span>
    </div>
    <div class="row gap wrap mt">
      <input class="input grow" id="ghTok" type="password" dir="ltr" placeholder="الصق توكن GitHub هنا" autocomplete="off" spellcheck="false">
      <button class="btn primary" id="ghTokSave">حفظ</button>
      <button class="btn" id="ghTokTest">اختبر التوكن</button>
      <button class="btn" id="ghTokClear" hidden>مسح التوكن</button>
    </div>
    <div class="row gap wrap mt"><span class="key-state idle" id="ghTokState">مفيش توكن</span></div>
    <p class="muted" style="font-size:.86rem; margin-top:8px">
      اعمل توكن من <a href="https://github.com/settings/tokens" target="_blank" rel="noopener">github.com/settings/tokens ↗</a> —
      كفاية صلاحية <span dir="ltr">public_repo</span> (أو <span dir="ltr">repo</span> لو مستودعاتك خاصة).
      التوكن بيتحفظ على جهازك بس، ومش بيظهر تاني بعد الحفظ.
    </p>`;
  keyCard.insertAdjacentElement('afterend', card);

  card.querySelector('#ghTokSave').onclick = () => {
    const input = card.querySelector('#ghTok');
    const v = (input.value || '').trim();
    if (!v) { toast('الصق التوكن الأول'); return; }
    settings().ghTok = v;
    settings().ghTokState = null;
    store.save();
    input.value = '';
    toast('اتحفظ — اختبره يتأكد', 'ok');
    paintGh();
  };
  card.querySelector('#ghTokTest').onclick = () => check();
  card.querySelector('#ghTokClear').onclick = () => {
    settings().ghTok = '';
    settings().ghTokState = null;
    store.save();
    paintGh();
    toast('اتمسح');
  };
}

export function initGhKey() {
  buildCard();
  paintGh();
  document.addEventListener('el:view', () => setTimeout(paintGh, 120));
}

/** The card on «شغلك» sends him here when GitHub's limit runs out. */
export function openGhToken() {
  location.hash = 'settings';
  setTimeout(() => {
    const el = document.getElementById('ghTok');
    const card = document.getElementById('ghKeyCard');
    if (card) { card.classList.add('us-flash'); setTimeout(() => card.classList.remove('us-flash'), 1600); }
    if (el) { try { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }
  }, 450);
}
