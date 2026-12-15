// more.js — GitHub terms, learn from a photo, bedtime review, short-answer drill,
// weekly goal in minutes, best score per game, monthly PDF report, student mode.
import { store, esc, toast, speak, addToBank, recordResult, recordMistake } from './core.js';
import { chatText, chatImage, hasKey } from './ai.js';
import { buildQuestions, gradeAnswer } from './quiz.js';
import { award } from './game.js';
import { RULES, weakRules, openRule } from './grammar.js';
import { buildMonthlyPdf } from './reportpdf.js';

const $ = (id) => document.getElementById(id);
const pool = () => (store.state.bank || []).filter((e) => String(e.en || '').trim());
const dayKey = (d = new Date()) => {
  const x = d instanceof Date ? d : new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
function game() {
  const s = store.state;
  if (!s.game) s.game = {};
  if (!s.game.minutes || typeof s.game.minutes !== 'object') s.game.minutes = {};
  if (!s.game.bests || typeof s.game.bests !== 'object') s.game.bests = {};
  return s.game;
}

/* ============ 1) GitHub: the words he actually uses ============ */
export function renderGitHub() {
  const host = $('ghCard');
  if (!host) return;
  const last = store.state.github || {};
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">كلماتك من GitHub <em>Your commits</em></span>
      <span class="pill">${last.user ? '@' + esc(last.user) : 'مش مربوط'}</span>
    </div>
    <p class="muted">بنجيب آخر الشغل على حسابك العام ونطلّع منه الكلمات التقنية اللي بتستخدمها فعلًا.</p>
    <div class="row gap wrap mt">
      <input class="input grow" id="ghUser" dir="ltr" placeholder="GitHub username" value="${esc(last.user || '')}">
      <button class="btn primary" id="ghGo">اقرأ الشغل</button>
    </div>
    <div class="row gap wrap mt">
      <input class="input grow" id="ghToken" type="password" dir="ltr" placeholder="GitHub token (اختياري)" autocomplete="off">
    </div>
    <p class="muted mt">من غير توكن بيقرا الشغل العام بس (commits و pull requests الظاهرة). التوكن بيفتح المستودعات الخاصة ويرفع حد النداءات، وبيتخزن في متصفحك بس.</p>
    <div id="ghOut" class="mt"></div>`;
  $('ghGo').onclick = readGitHub;
  if (last.terms && last.terms.length) showTerms(last.terms);
}

async function readGitHub() {
  const user = ($('ghUser').value || '').trim().replace(/^@/, '');
  const token = ($('ghToken').value || '').trim();
  if (!user) { toast('اكتب اسم الحساب', 'bad'); return; }
  const out = $('ghOut');
  out.innerHTML = '<span class="muted">بقرأ…</span>';
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  try {
    const texts = [];
    if (token) {
      // with a token: his own repos, newest push first, then their commit messages
      const rr = await fetch('https://api.github.com/user/repos?sort=pushed&per_page=8', { headers });
      if (!rr.ok) throw new Error('GitHub رفض التوكن (HTTP ' + rr.status + ')');
      const repos = await rr.json();
      for (const repo of (repos || []).slice(0, 5)) {
        const cr = await fetch(`https://api.github.com/repos/${repo.full_name}/commits?per_page=20`, { headers });
        if (!cr.ok) continue;
        const commits = await cr.json();
        for (const c of commits || []) texts.push((c.commit && c.commit.message) || '');
      }
    } else {
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}/events/public?per_page=100`);
      if (!res.ok) throw new Error('GitHub رفض الطلب (HTTP ' + res.status + ')');
      const events = await res.json();
      for (const ev of events || []) {
        if (ev.type === 'PushEvent') {
          for (const c of (ev.payload && ev.payload.commits) || []) texts.push(c.message || '');
        }
        if (ev.type === 'PullRequestEvent' && ev.payload && ev.payload.pull_request) {
          texts.push(ev.payload.pull_request.title || '');
        }
        if (ev.type === 'IssuesEvent' && ev.payload && ev.payload.issue) {
          texts.push(ev.payload.issue.title || '');
        }
      }
    }
    const terms = topTerms(texts);
    if (!terms.length) {
      throw new Error(token
        ? 'مفيش commits ظاهرة على التوكن ده'
        : 'الحساب ده مفيش عليه نشاط عام ظاهر (شغل الشركات بيفضل مخفي). حط توكن GitHub فوق عشان يقرا مستودعاتك الخاصة.');
    }
    store.state.github = { user, at: new Date().toISOString(), terms };
    store.save();
    showTerms(terms);
  } catch (e) {
    out.innerHTML = `<div class="status bad">${esc(e.message || e)}</div>`;
  }
}

const STOP = new Set(('the and for with that this from into over than then when what which who how all any one two out get got did does been being just also very more most some such only own same too now add fix update change remove use used using make made new old test tests merge branch commit code file files line lines pull request issue bump chore docs feat refactor style perf ci build deps revert wip').split(' '));

function topTerms(texts) {
  const counts = new Map();
  for (const t of texts) {
    for (const raw of String(t).split(/[^A-Za-z][^A-Za-z-]*/)) {
      const w = raw.replace(/^-+|-+$/g, '').toLowerCase();
      if (w.length < 4 || STOP.has(w)) continue;
      if (/^\d+$/.test(w)) continue;
      counts.set(w, (counts.get(w) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 24)
    .map(([w, n]) => ({ en: w, n }));
}

function showTerms(terms) {
  const out = $('ghOut');
  if (!out) return;
  out.innerHTML = `
    <div class="muted">أكتر ${terms.length} كلمة بتتكرر في شغلك:</div>
    <div class="row gap wrap mt">${terms.map((t) => `<span class="chip" dir="ltr">${esc(t.en)} <small>×${t.n}</small></span>`).join(' ')}</div>
    <div class="row gap wrap mt">
      <button class="btn primary" id="ghAdd">أضفهم للمحصلة${hasKey() ? ' (بمعاني عربي)' : ''}</button>
      <span class="muted">${hasKey() ? '' : 'من غير مفتاح AI هيتضافوا من غير ترجمة، وتقدر تكملها بعدين.'}</span>
    </div>`;
  $('ghAdd').onclick = addTerms;
}

async function addTerms() {
  const terms = (store.state.github || {}).terms || [];
  if (!terms.length) return;
  const btn = $('ghAdd');
  btn.disabled = true;
  let meanings = {};
  if (hasKey()) {
    btn.textContent = 'بجيب المعاني…';
    try {
      const raw = await chatText(
        'For each English technical word, give a short Egyptian Arabic meaning (1-3 words). Reply with JSON only: {"items":[{"en":"...","ar":"..."}]}\n\n'
        + terms.map((t) => t.en).join(', '),
        { maxOutputTokens: 900 },
      );
      const s = String(raw || '').replace(/```json/gi, '').replace(/```/g, '');
      const data = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
      for (const it of data.items || []) if (it && it.en && it.ar) meanings[String(it.en).toLowerCase()] = it.ar;
    } catch (e) { /* no meanings: the words still land */ }
  }
  let added = 0;
  for (const t of terms) {
    const before = store.state.bank.length;
    addToBank({ kind: 'word', en: t.en, ar: meanings[t.en] || '', category: 'github', source: 'github' });
    if (store.state.bank.length > before) added += 1;
  }
  game().counters.imports = (game().counters.imports || 0) + 1;
  store.save();
  btn.disabled = false;
  btn.textContent = 'أضفهم للمحصلة';
  toast(`اتضاف ${added} كلمة جديدة`, added ? 'ok' : 'bad');
}

/* ============ 2) Learn from a photo ============ */
let photoData = null;

export function renderPhoto() {
  const host = $('photoCard');
  if (!host) return;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">تعلّم من صورة <em>Photo</em></span>
      <span class="pill">${hasKey() ? 'جاهز' : 'محتاج مفتاح AI'}</span>
    </div>
    <p class="muted">صوّر حاجة حواليك، والنموذج يقول اسمها بالإنجليزي ومعناها، وتضيفها للمحصلة بضغطة.</p>
    <div class="row gap wrap mt">
      <input class="input" id="photoFile" type="file" accept="image/*" capture="environment">
    </div>
    <div id="photoOut" class="mt"></div>`;
  $('photoFile').onchange = onPhoto;
}

