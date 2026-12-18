// chatbot.js — محادثة تقنية: the AI holds a technical conversation in English.
// Every AI turn shows the English sentence, its Arabic meaning under it, and the
// important words with their meanings; his own sentence comes back with the Arabic
// meaning of what he wrote. The thread stays, the topic can change, and the level
// can go up or down without starting over.
import { store, addToBank, esc, toast, speak, recordResult, recordMistake } from './core.js';
import { chatText, hasKey, currentConfig, providerLabel, aiErrorReport } from './ai.js';
import { award } from './game.js';
import { setNext } from './keyboard.js';
import * as keysound from './keysound.js';

const $ = (id) => document.getElementById(id);

const TOPICS = [
  { id: 'code', label: 'كود وبرمجة', en: 'writing and reviewing code: functions, clear names, and small refactors' },
  { id: 'debug', label: 'إصلاح الأخطاء', en: 'debugging a bug step by step: reading the error, the logs, and narrowing the cause' },
  { id: 'api', label: 'APIs وقواعد بيانات', en: 'REST APIs, endpoints, status codes, and reading and writing rows in a database' },
  { id: 'git', label: 'Git وتعاون', en: 'branches, commits, pull requests, and review comments with a teammate' },
  { id: 'system', label: 'تصميم الأنظمة', en: 'how a small system fits together: client, server, database, cache, and queues' },
  { id: 'interview', label: 'انترفيو تقني', en: 'a technical job interview: explaining a project you built and how it works' },
  { id: 'standup', label: 'ستانداب', en: 'a daily standup: what you did yesterday, what you do today, and what is blocking you' },
  { id: 'tests', label: 'اختبارات', en: 'unit tests: what to test first, and why a test fails' },
];
const LEVELS = ['A1', 'A2', 'B1', 'B2'];
const LEVEL_AR = { A1: 'مبتدئ خالص', A2: 'مبتدئ', B1: 'متوسط', B2: 'متقدم' };

/** A rough level from what the app already knows about him. */
export function hisLevel() {
  const tests = (store.state.results || []).filter((r) => r.type === 'leveltest');
  const last = tests[0];
  const bank = (store.state.bank || []).length;
  if (last && last.level && LEVELS.includes(last.level)) return last.level;
  if (bank > 300) return 'B1';
  if (bank > 80) return 'A2';
  return 'A1';
}

let convo = null;

