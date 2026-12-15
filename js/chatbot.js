// chatbot.js — the conversation partner: pick a topic, talk in English, corrections without stopping,
// and a scored summary at the end that feeds the error notebook.
import { store, esc, toast, speak, recordResult, recordMistake } from './core.js';
import { chat, chatText, hasKey } from './ai.js';
import { award } from './game.js';

const $ = (id) => document.getElementById(id);

const TOPICS = [
  { id: 'standup', label: 'ستانداب', en: 'a daily standup with your team lead' },
  { id: 'interview', label: 'انترفيو', en: 'a job interview for a software role' },
  { id: 'travel', label: 'سفر', en: 'checking in at an airport and asking for directions' },
  { id: 'small', label: 'كلام يومي', en: 'small talk with a colleague over coffee' },
  { id: 'email', label: 'إيميل', en: 'explaining a delay to a client politely' },
];

/** A rough level from what the app already knows about him. */
export function hisLevel() {
  const tests = (store.state.results || []).filter((r) => r.type === 'leveltest');
  const last = tests[0];
  const bank = (store.state.bank || []).length;
  if (last && last.level) return last.level;
  if (bank > 300) return 'B1';
  if (bank > 80) return 'A2';
  return 'A1';
}

let convo = null;

export function renderChatbot() {
  const host = $('chatCard');
  if (!host) return;
  convo = null;
  host.innerHTML = `
    <div class="chat">
      <div class="chat-top">
        <span class="av">AI</span>
        <div>
          <b>شريك المحادثة</b>
          <small>مستواك ${esc(hisLevel())} · بيرد عليك على مستواك ويصحح جنب الرسالة</small>
        </div>
        <div class="row gap" style="margin-inline-start:auto">
          <button class="btn sm" id="cbEnd" disabled>قيّمني</button>
        </div>
      </div>
      <div class="chat-chips" id="cbChips">
        ${TOPICS.map((t) => `<button class="chat-chip" data-topic="${t.id}" ${hasKey() ? '' : 'disabled'}>${esc(t.label)}</button>`).join('')}
        ${hasKey() ? '' : '<span class="muted">محتاج مفتاح AI من الإعدادات — الشرح في «ذكاء اصطناعي».</span>'}
      </div>
      <div class="chat-scroll" id="cbLog">
        <div class="empty" style="border:0;padding:26px 10px;line-height:2">
          اختار موقف من فوق وهنبدأ على طول.<br>
          <span class="muted">المواقف: ستانداب مع التيم ليد، انترفيو شغل، سفر، كلام يومي، وإيميل لعميل.</span>
        </div>
      </div>
      <div class="chat-compose">
        <input id="cbInput" dir="ltr" placeholder="اكتب بالإنجليزي…" autocomplete="off" disabled>
        <button class="btn primary" id="cbSend" disabled>ابعت</button>
      </div>
    </div>
    <div id="cbFb" class="mt"></div>`;
  host.querySelectorAll('[data-topic]').forEach((b) => { b.onclick = () => startConvo(b.dataset.topic); });
}

export function startConvo(topicId) {
  const topic = TOPICS.find((t) => t.id === topicId) || TOPICS[0];
  convo = { topic, level: hisLevel(), turns: [], startedAt: Date.now(), busy: false };
  const log = $('cbLog');
  if (!log) return;
  log.innerHTML = '';
  document.querySelectorAll('#cbChips [data-topic]').forEach((b) => {
    b.classList.toggle('chat-chip-on', b.dataset.topic === topic.id);
    b.style.borderColor = b.dataset.topic === topic.id ? 'var(--ac)' : '';
    b.style.background = b.dataset.topic === topic.id ? 'color-mix(in srgb, var(--ac) 16%, var(--card2))' : '';
  });
  const opening = `Hi! Let's practise ${topic.en}. I'll start: tell me a little about your day, and what you are working on this week.`;
  pushBubble('ai', opening);
  convo.turns.push({ role: 'ai', text: opening });
  const input = $('cbInput');
  const send = $('cbSend');
  const endBtn = $('cbEnd');
  input.disabled = false;
  send.disabled = false;
  if (endBtn) endBtn.disabled = false;
  send.onclick = sendConvo;
  input.onkeydown = (e) => { if (e.key === 'Enter') sendConvo(); };
  if (endBtn) endBtn.onclick = endConvo;
  setTimeout(() => input.focus(), 60);
}