function onPhoto(ev) {
  const file = ev.target.files && ev.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    photoData = reader.result;
    const out = $('photoOut');
    out.innerHTML = `<img src="${photoData}" alt="" class="photo-preview"><div class="muted mt">بشوف الصورة…</div>`;
    if (!hasKey()) { out.innerHTML += '<div class="status bad mt">محتاج مفتاح AI في الإعدادات.</div>'; return; }
    try {
      const out2 = await chatImage(
        'Look at this photo. Name the main things in it for an Egyptian Arabic speaker learning English. '
        + 'Reply with JSON only: {"items":[{"en":"<English name>","ar":"<Egyptian Arabic meaning>"}]} — 4 to 6 items, most obvious first.',
        photoData,
      );
      const s = String(out2.text || '').replace(/```json/gi, '').replace(/```/g, '');
      const data = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
      const items = (data.items || []).filter((x) => x && x.en);
      out.innerHTML = `<img src="${photoData}" alt="" class="photo-preview">
        <div class="mt">${items.map((it) => `<div class="nb-row"><div class="nb-head"><span class="nb-word" dir="ltr">${esc(it.en)}</span><span class="muted" dir="rtl">${esc(it.ar || '')}</span></div></div>`).join('')}</div>
        <div class="row gap wrap mt"><button class="btn primary" id="photoAdd">أضف الكل للمحصلة</button></div>`;
      $('photoAdd').onclick = () => {
        let n = 0;
        for (const it of items) {
          const before = store.state.bank.length;
          addToBank({ kind: 'word', en: it.en, ar: it.ar || '', category: 'photo', source: 'photo' });
          if (store.state.bank.length > before) n += 1;
        }
        toast(`اتضاف ${n}`, 'ok');
      };
    } catch (e) {
      out.innerHTML = `<div class="status bad">${esc(e.message || e)}</div>`;
    }
  };
  reader.readAsDataURL(file);
}

