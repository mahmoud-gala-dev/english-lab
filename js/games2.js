// games2.js — the AI-flavoured shelf: work roleplay, bot match, idioms, word of the day
import { dueFirst } from './srs.js';
import { store, esc, toast, speak, normEn, recordResult, recordMistake } from './core.js';
import { award } from './game.js';
import { chat, chatText, hasKey } from './ai.js';

const $ = (id) => document.getElementById(id);
const Recognition = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

/** One-shot speech capture; calls back with the transcript or an error line. */
function hearOnce(onDone, lang = 'en-US') {
  if (!Recognition) { onDone({ error: 'المتصفح ده مابيدعمش التعرف على الكلام' }); return; }
  let rec;
  try { rec = new Recognition(); } catch (e) { onDone({ error: 'مش عارف أشغّل المايك' }); return; }
  rec.lang = lang;
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  let done = false;
  const fin = (p) => { if (!done) { done = true; onDone(p); } };
  rec.onresult = (ev) => fin({ text: String(ev.results?.[0]?.[0]?.transcript || '').trim() });
  rec.onerror = (ev) => fin({ error: ev.error === 'not-allowed' ? 'المايك مقفول — افتح الإذن' : 'التعرف وقف (' + (ev.error || 'خطأ') + ')' });
  rec.onend = () => fin({ text: '' });
  try { rec.start(); } catch (e) { fin({ error: 'مش عارف أبدأ التسجيل' }); }
}
/* the games draw from what is due first, not from the whole bank at random */
const pool = () => dueFirst(store.state.bank || [], store.state.srs || {});
const dayKey = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

/* ==================== 7) work roleplay ==================== */
const SCENES = {
  standup: { title: 'Standup', ar: 'الستانداب اليومي', role: 'a tech lead running a daily standup', opener: 'Morning! Quick standup — what did you get done yesterday, and what is next?' },
  interview: { title: 'Interview', ar: 'انترفيو', role: 'an interviewer at a software company', opener: 'Thanks for coming in. Tell me about your last project and your role in it.' },
  review: { title: 'Code review', ar: 'مراجعة كود', role: 'a senior reviewer on a pull request', opener: 'I looked at your PR. This function is doing three things — how would you split it?' },
};

let rp = null;

export function renderRoleplay() {
  const host = $('rpCard');
  if (!host) return;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">تمثيل شغل مع AI <em>Roleplay</em></span>
      <span class="pill">${hasKey() ? 'AI جاهز' : 'محتاج مفتاح AI'}</span>
    </div>
    <p class="muted">موقف شغل حقيقي، بترد بالإنجليزي، والـAI بيقيّم ردك ويقولك إيه اللي يتظبط.</p>
    <div class="row gap wrap mt">
      ${Object.entries(SCENES).map(([k, v]) => `<button class="btn sm" data-rp="${k}" ${hasKey() ? '' : 'disabled'}>${v.ar}</button>`).join('')}
    </div>
    <div id="rpArea" class="mt" hidden></div>`;
  host.querySelectorAll('[data-rp]').forEach((b) => { b.onclick = () => startRoleplay(b.dataset.rp); });
}

export function startRoleplay(key) {
  const scene = SCENES[key];
  if (!scene) return;
  rp = { key, scene, turns: [], score: 0, busy: false };
  const area = $('rpArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="rp-log" id="rpLog"></div>
    <div class="row gap wrap mt">
      <input class="input grow" id="rpInput" dir="ltr" placeholder="اكتب ردك بالإنجليزي…">
      <button class="btn" id="rpMic" ${Recognition ? '' : 'disabled'}>🎤 اتكلم</button>
      <button class="btn primary" id="rpSend">ابعت</button>
    </div>
    <div id="rpFb" class="mt"></div>`;
  pushLine('ai', scene.opener);
  $('rpSend').onclick = sendRoleplay;
  const mic = $('rpMic');
  if (mic) mic.onclick = () => {
    mic.disabled = true;
    $('rpFb').innerHTML = '<span class="muted">بسمعك… اتكلم</span>';
    hearOnce((res) => {
      mic.disabled = false;
      if (res.error) { $('rpFb').innerHTML = `<div class="status bad">${esc(res.error)}</div>`; return; }
      if (!res.text) { $('rpFb').innerHTML = '<div class="status">ما سمعتش حاجة — جرّب تاني</div>'; return; }
      $('rpInput').value = res.text;
      $('rpFb').innerHTML = '<div class="status">سمعتك — ابعت الرد</div>';
      sendRoleplay();
    });
  };
  $('rpInput').onkeydown = (e) => { if (e.key === 'Enter') sendRoleplay(); };
  $('rpInput').focus();
}