/* ---------------- the screen ---------------- */
export function renderChatbot() {
  const host = $('chatCard');
  if (!host) return;
  convo = null;
  const cfg = currentConfig();
  host.innerHTML = `
    <div class="chat">
      <div class="chat-top">
        <span class="av">AI</span>
        <div>
          <b>محادثة تقنية <em>Technical chat</em></b>
          <small id="cbWho">${hasKey() ? esc(providerLabel(cfg.provider)) + (cfg.model ? ' · ' + esc(cfg.model) : '') : 'مفيش مفتاح — المحادثة محتاجة مفتاح'}</small>
        </div>
        <div class="row gap wrap" style="margin-inline-start:auto">
          <span class="pill" id="cbLevel">${esc(LEVEL_AR[hisLevel()])} · ${esc(hisLevel())}</span>
          <button class="btn sm" id="cbEasier" ${hasKey() ? '' : 'disabled'}>أسهل</button>
          <button class="btn sm" id="cbHarder" ${hasKey() ? '' : 'disabled'}>أصعب</button>
          <button class="btn sm" id="cbEnd" disabled>قيّمني</button>
        </div>
      </div>
      <div class="chat-chips" id="cbChips">
        ${TOPICS.map((t) => `<button class="chat-chip" data-topic="${t.id}">${esc(t.label)}</button>`).join('')}
      </div>
      ${hasKey() ? '' : '<div class="chat-note">مفيش مفتاح محفوظ: المحادثة شغالة من مكتبة البرنامج — ردود جاهزة بالإنجليزي ومعاها العربي وكلمات تحفظها، والكيبورد بيعلّمك الحرف اللي جاي. للردود بالذكاء الاصطناعي حط مفتاح Gemini من «الإعدادات».</div>'}
      <div class="chat-scroll" id="cbLog">
        <div class="empty" style="border:0;padding:26px 10px;line-height:2">
          اختار موضوع تقني من فوق، والـAI هيبدأ المحادثة بالإنجليزي.<br>
          <span class="muted">كل رد بيجيلك بالإنجليزي وتحته معناه بالعربي، ومعاه أهم الكلمات ومعانيها. وانت بترد بالإنجليزي، وبنجيب معنى اللي كتبته كمان.</span>
        </div>
      </div>
      <div class="chat-help" id="cbHelp" hidden>
        <div class="chat-help-top">
          <span class="chat-help-k">الجملة اللي بنساعدك تكتبها</span>
          <button class="btn sm" id="cbHelpToggle">اكتب براحتي</button>
        </div>
        <div class="chat-target" id="cbTarget" dir="ltr"></div>
        <div class="chat-word" id="cbWord" dir="ltr"></div>
      </div>
      <div class="chat-compose">
        <input id="cbInput" dir="ltr" data-kb="on" placeholder="اكتب ردك بالإنجليزي…" autocomplete="off" spellcheck="false">
        <button class="btn primary" id="cbSend">ابعت</button>
      </div>
    </div>
    <div id="cbFb" class="mt"></div>`;
  host.querySelectorAll('[data-topic]').forEach((b) => { b.onclick = () => startConvo(b.dataset.topic); });
  const easier = $('cbEasier');
  const harder = $('cbHarder');
  if (easier) easier.onclick = () => shiftLevel(-1);
  if (harder) harder.onclick = () => shiftLevel(1);
  // the card is rebuilt on «محادثة جديدة», so the composer is wired here
  const send = $('cbSend');
  const input = $('cbInput');
  const end = $('cbEnd');
  if (send) send.onclick = sendConvo;
  if (input) {
    input.onkeydown = (e) => { if (e.key === 'Enter') sendConvo(); };
    input.oninput = () => { paintHelp(); noteKeySound(); };
    input.onblur = () => setNext(null);
  }
  const tog = $('cbHelpToggle');
  if (tog) tog.onclick = () => {
    chatHelp.free = !chatHelp.free;
    tog.textContent = chatHelp.free ? 'ساعدني في الكتابة' : 'اكتب براحتي';
    paintHelp();
  };
  if (end) end.onclick = endConvo;
}


/* ---------------- typing help: the next letter, and where he stands ---------------- */
const chatHelp = { target: '', free: false };

/** The sentence he is being helped to write: the partner's last English line. */
export function setChatTarget(text) {
  lastTyped = '';
  chatHelp.target = String(text || '').replace(/\s+/g, ' ').trim();
  chatHelp.free = false;
  const tog = $('cbHelpToggle');
  if (tog) tog.textContent = 'اكتب براحتي';
  paintHelp();
}

const isLetter = (c) => /[a-z]/i.test(c);

/* a right letter gets a small rising pair, a wrong one a low buzz — never on a delete */
let lastTyped = '';
function noteKeySound() {
  const input = $('cbInput');
  if (!input || chatHelp.free || !chatHelp.target) return;
  const typed = input.value;
  if (typed.length <= lastTyped.length) { lastTyped = typed; return; }
  const added = typed[typed.length - 1];
  lastTyped = typed;
  if (!isLetter(added)) return;
  const tw = chatHelp.target.split(' ');
  const wordIdx = Math.min(typed.split(' ').length - 1, tw.length - 1);
  const targetWord = tw[wordIdx] || '';
  const pos = typed.split(' ').pop().length - 1;
  if (pos < 0 || pos >= targetWord.length) return;
  if (added.toLowerCase() === targetWord[pos].toLowerCase()) keysound.right();
  else keysound.wrong();
}