/* ============ 3) Two-minute bedtime review ============ */
let bed = null;

export function renderBedtime() {
  const host = $('bedCard');
  if (!host) return;
  const items = bedtimeItems(8);
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">مراجعة قبل النوم <em>2 min</em></span>
      <span class="pill">${items.length} كلمة</span>
    </div>
    <p class="muted">دقيقتين على أكتر الكلمات اللي بتغلط فيها. مش اختبار، بس تثبيت قبل ما تنام.</p>
    <div class="row gap wrap mt"><button class="btn primary" id="bedStart" ${items.length ? '' : 'disabled'}>ابدأ دقيقتين</button></div>
    <div id="bedArea" class="mt" hidden></div>`;
  $('bedStart').onclick = startBedtime;
}

function bedtimeItems(n) {
  const counts = new Map();
  for (const m of store.state.mistakes || []) {
    const k = String(m.correct || '').trim();
    if (!k) continue;
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  const byBank = new Map(pool().map((e) => [String(e.en).toLowerCase(), e]));
  const out = [];
  for (const [en, c] of [...counts.entries()].sort((a, b) => b[1] - a[1])) {
    const hit = byBank.get(String(en).toLowerCase());
    out.push({ en, ar: hit ? hit.ar : '', n: c });
    if (out.length >= n) break;
  }
  if (out.length < n) {
    for (const e of pool()) {
      if (out.length >= n) break;
      if (!out.some((x) => x.en.toLowerCase() === e.en.toLowerCase())) out.push({ en: e.en, ar: e.ar, n: 0 });
    }
  }
  return out;
}

function startBedtime() {
  const items = bedtimeItems(8);
  bed = { items, i: 0, known: 0, end: Date.now() + 120000 };
  const area = $('bedArea');
  area.hidden = false;
  const tick = setInterval(() => {
    if (!bed || Date.now() > bed.end) { clearInterval(tick); if (bed) finishBedtime(); return; }
    const left = Math.ceil((bed.end - Date.now()) / 1000);
    const t = $('bedTimer');
    if (t) t.textContent = left + 'ث';
  }, 500);
  showBedCard();
}

function showBedCard() {
  if (!bed) return;
  if (bed.i >= bed.items.length) { finishBedtime(); return; }
  const it = bed.items[bed.i];
  const area = $('bedArea');
  area.innerHTML = `
    <div class="row between wrap"><span class="pill">${bed.i + 1} / ${bed.items.length}</span><span class="pill" id="bedTimer">120ث</span></div>
    <div class="srs-front" dir="ltr">${esc(it.en)}</div>
    <div class="row gap wrap mt">
      <button class="btn" id="bedShow">شوف المعنى</button>
      <button class="btn" id="bedKnow">عرفتها</button>
      <button class="btn primary" id="bedNo">نسيتها</button>
    </div>
    <div id="bedMean" class="mt"></div>`;
  $('bedShow').onclick = () => { $('bedMean').innerHTML = `<div class="status" dir="rtl">${esc(it.ar || 'من غير معنى محفوظ')}</div>`; speak(it.en); };
  $('bedKnow').onclick = () => { bed.known += 1; bed.i += 1; showBedCard(); };
  $('bedNo').onclick = () => {
    recordMistake({ correct: it.en, given: 'نسيتها قبل النوم', prompt: it.ar || '', source: 'bedtime' });
    bed.i += 1;
    showBedCard();
  };
}

function finishBedtime() {
  const known = bed ? bed.known : 0;
  const total = bed ? bed.items.length : 0;
  bed = null;
  award(known * 2, 'bedtime');
  recordResult({ type: 'bedtime', score: total ? Math.round((known / total) * 100) : 0, total, correct: known, weak: [], label: 'مراجعة قبل النوم' });
  const area = $('bedArea');
  if (area) area.innerHTML = `<div class="status ok">خلصت ${known} من ${total}. نوم هادي 🌙</div>`;
  renderBedtime();
}

/* ============ 4) Short-answer drill ============ */
let sa = null;

export function renderShortAnswer() {
  const host = $('saCard');
  if (!host) return;
  const items = pool().filter((e) => e.ar);
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">اختبار إجابة قصيرة <em>Short answer</em></span>
      <span class="pill">${items.length} عنصر</span>
    </div>
    <p class="muted">عربي قدامك وانت تكتب الإنجليزي بنفسك، من غير اختيارات. ده اللي بيثبت الكلمة فعلًا.</p>
    <div class="row gap wrap mt"><button class="btn primary" id="saStart" ${items.length >= 4 ? '' : 'disabled'}>ابدأ ١٠ أسئلة</button></div>
    <div id="saArea" class="mt" hidden></div>`;
  $('saStart').onclick = startShortAnswer;
}

