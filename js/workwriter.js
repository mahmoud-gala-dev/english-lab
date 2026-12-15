// workwriter.js — «كاتب الشغل»: he writes the English himself (PR comment, standup, client
// email, bug report, review request), gets scored against a rubric, sees what to fix and a
// model answer. With a key the model grades and rewrites; without one the rubric is local.
import { store, esc, toast, recordResult, recordMistake } from './core.js';
import { hasKey, chatText } from './ai.js';
import { award } from './game.js';

const $ = (id) => document.getElementById(id);

const SCENARIOS = [
  {
    id: 'pr',
    name: 'تعليق على PR',
    brief: 'راجع كود زميلك، وقل له إن فيه مشكلة في معالجة الأخطاء، واقترح إنه يضيف اختبار للحالة دي.',
    must: ['could you', 'I noticed', 'suggest', 'test', 'error handling'],
    model: 'Thanks for the PR. I noticed the error handling path does not cover empty responses - could you add a test for that case before we merge?',
    tips: ['ابدأ بشكر قصير', 'قول الملاحظة بجملة واحدة واضحة', 'اقترح الخطوة الجاية كسؤال'],
  },
  {
    id: 'standup',
    name: 'تحديث ستاند أب',
    brief: 'قول في الستاند أب: خلصت صفحة تسجيل الدخول، النهاردة هشتغل على التستات، ومحتاج مراجعة من التيم ليد.',
    must: ['yesterday', 'today', 'blocked', 'need', 'review'],
    model: 'Yesterday I finished the login page. Today I am writing the tests for it. I am not blocked, but I need a review from the team lead before I merge.',
    tips: ['ماضي للأمس، حاضر/مستقبل للنهاردة', 'قول لو فيه عائق', 'اطلب حاجة واحدة واضحة'],
  },
  {
    id: 'email',
    name: 'إيميل لعميل',
    brief: 'بلّغ العميل إن التسليم هيتأخر يومين بسبب اختبارات إضافية، واعتذر واقترح موعد جديد.',
    must: ['sorry', 'delay', 'due to', 'new date', 'let me know'],
    model: 'Dear Ahmed, I am sorry to let you know that the delivery will be delayed by two days due to extra testing. We can deliver on Thursday instead - please let me know if that works for you.',
    tips: ['تحية في الأول', 'السبب في نفس الجملة', 'اقترح بديل واختم بسؤال'],
  },
  {
    id: 'bug',
    name: 'تقرير خطأ',
    brief: 'اكتب بلاغ عن خطأ: زر الحفظ مش شغال على الموبايل، بيحصل لما تكون الشاشة صغيرة، والأثر إن المستخدم مش بيقدر يحفظ.',
    must: ['steps', 'expected', 'actual', 'device', 'reproduce'],
    model: 'On a small phone screen the Save button does not respond. Steps: open the form on a 390px wide screen and tap Save. Expected: the entry is saved. Actual: nothing happens, so the user cannot save at all.',
    tips: ['قول إيه المتوقع وإيه اللي بيحصل', 'قول إزاي نكرر المشكلة', 'اذكر الجهاز أو المقاس'],
  },
  {
    id: 'review',
    name: 'طلب مراجعة',
    brief: 'اطلب من زميلك يراجع فرعك قبل الدمج، وقول إنك جرّبت كل التستات ومفيش تعارضات.',
    must: ['could you', 'review', 'branch', 'tests', 'conflicts'],
    model: 'Could you review my branch before I merge? All the tests pass locally and there are no conflicts with main. It is a small change - about 80 lines.',
    tips: ['اطلب بجملة قصيرة', 'قول اللي عملته انت الأول', 'اذكر حجم التغيير'],
  },
];

let current = null;

const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean);

