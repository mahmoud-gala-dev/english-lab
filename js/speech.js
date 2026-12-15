// speech.js — listening and pronunciation: hear an entry, say it back, see which words were off
import { store, esc, speak, tokenize, compareWords } from './core.js';

const Recognition = typeof window !== 'undefined'
  ? (window.SpeechRecognition || window.webkitSpeechRecognition)
  : null;

export const recognitionAvailable = () => !!Recognition;

/** Five entries to practise, drawn from the bank (stable per render). */
export function practiseSet(n = 5) {
  const bank = (store.state.bank || []).filter((e) => String(e.en || '').trim());
  const out = [];
  const pool = bank.slice();
  while (out.length < n && pool.length) {
    const i = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

/** Score a heard transcript against the target English, word by word. */
export function scoreSpeech(target, heard) {
  const exp = tokenize(String(target || ''));
  const got = tokenize(String(heard || ''));
  if (!exp.length) return { score: 0, off: [], heard: got };
  const ops = compareWords(exp, got);
  const ok = ops.filter((o) => o.type === 'ok').length;
  const off = ops.filter((o) => o.type !== 'ok').map((o) => ({ exp: o.exp || '', got: o.got || '', type: o.type }));
  return { score: Math.round((ok / exp.length) * 100), off, heard: got };
}

/** Listen once and call back with the transcript (or an error message). */
export function listenOnce(onResult, lang = 'en-US') {
  if (!Recognition) { onResult({ error: 'المتصفح ده مابيدعمش التعرف على الكلام — جرّب Chrome على الكمبيوتر أو الموبايل.' }); return null; }
  let rec;
  try {
    rec = new Recognition();
  } catch (e) {
    onResult({ error: 'مش عارف أشغّل المايك هنا.' });
    return null;
  }
  rec.lang = lang;
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  let done = false;
  const finish = (payload) => { if (!done) { done = true; onResult(payload); } };
  rec.onresult = (ev) => {
    const text = ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : '';
    finish({ text: String(text || '').trim() });
  };
  rec.onerror = (ev) => {
    const code = ev && ev.error;
    const msg = code === 'not-allowed' || code === 'service-not-allowed'
      ? 'المايك مقفول — افتح إذن المايك للموقع من إعدادات المتصفح.'
      : code === 'no-speech' ? 'ما سمعتش حاجة — قرّب من المايك وجرّب تاني.'
        : 'التعرف على الكلام وقف (' + (code || 'خطأ') + ').';
    finish({ error: msg });
  };
  rec.onend = () => finish({ text: '' });
  try { rec.start(); } catch (e) { finish({ error: 'مش عارف أبدأ التسجيل.' }); }
  return rec;
}

function rowHtml(e) {
  return `<div class="sp-row" data-entry="${esc(e.id)}">
    <div class="sp-head">
      <span class="sp-en" dir="ltr">${esc(e.en)}</span>
      <span class="sp-actions">
        <button class="btn sm" data-sp-hear="${esc(e.id)}">🔊 اسمع</button>
        <button class="btn sm primary" data-sp-say="${esc(e.id)}" ${Recognition ? '' : 'disabled'}>🎤 اتكلم</button>
      </span>
    </div>
    <div class="sp-ar" dir="rtl">${esc(e.ar || '')}</div>
    <div class="sp-out" id="spOut-${esc(e.id)}"></div>
  </div>`;
}

export function renderSpeech() {
  const host = document.getElementById('spOutList');
  if (!host) return;
  const items = practiseSet(5);
  if (!items.length) {
    host.innerHTML = '<div class="status">محتاج عناصر إنجليزي في المحصلة الأول.</div>';
    return;
  }
  host.innerHTML = items.map(rowHtml).join('');
  if (!Recognition) {
    host.insertAdjacentHTML('beforeend', '<div class="status">التعرف على الكلام مش متاح في المتصفح ده — الاستماع شغال عادي، والتقييم بيشتغل على Chrome وEdge وSafari الجداد.</div>');
  }
  host.querySelectorAll('[data-sp-hear]').forEach((b) => {
    b.onclick = () => {
      const e = items.find((x) => x.id === b.dataset.spHear);
      if (e) speak(String(e.en));
    };
  });
  host.querySelectorAll('[data-sp-say]').forEach((b) => {
    b.onclick = () => {
      const e = items.find((x) => x.id === b.dataset.spSay);
      if (!e) return;
      const out = document.getElementById('spOut-' + e.id);
      if (out) out.innerHTML = '<span class="muted">بسمعك… اتكلم دلوقتي</span>';
      b.disabled = true;
      listenOnce((res) => {
        b.disabled = false;
        if (res.error) { if (out) out.innerHTML = `<div class="status bad">${esc(res.error)}</div>`; return; }
        if (!res.text) { if (out) out.innerHTML = '<div class="status">ما سمعتش حاجة — جرّب تاني.</div>'; return; }
        const r = scoreSpeech(e.en, res.text);
        const verdict = r.score === 100 ? 'المتصفح سمعها كلها 👏' : r.score >= 80 ? 'سمع معظمها' : r.score >= 50 ? 'سمع نصها' : 'سمع أقل من نصها';
        const off = r.off.length
          ? `<div class="sp-off">اللي اتقال غلط: ${r.off.map((o) => `<span class="chip bad-chip">${esc(o.exp || '?')}${o.got ? ' ← ' + esc(o.got) : ''}</span>`).join(' ')}</div>`
          : '';
        if (out) {
          out.innerHTML = `<div class="sp-score"><b>${r.score}%</b> ${verdict}
            <span class="muted">— سمعت: ${esc(res.text)}</span></div>${off}`;
        }
      });
    };
  });
}

export function initSpeech() {
  renderSpeech();
}