function startShortAnswer() {
  const qs = buildQuestions(pool().filter((e) => e.kind !== 'sentence'), { types: ['short'], count: 10 });
  if (!qs.length) { toast('محتاج عناصر في المحصلة', 'bad'); return; }
  sa = { qs, i: 0, correct: 0 };
  $('saArea').hidden = false;
  askShort();
}

function askShort() {
  if (!sa) return;
  if (sa.i >= sa.qs.length) { finishShort(); return; }
  const q = sa.qs[sa.i];
  $('saArea').innerHTML = `
    <div class="row between wrap"><span class="pill">${sa.i + 1} / ${sa.qs.length}</span><span class="pill">اكتب الإنجليزي</span></div>
    <div class="srs-front" dir="rtl">${esc(q.prompt)}</div>
    <div class="row gap wrap mt">
      <input class="input grow" id="saIn" data-kb="on" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="English answer…">
      <button class="btn primary" id="saOk">تحقق</button>
    </div>
    <div id="saFb" class="mt"></div>`;
  const inp = $('saIn');
  inp.focus();
  inp.onkeydown = (e) => { if (e.key === 'Enter') checkShort(); };
  $('saOk').onclick = checkShort;
}

function checkShort() {
  const q = sa.qs[sa.i];
  const given = ($('saIn').value || '').trim();
  if (!given) { toast('اكتب الإجابة', 'bad'); return; }
  const res = gradeAnswer(q, given);
  if (res.ok) sa.correct += 1;
  else recordMistake({ correct: q.answer, given, prompt: q.prompt, source: 'short' });
  $('saFb').innerHTML = `
    <div class="status ${res.ok ? 'ok' : 'bad'}">${res.ok ? 'صح ✅' : 'الصح: <b dir="ltr">' + esc(q.answer) + '</b>'}</div>
    <div class="row gap wrap mt"><button class="btn sm primary" id="saNext">${sa.i + 1 >= sa.qs.length ? 'شوف النتيجة' : 'اللي بعده'}</button></div>`;
  $('saNext').onclick = () => { sa.i += 1; askShort(); };
}

function finishShort() {
  const total = sa.qs.length;
  const correct = sa.correct;
  const score = Math.round((correct / total) * 100);
  sa = null;
  award(correct * 3, 'short');
  recordResult({ type: 'short', score, total, correct, weak: [], label: 'إجابة قصيرة' });
  $('saArea').innerHTML = `<div class="status ${score >= 70 ? 'ok' : 'bad'}">${correct} من ${total} — ${score}%</div>
    <div class="row gap wrap mt"><button class="btn sm primary" id="saAgain">جولة تانية</button></div>`;
  $('saAgain').onclick = startShortAnswer;
}