/** The free grader: structure, politeness, the phrases this scenario needs, and length. */
function rubric(text, sc) {
  const t = String(text || '');
  const low = t.toLowerCase();
  const w = words(t);
  const sentences = t.split(/[.!?]+/).map((x) => x.trim()).filter(Boolean);
  const checks = [];
  const add = (ok, good, bad, weight) => checks.push({ ok, good, bad, weight });

  add(w.length >= 12, 'الطول مناسب', 'قصير جدًا — اكتب جملتين على الأقل', 2);
  add(w.length <= 120, 'مش مطوّل', 'طويل — اختصر على الفكرة', 1);
  add(sentences.length >= 2, 'فيه أكتر من جملة', 'جملة واحدة بس — فكّها لجملتين', 1);
  const hits = sc.must.filter((m) => low.includes(m.toLowerCase()));
  add(hits.length >= 2, `استخدمت ${hits.length} من عبارات الموقف`, 'استخدم عبارات الموقف الأساسية', 3);
  add(!/\b(very very|!!!)\b/.test(low), 'النبرة هادية', 'فيه مبالغة — هدّي النبرة', 1);
  add(!/\b(pls|plz|u|ur)\b/.test(low), 'مفيش اختصارات', 'في اختصارات شات — اكتبها كاملة', 2);
  if (sc.id === 'email') {
    add(/^(hi|hello|dear)/i.test(t), 'فيه تحية', 'ابدأ بتحية (Hi / Dear)', 2);
    add(/(thanks|regards|best|sincerely)/i.test(low), 'فيه خاتمة', 'اختم بـ (Thanks / Best regards)', 2);
  }
  if (sc.id === 'standup') add(/(yesterday|today)/.test(low), 'مقسّم أمس/النهاردة', 'قسّم: أمس، النهاردة', 2);
  if (sc.id === 'bug') add(/(steps|expected|actual)/.test(low), 'فيه خطوات ومتوقع/فعلي', 'اكتب: خطوات، متوقع، فعلي', 2);

  const total = checks.reduce((a, c) => a + c.weight, 0);
  const got = checks.reduce((a, c) => a + (c.ok ? c.weight : 0), 0);
  return { score: Math.round((got / total) * 100), checks, missing: sc.must.filter((m) => !low.includes(m.toLowerCase())) };
}

