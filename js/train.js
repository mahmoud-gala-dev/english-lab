// train.js — three drills that reuse what the app already knows:
//  1) a quiz built only from his logged mistakes, repeating each one until it is answered right
//  2) «كلمات من شغلك»: paste code or an email, the AI pulls the terms he does not have yet
//  3) a sentence builder: scrambled words that have to be put back in order
import {
  store, esc, toast, addToBank, normEn, normAr, recordResult, recordMistake, speak, tokenize,
} from './core.js';
import { award } from './game.js';
import { wordMeaning } from './translate.js';
import { chat, chatText, hasKey } from './ai.js';

const $ = (id) => document.getElementById(id);

/* ==================== 1) mistakes quiz ==================== */
let mq = null;

export function renderMistakeQuiz() {
  const host = $('mqCard');
  if (!host) return;
  const list = (store.state.mistakes || []).slice();
  const seen = new Map();
  for (const m of list) {
    const k = normEn(m.correct) || normAr(m.correct);
    if (!k) continue;
    seen.set(k, (seen.get(k) || 0) + 1);
  }
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">اختبار غلطاتي <em>Mistake quiz</em></span>
      <span class="pill">${seen.size} كلمة بتتكرر</span>
    </div>
    <p class="muted">الأسئلة بتتبني من غلطاتك المسجلة بس. اللي تغلط فيه بيرجع تاني في نفس الجلسة لحد ما تجاوبه صح.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="mqStart" ${seen.size ? '' : 'disabled'}>${seen.size ? 'ابدأ اختبار الغلطات' : 'مفيش غلطات مسجلة لسه'}</button>
    </div>
    <div id="mqArea" class="mt" hidden></div>`;
  const b = $('mqStart');
  if (b) b.onclick = startMistakeQuiz;
}

function mistakeQueue() {
  const byKey = new Map();
  for (const m of store.state.mistakes || []) {
    const k = normEn(m.correct) || normAr(m.correct);
    if (!k) continue;
    if (!byKey.has(k)) byKey.set(k, m);
  }
  return [...byKey.values()];
}

export function startMistakeQuiz() {
  const items = mistakeQueue();
  if (!items.length) { toast('مفيش غلطات مسجلة', 'bad'); return; }
  mq = { queue: items.slice(), total: items.length, right: 0, tries: 0, xp: 0, current: null };
  nextMistake();
}

function nextMistake() {
  if (!mq.queue.length) return finishMistakeQuiz();
  mq.current = mq.queue.shift();
  const m = mq.current;
  // the question is whatever he saw last time; the answer is what it should have been
  const p = String(m.prompt || '').trim();
  const question = p && normEn(p) !== normEn(m.correct) ? p : m.correct;
  const area = $('mqArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="row gap wrap">
      <span class="pill">فاضل ${mq.queue.length + 1}</span>
      <span class="pill ok">صح ${mq.right}</span>
    </div>
    <div class="srs-front" dir="auto">${esc(question)}</div>
    <div class="row gap wrap">
      <input class="input grow" id="mqInput" dir="auto" autocomplete="off" placeholder="اكتب الإجابة الصح…">
      <button class="btn primary" id="mqOk">تحقق</button>
    </div>
    <div id="mqFb" class="mt"></div>`;
  const inp = $('mqInput');
  inp.focus();
  inp.onkeydown = (e) => { if (e.key === 'Enter') checkMistake(); };
  $('mqOk').onclick = checkMistake;
}

function checkMistake() {
  if (!mq || !mq.current) return;
  const given = $('mqInput').value.trim();
  if (!given) { toast('اكتب إجابة الأول', 'bad'); return; }
  const m = mq.current;
  mq.tries += 1;
  const ok = normEn(given) === normEn(m.correct) || normAr(given) === normAr(m.correct);
  const fb = $('mqFb');
  if (ok) {
    mq.right += 1;
    mq.xp += 4;
    fb.innerHTML = '<div class="status ok">صح ✅</div>';
    setTimeout(nextMistake, 500);
  } else {
    fb.innerHTML = `<div class="status bad">مش هي — الصح: <b dir="auto">${esc(m.correct)}</b></div>`;
    mq.queue.push(m); // it comes back until it is answered right
    setTimeout(nextMistake, 900);
  }
}