/* ============ 5) Weekly goal in minutes ============ */
export function trackMinutes() {
  const g = game();
  setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    const k = dayKey();
    g.minutes[k] = (g.minutes[k] || 0) + 1;
    store.save();
  }, 60000);
}

export function renderGoal() {
  const host = $('goalCard');
  if (!host) return;
  const g = game();
  const s = store.state.settings;
  const goalMin = Number(s.weeklyMinutes || 60);
  const goalSes = Number(s.weeklySessions || 5);
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(dayKey(d));
  }
  const mins = days.reduce((n, k) => n + (g.minutes[k] || 0), 0);
  const sessions = days.reduce((n, k) => n + (Number((g.log[k] || {}).sessions) || 0), 0);
  const pctMin = Math.min(100, Math.round((mins / Math.max(1, goalMin)) * 100));
  const pctSes = Math.min(100, Math.round((sessions / Math.max(1, goalSes)) * 100));
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">هدف الأسبوع <em>Weekly goal</em></span>
      <span class="pill">${mins} دقيقة · ${sessions} جلسة</span>
    </div>
    <div class="mt"><div class="muted">دقايق: ${mins} / ${goalMin}</div><div class="bar"><i style="width:${pctMin}%"></i></div></div>
    <div class="mt"><div class="muted">جلسات: ${sessions} / ${goalSes}</div><div class="bar"><i style="width:${pctSes}%"></i></div></div>
    <div class="row gap wrap mt">
      <label class="muted">دقايق الأسبوع <input class="input sm" id="goalMin" type="number" min="10" step="10" value="${goalMin}" style="width:90px"></label>
      <label class="muted">جلسات الأسبوع <input class="input sm" id="goalSes" type="number" min="1" step="1" value="${goalSes}" style="width:80px"></label>
      <button class="btn sm" id="goalSave">احفظ</button>
    </div>`;
  $('goalSave').onclick = () => {
    s.weeklyMinutes = Math.max(10, Number($('goalMin').value) || 60);
    s.weeklySessions = Math.max(1, Number($('goalSes').value) || 5);
    store.save();
    toast('اتحفظ', 'ok');
    renderGoal();
  };
}

/* ============ 6) Best score per game ============ */
const GAME_NAMES = {
  memory: 'لعبة الذاكرة', spelling: 'التهجئة', rapid: 'ستين ثانية', dictation: 'الإملاء',
  finderror: 'فيه غلطة', chain: 'سلسلة الكلمات', pronounce: 'النطق', roleplay: 'تمثيل شغل',
  bot: 'تحدي البوت', idiom: 'التعبيرات', wordgame: 'لعبة المطابقة', quiz: 'اختبار كامل',
  cloze: 'املأ الفراغ', listenspeed: 'سماع بسرعات', grammar: 'قواعد', short: 'إجابة قصيرة',
  bedtime: 'قبل النوم', student: 'خطة الطالب',
};

export function renderBests() {
  const host = $('bestCard');
  if (!host) return;
  const bests = game().bests || {};
  const rows = Object.entries(bests)
    .filter(([k]) => GAME_NAMES[k])
    .sort((a, b) => b[1] - a[1]);
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">أحسن نتيجة <em>Personal best</em></span>
      <span class="pill">${rows.length} لعبة</span>
    </div>
    <p class="muted">بتنافس نفسك: أعلى نتيجة لكل لعبة بتتسجل لوحدها.</p>
    ${rows.length ? `<div class="mt">${rows.map(([k, v]) => `<div class="row between"><span>${esc(GAME_NAMES[k])}</span><b class="num">${Math.round(v)}%</b></div>`).join('')}</div>` : '<p class="muted mt">العب لعبة وهتلاقي نتيجتك هنا.</p>'}`;
}

