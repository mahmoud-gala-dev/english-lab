// extras.js — meeting summary, cloze from his own sentences, and listening at different speeds
import { store, esc, toast, speak, tokenize, recordResult, recordMistake } from './core.js';
import { chat, chatText, hasKey } from './ai.js';
import { award } from './game.js';

const $ = (id) => document.getElementById(id);
const pool = () => (store.state.bank || []).filter((e) => String(e.en || '').trim());

/* ==================== 6) meeting summary ==================== */
export function renderMeeting() {
  const host = $('mtgCard');
  if (!host) return;
  const saved = (store.state.meetings || []);
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">ملخص اجتماع <em>Meeting summary</em></span>
      <span class="pill">${saved.length} ملخص محفوظ</span>
    </div>
    <p class="muted">الصق نص الاجتماع (نص مكتوب أو تفريغ)، وهترجع ملخص إنجليزي ونقاط تنفيذ بمسؤول كل واحدة.</p>
    <div class="mtg-input">
      <div class="mtg-bar"><span>نص الاجتماع <em>Meeting text</em></span><span class="mtg-count" id="mtgCount">0 كلمة</span></div>
      <textarea class="mtg-text" id="mtgText" dir="auto" spellcheck="false" placeholder="Paste the meeting transcript or notes…"></textarea>
    </div>
    <div class="row gap wrap mt">
      <button class="btn primary mtg-go" id="mtgGo" ${hasKey() ? '' : 'disabled'}>لخّص الاجتماع</button>
      <span class="muted" id="mtgStatus">${hasKey() ? '' : 'محتاج مفتاح AI'}</span>
    </div>
    <div id="mtgOut" class="mtg-out"></div>
    ${saved.length ? `<div class="mt"><b>آخر الملخصات:</b>${saved.slice(0, 3).map((m) => `<div class="nb-row"><div class="nb-head"><span class="nb-word">${esc(m.title)}</span><span class="pill">${esc(String(m.at || '').slice(0, 10))}</span></div></div>`).join('')}</div>` : ''}`;
  const b = $('mtgGo');
  if (b) b.onclick = summarizeMeeting;
  const box = $('mtgText');
  const count = () => {
    const t = (box && box.value.trim()) || '';
    const el = $('mtgCount');
    if (el) el.textContent = `${t ? t.split(/\s+/).length : 0} كلمة`;
  };
  if (box) { box.addEventListener('input', count); count(); }
}

async function summarizeMeeting() {
  const text = ($('mtgText')?.value || '').trim();
  if (text.length < 40) { toast('الصق نص أطول شوية', 'bad'); return; }
  const st = $('mtgStatus');
  st.textContent = 'بلخص…';
  try {
    const raw = await chatText(
      'Summarise this meeting for an Egyptian Arabic speaker who works in English. Reply with JSON only: '
      + '{"title":"<short English title>","summary":"<2-3 English sentences>","actions":[{"task":"<English action item>","owner":"<name or Unassigned>","due":"<date or empty>"}],"words":[{"en":"<useful work word from the meeting>","ar":"<Egyptian Arabic meaning>"}]}\n\n'
      + text.slice(0, 6000),
      { maxOutputTokens: 900 },
    );
    st.textContent = '';
    const s = String(raw || '').replace(/```json/gi, '').replace(/```/g, '');
    let data;
    try { data = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); } catch (e) { data = null; }
    if (!data) { $('mtgOut').innerHTML = `<pre class="ch-summary" dir="ltr">${esc(s.slice(0, 800))}</pre>`; return; }
    const meetings = Array.isArray(store.state.meetings) ? store.state.meetings : [];
    meetings.unshift({ at: new Date().toISOString(), title: data.title || 'Meeting', summary: data.summary || '', actions: data.actions || [] });
    store.state.meetings = meetings.slice(0, 20);
    store.save();
    award(5, 'meeting');
    $('mtgOut').innerHTML = `
      <div class="status ok">${esc(data.title || '')}</div>
      <div class="mt" dir="ltr">${esc(data.summary || '')}</div>
      ${(data.actions || []).length ? `<div class="mt"><b>نقاط التنفيذ:</b><ul class="plan-list">${data.actions.map((a) => `<li><span class="plan-ico">•</span><span class="plan-txt"><b dir="ltr">${esc(a.task || '')}</b><small>${esc(a.owner || 'Unassigned')}${a.due ? ' · ' + esc(a.due) : ''}</small></span></li>`).join('')}</ul></div>` : ''}
      ${(data.words || []).length ? `<div class="mt"><b>كلمات من الاجتماع:</b> ${data.words.map((w) => `<span class="chip">${esc(w.en)}</span>`).join(' ')}</div>` : ''}`;
    renderMeeting();
  } catch (e) {
    st.textContent = '';
    toast('فشل التلخيص: ' + (e.message || e), 'bad');
  }
}

/* ==================== 7) cloze from his own sentences ==================== */
let cz = null;

export function renderCloze() {
  const host = $('czCard');
  if (!host) return;
  const list = pool().filter((e) => String(e.en).split(/\s+/).length >= 3);
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">املأ الفراغ <em>Cloze</em></span>
      <span class="pill">${list.length} جملة</span>
    </div>
    <p class="muted">جملة من جمل انت محفوظها، وفيها كلمة واحدة ناقصة. اكتبها.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="czStart" ${list.length ? '' : 'disabled'}>${list.length ? 'ابدأ' : 'محتاج جملة'}</button>
    </div>
    <div id="czArea" class="mt" hidden></div>`;
  const b = $('czStart');
  if (b) b.onclick = startCloze;
}