function paintHelp() {
  const host = $('cbHelp');
  const input = $('cbInput');
  if (!host || !input) return;
  const target = chatHelp.target;
  if (!target || chatHelp.free) {
    host.hidden = true;
    setNext(null);
    return;
  }
  host.hidden = false;
  const typed = input.value;
  const tw = target.split(' ');
  const meWords = typed.split(' ');
  const wordIdx = Math.min(meWords.length - 1, tw.length - 1);
  const meWord = typed.endsWith(' ') ? '' : (meWords[meWords.length - 1] || '');
  const targetWord = tw[wordIdx] || '';

  // the full sentence: words already written, the word in progress, the rest
  const tEl = $('cbTarget');
  if (tEl) {
    tEl.innerHTML = tw.map((w, i) => {
      const cls = i < wordIdx ? 'done' : (i === wordIdx ? 'now' : '');
      return `<span class="ct-word ${cls}">${esc(w)}</span>`;
    }).join(' ');
  }

  // the word in progress, spelled out: typed letters coloured, the rest as slots
  const wEl = $('cbWord');
  let nextCh = null;
  if (wEl) {
    if (!targetWord) {
      wEl.innerHTML = '<span class="cw-done">كتبت الجملة كلها — ابعت لما تحب</span>';
    } else {
      const letters = [...targetWord];
      wEl.innerHTML = letters.map((ch, i) => {
        const mine = meWord[i];
        if (mine == null) {
          if (nextCh == null && isLetter(ch)) nextCh = ch;
          return `<span class="cw-cell slot">${isLetter(ch) ? '' : esc(ch)}</span>`;
        }
        const ok = mine.toLowerCase() === ch.toLowerCase();
        return `<span class="cw-cell ${ok ? 'ok' : 'bad'}">${esc(mine)}</span>`;
      }).join('');
      const left = letters.length - meWord.length;
      if (left > 0) wEl.insertAdjacentHTML('beforeend', `<span class="cw-left">فاضل ${left} حرف</span>`);
    }
  }
  // the hotspot follows the word he is on, and never fights him: a divergence just
  // drops the hint instead of blocking or marking the message
  const diverged = meWord.length > 0 && !targetWord.toLowerCase().startsWith(meWord.toLowerCase());
  setNext(diverged ? null : nextCh);
}

/* ---------------- the conversation ---------------- */
export async function startConvo(topicId) {
  const topic = TOPICS.find((t) => t.id === topicId) || TOPICS[0];
  const log = $('cbLog');
  // a topic switch in the middle of a thread keeps the thread: the AI is told
  // the new subject and carries on from what he already said
  if (convo && convo.turns.length && !convo.busy) {
    convo.topic = topic;
    paintChips();
    sysLine(`موضوع جديد: ${topic.label} — نكمل من نفس المحادثة.`);
    if (log) log.scrollTop = log.scrollHeight;
    return;
  }
  const keepLevel = convo ? convo.level : hisLevel();
  convo = { topic, level: keepLevel, turns: [], busy: false, words: [] };
  log.innerHTML = '';
  paintChips();
  paintLevel();
  const endBtn = $('cbEnd');
  if (endBtn) endBtn.disabled = false;
  $('cbInput').disabled = false;
  $('cbSend').disabled = false;
  $('cbFb').innerHTML = '';
  sysLine(`موضوع: ${topic.label}`);
  typingOn(true);
  if (!hasKey()) {
    setTimeout(() => { typingOn(false); offlineAdd(); }, 400);
    return;
  }
  try {
    const parsed = await callAI({ opening: true });
    typingOn(false);
    addAITurn(parsed);
  } catch (e) {
    typingOn(false);
    showError(e);
  }
}

function paintChips() {
  document.querySelectorAll('#cbChips [data-topic]').forEach((b) => {
    const on = !!convo && b.dataset.topic === convo.topic.id;
    b.classList.toggle('chat-chip-on', on);
    b.style.borderColor = on ? 'var(--ac)' : '';
    b.style.background = on ? 'color-mix(in srgb, var(--ac) 16%, var(--card2))' : '';
  });
}

function paintLevel() {
  const el = $('cbLevel');
  if (!el || !convo) return;
  el.textContent = `${LEVEL_AR[convo.level] || ''} · ${convo.level}`;
}