/* ============ 7) Monthly PDF report ============ */
export function renderPdfReport() {
  const host = $('pdfCard');
  if (!host) return;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">تقرير الشهر <em>PDF</em></span>
      <span class="pill">ملف جاهز للتنزيل</span>
    </div>
    <p class="muted">ملف PDF بيتعمل جوه التطبيق من بياناتك على الجهاز ده: الشهر الحالي، الجلسات، الدقايق، أحسن نتيجة، أضعف الكلمات والقواعد. بيتنزل على جهازك على طول — مش محتاج تليجرام ولا إيميل.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="pdfGo">نزّل PDF</button>
      <button class="btn" id="pdfPrint">افتح للطباعة</button>
      <span class="muted" id="pdfState"></span>
    </div>`;
  $('pdfGo').onclick = () => downloadMonthlyPdf();
  $('pdfPrint').onclick = openMonthlyReport;
}

function monthSlug() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Build the month's PDF here on the device and hand him the file. */
export async function downloadMonthlyPdf() {
  const btn = $('pdfGo');
  const state = $('pdfState');
  const label = btn ? btn.textContent : '';
  if (btn) { btn.disabled = true; btn.textContent = 'بجهزه…'; }
  if (state) state.textContent = '';
  try {
    const blob = await buildMonthlyPdf(monthStats(), GAME_NAMES);
    const name = `english-lab-${monthSlug()}.pdf`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
    if (state) state.textContent = `${name} · ${Math.max(1, Math.round(blob.size / 1024))} كيلوبايت`;
    toast('الملف نزل — هتلاقيه في التنزيلات');
  } catch (e) {
    if (state) state.textContent = 'مش عارف أعمل الملف';
    toast('مش عارف أعمل الملف: ' + String(e && e.message || e), 'bad');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = label || 'نزّل PDF'; }
  }
}

function monthStats() {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), 1);
  const results = (store.state.results || []).filter((r) => new Date(r.at) >= from);
  const g = game();
  const mins = Object.entries(g.minutes || {})
    .filter(([k]) => new Date(k + 'T00:00:00') >= from)
    .reduce((n, [, v]) => n + v, 0);
  const sessions = Object.entries(g.log || {})
    .filter(([k]) => new Date(k + 'T00:00:00') >= from)
    .reduce((n, [, v]) => n + (Number(v.sessions) || 0), 0);
  const best = Object.entries(g.bests || {}).sort((a, b) => b[1] - a[1])[0];
  const mistakes = new Map();
  for (const m of store.state.mistakes || []) {
    if (new Date(m.at) < from) continue;
    mistakes.set(m.correct, (mistakes.get(m.correct) || 0) + 1);
  }
  return {
    month: now.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }),
    results, mins, sessions, best, mistakes: [...mistakes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10),
    weakRules: weakRules(3),
    bank: pool().length,
  };
}

export function openMonthlyReport() {
  const st = monthStats();
  const html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">
<title>تقرير English Lab — ${esc(st.month)}</title>
<style>
  body{font-family:"Segoe UI",Tahoma,sans-serif;margin:32px;color:#1b2333}
  h1{font-size:22px;margin:0 0 4px} h2{font-size:16px;margin:24px 0 8px;border-bottom:2px solid #2f6df6;padding-bottom:4px}
  .muted{color:#667} .kpi{display:flex;gap:16px;flex-wrap:wrap;margin-top:12px}
  .kpi div{border:1px solid #dde3ee;border-radius:10px;padding:10px 16px;min-width:120px}
  .kpi b{display:block;font-size:20px} table{width:100%;border-collapse:collapse;margin-top:8px}
  td,th{border-bottom:1px solid #e6ebf3;padding:6px;text-align:right;font-size:13px}
  .ltr{direction:ltr;text-align:left} @media print{body{margin:12mm}}
</style></head><body>
<h1>English Lab — تقرير ${esc(st.month)}</h1>
<div class="muted">محمود جلال · اتعمل في ${new Date().toLocaleDateString('ar-EG')}</div>
<div class="kpi">
  <div><b>${st.sessions}</b>جلسة</div>
  <div><b>${st.mins}</b>دقيقة</div>
  <div><b>${st.results.length}</b>تمرين</div>
  <div><b>${st.bank}</b>عنصر في المحصلة</div>
</div>
<h2>أحسن نتيجة</h2>
<p>${st.best ? `${esc(GAME_NAMES[st.best[0]] || st.best[0])} — ${Math.round(st.best[1])}%` : 'لسه مفيش'}</p>
<h2>أكتر الكلمات اللي غلطت فيها</h2>
${st.mistakes.length ? `<table><tr><th>الكلمة</th><th>مرات الغلط</th></tr>${st.mistakes.map(([w, n]) => `<tr><td class="ltr">${esc(w)}</td><td>${n}</td></tr>`).join('')}</table>` : '<p class="muted">مفيش أخطاء متسجلة الشهر ده.</p>'}
<h2>قواعد محتاجة تكرار</h2>
${st.weakRules.length ? `<ul>${st.weakRules.map((w) => `<li>${esc(w.rule.ar)} — ${w.pct}%</li>`).join('')}</ul>` : '<p class="muted">كل القواعد فوق ٨٠٪.</p>'}
<h2>التمارين</h2>
${st.results.length ? `<table><tr><th>التمرين</th><th>النتيجة</th><th>التاريخ</th></tr>${st.results.slice(0, 20).map((r) => `<tr><td>${esc(r.label || r.type || '')}</td><td>${Math.round(r.score || 0)}%</td><td>${esc(String(r.at || '').slice(0, 10))}</td></tr>`).join('')}</table>` : '<p class="muted">مفيش تمارين الشهر ده.</p>'}
<p class="muted" style="margin-top:24px">التقرير ده اتعمل في المتصفح من بياناتك المحفوظة على الجهاز.</p>
</body></html>`;
  const w = window.open('', '_blank');
  if (!w) { toast('المتصفح منع النافذة، اسمح بالنوافذ المنبثقة', 'bad'); return; }
  w.document.write(html);
  w.document.close();
  setTimeout(() => { try { w.print(); } catch (e) { /* he can print from the tab */ } }, 600);
}

