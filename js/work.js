// work.js — the commit/PR writer (Arabic in, professional English out) and the numbers/date/currency drill
import { store, esc, toast, recordResult, recordMistake } from './core.js';
import { chat, chatText, hasKey } from './ai.js';
import { award } from './game.js';

const $ = (id) => document.getElementById(id);

/* ==================== 1) commit / PR writer ==================== */
export function renderCommitTrainer() {
  const host = $('cmCard');
  if (!host) return;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">اكتب commit أو PR <em>Commit &amp; PR</em></span>
      <span class="pill">${hasKey() ? 'AI جاهز' : 'محتاج مفتاح AI'}</span>
    </div>
    <p class="muted">اكتب اللي عملته بالعربي، وطلعلك رسالة commit احترافية أو وصف PR بالإنجليزي، مع الكلمات اللي اتعلمتها.</p>
    <textarea class="input mt" id="cmAr" rows="3" dir="rtl" placeholder="مثال: صلحت مشكلة اللوجين لما الباسورد فيه مسافة، وزودت تست"></textarea>
    <div class="row gap wrap mt">
      <button class="btn sm" data-cm="commit" ${hasKey() ? '' : 'disabled'}>رسالة commit</button>
      <button class="btn sm" data-cm="pr" ${hasKey() ? '' : 'disabled'}>وصف PR</button>
      <span class="muted" id="cmStatus"></span>
    </div>
    <div id="cmOut" class="mt"></div>`;
  host.querySelectorAll('[data-cm]').forEach((b) => { b.onclick = () => writeCommit(b.dataset.cm); });
}

async function writeCommit(kind) {
  const ar = ($('cmAr')?.value || '').trim();
  if (ar.length < 5) { toast('اكتب اللي عملته بالعربي الأول', 'bad'); return; }
  const st = $('cmStatus');
  st.textContent = 'بكتب…';
  try {
    const prompt = kind === 'commit'
      ? 'Turn this Arabic description of a code change into a conventional commit message in English. Reply with the message only, first line under 72 characters, then an optional body of 2-3 bullet points. Then a line "WORDS:" followed by 3 useful English words from the message with their Egyptian Arabic meaning, comma separated.\n\n'
      : 'Turn this Arabic description into a pull request description in English: a short "What" paragraph, then "Changes" bullets, then "Testing" bullets. Then a line "WORDS:" followed by 3 useful English words with Egyptian Arabic meaning, comma separated.\n\n';
    const raw = await chatText(prompt + ar.slice(0, 2000), { maxOutputTokens: 700 });
    st.textContent = '';
    const out = String(raw || '');
    const [main, words] = out.split(/WORDS:/i);
    $('cmOut').innerHTML = `
      <pre class="ch-summary mt" dir="ltr">${esc((main || '').trim())}</pre>
      ${words ? `<div class="muted mt">كلمات من الرسالة: ${esc(words.trim())}</div>` : ''}
      <div class="row gap wrap mt"><button class="btn sm" id="cmCopy">انسخ</button></div>`;
    $('cmCopy').onclick = async () => {
      try { await navigator.clipboard.writeText((main || '').trim()); toast('اتنسخ'); } catch (e) { toast('مقدرتش أنسخ', 'bad'); }
    };
    award(4, 'commit');
  } catch (e) {
    st.textContent = '';
    toast('فشل: ' + (e.message || e), 'bad');
  }
}

/* ==================== 5) numbers, dates and currency ==================== */
const NUM_ITEMS = [
  ['١٢٥', 'one hundred and twenty-five'], ['٤٠٠٠', 'four thousand'], ['٢٠٢٦', 'twenty twenty-six'],
  ['٣.٥', 'three point five'], ['٧٥٪', 'seventy-five percent'], ['١٥ يناير', 'January fifteenth'],
  ['١٢ مارس ٢٠٢٧', 'March twelfth, twenty twenty-seven'], ['٢:٣٠', 'half past two'],
  ['١٢٠ دولار', 'one hundred and twenty dollars'], ['٤٥ جنيه', 'forty-five pounds'],
  ['٥٠ يورو', 'fifty euros'], ['١.٥ مليون', 'one point five million'],
  ['الربع', 'a quarter'], ['التلت', 'a third'], ['ضعف', 'double'],
];
let numQ = null;

export function renderNumbers() {
  const host = $('numCard');
  if (!host) return;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">أرقام وتواريخ وعملة <em>Numbers</em></span>
      <span class="pill">${NUM_ITEMS.length} بطاقة</span>
    </div>
    <p class="muted">الأرقام والتواريخ والعملة هي أكتر حاجة بتتلغبط في الشغل — اكتبها بالإنجليزي زي ما بتتقال.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="numStart">ابدأ</button>
    </div>
    <div id="numArea" class="mt" hidden></div>`;
  $('numStart').onclick = startNumbers;
}

function startNumbers() {
  const pick = NUM_ITEMS[Math.floor(Math.random() * NUM_ITEMS.length)];
  numQ = { pick };
  const area = $('numArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="srs-front" dir="rtl">${esc(pick[0])}</div>
    <div class="row gap wrap">
      <input class="input grow" id="numInput" dir="ltr" placeholder="اكتبها بالإنجليزي…">
      <button class="btn primary" id="numOk">تحقق</button>
    </div>
    <div id="numFb" class="mt"></div>`;
  const inp = $('numInput');
  inp.focus();
  inp.onkeydown = (e) => { if (e.key === 'Enter') checkNumbers(); };
  $('numOk').onclick = checkNumbers;
}

function checkNumbers() {
  if (!numQ) return;
  const given = ($('numInput').value || '').trim().toLowerCase();
  if (!given) return;
  const target = numQ.pick[1].toLowerCase();
  const ok = given === target || given.replace(/[^a-z ]/g, '') === target.replace(/[^a-z ]/g, '');
  if (ok) { award(4, 'numbers'); recordResult({ type: 'numbers', score: 100, total: 1, correct: 1, weak: [], label: 'الأرقام' }); }
  else recordMistake({ correct: target, given, prompt: numQ.pick[0], source: 'numbers' });
  $('numFb').innerHTML = `
    <div class="status ${ok ? 'ok' : 'bad'}">${ok ? 'صح ✅' : 'الصح: <b dir="ltr">' + esc(target) + '</b>'}</div>
    <div class="row gap wrap mt"><button class="btn sm primary" id="numNext">بطاقة تانية</button></div>`;
  $('numNext').onclick = startNumbers;
}

export function initWork() {
  renderCommitTrainer();
  renderNumbers();
}
