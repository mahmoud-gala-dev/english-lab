// typing.js — typing speed on the sentences he is actually learning (WPM + accuracy)
// The sentence always comes from a real one: his own bank first, the built-in library
// next. A placeholder key (original_word, translated_word…) can never reach the screen.
import { store, esc, toast, recordResult, speak } from './core.js';
import { brokenReason } from './bankfix.js';
import { isKeyLike, looksLikeSentence } from './textcheck.js';
import { guide as guideKeyboard } from './keyboard.js';
import { translateFree, wordMeaning } from './translate.js';
import { translateAI, hasKey } from './ai.js';
import { addToBank } from './core.js';
import { typingArt, setTypingMood } from './tyart.js';
import { azReady, startRecorder, assess, renderAssessment } from './azure.js';

let run = null;
let lastMsg = '';
let ticker = null;

/** Real sentences with an Arabic meaning, so the drill works on a fresh install too. */
const BUILTIN = [
  { en: 'I am picking up the next ticket today.', ar: 'هستلم التذكرة اللي بعدها النهاردة.' },
  { en: 'There are no blockers on my side.', ar: 'مفيش حاجة واقفة معايا.' },
  { en: 'I will send the report before the meeting.', ar: 'هبعت التقرير قبل الاجتماع.' },
  { en: 'Could you review my pull request please?', ar: 'تقدر تراجع الـ pull request بتاعي؟' },
  { en: 'The delivery date moved to next week.', ar: 'ميعاد التسليم اتحرك للأسبوع الجاي.' },
  { en: 'We need to test this on staging first.', ar: 'لازم نجرّبه على الستيجنغ الأول.' },
  { en: 'I finished the first part of the task.', ar: 'خلصت الجزء الأول من المهمة.' },
  { en: 'Can we move the call to three o clock?', ar: 'نقدر نأجل المكالمة للساعة تلاتة؟' },
  { en: 'The customer wants a smaller invoice.', ar: 'العميل عايز فاتورة أصغر.' },
  { en: 'I will follow up with the supplier tomorrow.', ar: 'هتابع مع المورد بكرة.' },
  { en: 'This bug happens only on the old version.', ar: 'الباج ده بيحصل في النسخة القديمة بس.' },
  { en: 'Please make sure the numbers match the sheet.', ar: 'اتأكد إن الأرقام مطابقة للشيت.' },
  { en: 'I sent the files to the whole team.', ar: 'بعتت الملفات للفريق كله.' },
  { en: 'The meeting starts at nine in the morning.', ar: 'الاجتماع بيبدأ تسعة الصبح.' },
  { en: 'We agreed on a discount of ten percent.', ar: 'اتفقنا على خصم عشرة في المية.' },
  { en: 'I am still waiting for the final price.', ar: 'لسه مستني السعر النهائي.' },
  { en: 'He asked for a copy of the contract.', ar: 'طلب نسخة من العقد.' },
  { en: 'The package arrived at the warehouse today.', ar: 'الشحنة وصلت المخزن النهاردة.' },
  { en: 'I need your feedback before Thursday.', ar: 'محتاج رأيك قبل الخميس.' },
  { en: 'Let me know if anything changes.', ar: 'قوللي لو أي حاجة اتغيرت.' },
  { en: 'The client approved the new design.', ar: 'العميل وافق على التصميم الجديد.' },
  { en: 'We should write the steps down for next time.', ar: 'الأحسن نكتب الخطوات للمرة الجاية.' },
  { en: 'I am working from home today.', ar: 'أنا شغال من البيت النهاردة.' },
  { en: 'The payment went through this morning.', ar: 'الدفع عدّى الصبح.' },
  { en: 'She handles the shipping for our orders.', ar: 'هي مسؤولة عن شحن الأوردرات.' },
  { en: 'Our team has grown by two people.', ar: 'فريقنا كبر بفردين.' },
  { en: 'I will be offline for an hour.', ar: 'هكون أوفلاين لمدة ساعة.' },
  { en: 'Do you have the latest version of the file?', ar: 'معاك آخر نسخة من الملف؟' },
  { en: 'The price includes shipping and taxes.', ar: 'السعر شامل الشحن والضرايب.' },
  { en: 'We closed the deal yesterday afternoon.', ar: 'قفلنا الاتفاق امبارح بعد الضهر.' },
  { en: 'Please confirm the quantity before we order.', ar: 'أكد الكمية قبل ما نطلب.' },
  { en: 'The server was down for ten minutes.', ar: 'السيرفر وقع عشر دقايق.' },
  { en: 'I will explain the plan in the standup.', ar: 'هشرح الخطة في الاستانداب.' },
  { en: 'Thank you for sending it so quickly.', ar: 'شكرًا إنك بعتها بسرعة كده.' },
  { en: 'The invoice number is on the top right.', ar: 'رقم الفاتورة فوق على اليمين.' },
  { en: 'He is on leave until Sunday.', ar: 'هو في أجازة لحد الأحد.' },
  { en: 'We need two more days to finish this.', ar: 'محتاجين يومين كمان نخلص ده.' },
  { en: 'I fixed the issue and pushed the change.', ar: 'صلّحت المشكلة ورفعت التعديل.' },
  { en: 'Can you share the link with me again?', ar: 'تقدر تبعتلي اللينك تاني؟' },
  { en: 'The report shows a small drop in sales.', ar: 'التقرير بيوري نزلة صغيرة في البيع.' },
];