function shiftLevel(step) {
  if (!convo) return;
  const i = LEVELS.indexOf(convo.level);
  const next = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, (i < 0 ? 1 : i) + step))];
  if (next === convo.level) {
    toast(step > 0 ? 'ده أعلى مستوى' : 'ده أقل مستوى', 'bad');
    return;
  }
  convo.level = next;
  paintLevel();
  sysLine(`المستوى بقى ${LEVEL_AR[next]} (${next}) — الردود الجاية على المستوى ده.`);
}

function noKey() {
  const log = $('cbLog');
  if (!log) return;
  log.innerHTML = '<div class="chat-note bad-note"><b>المحادثة محتاجة مفتاح Gemini.</b><br>'
    + 'مفيش مفتاح محفوظ دلوقتي، ومش هخترع رد من دماغي. حط المفتاح من «الإعدادات» واضغط «اختبر المفتاح»، وبعدها ارجع هنا واختار موضوع.</div>';
}

function showError(err) {
  const r = aiErrorReport(err);
  const fb = $('cbFb');
  if (!fb) return;
  fb.innerHTML = '<div class="status bad"><div class="errLead">مش قادر أكمل المحادثة — ده رد المزوّد:</div>'
    + `<div class="errBox"><div class="errHead">${esc(r.title)}</div>`
    + (r.message ? `<div class="errMsg" dir="ltr">${esc(r.message)}</div>` : '')
    + (r.hint ? `<div class="errHint">💡 ${esc(r.hint)}</div>` : '')
    + '</div></div>';
}

const SYSTEM = () => {
  const level = convo.level;
  const topic = convo.topic.en;
  return [
    'You are an English conversation partner for an Egyptian Arabic speaker who works in software.',
    `Level: ${level} (${LEVEL_AR[level]}). Keep your English at that level: short sentences, common words.`,
    `Topic: ${topic}. Stay on this topic. Build on what he just said, and end with one short question so the conversation keeps going.`,
    'Never restart the conversation, never greet him again after the first turn, and never change the subject yourself.',
    'Reply with JSON only, no markdown fences:',
    '{"reply":"<your English reply, 1-3 short sentences>","reply_ar":"<natural Egyptian Arabic meaning of your reply>",'
      + '"your_ar":"<Egyptian Arabic meaning of his last message; empty string on the first turn>",'
      + '"words":[{"en":"<a word or short phrase you used>","ar":"<its Egyptian Arabic meaning>"}],'
      + '"correction":{"original":"<his exact wrong fragment>","fixed":"<corrected fragment>","note":"<one short line in Egyptian Arabic>"}}',
    'Give 3 to 5 items in "words", taken from your own reply only, the ones a learner should know.',
    'If his message needs no correction, set "correction": null. One correction at most, never a lecture.',
  ].join('\n');
};

async function callAI({ opening = false } = {}) {
  const history = convo.turns.slice(-12)
    .map((t) => `${t.role === 'me' ? 'LEARNER' : 'PARTNER'}: ${t.text}`)
    .join('\n');
  const prompt = opening
    ? `${SYSTEM()}\n\nThere is no conversation yet. Open it: one short greeting and your first question about the topic. Set "your_ar" to "".`
    : `${SYSTEM()}\n\nConversation so far:\n${history}\n\nReply to his last message.`;
  const raw = await chatText(prompt, { maxOutputTokens: 700, temperature: 0.7 });
  const parsed = parseJsonLoose(raw);
  if (!parsed || !parsed.reply) {
    throw new Error('الرد مش JSON مفهوم: ' + String(raw || '').slice(0, 140));
  }
  return parsed;
}

/* ---------------- without a key: a real conversation from the app's own library ---------------- */
/* Four exchanges per topic, English + Egyptian Arabic, with three words to save.
   Not an AI answer — a rehearsal he can still type through, with the keyboard. */