/* ============ 9) Student mode ============ */
function levelOf() {
  const results = (store.state.results || []).filter((r) => r.type === 'leveltest');
  if (results.length) return { level: results[0].level || results[0].label || 'A2', estimated: false };
  // no test yet: a guess from the bank size, said out loud as a guess
  const n = pool().length;
  const level = n < 100 ? 'A1' : n < 250 ? 'A2' : n < 500 ? 'B1' : 'B2';
  return { level, estimated: true };
}

function weekPlan() {
  const s = store.state;
  const wk = weekKey();
  // a plan stored before the estimate flag existed is rebuilt once
  if (s.plan7 && s.plan7.week === wk && s.plan7.estimated !== undefined) return s.plan7;
  const weak = weakRules(7).map((w) => w.rule);
  const rules = weak.length ? weak : RULES.slice(0, 7);
  const level = levelOf().level;
  const perDay = level === 'A1' ? 8 : level === 'A2' ? 10 : 12;
  const days = [];
  const names = ['السبت', 'الأحد', 'الاتنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  for (let i = 0; i < 7; i++) {
    const rule = rules[i % rules.length];
    days.push({
      day: names[i],
      date: dayKey(new Date(Date.now() + i * 86400000)),
      rule: rule.id,
      ruleAr: rule.ar,
      drill: perDay,
      listen: 3,
      review: 5,
      done: false,
    });
  }
  s.plan7 = { week: wk, level, estimated: levelOf().estimated, days, madeAt: new Date().toISOString() };
  store.save();
  return s.plan7;
}

function weekKey() {
  const d = new Date();
  const onejan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
  return d.getFullYear() + '-w' + week;
}