export function renderWorkWriter() {
  const host = $('ww2Card');
  if (!host) return;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">كاتب الشغل <em>Work writing</em></span>
      <span class="pill">${hasKey() ? 'تصحيح بالـAI' : 'تصحيح محلي'}</span>
    </div>
    <p class="muted">انت اللي بتكتب، والبرنامج بيقيّم. اختار موقف، اقرأ المطلوب بالعربي، واكتب الإنجليزي بنفسك — وبعدها شوف اللي محتاج يتظبط ونموذج للإجابة.</p>
    <div class="row gap wrap mt">
      ${SCENARIOS.map((s) => `<button class="btn sm" data-sc="${s.id}">${esc(s.name)}</button>`).join('')}
    </div>
    <div id="wwArea" class="mt"></div>`;
  host.querySelectorAll('[data-sc]').forEach((b) => { b.onclick = () => openScenario(b.dataset.sc); });
}

function openScenario(id) {
  const sc = SCENARIOS.find((s) => s.id === id) || SCENARIOS[0];
  current = sc;
  const area = $('wwArea');
  if (!area) return;
  area.innerHTML = `
    <div class="ww-brief">
      <b>${esc(sc.name)}</b>
      <p>${esc(sc.brief)}</p>
    </div>
    <textarea class="input mt" id="wwText" rows="5" dir="ltr" spellcheck="false" placeholder="Write it in English…"></textarea>
    <div class="row gap wrap mt">
      <button class="btn primary" id="wwCheck">قيّم اللي كتبته</button>
      <button class="btn" id="wwModel">شوف نموذج</button>
      <span class="status" id="wwStatus"></span>
    </div>
    <div id="wwOut" class="mt"></div>`;
  $('wwCheck').onclick = check;
  $('wwModel').onclick = () => showModel(sc);
  $('wwText').focus();
}

function showModel(sc) {
  const out = $('wwOut');
  if (!out) return;
  out.innerHTML = `
    <div class="wb-quote" dir="ltr">${esc(sc.model)}<small>نموذج — مش الحل الوحيد</small></div>
    <div class="row gap wrap mt">${sc.tips.map((t) => `<span class="pill">${esc(t)}</span>`).join(' ')}</div>`;
}

async function check() {
  const sc = current;
  const text = ($('wwText')?.value || '').trim();
  if (!sc) return;
  if (words(text).length < 5) { toast('اكتب جملة كاملة الأول', 'bad'); return; }
  const out = $('wwOut');
  const st = $('wwStatus');
  out.innerHTML = '';
  st.textContent = hasKey() ? 'بقيم…' : '';

  let graded = null;
  if (hasKey()) {
    try {
      const raw = await chatText(
        `You are an English coach for an Egyptian Arabic-speaking software developer. Scenario: ${sc.name}. Brief: ${sc.brief}\n`
        + 'Grade the learner\'s text. Reply with JSON only:\n'
        + '{"score":<0-100>,"verdict":"<one line in Egyptian Arabic>","fixes":[{"original":"<his phrase>","better":"<corrected>","why":"<short Arabic reason>"}],"model":"<a better version in English, same length>"}\n\n'
        + `Learner's text:\n${text}`,
        { maxOutputTokens: 700 },
      );
      const s = String(raw || '').replace(/```json/gi, '').replace(/```/g, '');
      graded = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
    } catch (e) { graded = null; }
  }

  const local = rubric(text, sc);
  const score = graded && Number.isFinite(Number(graded.score)) ? Math.max(0, Math.min(100, Number(graded.score))) : local.score;

  if (graded && Array.isArray(graded.fixes)) {
    for (const f of graded.fixes.slice(0, 4)) {
      if (f && f.better) recordMistake({ correct: String(f.better), given: String(f.original || ''), prompt: sc.name, source: 'workwriting' });
    }
  }

  st.textContent = '';
  out.innerHTML = `
    <div class="ww-score">
      <b>${score}</b><span>/100</span>
      <em>${esc((graded && graded.verdict) || (score >= 80 ? 'واضح ومباشر' : score >= 60 ? 'مفهوم بس محتاج ترتيب' : 'راجع النقط اللي تحت'))}</em>
    </div>
    <div class="ww-checks">
      ${local.checks.map((c) => `<div class="ww-check ${c.ok ? 'ok' : 'no'}">${c.ok ? '✓' : '✕'} ${esc(c.ok ? c.good : c.bad)}</div>`).join('')}
    </div>
    ${graded && Array.isArray(graded.fixes) && graded.fixes.length ? `<div class="mt"><b>تصحيحات:</b>
      ${graded.fixes.slice(0, 4).map((f) => `<div class="ww-fix"><s dir="ltr">${esc(f.original || '')}</s> → <b dir="ltr">${esc(f.better || '')}</b>${f.why ? `<small>${esc(f.why)}</small>` : ''}</div>`).join('')}
    </div>` : ''}
    ${local.missing.length ? `<p class="muted mt">عبارات الموقف اللي مجتش: ${local.missing.map((m) => `<span class="pill" dir="ltr">${esc(m)}</span>`).join(' ')}</p>` : ''}
    <div class="wb-quote mt" dir="ltr">${esc((graded && graded.model) || sc.model)}<small>نموذج</small></div>
    <div class="row gap wrap mt"><button class="btn" id="wwAgain">جرّب تاني</button></div>`;
  $('wwAgain').onclick = () => openScenario(sc.id);

  award(Math.max(2, Math.round(score / 12)), 'workwriting');
  recordResult({ type: 'workwriting', score, total: 100, correct: Math.round(score / 100 * 5), weak: local.missing, label: 'كتابة شغل: ' + sc.name });
  store.save();
}

export function initWorkWriter() {
  renderWorkWriter();
}