const OFFLINE = {
  work: [
    { en: 'Morning! What did you work on yesterday?', ar: 'صباح الخير! اشتغلت على إيه امبارح؟',
      words: [{ en: 'work on', ar: 'يشتغل على' }, { en: 'yesterday', ar: 'امبارح' }, { en: 'morning', ar: 'الصبح' }] },
    { en: 'Nice. Do you have any blockers today?', ar: 'حلو. عندك حاجة واقفة معاك النهاردة؟',
      words: [{ en: 'blocker', ar: 'حاجة واقفة' }, { en: 'today', ar: 'النهاردة' }, { en: 'nice', ar: 'لطيف' }] },
    { en: 'Good. When will you finish the task?', ar: 'تمام. هتخلّص المهمة امتى؟',
      words: [{ en: 'finish', ar: 'يخلّص' }, { en: 'task', ar: 'مهمة' }, { en: 'when', ar: 'امتى' }] },
    { en: 'Thanks for the update. Anything else?', ar: 'شكرًا على التحديث. فيه حاجة تانية؟',
      words: [{ en: 'update', ar: 'تحديث' }, { en: 'anything', ar: 'أي حاجة' }, { en: 'thanks', ar: 'شكرًا' }] },
  ],
  interview: [
    { en: 'Tell me a little about yourself.', ar: 'احكيلي شوية عن نفسك.',
      words: [{ en: 'yourself', ar: 'نفسك' }, { en: 'little', ar: 'شوية' }, { en: 'tell', ar: 'يحكي' }] },
    { en: 'What is your strongest skill?', ar: 'إيه أقوى مهارة عندك؟',
      words: [{ en: 'skill', ar: 'مهارة' }, { en: 'strongest', ar: 'الأقوى' }, { en: 'what', ar: 'إيه' }] },
    { en: 'Why do you want this job?', ar: 'ليه عايز الشغلانة دي؟',
      words: [{ en: 'job', ar: 'شغلانة' }, { en: 'want', ar: 'عايز' }, { en: 'why', ar: 'ليه' }] },
    { en: 'Do you have any questions for me?', ar: 'عندك أي أسئلة ليّا؟',
      words: [{ en: 'questions', ar: 'أسئلة' }, { en: 'for me', ar: 'ليّا' }, { en: 'have', ar: 'عندك' }] },
  ],
  travel: [
    { en: 'Where are you travelling next?', ar: 'هتسافر فين بعد كده؟',
      words: [{ en: 'travelling', ar: 'مسافر' }, { en: 'where', ar: 'فين' }, { en: 'next', ar: 'بعد كده' }] },
    { en: 'How long is the flight?', ar: 'الرحلة قد إيه؟',
      words: [{ en: 'flight', ar: 'رحلة جوية' }, { en: 'how long', ar: 'قد إيه' }, { en: 'the', ar: 'الـ' }] },
    { en: 'Have you booked the hotel yet?', ar: 'حجزت الفندق لسه؟',
      words: [{ en: 'booked', ar: 'حجز' }, { en: 'hotel', ar: 'فندق' }, { en: 'yet', ar: 'لسه' }] },
    { en: 'Do not forget your passport.', ar: 'متنساش جواز السفر.',
      words: [{ en: 'forget', ar: 'ينسى' }, { en: 'passport', ar: 'جواز سفر' }, { en: 'your', ar: 'بتاعك' }] },
  ],
  meeting: [
    { en: 'Can we start the meeting now?', ar: 'نقدر نبدأ الاجتماع دلوقتي؟',
      words: [{ en: 'meeting', ar: 'اجتماع' }, { en: 'start', ar: 'يبدأ' }, { en: 'now', ar: 'دلوقتي' }] },
    { en: 'Could you share your screen?', ar: 'تقدر تشيّر شاشتك؟',
      words: [{ en: 'share', ar: 'يشارك' }, { en: 'screen', ar: 'شاشة' }, { en: 'could', ar: 'تقدر' }] },
    { en: 'Let us take that offline.', ar: 'خلينا نكمّل ده برة الاجتماع.',
      words: [{ en: 'offline', ar: 'برة الاجتماع' }, { en: 'take', ar: 'ياخد' }, { en: 'let us', ar: 'خلينا' }] },
    { en: 'I will send the notes after the call.', ar: 'هبعت الملاحظات بعد المكالمة.',
      words: [{ en: 'notes', ar: 'ملاحظات' }, { en: 'send', ar: 'يبعت' }, { en: 'call', ar: 'مكالمة' }] },
  ],
  code: [
    { en: 'What does this function do?', ar: 'الدالة دي بتعمل إيه؟',
      words: [{ en: 'function', ar: 'دالة' }, { en: 'does', ar: 'بتعمل' }, { en: 'this', ar: 'دي' }] },
    { en: 'The build is failing on the last step.', ar: 'البناء بيفشل في الخطوة الأخيرة.',
      words: [{ en: 'failing', ar: 'بيفشل' }, { en: 'build', ar: 'بناء' }, { en: 'step', ar: 'خطوة' }] },
    { en: 'Did you push the fix to main?', ar: 'رفعت التصليح على main؟',
      words: [{ en: 'push', ar: 'يرفع' }, { en: 'fix', ar: 'تصليح' }, { en: 'main', ar: 'الفرع الرئيسي' }] },
    { en: 'Add a test before you merge it.', ar: 'ضيف تست قبل ما تدمجه.',
      words: [{ en: 'merge', ar: 'يدمج' }, { en: 'test', ar: 'تست' }, { en: 'before', ar: 'قبل' }] },
  ],
  food: [
    { en: 'What are you having for lunch?', ar: 'هتاكل إيه على الغدا؟',
      words: [{ en: 'lunch', ar: 'غدا' }, { en: 'having', ar: 'هتاكل' }, { en: 'what', ar: 'إيه' }] },
    { en: 'This place has great coffee.', ar: 'المكان ده قهوته جامدة.',
      words: [{ en: 'place', ar: 'مكان' }, { en: 'coffee', ar: 'قهوة' }, { en: 'great', ar: 'جامد' }] },
    { en: 'Can I get the bill, please?', ar: 'الحساب لو سمحت؟',
      words: [{ en: 'bill', ar: 'حساب' }, { en: 'please', ar: 'لو سمحت' }, { en: 'get', ar: 'يجيب' }] },
    { en: 'I would like it without sugar.', ar: 'عايزها من غير سكر.',
      words: [{ en: 'without', ar: 'من غير' }, { en: 'sugar', ar: 'سكر' }, { en: 'would like', ar: 'عايز' }] },
  ],
};