function pushLine(who, text) {
  const log = $('rpLog');
  if (!log) return;
  log.insertAdjacentHTML('beforeend', `<div class="rp-line ${who}"><span dir="ltr">${esc(text)}</span></div>`);
  log.scrollTop = log.scrollHeight;
}

async function sendRoleplay() {
  if (!rp || rp.busy) return;
  const inp = $('rpInput');
  const text = inp.value.trim();
  if (!text) return;
  inp.value = '';
  pushLine('me', text);
  rp.busy = true;
  const fb = $('rpFb');
  fb.innerHTML = '<span class="muted">بقرأ ردك…</span>';
  try {
    const history = rp.turns.map((t) => `me: ${t.me}\n${rp.scene.title}: ${t.ai}`).join('\n');
    const raw = await chatText(
      `You are ${rp.scene.role}. The learner is an Egyptian Arabic speaker practising work English.\n`
      + `Conversation so far:\n${history}\n\nHis last reply: "${text}"\n\n`
      + 'Answer in character in 1-2 short English sentences. Then on a new line write exactly: SCORE: <0-10> and on the next line FEEDBACK: <one short sentence in Egyptian Arabic about his English, grammar or word choice>.',
      { maxOutputTokens: 300 },
    );
    const out = String(raw || '');
    const scoreM = out.match(/SCORE:\s*(\d+)/i);
    const fbM = out.match(/FEEDBACK:\s*([\s\S]+)$/i);
    const reply = out.split(/SCORE:/i)[0].trim();
    const score = scoreM ? Math.min(10, Number(scoreM[1])) : 6;
    const note = fbM ? fbM[1].trim() : '';
    rp.turns.push({ me: text, ai: reply });
    rp.score += score;
    pushLine('ai', reply);
    fb.innerHTML = `<div class="status">${'★'.repeat(Math.round(score / 2))}${'☆'.repeat(5 - Math.round(score / 2))} ${score}/10 — ${esc(note)}</div>
      <div class="row gap wrap mt"><button class="btn sm" id="rpHear">🔊 اسمع رد الـAI</button><button class="btn sm" id="rpRepeat" ${Recognition ? '' : 'disabled'}>🎤 قول ردّه واقيس نطقي</button></div>
      <div id="rpPron" class="mt"></div>`;
    const hear = $('rpHear');
    if (hear) hear.onclick = () => speak(reply);
    const rep = $('rpRepeat');
    if (rep) rep.onclick = () => {
      const box = $('rpPron');
      box.innerHTML = '<span class="muted">بسمعك… قول الجملة زي ما هي</span>';
      hearOnce((res2) => {
        if (res2.error) { box.innerHTML = `<div class="status bad">${esc(res2.error)}</div>`; return; }
        if (!res2.text) { box.innerHTML = '<div class="status">ما سمعتش حاجة</div>'; return; }
        const exp = reply.split(/\s+/).filter(Boolean);
        const got = res2.text.split(/\s+/).filter(Boolean).map((w) => w.toLowerCase().replace(/[^a-z']/g, ''));
        let ok = 0;
        exp.forEach((w, i) => { if (got[i] && got[i] === w.toLowerCase().replace(/[^a-z']/g, '')) ok += 1; });
        const pct = Math.round((ok / Math.max(1, exp.length)) * 100);
        award(Math.round(pct / 20), 'pronounce');
        recordResult({ type: 'pronounce', score: pct, total: exp.length, correct: ok, weak: [], label: 'النطق في التمثيل' });
        box.innerHTML = `<div class="status ${pct >= 80 ? 'ok' : 'bad'}">${pct}% مطابقة — قلت: <span dir="ltr">${esc(res2.text)}</span></div>`;
      });
    };
    if (score <= 4) recordMistake({ correct: reply, given: text, prompt: rp.scene.title, source: 'roleplay' });
  } catch (e) {
    fb.innerHTML = `<div class="status bad">${esc(e.message || 'الـAI مش راد')}</div>`;
  } finally {
    rp.busy = false;
    if (rp.turns.length >= 4) {
      award(rp.score, 'roleplay');
      recordResult({ type: 'roleplay', score: Math.min(100, rp.score * 2), total: rp.turns.length, correct: rp.turns.length, weak: [], label: 'تمثيل شغل' });
    }
  }
}

/* ==================== 8) bot match ==================== */
let bot = null;

function hisAccuracy() {
  const rs = (store.state.results || []).filter((r) => Number.isFinite(Number(r.score))).slice(0, 10);
  if (!rs.length) return 0.6;
  const avg = rs.reduce((a, b) => a + Number(b.score), 0) / rs.length;
  return Math.max(0.35, Math.min(0.9, avg / 100));
}

export function renderBotMatch() {
  const host = $('botCard');
  if (!host) return;
  const p = pool().length;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">تحدي البوت <em>Bot match</em></span>
      <span class="pill">مستواه: ${Math.round(hisAccuracy() * 100)}%</span>
    </div>
    <p class="muted">بوت على نفس مستواك تقريبًا بيجاوب نفس الأسئلة. اللي ياخد نقط أكتر يفوز.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="botStart" ${p >= 4 ? '' : 'disabled'}>${p >= 4 ? 'اتحدَّ البوت' : 'محتاج ٤ عناصر'}</button>
    </div>
    <div id="botArea" class="mt" hidden></div>`;
  const b = $('botStart');
  if (b) b.onclick = startBotMatch;
}

export function startBotMatch() {
  const items = pool();
  if (items.length < 4) { toast('محتاج ٤ عناصر', 'bad'); return; }
  bot = { items, at: 0, mine: 0, theirs: 0, total: 8, skill: hisAccuracy() };
  nextBot();
}

function nextBot() {
  if (!bot) return;
  if (bot.at >= bot.total) return finishBot();
  const answer = bot.items[Math.floor(Math.random() * bot.items.length)];
  const others = bot.items.filter((e) => e.id !== answer.id).sort(() => Math.random() - 0.5).slice(0, 3);
  const choices = [answer, ...others].sort(() => Math.random() - 0.5);
  const area = $('botArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="row gap wrap">
      <span class="pill">سؤال ${bot.at + 1} / ${bot.total}</span>
      <span class="pill ok">انت ${bot.mine}</span>
      <span class="pill">🤖 ${bot.theirs}</span>
    </div>
    <div class="srs-front" dir="ltr">${esc(answer.en)}</div>
    <div class="lg-choices">${choices.map((c) => `<button class="btn lg-choice" data-id="${esc(c.id)}" dir="rtl">${esc(c.ar)}</button>`).join('')}</div>`;
  area.querySelectorAll('[data-id]').forEach((b) => {
    b.onclick = () => {
      if (b.dataset.id === answer.id) bot.mine += 1;
      else recordMistake({ correct: answer.en, given: 'اختيار غلط في تحدي البوت', prompt: answer.ar, source: 'bot' });
      if (Math.random() < bot.skill) bot.theirs += 1;
      bot.at += 1;
      nextBot();
    };
  });
}

function finishBot() {
  const win = bot.mine > bot.theirs;
  award(bot.mine * 3 + (win ? 10 : 0), 'bot');
  recordResult({ type: 'bot', score: Math.round((bot.mine / bot.total) * 100), total: bot.total, correct: bot.mine, weak: [], label: 'تحدي البوت' });
  const area = $('botArea');
  area.innerHTML = `
    <div class="status ${win ? 'ok' : 'bad'}">${win ? 'كسبت البوت 🎉' : 'البوت كسبك — جرّب تاني'} — انت ${bot.mine} · البوت ${bot.theirs}</div>
    <div class="row gap wrap mt"><button class="btn sm primary" id="botAgain">ماتش تاني</button></div>`;
  $('botAgain').onclick = startBotMatch;
}

/* ==================== 9) idioms ==================== */
const IDIOMS = [
  ['break the ice', 'يكسر الحرج ويبدأ الكلام', 'He told a joke to break the ice.'],
  ['on the same page', 'متوافقين على نفس الفهم', 'Let us make sure we are on the same page.'],
  ['a ballpark figure', 'رقم تقريبي', 'Give me a ballpark figure for the cost.'],
  ['touch base', 'نتواصل بسرعة', 'I will touch base with you tomorrow.'],
  ['in the loop', 'في الصورة / على علم', 'Keep me in the loop about the release.'],
  ['cut corners', 'ياخد طرق مختصرة على حساب الجودة', 'We cannot cut corners on testing.'],
  ['hit a snag', 'واجه عقبة', 'We hit a snag with the deployment.'],
  ['under the weather', 'تعبان شوية', 'He is a bit under the weather today.'],
  ['back to the drawing board', 'نرجع نخطط من الأول', 'The idea failed, so back to the drawing board.'],
  ['on the ball', 'منتبه وشغال كويس', 'She is really on the ball with deadlines.'],
  ['pull your weight', 'تشيل دورك في الشغل', 'Everyone has to pull their weight.'],
  ['a long shot', 'احتماله ضعيف', 'Shipping this week is a long shot.'],
  ['get the hang of it', 'تتعود عليه وتتقنه', 'You will get the hang of it after a week.'],
  ['big picture', 'الصورة الكبيرة', 'Let us look at the big picture first.'],
  ['circle back', 'نرجع للموضوع بعدين', 'Let us circle back after the demo.'],
];

let idm = null;

export function renderIdioms() {
  const host = $('idmCard');
  if (!host) return;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">تعبيرات حقيقية <em>Idioms</em></span>
      <span class="pill">${IDIOMS.length} تعبير</span>
    </div>
    <p class="muted">تعبيرات إنجليزي بتتقال في الشغل فعليًا، ومعناها الحقيقي مش ترجمتها الحرفية.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="idmStart">ابدأ التعبيرات</button>
    </div>
    <div id="idmArea" class="mt" hidden></div>`;
  $('idmStart').onclick = startIdioms;
}

export function startIdioms() {
  const pick = IDIOMS[Math.floor(Math.random() * IDIOMS.length)];
  const others = IDIOMS.filter((x) => x[0] !== pick[0]).sort(() => Math.random() - 0.5).slice(0, 3);
  const choices = [pick, ...others].sort(() => Math.random() - 0.5);
  idm = { pick, tries: 0 };
  const area = $('idmArea');
  area.hidden = false;
  area.innerHTML = `
    <div class="srs-front" dir="ltr">${esc(pick[0])}</div>
    <div class="lg-choices">${choices.map((c) => `<button class="btn lg-choice" data-m="${esc(c[1])}" dir="rtl">${esc(c[1])}</button>`).join('')}</div>
    <div id="idmFb" class="mt"></div>`;
  area.querySelectorAll('[data-m]').forEach((b) => {
    b.onclick = () => {
      const ok = b.dataset.m === pick[1];
      idm.tries += 1;
      if (ok) { award(5, 'idiom'); recordResult({ type: 'idiom', score: 100, total: 1, correct: 1, weak: [], label: 'التعبيرات' }); }
      else recordMistake({ correct: pick[1], given: b.dataset.m, prompt: pick[0], source: 'idiom' });
      $('idmFb').innerHTML = `
        <div class="status ${ok ? 'ok' : 'bad'}">${ok ? 'صح ✅' : 'لأ — المعنى: ' + esc(pick[1])}</div>
        <div class="muted mt" dir="ltr">${esc(pick[2])}</div>
        <div class="row gap wrap mt"><button class="btn sm" id="idmHear">🔊 اسمع المثال</button><button class="btn sm primary" id="idmNext">تعبير تاني</button></div>`;
      $('idmHear').onclick = () => speak(pick[2]);
      $('idmNext').onclick = startIdioms;
    };
  });
}

/* ==================== 10) word of the day ==================== */
export function wordOfTheDay() {
  const items = pool();
  if (!items.length) return null;
  const seed = dayKey().split('-').join('');
  const n = Number(seed) % items.length;
  return items[n];
}

export function renderWordOfDay() {
  const host = $('wodCard');
  if (!host) return;
  const w = wordOfTheDay();
  const st = store.state.wod || {};
  const doneToday = st.day === dayKey();
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">كلمة اليوم <em>Word of the day</em></span>
      <span class="pill">${doneToday ? 'خلصتها النهاردة ✅' : 'تحدي بسيط'}</span>
    </div>
    ${w ? `
      <div class="srs-front" dir="ltr">${esc(w.en)}</div>
      <div class="muted" dir="rtl">${esc(w.ar || '')}</div>
      <p class="muted mt">اكتب جملة إنجليزية من عندك فيها الكلمة دي${hasKey() ? ' — والـAI هيقولك لو الجملة صح' : ''}.</p>
      <textarea class="input mt" id="wodText" rows="2" dir="ltr" placeholder="Write your sentence…"></textarea>
      <div class="row gap wrap mt">
        <button class="btn primary" id="wodCheck">تحقق من جملتي</button>
        <span class="muted" id="wodStatus"></span>
      </div>
      <div id="wodFb" class="mt"></div>` : '<div class="status">محتاج كلمات في المحصلة.</div>'}`;
  const b = $('wodCheck');
  if (b) b.onclick = checkWordOfDay;
}

async function checkWordOfDay() {
  const w = wordOfTheDay();
  const text = ($('wodText')?.value || '').trim();
  if (!w || !text) { toast('اكتب جملة الأول', 'bad'); return; }
  const fb = $('wodFb');
  const hasWord = normEn(text).includes(normEn(w.en));
  if (!hasWord) { fb.innerHTML = `<div class="status bad">الجملة مفيهاش «${esc(w.en)}»</div>`; return; }
  if (!hasKey()) {
    store.state.wod = { day: dayKey(), word: w.en };
    store.save();
    award(6, 'wod');
    fb.innerHTML = '<div class="status ok">تمام، الجملة فيها الكلمة ✅ (من غير مفتاح AI مش هقدر أصحح الجرامر)</div>';
    renderWordOfDay();
    return;
  }
  const status = $('wodStatus');
  status.textContent = 'بصحح…';
  try {
    const raw = await chatText(`Correct this English sentence written by an Egyptian learner, using the word "${w.en}". Reply in Egyptian Arabic with one line of feedback and then the corrected sentence in English.\n\nSentence: ${text}`, { maxOutputTokens: 200 });
    status.textContent = '';
    store.state.wod = { day: dayKey(), word: w.en };
    store.save();
    award(8, 'wod');
    fb.innerHTML = `<div class="status">${esc(String(raw || '').slice(0, 400))}</div>`;
    renderWordOfDay();
  } catch (e) {
    status.textContent = '';
    fb.innerHTML = `<div class="status bad">${esc(e.message || 'الـAI مش راد')}</div>`;
  }
}

export function initGames2() {
  renderRoleplay();
  renderBotMatch();
  renderIdioms();
  renderWordOfDay();
}