export function startCloze() {
  const list = pool().filter((e) => String(e.en).split(/\s+/).length >= 3);
  if (!list.length) { toast('محتاج جملة في المحصلة', 'bad'); return; }
  const e = list[Math.floor(Math.random() * list.length)];
  const words = tokenize(String(e.en));
  const STOP = new Set(['the','and','for','with','that','this','have','been','will','was','are','you','your','our','not','but','from','they','them','his','her','its','has','had','can','could','would','should','about','into','over','than','then','when','what','which','who','how','all','any','one','two','out','get','got','did','does','been','being','just','also','very','more','most','some','such','only','own','same','too','now']);
  const idx = words.map((w, i) => ({ w, i })).filter((x) => x.w.length > 3 && !STOP.has(x.w.toLowerCase().replace(/[^a-z']/g, '')));
  const target = idx[Math.floor(Math.random() * Math.max(1, idx.length))];
  if (!target) { toast('الجملة قصيرة', 'bad'); return; }
  const clean = target.w.replace(/[^A-Za-z']/g, '');
  const shown = words.map((w, i) => (i === target.i ? '▢' : w)).join(' ');
  cz = { entry: e, answer: clean };
  const area = $('czArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="srs-front" dir="ltr">${esc(shown)}</div>
    <div class="muted" dir="rtl">${esc(e.ar || '')}</div>
    <div class="row gap wrap mt">
      <input class="input grow" id="czInput" data-kb="on" dir="ltr" placeholder="الكلمة الناقصة…">
      <button class="btn primary" id="czOk">تحقق</button>
    </div>
    <div id="czFb" class="mt"></div>`;
  const inp = $('czInput');
  inp.focus();
  inp.onkeydown = (ev) => { if (ev.key === 'Enter') checkCloze(); };
  $('czOk').onclick = checkCloze;
}

function checkCloze() {
  if (!cz) return;
  const given = ($('czInput').value || '').trim();
  if (!given) return;
  const ok = given.toLowerCase().replace(/[^a-z']/g, '') === cz.answer.toLowerCase().replace(/[^a-z']/g, '');
  if (ok) { award(4, 'cloze'); recordResult({ type: 'cloze', score: 100, total: 1, correct: 1, weak: [], label: 'املأ الفراغ' }); }
  else recordMistake({ correct: cz.answer, given, prompt: cz.entry.en, source: 'cloze' });
  $('czFb').innerHTML = `
    <div class="status ${ok ? 'ok' : 'bad'}">${ok ? 'صح ✅' : 'الصح: <b dir="ltr">' + esc(cz.answer) + '</b>'}</div>
    <div class="row gap wrap mt"><button class="btn sm primary" id="czNext">جملة تانية</button></div>`;
  $('czNext').onclick = startCloze;
}

/* ==================== 9) listening at different speeds ==================== */
const SPEEDS = [['بطيء', 0.6], ['عادي', 0.9], ['سريع', 1.2], ['زي الناس', 1.45]];
let ls = null;

export function renderListenSpeeds() {
  const host = $('lsCard');
  if (!host) return;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">سماع بسرعات <em>Speeds</em></span>
      <span class="pill">${pool().length} عنصر</span>
    </div>
    <p class="muted">نفس الجملة بأربع سرعات. ابدأ بطيء واطلع لحد السرعة الطبيعية، وبعدها اختار معناها.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="lsStart" ${pool().length >= 4 ? '' : 'disabled'}>ابدأ</button>
    </div>
    <div id="lsArea" class="mt" hidden></div>`;
  const b = $('lsStart');
  if (b) b.onclick = startListenSpeeds;
}

export function startListenSpeeds() {
  const items = pool();
  if (items.length < 4) { toast('محتاج ٤ عناصر', 'bad'); return; }
  const answer = items[Math.floor(Math.random() * items.length)];
  const others = items.filter((e) => e.id !== answer.id).sort(() => Math.random() - 0.5).slice(0, 3);
  const choices = [answer, ...others].sort(() => Math.random() - 0.5);
  ls = { answer };
  const area = $('lsArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="row gap wrap">
      ${SPEEDS.map(([label, rate], i) => `<button class="btn sm" data-rate="${rate}">${esc(label)}</button>`).join('')}
    </div>
    <div class="lg-choices mt">${choices.map((c) => `<button class="btn lg-choice" data-id="${esc(c.id)}" dir="rtl">${esc(c.ar)}</button>`).join('')}</div>
    <div id="lsFb" class="mt"></div>`;
  area.querySelectorAll('[data-rate]').forEach((b) => { b.onclick = () => speak(String(answer.en), Number(b.dataset.rate)); });
  area.querySelectorAll('[data-id]').forEach((b) => {
    b.onclick = () => {
      const ok = b.dataset.id === answer.id;
      if (ok) { award(4, 'listenspeed'); recordResult({ type: 'listenspeed', score: 100, total: 1, correct: 1, weak: [], label: 'سماع بسرعات' }); }
      else recordMistake({ correct: answer.en, given: 'اختيار غلط في السماع', prompt: answer.ar, source: 'listenspeed' });
      $('lsFb').innerHTML = `<div class="status ${ok ? 'ok' : 'bad'}">${ok ? 'صح ✅' : 'الصح: <b dir="ltr">' + esc(answer.en) + '</b>'}</div>
        <div class="row gap wrap mt"><button class="btn sm primary" id="lsNext">واحدة تانية</button></div>`;
      $('lsNext').onclick = startListenSpeeds;
    };
  });
}

export function initExtras() {
  renderMeeting();
  renderCloze();
  renderListenSpeeds();
}