function offlineTurn() {
  const id = convo && convo.topic ? convo.topic.id : 'work';
  const pool = OFFLINE[id] || OFFLINE.work;
  const used = convo.turns.filter((t) => t.role === 'ai').length;
  return pool[Math.min(used, pool.length - 1)];
}

function offlineAdd() {
  const t = offlineTurn();
  addAITurn({ reply: t.en, reply_ar: t.ar, words: t.words });
}

async function sendConvo() {
  if (!convo || convo.busy) return;
  if (!hasKey()) {
    /* no key: he still types, and the partner answers from the built-in library */
    const inp0 = $('cbInput');
    const text0 = inp0.value.trim();
    if (!text0) return;
    inp0.value = '';
    setNext(null);
    convo.turns.push({ role: 'me', text: text0, ar: '' });
    pushMe({ role: 'me', text: text0, ar: '' });
    convo.busy = true;
    typingOn(true);
    setTimeout(() => {
      typingOn(false);
      offlineAdd();
      convo.busy = false;
      if ($('cbInput') && !$('cbInput').disabled) $('cbInput').focus();
    }, 450);
    return;
  }
  const inp = $('cbInput');
  const text = inp.value.trim();
  if (!text) return;
  inp.value = '';
  setNext(null);
  $('cbFb').innerHTML = '';
  const meTurn = { role: 'me', text, ar: '' };
  convo.turns.push(meTurn);
  const meEl = pushMe(meTurn);
  convo.busy = true;
  typingOn(true);
  try {
    const parsed = await callAI();
    typingOn(false);
    meTurn.ar = String(parsed.your_ar || '').trim();
    paintMeArabic(meEl, meTurn.ar);
    addAITurn(parsed, meTurn);
    award(1, 'chat');
  } catch (e) {
    typingOn(false);
    showError(e);
  } finally {
    convo.busy = false;
    if ($('cbInput') && !$('cbInput').disabled) $('cbInput').focus();
  }
}