export function renderStudent() {
  const host = $('studentCard');
  if (!host) return;
  const plan = weekPlan();
  const done = plan.days.filter((d) => d.done).length;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">وضع الطالب <em>Student mode</em></span>
      <span class="pill">مستوى ${esc(plan.level)}${plan.estimated ? ' (تقديري)' : ''} · ${done}/7</span>
    </div>
    <p class="muted">خطة أسبوع جاهزة على مستواك: كل يوم قاعدة، تمرين، سماع، ومراجعة.</p>
    ${plan.estimated ? '<p class="muted">المستوى تقديري من حجم محصلتك. اعمل اختبار المستوى في تبويب تدريب عشان يبقى دقيق.</p>' : ''}
    <div class="mt">${plan.days.map((d, i) => `
      <div class="nb-row">
        <div class="nb-head">
          <span class="nb-word">${esc(d.day)} · <small>${esc(d.ruleAr)}</small></span>
          <span class="pill ${d.done ? 'ok' : ''}">${d.done ? 'خلص' : `${d.drill} تمرين`}</span>
        </div>
        <div class="row gap wrap mt">
          <button class="btn sm" data-lesson="${i}">القاعدة</button>
          <button class="btn sm" data-drill="${i}">تمرين ${d.drill}</button>
          <button class="btn sm" data-review="${i}">مراجعة ${d.review}</button>
          ${d.done ? '' : `<button class="btn sm primary" data-done="${i}">خلصت</button>`}
        </div>
      </div>`).join('')}</div>`;
  host.querySelectorAll('[data-lesson]').forEach((b) => { b.onclick = () => openRule(plan.days[Number(b.dataset.lesson)].rule); });
  host.querySelectorAll('[data-drill]').forEach((b) => { b.onclick = () => startStudentDrill(Number(b.dataset.drill)); });
  host.querySelectorAll('[data-review]').forEach((b) => { b.onclick = () => startStudentReview(Number(b.dataset.review)); });
  host.querySelectorAll('[data-done]').forEach((b) => {
    b.onclick = () => {
      const d = plan.days[Number(b.dataset.done)];
      d.done = true;
      store.save();
      award(10, 'student');
      toast('يوم خلص ✅', 'ok');
      renderStudent();
    };
  });
}

function startStudentDrill(i) {
  const d = weekPlan().days[i];
  startShortAnswerWith(d.drill, 'student');
}

function startStudentReview(i) {
  const d = weekPlan().days[i];
  const items = bedtimeItems(d.review);
  if (!items.length) { toast('مفيش عناصر للمراجعة', 'bad'); return; }
  const host = $('studentCard');
  let k = 0;
  const show = () => {
    if (k >= items.length) {
      host.querySelector('#studentArea').innerHTML = `<div class="status ok">خلصت المراجعة ✅</div>`;
      return;
    }
    const it = items[k];
    host.querySelector('#studentArea').innerHTML = `
      <div class="srs-front" dir="ltr">${esc(it.en)}</div>
      <div class="row gap wrap mt">
        <button class="btn sm" id="stShow">المعنى</button>
        <button class="btn sm" id="stKnow">عرفتها</button>
        <button class="btn sm primary" id="stNo">نسيتها</button>
      </div>
      <div id="stMean" class="mt"></div>`;
    host.querySelector('#stShow').onclick = () => { host.querySelector('#stMean').innerHTML = `<div class="status" dir="rtl">${esc(it.ar || '')}</div>`; };
    host.querySelector('#stKnow').onclick = () => { k += 1; show(); };
    host.querySelector('#stNo').onclick = () => { recordMistake({ correct: it.en, given: 'مراجعة الطالب', prompt: it.ar || '', source: 'student' }); k += 1; show(); };
  };
  host.insertAdjacentHTML('beforeend', '<div id="studentArea" class="mt"></div>');
  show();
}

function startShortAnswerWith(count, source) {
  const qs = buildQuestions(pool().filter((e) => e.kind !== 'sentence'), { types: ['short'], count });
  if (!qs.length) { toast('محتاج عناصر في المحصلة', 'bad'); return; }
  const host = $('studentCard');
  let i = 0;
  let correct = 0;
  const show = () => {
    if (i >= qs.length) {
      const score = Math.round((correct / qs.length) * 100);
      award(correct * 3, source);
      recordResult({ type: source, score, total: qs.length, correct, weak: [], label: 'خطة الطالب' });
      host.querySelector('#studentArea').innerHTML = `<div class="status ${score >= 70 ? 'ok' : 'bad'}">${correct} من ${qs.length} — ${score}%</div>`;
      return;
    }
    const q = qs[i];
    host.querySelector('#studentArea').innerHTML = `
      <div class="row between wrap"><span class="pill">${i + 1} / ${qs.length}</span><span class="pill">اكتب الإنجليزي</span></div>
      <div class="srs-front" dir="rtl">${esc(q.prompt)}</div>
      <div class="row gap wrap mt">
        <input class="input grow" id="stIn" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false">
        <button class="btn primary" id="stOk">تحقق</button>
      </div>
      <div id="stFb" class="mt"></div>`;
    const inp = host.querySelector('#stIn');
    inp.focus();
    inp.onkeydown = (e) => { if (e.key === 'Enter') check(); };
    host.querySelector('#stOk').onclick = check;
    function check() {
      const given = (inp.value || '').trim();
      if (!given) return;
      const res = gradeAnswer(q, given);
      if (res.ok) correct += 1;
      else recordMistake({ correct: q.answer, given, prompt: q.prompt, source });
      host.querySelector('#stFb').innerHTML = `<div class="status ${res.ok ? 'ok' : 'bad'}">${res.ok ? 'صح ✅' : 'الصح: <b dir="ltr">' + esc(q.answer) + '</b>'}</div>
        <div class="row gap wrap mt"><button class="btn sm primary" id="stNext">اللي بعده</button></div>`;
      host.querySelector('#stNext').onclick = () => { i += 1; show(); };
    }
  };
  host.insertAdjacentHTML('beforeend', '<div id="studentArea" class="mt"></div>');
  show();
}

export function initMore() {
  renderGitHub();
  renderPhoto();
  renderBedtime();
  renderShortAnswer();
  renderGoal();
  renderBests();
  renderPdfReport();
  renderStudent();
}