function finishMistakeQuiz() {
  const acc = mq.tries ? Math.round((mq.total / mq.tries) * 100) : 0;
  award(mq.xp, 'mistakequiz');
  recordResult({ type: 'mistakes', score: acc, total: mq.total, correct: mq.total, weak: [], label: 'اختبار الغلطات' });
  const area = $('mqArea');
  area.innerHTML = `
    <div class="status ok">خلصت ${mq.total} كلمة من غلطاتك — ${mq.tries} محاولة إجمالًا، +${mq.xp} نقطة.</div>
    <div class="row gap wrap mt"><button class="btn sm primary" id="mqAgain">اختبار تاني</button></div>`;
  const again = $('mqAgain');
  if (again) again.onclick = startMistakeQuiz;
  renderMistakeQuiz();
}

/* ==================== 2) words from his work ==================== */
let ww = null;

export function renderWorkWords() {
  const host = $('wwCard');
  if (!host) return;
  host.classList.add('wfp-card');
  host.innerHTML = `
    <div class="wfp">
      <header class="wfp-head">
        <div>
          <h2 class="wfp-title">كلمات من شغلك <em>From your work</em></h2>
          <p class="wfp-sub">الصق كود أو إيميل أو رسالة، وهطلع منها الكلمات والعبارات الإنجليزية اللي مش عندك في المحصلة.</p>
        </div>
        <span class="wfp-status ${hasKey() ? 'ok' : 'off'}" id="wwBadge">
          <i class="wfp-dot" aria-hidden="true"></i>${hasKey() ? 'الذكاء الاصطناعي جاهز' : 'من غير مفتاح — من قاموس البرنامج'}
        </span>
      </header>

      <div class="wfp-field" id="wwField">
        <textarea id="wwText" dir="ltr" rows="8" spellcheck="false"
          placeholder="Paste code, an email or a message…"></textarea>
        <footer class="wfp-foot">
          <span class="wfp-count" id="wwCount">0 كلمة · 0 حرف</span>
          <span class="wfp-new" id="wwNew">لسه مفيش نص</span>
          <button class="btn sm" id="wwSample" type="button">حط مثال</button>
        </footer>
      </div>

      <div class="wfp-out" id="wwPreview">
        <div class="wfp-out-head"><b>هيطلع إيه</b><span class="wfp-out-counts" id="wwOutCounts">—</span></div>
        <p class="wfp-out-body" id="wwOutBody">كلمات وعبارات شغل إنجليزي، مع معناها بالمصري، واللي عندك في المحصلة بيتخطى.</p>
      </div>

      <div class="wfp-actions">
        <button class="btn primary" id="wwGo" type="button" disabled>استخرج الكلمات</button>
        <span class="wfp-note" id="wwStatus" role="status"></span>
      </div>

      <div id="wwOut"></div>
    </div>`;
  const go = $('wwGo');
  if (go) go.onclick = extractWorkWords;
  const area = $('wwText');
  if (area) {
    const upd = () => {
      const t = area.value.trim();
      const words = t ? t.split(/\s+/).filter(Boolean).length : 0;
      const known = new Set((store.state.bank || []).map((e) => String(e.en || '').toLowerCase()));
      const found = t.toLowerCase().match(/[a-z][a-z'-]{3,}/g) || [];
      const fresh = [...new Set(found)].filter((w) => !known.has(w));
      const phrases = [...new Set(t.toLowerCase().match(/[a-z][a-z'-]+(?:\s+[a-z][a-z'-]+){1,3}/g) || [])].filter((ph) => !known.has(ph)).length;
      const c = $('wwCount');
      if (c) c.textContent = words + ' كلمة · ' + t.length + ' حرف';
      const n = $('wwNew');
      if (n) n.textContent = t ? fresh.length + ' كلمة جديدة' : 'لسه مفيش نص';
      const counts = $('wwOutCounts');
      if (counts) counts.textContent = t ? `${fresh.length} كلمة · ${phrases} عبارة` : '—';
      const field = $('wwField');
      if (field) field.classList.toggle('has-text', !!t);
      const btn = $('wwGo');
      if (btn) btn.disabled = !t;
    };
    area.addEventListener('input', upd);
    area.addEventListener('focus', () => $('wwField')?.classList.add('focus'));
    area.addEventListener('blur', () => $('wwField')?.classList.remove('focus'));
    const sample = $('wwSample');
    if (sample) sample.onclick = () => {
      area.value = 'Thanks for the quick turnaround on the migration. I pushed a hotfix to the release branch and rolled the deploy back, so the error rate is back to normal. Could you review the pull request before the standup tomorrow?';
      upd();
      area.focus();
    };
    upd();
  }
}

export async function extractWorkWords() {
  const text = ($('wwText')?.value || '').trim();
  const status = $('wwStatus');
  const btn = $('wwGo');
  const panel = document.querySelector('#wwCard .wfp');
  if (text.length < 20) { toast('الصق نص أطول شوية', 'bad'); return; }
  const setState = (state, msg) => {
    if (panel) { panel.dataset.state = state; }
    if (status) status.textContent = msg || '';
    if (btn) { btn.disabled = state === 'working'; btn.textContent = state === 'working' ? 'بستخرج…' : 'استخرج الكلمات'; }
  };

  /* without a key the words still come out: the text's own vocabulary, minus what
     he already has, with the dictionary's meaning where it knows one */
  if (!hasKey()) {
    setState('working', 'بقرأ النص من قاموس البرنامج…');
    const known = new Set((store.state.bank || []).map((e) => String(e.en || '').toLowerCase()));
    const freq = new Map();
    for (const w of (text.toLowerCase().match(/[a-z][a-z'-]{3,}/g) || [])) {
      if (known.has(w)) continue;
      freq.set(w, (freq.get(w) || 0) + 1);
    }
    const picks = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([en]) => en);
    const items = [];
    for (const en of picks) {
      let ar = '';
      try { ar = (await wordMeaning(en)).ar || ''; } catch (e) {}
      items.push({ en, ar });
    }
    ww = items;
    setState(items.length ? 'result' : 'error', items.length ? `${items.length} كلمة من غير مفتاح` : 'مفيش كلمات جديدة في النص');
    paintWorkWords();
    return;
  }

  setState('working', 'بقرأ النص…');
  const known = (store.state.bank || []).map((e) => e.en).filter(Boolean).slice(0, 300).join(', ');
  try {
    const raw = await chatText(
      'من النص ده، استخرج الكلمات والعبارات الإنجليزية المفيدة لشخص بيتعلم إنجليزي الشغل (مصطلحات تقنية أو مكتبية). '
      + 'استبعد أي حاجة موجودة في القائمة دي: ' + known + '. '
      + 'رد بـ JSON فقط بالشكل: [{"en":"...","ar":"الترجمة بالمصري"}]. من ٥ لـ ١٢ عنصر.\n\nالنص:\n' + text.slice(0, 6000),
      { maxOutputTokens: 900 },
    );
    const jsonText = String(raw || '').replace(/```json/gi, '').replace(/```/g, '');
    const start = jsonText.indexOf('[');
    const end = jsonText.lastIndexOf(']');
    const items = JSON.parse(jsonText.slice(start, end + 1)).filter((x) => x && x.en);
    ww = items;
    setState('result', items.length ? `${items.length} عنصر جاهز` : '');
    paintWorkWords();
  } catch (e) {
    setState('error', 'مقدرتش أقرا النص');
    const out = $('wwOut');
    if (out) {
      out.innerHTML = `<div class="status bad">الاستخراج فشل: ${esc(String(e.message || e))}</div>
        <div class="row gap wrap mt"><button class="btn sm primary" id="wwRetry">جرّب تاني</button></div>`;
      const r = $('wwRetry');
      if (r) r.onclick = () => extractWorkWords();
    }
  }
}

function paintWorkWords() {
  const out = $('wwOut');
  if (!out) return;
  const fresh = (ww || []).filter((x) => !(store.state.bank || []).some((b) => normEn(b.en) === normEn(x.en)));
  if (!fresh.length) { out.innerHTML = '<div class="status">مفيش كلمات جديدة في النص — كلها عندك.</div>'; return; }
  out.innerHTML = `
    <div class="muted">${fresh.length} كلمة جديدة — شيل اللي مش عايزه:</div>
    ${fresh.map((x, i) => `<label class="dupe-row"><input type="checkbox" data-ww="${i}" checked>
      <span class="dupe-fields"><span class="dupe-en" dir="ltr">${esc(x.en)}</span><span class="dupe-ar">${esc(x.ar || '')}</span></span></label>`).join('')}
    <div class="row gap wrap mt"><button class="btn primary" id="wwAdd">أضف المحدد للمحصلة</button></div>`;
  $('wwAdd').onclick = () => {
    let added = 0;
    out.querySelectorAll('[data-ww]').forEach((cb) => {
      if (!cb.checked) return;
      const x = fresh[Number(cb.dataset.ww)];
      const before = store.state.bank.length;
      addToBank({ kind: 'phrase', en: x.en, ar: x.ar, category: 'من شغلك', source: 'work' });
      if (store.state.bank.length > before) added += 1;
    });
    store.save();
    toast(added ? `اتضاف ${added} عنصر` : 'مفيش حاجة اتضافت');
    ww = null;
    out.innerHTML = '';
  };
}

/* ==================== 3) sentence builder ==================== */
let sb = null;

export function renderSentenceGame() {
  const host = $('sbCard');
  if (!host) return;
  const list = (store.state.bank || []).filter((e) => String(e.en || '').split(/\s+/).length >= 4);
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">لعبة الجملة <em>Sentence builder</em></span>
      <span class="pill">${list.length} جملة</span>
    </div>
    <p class="muted">كلمات الجملة متلخبطة — دوس عليها بالترتيب الصح. الترتيب الغلط بيرجّعك من الأول.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="sbStart" ${list.length ? '' : 'disabled'}>${list.length ? 'ابدأ جملة' : 'محتاج جملة في المحصلة'}</button>
    </div>
    <div id="sbArea" class="mt" hidden></div>`;
  const b = $('sbStart');
  if (b) b.onclick = startSentenceGame;
}

export function startSentenceGame() {
  const list = (store.state.bank || []).filter((e) => String(e.en || '').split(/\s+/).length >= 4);
  if (!list.length) { toast('محتاج جملة فيها ٤ كلمات على الأقل', 'bad'); return; }
  const e = list[Math.floor(Math.random() * list.length)];
  const words = tokenize(String(e.en));
  const shuffled = words.map((w, i) => ({ w, i })).sort(() => Math.random() - 0.5);
  sb = { entry: e, words, picked: [], tries: 0, xp: 0 };
  const area = $('sbArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="muted" dir="rtl">${esc(e.ar || '')}</div>
    <div class="sb-built" id="sbBuilt" dir="ltr"></div>
    <div class="sb-pool" id="sbPool">${shuffled.map((x) => `<button class="sb-word" data-i="${x.i}">${esc(x.w)}</button>`).join('')}</div>
    <div class="row gap wrap mt"><button class="btn sm" id="sbReset">من الأول</button></div>`;
  area.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => pickWord(Number(b.dataset.i), b); });
  $('sbReset').onclick = () => startSentenceGame();
}

function pickWord(i, btn) {
  if (!sb) return;
  if (sb.picked.includes(i)) return;
  sb.picked.push(i);
  btn.disabled = true;
  const built = $('sbBuilt');
  built.textContent = sb.picked.map((x) => sb.words[x]).join(' ');
  const expectedNext = sb.words[sb.picked.length - 1];
  if (sb.words[i] !== expectedNext) {
    sb.tries += 1;
    recordMistake({ correct: sb.entry.en, given: built.textContent, prompt: 'لعبة الجملة', source: 'builder' });
    built.classList.add('miss');
    setTimeout(() => { built.classList.remove('miss'); sb.picked = []; built.textContent = ''; $('sbPool').querySelectorAll('button').forEach((b) => { b.disabled = false; }); }, 600);
    return;
  }
  if (sb.picked.length === sb.words.length) {
    sb.xp = 8;
    award(sb.xp, 'sentence');
    recordResult({ type: 'builder', score: 100, total: sb.words.length, correct: sb.words.length, weak: [], label: 'لعبة الجملة' });
    built.classList.add('ok');
    built.insertAdjacentHTML('afterend', `<div class="status ok mt">تمام 👏 +${sb.xp} نقطة</div>`);
    const b = $('sbStart');
    if (b) b.onclick = startSentenceGame;
  }
}

export function initTrain() {
  renderMistakeQuiz();
  renderWorkWords();
  renderSentenceGame();
}