function addAITurn(parsed, meTurn) {
  const turn = {
    role: 'ai',
    text: String(parsed.reply || '').trim(),
    ar: String(parsed.reply_ar || '').trim(),
    words: Array.isArray(parsed.words) ? parsed.words.filter((w) => w && w.en).slice(0, 6) : [],
  };
  convo.turns.push(turn);
  convo.words = (convo.words || []).concat(turn.words);
  const corr = parsed.correction;
  const fixHtml = (corr && corr.fixed)
    ? `<div class="fix"><b>تصحيح:</b> <s dir="ltr">${esc(corr.original || '')}</s> → <b dir="ltr">${esc(corr.fixed)}</b>${corr.note ? `<small>${esc(corr.note)}</small>` : ''}</div>`
    : '';
  if (corr && corr.fixed && meTurn) {
    recordMistake({ correct: corr.fixed, given: corr.original || meTurn.text, prompt: convo.topic.label, source: 'chat' });
  }
  pushAI(turn, fixHtml);
  setChatTarget(turn.text);
}

/* ---------------- the bubbles ---------------- */
function sysLine(text) {
  const log = $('cbLog');
  if (!log) return;
  const el = document.createElement('div');
  el.className = 'sysline';
  el.textContent = text;
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
}

function pushAI(turn, extraHtml = '') {
  const log = $('cbLog');
  if (!log) return;
  const el = document.createElement('div');
  el.className = 'msg ai';
  el.innerHTML = `
    <div>
      <div class="who">PARTNER</div>
      <div class="bub">
        <div class="bub-en" dir="ltr">${esc(turn.text)}</div>
        ${turn.ar ? `<div class="bub-ar">${esc(turn.ar)}</div>` : ''}
        ${turn.words.length ? `<div class="kw-list">${turn.words.map((w) => kwHtml(w)).join('')}</div>` : ''}
        <div class="row gap wrap mt">
          <button class="btn sm" data-say="${esc(turn.text)}">🔊 اسمع</button>
        </div>
        ${extraHtml}
      </div>
    </div>`;
  el.querySelector('[data-say]').onclick = () => speak(turn.text);
  el.querySelectorAll('[data-kw]').forEach((b) => {
    b.onclick = () => {
      const before = store.state.bank.length;
      addToBank({ kind: 'word', en: b.dataset.kw, ar: b.dataset.ar, category: 'من المحادثة', source: 'chat' });
      if (store.state.bank.length > before) {
        b.classList.add('saved');
        b.querySelector('.kw-plus').textContent = '✓';
        toast('اتحفظت في المحصلة', 'ok');
        if (window.__refreshBank) window.__refreshBank();
      } else {
        b.classList.add('saved');
        b.querySelector('.kw-plus').textContent = '✓';
        toast('كانت موجودة في المحصلة', 'bad');
      }
    };
  });
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
}

function kwHtml(w) {
  return `<button class="kw" data-kw="${esc(w.en)}" data-ar="${esc(w.ar || '')}" title="احفظها في المحصلة">`
    + `<b dir="ltr">${esc(w.en)}</b><span>${esc(w.ar || '')}</span><i class="kw-plus">+</i></button>`;
}