function pushBubble(who, text, extraHtml = '') {
  const log = $('cbLog');
  if (!log) return;
  const el = document.createElement('div');
  el.className = 'msg ' + who;
  el.innerHTML = `
    <div>
      <div class="who">${who === 'me' ? 'انت' : 'PARTNER'}</div>
      <div class="bub"><span dir="ltr">${esc(text)}</span>${extraHtml}</div>
    </div>`;
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
  return el;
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

const SYSTEM = (level, topic) => `You are an English conversation partner for an Egyptian Arabic speaker at level ${level}. `
  + `Scenario: ${topic}. Keep your replies short (1-3 sentences), natural, and at that level. Always answer in character, then silently evaluate his last message.\n`
  + 'Reply with JSON only, no markdown:\n'
  + '{"reply":"<your English reply>","correction":{"original":"<his exact wrong fragment>","fixed":"<corrected fragment>","note":"<one short line in Egyptian Arabic>"},"words":[{"en":"<a useful word you used>","ar":"<its Egyptian Arabic meaning>"}]}\n'
  + 'If his message needs no correction, set "correction": null. Never lecture; one correction at most.';

async function sendConvo() {
  if (!convo || convo.busy) return;
  const inp = $('cbInput');
  const text = inp.value.trim();
  if (!text) return;
  inp.value = '';
  pushBubble('me', text);
  convo.turns.push({ role: 'me', text });
  convo.busy = true;
  const fb = $('cbFb');
  fb.innerHTML = '';
  typingOn(true);
  try {
    const history = convo.turns.slice(-10).map((t) => `${t.role === 'me' ? 'LEARNER' : 'PARTNER'}: ${t.text}`).join('\n');
    const raw = await chatText(`${SYSTEM(convo.level, convo.topic.en)}\n\nConversation:\n${history}`, { maxOutputTokens: 400 });
    const parsed = parseJsonLoose(raw);
    const reply = (parsed && parsed.reply) || String(raw || '').slice(0, 300);
    const corr = parsed && parsed.correction;
    typingOn(false);
    const fixHtml = (corr && corr.fixed)
      ? `<div class="fix"><b>تصحيح:</b> <s dir="ltr">${esc(corr.original || '')}</s> → <b dir="ltr">${esc(corr.fixed)}</b>${corr.note ? `<small>${esc(corr.note)}</small>` : ''}</div>`
      : '';
    pushBubble('ai', reply, fixHtml);
    convo.turns.push({ role: 'ai', text: reply });
    if (corr && corr.fixed) {
      recordMistake({ correct: corr.fixed, given: corr.original || text, prompt: convo.topic.label, source: 'chat' });
    }
    if (Array.isArray(parsed && parsed.words) && parsed.words.length) {
      convo.words = (convo.words || []).concat(parsed.words.filter((w) => w && w.en));
    }
    award(1, 'chat');
  } catch (e) {
    typingOn(false);
    fb.innerHTML = `<div class="status bad">${esc(e.message || 'الـAI مش راد')}</div>`;
  } finally {
    convo.busy = false;
    const inp = $('cbInput');
    if (inp && !inp.disabled) inp.focus();
  }
}

function parseJsonLoose(raw) {
  const s = String(raw || '').replace(/```json/gi, '').replace(/```/g, '');
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
}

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
        import('./core.js').then(({ addToBank }) => {
          addToBank({ kind: 'word', en: w.en, ar: w.ar, category: 'من المحادثة', source: 'chat' });
          if (store.state.bank.length > before) n += 1;
        });
      }
      store.save();
      toast('الكلمات اتضافت');
      addBtn.disabled = true;
    };
    $('cbNew').onclick = renderChatbot;
    convo = null;
  } catch (e) {
    fb.innerHTML = `<div class="status bad">${esc(e.message || 'التقييم فشل')}</div>`;
  }
}

export function initChatbot() {
  renderChatbot();
}