/** Entries in his bank that are real sentences he can type. */
export function usableSentences(bank = store.state.bank || []) {
  return (bank || []).filter((e) => {
    if (brokenReason(e)) return false;
    if (isKeyLike(e.en)) return false;
    return looksLikeSentence(e.en);
  });
}

/** What the drill can draw from, and how many entries were thrown out as junk. */
export function sentenceSources() {
  const bank = store.state.bank || [];
  const usable = usableSentences(bank);
  const skipped = bank.filter((e) => !usable.includes(e)).length;
  return { usable, builtin: BUILTIN, skipped, total: bank.length };
}

const sentences = () => sentenceSources().usable;

/** Characters in the right place, divided by the longer of the two strings. */
export function accuracyOf(target, typed) {
  const t = String(target || '');
  const g = String(typed || '');
  if (!t.length) return 0;
  let ok = 0;
  const n = Math.min(t.length, g.length);
  for (let i = 0; i < n; i += 1) if (t[i] === g[i]) ok += 1;
  return Math.round((ok / Math.max(t.length, g.length)) * 100);
}

export function wpmOf(words, ms) {
  if (!ms || ms < 400) return 0;
  return Math.round((words / (ms / 60000)));
}


/* ---------------- a word's meaning, on demand ---------------- */
const normW = (w) => String(w || '').toLowerCase().replace(/[^a-z0-9' -]/g, '').trim();

/** the Arabic meaning he already has for this word, from the bank */
function knownMeaning(word) {
  const k = normW(word);
  if (!k) return '';
  const hit = (store.state.bank || []).find((e) => normW(e.en) === k && String(e.ar || '').trim());
  return hit ? String(hit.ar).trim() : '';
}

function showWordPanel(idx) {
  const panel = document.getElementById('tyWordPanel');
  const word = run && run.words ? run.words[Number(idx)] : '';
  if (!panel || !word) return;
  const known = knownMeaning(word);
  const free = known || (wordMeaning(word) || '');
  const hasAi = hasKey();
  panel.hidden = false;
  panel.innerHTML = `
    <div class="twp-head"><b dir="ltr">${esc(word)}</b>
      <button class="btn sm" id="twpClose">قفل</button>
    </div>
    <div class="twp-meaning" id="twpMeaning" dir="rtl">${free ? esc(free) : 'مفيش معنى محفوظ للكلمة دي'}</div>
    <div class="row gap wrap mt">
      <button class="btn sm primary" id="twpTranslate">${hasAi ? 'ترجمها بالذكاء الاصطناعي' : 'ترجمها مجانًا (بدون مفتاح)'}</button>
      <button class="btn sm" id="twpEdit">عدّل المعنى</button>
      <span class="muted" id="twpNote" style="font-size:.82rem"></span>
    </div>
    <div class="row gap wrap mt" id="twpEditRow" hidden>
      <input class="input grow" id="twpAr" dir="rtl" placeholder="اكتب المعنى العربي الصح">
      <button class="btn sm" id="twpSave">حفظ</button>
    </div>`;
  const note = (t, bad) => { const n = document.getElementById('twpNote'); if (n) { n.textContent = t; n.className = 'muted'; n.style.color = bad ? '#e0575b' : ''; } };
  document.getElementById('twpClose').onclick = () => { panel.hidden = true; };
  document.getElementById('twpTranslate').onclick = async (ev) => {
    const btn = ev.currentTarget;
    btn.disabled = true;
    const out = document.getElementById('twpMeaning');
    out.textContent = 'بترجم…';
    try {
      let ar = '';
      if (hasAi) {
        const r = await translateAI(word, 'en', 'ar');
        ar = String(r.text || '').trim();
        note('بالذكاء الاصطناعي — اتحفظت في المحصلة');
      } else {
        const r = await translateFree(word, 'en', 'ar');
        ar = String(r.text || '').trim();
        note('ترجمة مجانية (مفيش مفتاح) — اتحفظت في المحصلة');
      }
      if (!ar) { out.textContent = 'الترجمة رجعت فاضية — اكتب المعنى بنفسك'; note('مقدرتش أترجم', true); return; }
      out.textContent = ar;
      saveMeaning(word, ar, hasAi ? 'ai' : 'translate');
    } catch (e) {
      out.textContent = 'الترجمة فشلت — اكتب المعنى بنفسك';
      note('مش قادر أترجم دلوقتي', true);
    } finally {
      btn.disabled = false;
    }
  };
  document.getElementById('twpEdit').onclick = () => {
    const row = document.getElementById('twpEditRow');
    row.hidden = false;
    const inp = document.getElementById('twpAr');
    inp.value = (document.getElementById('twpMeaning').textContent || '').trim();
    inp.focus();
  };
  document.getElementById('twpSave').onclick = () => {
    const v = (document.getElementById('twpAr').value || '').trim();
    if (!v) { note('اكتب المعنى الأول', true); return; }
    document.getElementById('twpMeaning').textContent = v;
    saveMeaning(word, v, 'manual');
    note('اتحفظ في المحصلة');
  };
}

/** one place to write the meaning: the bank, so the word is never translated twice */
function saveMeaning(word, ar, source) {
  const k = normW(word);
  const hit = (store.state.bank || []).find((e) => normW(e.en) === k);
  if (hit) {
    hit.ar = ar;
    if (source && source !== 'manual') hit.source = source;
    store.save();
    if (window.__refreshBank) window.__refreshBank();
    return hit;
  }
  const row = addToBank({ en: word, ar, kind: 'word', category: 'من التمرين', source: source || 'manual' });
  if (window.__refreshBank) window.__refreshBank();
  return row;
}

export function renderTyping() {
  const host = document.getElementById('typingCard');
  if (!host) return;
  stopTicker();
  const src = sentenceSources();
  const fromBank = src.usable.length > 0;
  const pool = fromBank ? src.usable : src.builtin;
  const best = (store.state.results || []).filter((r) => r.type === 'typing').slice(0, 1)[0];
  const label = fromBank
    ? `${src.usable.length} جملة جاهزة في محصلتك`
    : `${src.builtin.length} جملة من المكتبة الجاهزة`;
  const note = fromBank ? '' : (src.skipped
    ? `في محصلتك ${src.skipped} عنصر مش جمل كاملة (كلمات أو مفاتيح) — التمرين بياخد من مكتبة جاهزة لحد ما تضيف جمل.`
    : 'محصلتك لسه فاضية — التمرين بياخد من مكتبة جاهزة، وأي جملة تضيفها بتدخل التمرين تلقائي.');
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">سرعة الكتابة <em>Typing speed</em></span>
      <span class="pill">${label}</span>
    </div>
    <p class="muted">اكتب الجملة اللي بتتعلمها بالظبط زي ما هي. العدّاد بيبدأ مع أول حرف، والنتيجة بتتحسب كلمة/دقيقة مع نسبة الدقة.</p>
    ${note ? `<p class="muted">${esc(note)}</p>` : ''}
    ${best ? `<div class="row gap wrap"><span class="pill ok">آخر نتيجة: ${best.wpm || 0} كلمة/دقيقة · ${best.score || 0}%</span></div>` : ''}
    ${lastMsg ? `<div class="status mt">${lastMsg}</div>` : ''}
    <div class="row gap wrap mt">
      <button class="btn primary" id="typingStart">ابدأ جملة</button>
      ${pool.length > 1 ? '<button class="btn" id="typingSkip">جملة تانية</button>' : ''}
      <button class="btn sm ${focusOn() ? 'on' : ''}" id="tyFocus" title="سيب على الشاشة الجملة والحرف اللي بعده بس">وضع التركيز</button>
    </div>
    <div id="typingArea" class="mt" hidden></div>`;
  applyFocusClass(focusOn());
  document.getElementById('typingStart').onclick = startTyping;
  const fbtn = document.getElementById('tyFocus');
  if (fbtn) fbtn.onclick = () => { setFocus(!focusOn()); fbtn.classList.toggle('on', focusOn()); };
  const skip = document.getElementById('typingSkip');
  if (skip) skip.onclick = startTyping;
}

function stopTicker() {
  if (ticker) { clearInterval(ticker); ticker = null; }
}

function startTyping() {
  const src = sentenceSources();
  const fromBank = src.usable.length > 0;
  const pool = fromBank ? src.usable : src.builtin;
  if (!pool.length) { toast('مفيش جملة جاهزة — جرّب تحدّث الصفحة', 'bad'); return; }
  const e = pool[Math.floor(Math.random() * pool.length)];
  const target = String(e.en).trim();
  if (isKeyLike(target) || !looksLikeSentence(target)) { toast('الجملة دي مش صالحة — بندوّر على غيرها', 'bad'); startTyping(); return; }
  run = { target, startedAt: Date.now(), done: false, words: target.split(/\s+/).filter(Boolean) };
  const area = document.getElementById('typingArea');
  if (!area) { renderTyping(); return; }
  applyFocusClass(focusOn());
  area.hidden = false;
  area.innerHTML = `
    <div class="row gap wrap ty-dim">
      <span class="pill">${fromBank ? 'من محصلتك' : 'من المكتبة الجاهزة'}</span>
      ${e.ar ? `<span class="pill">${esc(e.ar)}</span>` : ''}
      <button class="btn sm ${focusOn() ? 'on' : ''}" id="tyFocus2">وضع التركيز</button>
    </div>
    <div class="ty-top mt">
      <div class="ty-fig" id="tyFig">${typingArt('lean')}</div>
      <div class="ty-target" dir="ltr" id="tyChars">${target.split('').map((c, i) => `<span class="ty-ch${c === ' ' ? ' space' : ''}" data-c="${i}">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('')}</div>
    </div>
    <div class="row gap wrap mt ty-pron">
      <button class="btn sm" id="tySay" title="اسمع نطق الجملة">🔊 اسمع النطق</button>
      <button class="btn sm" id="tySayLoop" title="النطق ٣ مرات ورا بعض">🔁 كرّر النطق</button>
      <button class="btn sm" id="tyMe" title="سجّل نطقك وخد تقييم لكل كلمة">🎤 نطقي أنا</button>
      <span class="status" id="tyPronStatus"></span>
    </div>
    <div class="ty-pron-out" id="tyPronOut" hidden></div>
    <div class="ty-words mt ty-dim" id="tyWords" dir="ltr">${run.words.map((w, i) => `<button class="ty-word" data-w="${i}" title="${esc(knownMeaning(w) || 'دوس تشوف المعنى')}">${esc(w)}</button>`).join(' ')}</div>
    <div class="ty-word-panel ty-dim" id="tyWordPanel" hidden></div>
    <textarea class="input ty-input mt" id="tyInput" data-kb="on" dir="ltr" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="اكتب الجملة هنا…"></textarea>
    <div class="row gap wrap mt ty-dim">
      <span class="pill" id="tyWpm"><span dir="ltr">0</span> كلمة/دقيقة</span>
      <span class="pill" id="tyAcc"><span dir="ltr">100%</span></span>
      <span class="pill" id="tyTime"><span dir="ltr">0.0</span> ث</span>
      <span class="pill" id="tyScore"><span dir="ltr">0</span> من <span dir="ltr">${run.words.length}</span> كلمة</span>
    </div>
    <div class="row gap wrap mt ty-dim"><button class="btn sm" id="tyRestart">من الأول</button><button class="btn sm primary" id="tyFinish">خلّص</button></div>`;
  document.querySelectorAll('#tyWords [data-w]').forEach((b) => {
    b.onclick = (ev) => { ev.preventDefault(); showWordPanel(b.dataset.w); };
  });
  wirePron(target);
  const f2 = document.getElementById('tyFocus2');
  if (f2) f2.onclick = () => { setFocus(!focusOn()); f2.classList.toggle('on', focusOn()); const f1 = document.getElementById('tyFocus'); if (f1) f1.classList.toggle('on', focusOn()); };
  const input = document.getElementById('tyInput');
  const restart = document.getElementById('tyRestart');
  const finish = document.getElementById('tyFinish');
  if (restart) restart.onclick = () => { input.value = ''; startTyping(); };
  if (finish) finish.onclick = () => finishTyping(input.value);
  paintTyping();
  // the timer runs from the moment the session starts, not from the first letter
  ticker = setInterval(() => { if (run && !run.done) paintClock(); }, 200);
  input.focus();
  guideKeyboard(input, target);
  input.oninput = () => {
    if (!run || run.done) return;
    reactToTyping(input.value);
    paintTyping();
    guideKeyboard(input, run.target);
    const typed = input.value;
    if (typed.length >= run.target.length) finishTyping(typed);
  };
  input.onfocus = () => guideKeyboard(input, run ? run.target : '');
  input.onkeydown = (ev) => { if (ev.key === 'Enter') finishTyping(input.value); };
}


/* ---------- pronunciation: hear it, repeat it, or record and get scored ---------- */
let tyRec = null;
let tyLoopTimer = null;

function tyPronStatus(text, kind) {
  const el = document.getElementById('tyPronStatus');
  if (!el) return;
  el.className = 'status' + (kind ? ' ' + kind : '');
  el.textContent = text || '';
}

function wirePron(target) {
  const say = document.getElementById('tySay');
  const loop = document.getElementById('tySayLoop');
  const me = document.getElementById('tyMe');
  const out = document.getElementById('tyPronOut');
  if (tyLoopTimer) { clearInterval(tyLoopTimer); tyLoopTimer = null; }

  if (say) say.onclick = () => { tyPronStatus(''); speak(target); };

  if (loop) loop.onclick = () => {
    if (tyLoopTimer) {
      clearInterval(tyLoopTimer); tyLoopTimer = null;
      loop.classList.remove('on');
      tyPronStatus('وقفت التكرار');
      return;
    }
    let left = 3;
    loop.classList.add('on');
    tyPronStatus('بكرّر النطق ٣ مرات…');
    const once = () => {
      speak(target);
      left -= 1;
      if (left <= 0) {
        clearInterval(tyLoopTimer); tyLoopTimer = null;
        loop.classList.remove('on');
        tyPronStatus('خلص التكرار — دوس 🔊 لو عايز تسمعه تاني');
      }
    };
    once();
    tyLoopTimer = setInterval(once, 2600);
  };

  if (me) me.onclick = async () => {
    if (tyRec) {
      /* second press: stop and send what was recorded */
      const rec = tyRec;
      tyRec = null;
      me.classList.remove('on');
      me.textContent = '🎤 نطقي أنا';
      tyPronStatus('بقيّم النطق…');
      let blob;
      try { blob = rec.stop(); } catch (e) { blob = null; }
      if (!blob) { tyPronStatus('التسجيل مش ناجح — جرّب تاني', 'bad'); return; }
      if (!azReady()) {
        tyPronStatus('التقييم محتاج مفتاح TonePerfect في الإعدادات', 'bad');
        return;
      }
      const r = await assess(blob, target);
      if (out) out.hidden = false;
      if (r.ok) {
        tyPronStatus(`درجة النطق ${r.score}${r.credits != null ? ` · باقي ${r.credits} كريدت` : ''}`, 'ok');
        if (out) renderAssessment(r, out);
      } else {
        const why = r.reason === 'bad-key' ? 'المفتاح مرفوض — راجعه في الإعدادات'
          : r.reason === 'no-speech' || r.reason === 'initialsilence' ? 'مسمعتش كلام واضح — قرّب من الميكروفون'
          : r.reason === 'no-key' ? 'مفيش مفتاح TonePerfect في الإعدادات'
          : 'التقييم مش متاح دلوقتي (' + r.reason + ')';
        tyPronStatus(why, 'bad');
        if (out) out.innerHTML = '';
      }
      return;
    }
    try {
      tyRec = await startRecorder();
      me.classList.add('on');
      me.textContent = '⏹ وقّف وسجّل التقييم';
      tyPronStatus('بسجّل… اتكلم وانت بتبص على الجملة، وبعدين دوس الزرار تاني');
      if (out) { out.hidden = true; out.innerHTML = ''; }
    } catch (e) {
      tyRec = null;
      tyPronStatus('المتصفح مش مسموح له بالميكروفون — اسمح له من إعدادات الموقع', 'bad');
    }
  };
}

/** Focus mode: one thing on screen. Remembered in settings, so it survives a reload. */
function focusOn() {
  return !!(store.state.settings && store.state.settings.tyFocus);
}
function applyFocusClass(on) {
  const view = document.getElementById('view-write');
  if (view) view.classList.toggle('focus-on', !!on);
}
function setFocus(on) {
  if (!store.state.settings) store.state.settings = {};
  store.state.settings.tyFocus = !!on;
  store.save();
  applyFocusClass(on);
}

let moodTimer = null;
/** The drawing answers each keystroke: a clean word, a miss, or leaning in for the next letter. */
function reactToTyping(typed) {
  if (!run) return;
  const prev = run.prevTyped || '';
  run.prevTyped = typed;
  let mood = 'lean';
  if (typed.length > prev.length) {
    const i = typed.length - 1;
    const ch = typed[i];
    if (ch === ' ') {
      const words = typed.slice(0, i).trim().split(/\s+/).filter(Boolean);
      const idx = words.length - 1;
      const got = (words[idx] || '').toLowerCase();
      const want = (run.words[idx] || '').toLowerCase();
      mood = got && got === want ? 'clean' : 'miss';
    } else if (ch !== run.target[i]) {
      mood = 'miss';
    }
  }
  const fig = document.getElementById('tyFig');
  setTypingMood(fig, mood);
  if (moodTimer) clearTimeout(moodTimer);
  if (mood !== 'lean') {
    moodTimer = setTimeout(() => {
      const f = document.getElementById('tyFig');
      if (f) setTypingMood(f, 'lean');
    }, 900);
  }
}

/** Words already typed: green when the word matches, red when it does not. */
function paintTyping() {
  const input = document.getElementById('tyInput');
  const host = document.getElementById('tyWords');
  if (!run || !input || !host) return;
  const typed = String(input.value || '');
  const typedWords = typed.split(/\s+/);
  const doneCount = typed.endsWith(' ') ? typedWords.length - 1 : Math.max(0, typedWords.length - 1);
  let right = 0;
  run.words.forEach((w, i) => {
    const el = host.querySelector(`[data-w="${i}"]`);
    if (!el) return;
    el.className = 'ty-word';
    if (i < doneCount) {
      const got = (typedWords[i] || '').replace(/[^A-Za-z']/g, '');
      const want = w.replace(/[^A-Za-z']/g, '');
      const ok = got.toLowerCase() === want.toLowerCase();
      el.classList.add(ok ? 'ok' : 'bad');
      if (ok) right += 1;
    } else if (i === doneCount) {
      el.classList.add('cur');
    }
  });
  paintChars(typed);
  const score = document.getElementById('tyScore');
  // «2 من 5 كلمة», with the digits isolated so bidi cannot flip the order
  if (score) score.innerHTML = `<span dir="ltr">${right}</span> من <span dir="ltr">${run.words.length}</span> كلمة`;
  const acc = document.getElementById('tyAcc');
  // accuracy of what he has typed so far, not of the whole sentence he has not reached yet
  if (acc) acc.innerHTML = `<span dir="ltr">${accuracyOf(run.target.slice(0, typed.length), typed)}%</span>`;
  paintClock();
}

/** The letter he has to type next, lit up inside the sentence itself. */
function paintChars(typed) {
  const host = document.getElementById('tyChars');
  if (!host || !run) return;
  const t = run.target;
  const n = Math.min(typed.length, t.length);
  host.querySelectorAll('.ty-ch').forEach((el, i) => {
    const done = i < n;
    el.classList.toggle('ok', done && typed[i] === t[i]);
    el.classList.toggle('bad', done && typed[i] !== t[i]);
    el.classList.toggle('next', i === typed.length && typed.length < t.length);
  });
}

function paintClock() {
  if (!run) return;
  const ms = Math.max(1, Date.now() - run.startedAt);
  const input = document.getElementById('tyInput');
  // speed counts the words he actually typed, so an idle timer reads 0, not the sentence length
  const typedWords = input ? String(input.value || '').split(/\s+/).filter(Boolean).length : 0;
  const wpm = document.getElementById('tyWpm');
  const time = document.getElementById('tyTime');
  if (wpm) wpm.innerHTML = `<span dir="ltr">${wpmOf(typedWords, ms)}</span> كلمة/دقيقة`;
  if (time) time.innerHTML = `<span dir="ltr">${(ms / 1000).toFixed(1)}</span> ث`;
}

function finishTyping(typed) {
  if (!run || run.done) return;
  run.done = true;
  stopTicker();
  const ms = Math.max(1, Date.now() - run.startedAt);
  const words = run.words.length;
  const wpm = wpmOf(words, ms);
  const acc = accuracyOf(run.target, typed);
  recordResult({ type: 'typing', score: acc, total: words, correct: Math.round((acc / 100) * words), weak: [], wpm, ms, label: 'سرعة الكتابة' });
  lastMsg = `خلصت في ${(ms / 1000).toFixed(1)} ثانية — <b>${wpm}</b> كلمة/دقيقة بدقة <b>${acc}%</b>. `
    + (acc < 95 ? 'راجع الحروف اللي اختلفت وجربها تاني.' : 'سرعة ودقة حلوين 👌');
  // the sentence stays on screen with its result, so he can see what he typed
  const area = document.getElementById('typingArea');
  const input = document.getElementById('tyInput');
  if (input) { input.readOnly = true; input.blur(); }
  guideKeyboard(null);
  paintClock();
  if (area) {
    const old = document.getElementById('tyResult');
    if (old) old.remove();
    const box = document.createElement('div');
    box.className = 'status mt';
    box.id = 'tyResult';
    box.innerHTML = lastMsg;
    area.appendChild(box);
  }
  const top = document.querySelector('#typingCard .pill.ok');
  if (top) top.textContent = `آخر نتيجة: ${wpm} كلمة/دقيقة · ${acc}%`;
}