function pushMe(turn) {
  const log = $('cbLog');
  if (!log) return null;
  const el = document.createElement('div');
  el.className = 'msg me';
  el.innerHTML = `
    <div>
      <div class="who">انت</div>
      <div class="bub">
        <div class="bub-en" dir="ltr">${esc(turn.text)}</div>
        <div class="bub-ar muted">بجيب المعنى…</div>
      </div>
    </div>`;
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

function paintMeArabic(el, ar) {
  if (!el) return;
  const box = el.querySelector('.bub-ar');
  if (!box) return;
  box.textContent = ar || 'مفيش معنى رجع من الموديل';
  box.classList.toggle('muted', !ar);
}

function typingOn(on) {
  const log = $('cbLog');
  if (!log) return;
  const old = log.querySelector('.msg.typing');
  if (old) old.remove();
  if (!on) return;
  const el = document.createElement('div');
  el.className = 'msg ai typing';
  el.innerHTML = '<div class="bub" style="padding:6px 10px"><div class="chat-typing"><i></i><i></i><i></i></div></div>';
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
}

function parseJsonLoose(raw) {
  const s = String(raw || '').replace(/```json/gi, '').replace(/```/g, '');
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
}

/* ---------------- scoring, when he asks for it ---------------- */
async function endConvo() {
  if (!convo) return;
  const mine = convo.turns.filter((t) => t.role === 'me');
  if (mine.length < 2) { toast('اتكلم شوية الأول (رسالتين على الأقل)', 'bad'); return; }
  const fb = $('cbFb');
  fb.innerHTML = '<span class="muted">بقيّم المحادثة…</span>';
  try {
    const transcript = convo.turns.map((t) => `${t.role === 'me' ? 'LEARNER' : 'PARTNER'}: ${t.text}`).join('\n');
    const raw = await chatText(
      `Evaluate this English conversation practice for an Egyptian Arabic speaker at level ${convo.level}. `
      + 'Reply with JSON only: {"score":<0-100>,"summary":"<2 lines in Egyptian Arabic>","strengths":["<in Arabic>"],"weak":["<specific English structures or words to work on>"],"next":["<3 concrete next steps in Arabic>"]}\n\n'
      + transcript.slice(0, 4000),
      { maxOutputTokens: 700 },
    );
    const ev = parseJsonLoose(raw) || { score: 60, summary: String(raw || '').slice(0, 200), strengths: [], weak: [], next: [] };
    const score = Math.max(0, Math.min(100, Number(ev.score) || 0));
    award(Math.round(score / 10), 'chat-eval');
    recordResult({ type: 'chat', score, total: mine.length, correct: mine.length, weak: ev.weak || [], label: 'محادثة ' + convo.topic.label });
    (ev.weak || []).slice(0, 5).forEach((w) => recordMistake({ correct: String(w), given: '', prompt: 'محادثة ' + convo.topic.label, source: 'chat-eval' }));
    const words = convo.words || [];
    fb.innerHTML = `
      <div class="status ${score >= 75 ? 'ok' : score >= 50 ? '' : 'bad'}">
        <b>${score}/100</b> — ${esc(ev.summary || '')}
      </div>
      ${(ev.strengths || []).length ? `<div class="mt"><b>نقط قوة:</b> ${(ev.strengths || []).map((s) => `<span class="chip">${esc(s)}</span>`).join(' ')}</div>` : ''}
      ${(ev.weak || []).length ? `<div class="mt"><b>يتظبط:</b> ${(ev.weak || []).map((s) => `<span class="chip bad-chip">${esc(s)}</span>`).join(' ')}</div>` : ''}
      ${(ev.next || []).length ? `<div class="mt"><b>الخطوة الجاية:</b><ul class="plan-list">${(ev.next || []).map((s) => `<li><span class="plan-ico">•</span><span class="plan-txt">${esc(s)}</span></li>`).join('')}</ul></div>` : ''}
      ${words.length ? `<div class="mt"><b>كلمات جديدة من المحادثة:</b> ${words.slice(0, 8).map((w) => `<span class="chip">${esc(w.en)}</span>`).join(' ')}</div>
        <div class="row gap wrap mt"><button class="btn sm" id="cbAddWords">أضفهم للمحصلة</button></div>` : ''}
      <div class="row gap wrap mt"><button class="btn sm primary" id="cbNew">محادثة جديدة</button></div>`;
    const addBtn = $('cbAddWords');
    if (addBtn) addBtn.onclick = () => {
      let n = 0;
      for (const w of words.slice(0, 20)) {
        const before = store.state.bank.length;
        addToBank({ kind: 'word', en: w.en, ar: w.ar, category: 'من المحادثة', source: 'chat' });
        if (store.state.bank.length > before) n += 1;
      }
      store.save();
      if (window.__refreshBank) window.__refreshBank();
      toast(`اتضاف ${n} كلمة`);
      addBtn.disabled = true;
    };
    $('cbNew').onclick = renderChatbot;
  } catch (e) {
    fb.innerHTML = `<div class="status bad">${esc(e.message || 'التقييم فشل')}</div>`;
  }
}

export function initChatbot() {
  renderChatbot();
}
