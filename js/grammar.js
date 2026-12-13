// grammar.js — grammar rules in simple Egyptian Arabic, examples, exercises,
// and per-rule tracking of what he keeps getting wrong.
import { store, esc, toast, recordResult, recordMistake } from './core.js';
import { award } from './game.js';

const $ = (id) => document.getElementById(id);

export const RULES = [
  {
    id: 'present_perfect',
    ar: 'المضارع التام',
    en: 'Present perfect',
    rule: 'بنستخدم have/has + التصريف التالت لما حاجة بدأت في الماضي ولسه مأثرة دلوقتي، أو لما نتكلم عن خبرة في حياتك من غير ما نحدد امتى. لو قلنا امتى بالظبط (yesterday, last week) نستخدم الماضي البسيط.',
    examples: [
      { en: 'I have worked here for four years.', ar: 'بشتغل هنا من أربع سنين.' },
      { en: 'She has just sent the report.', ar: 'هي بعتت التقرير دلوقتي حالًا.' },
      { en: 'I sent it yesterday.', ar: 'بعتته امبارح. (ماضي بسيط لأن فيه وقت محدد)' },
    ],
    ex: [
      { q: 'I ___ in this company since 2021.', options: ['work', 'have worked', 'worked'], a: 1, why: 'since بتحتاج مضارع تام: have worked.' },
      { q: 'We ___ the deploy last night.', options: ['have finished', 'finished', 'finish'], a: 1, why: 'last night وقت محدد، فالماضي البسيط.' },
      { q: 'He ___ his password, so he cannot log in.', options: ['has forgotten', 'forgot', 'forgets'], a: 0, why: 'النتيجة لسه موجودة دلوقتي، فمضارع تام.' },
      { q: '___ you ever ___ to London?', options: ['Did / go', 'Have / been', 'Have / went'], a: 1, why: 'ever مع الخبرة = have been.' },
      { q: 'The build ___ twice today already.', options: ['failed', 'has failed', 'fails'], a: 1, why: 'already مع يوم لسه مخلص = مضارع تام.' },
    ],
  },
  {
    id: 'past_simple',
    ar: 'الماضي البسيط',
    en: 'Past simple',
    rule: 'لما نتكلم عن حاجة خلصت في وقت معين في الماضي: finished, went, was. النفي والسؤال بنستخدم did + المصدر، والفعل بيرجع لأصله.',
    examples: [
      { en: 'I reviewed the pull request yesterday.', ar: 'راجعت الطلب امبارح.' },
      { en: 'I did not review it yet.', ar: 'لسه مراجعتوش.' },
      { en: 'Did you send the invoice?', ar: 'بعته الفاتورة؟' },
    ],
    ex: [
      { q: 'I ___ not see your message.', options: ['did', 'do', 'was'], a: 0, why: 'النفي في الماضي: did not + المصدر.' },
      { q: '___ he call you back?', options: ['Did', 'Does', 'Has'], a: 0, why: 'سؤال في الماضي: Did + المصدر.' },
      { q: 'We ___ the meeting to Monday.', options: ['moved', 'have moved', 'move'], a: 0, why: 'وقت محدد (Monday) = ماضي بسيط.' },
      { q: 'She ___ the bug before the release.', options: ['fix', 'fixed', 'has fix'], a: 1, why: 'حدث وانتهى قبل الإصدار: fixed.' },
      { q: 'I did not ___ the email.', options: ['received', 'receive', 'receiving'], a: 1, why: 'بعد did الفعل بيرجع للمصدر.' },
    ],
  },
  {
    id: 'articles',
    ar: 'a / an / the',
    en: 'Articles',
    rule: 'a/an لأي حاجة واحدة من نوعها وأول مرة نذكرها. the للحاجة المعروفة أو اللي ذكرناها قبل كده. من غير أداة لو بنتكلم عن جمع عام أو اسم غير معدود بمعنى عام.',
    examples: [
      { en: 'I sent an email to the client.', ar: 'بعت إيميل للعميل.' },
      { en: 'The report you asked for is ready.', ar: 'التقرير اللي طلبته جاهز.' },
      { en: 'I like coffee.', ar: 'بحب القهوة. (عام، من غير أداة)' },
    ],
    ex: [
      { q: 'I need ___ hour to finish.', options: ['a', 'an', 'the'], a: 1, why: 'hour بتتنطق بحرف متحرك (our) فنستخدم an.' },
      { q: '___ code you sent has a bug.', options: ['A', 'The', '—'], a: 1, why: 'كود معروف ومحدد، فـ the.' },
      { q: 'She is ___ engineer.', options: ['a', 'an', 'the'], a: 1, why: 'engineer بتبدأ بحرف متحرك: an.' },
      { q: 'I do not drink ___ tea at night.', options: ['a', 'the', '—'], a: 2, why: 'اسم غير معدود بمعنى عام: من غير أداة.' },
      { q: 'We deployed ___ new version yesterday.', options: ['a', 'the', '—'], a: 0, why: 'أول مرة نذكر النسخة الجديدة: a.' },
    ],
  },
  {
    id: 'prepositions',
    ar: 'حروف الجر للوقت',
    en: 'in / on / at',
    rule: 'at للساعة والأوقات المحددة (at 9, at night). on لليوم والتاريخ (on Monday, on 5 May). in للشهر والسنة والفترة (in July, in 2026, in two hours).',
    examples: [
      { en: 'The standup is at 9:30.', ar: 'الاجتماع اليومي الساعة ٩:٣٠.' },
      { en: 'The release is on Thursday.', ar: 'الإصدار يوم الخميس.' },
      { en: 'We will review it in July.', ar: 'هراجعوه في يوليو.' },
    ],
    ex: [
      { q: 'The call is ___ Monday morning.', options: ['in', 'on', 'at'], a: 1, why: 'اليوم بياخد on.' },
      { q: 'I will send it ___ 5 o\'clock.', options: ['in', 'on', 'at'], a: 2, why: 'الساعة بتاخد at.' },
      { q: 'The project starts ___ September.', options: ['in', 'on', 'at'], a: 0, why: 'الشهر بياخد in.' },
      { q: 'It happened ___ 2024.', options: ['in', 'on', 'at'], a: 0, why: 'السنة بتاخد in.' },
      { q: 'I will be there ___ two hours.', options: ['in', 'on', 'at'], a: 0, why: 'بعد مدة زمنية: in two hours.' },
    ],
  },
  {
    id: 'quantifiers',
    ar: 'much / many / a lot',
    en: 'Quantifiers',
    rule: 'many مع اللي بنعدّه (many users, many files). much مع اللي مش بنعدّه وفي النفي والسؤال أكتر (much time, much traffic). a lot of تنفع مع الاتنين في الكلام العادي.',
    examples: [
      { en: 'There are many bugs in this release.', ar: 'فيه باجات كتير في الإصدار ده.' },
      { en: 'We do not have much time.', ar: 'معانا وقت قليل.' },
      { en: 'That took a lot of effort.', ar: 'ده أخد مجهود كبير.' },
    ],
    ex: [
      { q: 'How ___ users signed up?', options: ['much', 'many', 'a lot'], a: 1, why: 'users معدود، فـ many.' },
      { q: 'I do not have ___ experience with Rust.', options: ['many', 'much', 'few'], a: 1, why: 'experience غير معدود: much.' },
      { q: 'There is ___ of noise in the office.', options: ['many', 'a lot', 'much'], a: 1, why: 'a lot of + اسم: a lot of noise.' },
      { q: '___ files were deleted by mistake.', options: ['Much', 'Many', 'A lot'], a: 1, why: 'files معدود: Many.' },
      { q: 'How ___ does it cost?', options: ['much', 'many', 'more'], a: 0, why: 'السعر غير معدود: how much.' },
    ],
  },
  {
    id: 'compare',
    ar: 'المقارنة والتفضيل',
    en: 'Comparatives & superlatives',
    rule: 'الصفة القصيرة بتاخد -er و -est (faster, fastest). الصفة الطويلة بتاخد more و most (more useful, most useful). وفيه شواذ: good → better → best، bad → worse → worst.',
    examples: [
      { en: 'This version is faster than the old one.', ar: 'النسخة دي أسرع من القديمة.' },
      { en: 'It is the most reliable option.', ar: 'ده الخيار الأكثر اعتمادية.' },
      { en: 'My English is better than last year.', ar: 'إنجليزيتي أحسن من السنة اللي فاتت.' },
    ],
    ex: [
      { q: 'This query is ___ than the old one.', options: ['slow', 'slower', 'slowest'], a: 1, why: 'مقارنة بين اتنين: slower than.' },
      { q: 'That was the ___ bug we ever had.', options: ['bad', 'worse', 'worst'], a: 2, why: 'تفضيل: the worst.' },
      { q: 'This tool is ___ useful than I thought.', options: ['more', 'most', 'much'], a: 0, why: 'صفة طويلة: more useful.' },
      { q: 'My English is ___ than last year.', options: ['good', 'better', 'best'], a: 1, why: 'good شاذة: better.' },
      { q: 'It is the ___ expensive plan.', options: ['more', 'most', 'much'], a: 1, why: 'تفضيل: the most expensive.' },
    ],
  },
  {
    id: 'future',
    ar: 'will و going to',
    en: 'will vs going to',
    rule: 'going to لحاجة قررت تعملها أو شايفها جاية (خطة أو دليل واضح). will لقرار في اللحظة، عرض، أو وعد. في الشغل، الخطة المكتوبة غالبًا going to.',
    examples: [
      { en: 'I am going to refactor the sync module next sprint.', ar: 'هنظم موديول المزامنة السبرنت الجاي.' },
      { en: 'I will send it right now.', ar: 'هبعتها دلوقتي حالًا.' },
      { en: 'I will help you with the tests.', ar: 'هساعدك في التستات.' },
    ],
    ex: [
      { q: 'We ___ deploy on Friday, the plan is approved.', options: ['will', 'are going to', 'go to'], a: 1, why: 'خطة معتمدة: going to.' },
      { q: 'Do not worry, I ___ handle the email.', options: ['am going to', 'will', 'going to'], a: 1, why: 'عرض في اللحظة: will.' },
      { q: 'Look at those logs, the build ___ fail.', options: ['will', 'is going to', 'goes to'], a: 1, why: 'دليل واضح قدامنا: going to.' },
      { q: 'I promise I ___ call you back.', options: ['am going to', 'will', 'would'], a: 1, why: 'وعد: will.' },
      { q: 'She ___ start the new role in March.', options: ['will', 'is going to', 'goes'], a: 1, why: 'ترتيب متفق عليه: going to.' },
    ],
  },
  {
    id: 'modals',
    ar: 'should / must / have to',
    en: 'Modals of obligation',
    rule: 'should = نصيحة. must = لازم بقوة، غالبًا من المتكلم أو قاعدة. have to = لازم لأن الظروف بتفرض. must not = ممنوع، و do not have to = مش لازم (مسموح تسيبها).',
    examples: [
      { en: 'You should add a test for this.', ar: 'الأفضل تضيف تست للحالة دي.' },
      { en: 'We must not merge without review.', ar: 'ممنوع ندمج من غير مراجعة.' },
      { en: 'You do not have to attend, it is optional.', ar: 'مش لازم تحضر، اختياري.' },
    ],
    ex: [
      { q: 'You ___ take a break, you look tired.', options: ['must', 'should', 'have to'], a: 1, why: 'نصيحة: should.' },
      { q: 'Passwords ___ be shared with anyone.', options: ['must not', 'do not have to', 'should not'], a: 0, why: 'ممنوع تمامًا: must not.' },
      { q: 'It is optional, so you ___ come.', options: ['must not', 'do not have to', 'should not'], a: 1, why: 'مش لازم: do not have to.' },
      { q: 'I ___ finish this today, the client is waiting.', options: ['should', 'have to', 'might'], a: 1, why: 'الظروف بتفرض: have to.' },
      { q: 'We ___ the server at night to avoid downtime.', options: ['should restart', 'should to restart', 'should restarts'], a: 0, why: 'بعد should الفعل مصدر من غير to.' },
    ],
  },
  {
    id: 'gerund',
    ar: 'المصدر بـ ing أو بـ to',
    en: 'Gerund vs infinitive',
    rule: 'أفعال زي enjoy, avoid, finish, mind, suggest بيجي بعدها فعل + ing. أفعال زي want, need, decide, plan, hope بيجي بعدها to + مصدر. وبعد حرف جر دايمًا ing.',
    examples: [
      { en: 'I enjoy working with this team.', ar: 'بحب الشغل مع الفريق ده.' },
      { en: 'We decided to postpone the release.', ar: 'قررنا نأجل الإصدار.' },
      { en: 'Thanks for helping me.', ar: 'شكرًا على مساعدتك.' },
    ],
    ex: [
      { q: 'I enjoy ___ with new tools.', options: ['to work', 'working', 'work'], a: 1, why: 'بعد enjoy: ing.' },
      { q: 'We decided ___ the meeting.', options: ['postponing', 'to postpone', 'postpone'], a: 1, why: 'بعد decide: to + مصدر.' },
      { q: 'Thanks for ___ the report.', options: ['send', 'sending', 'to send'], a: 1, why: 'بعد حرف جر: ing.' },
      { q: 'She avoided ___ the question.', options: ['to answer', 'answering', 'answer'], a: 1, why: 'بعد avoid: ing.' },
      { q: 'I need ___ the invoice today.', options: ['sending', 'to send', 'send'], a: 1, why: 'بعد need: to + مصدر.' },
    ],
  },
  {
    id: 'questions',
    ar: 'ترتيب السؤال',
    en: 'Question word order',
    rule: 'السؤال: أداة الاستفهام + do/does/did + الفاعل + الفعل في المصدر. ولو الفعل be أو have كفعل أساسي، بينقلب مع الفاعل.',
    examples: [
      { en: 'Where did you deploy it?', ar: 'نشرته فين؟' },
      { en: 'Does she review the pull requests?', ar: 'هي بتراجع طلبات الدمج؟' },
      { en: 'Is the server up?', ar: 'السيرفر شغال؟' },
    ],
    ex: [
      { q: 'Where ___ you deploy it?', options: ['do', 'did', 'does'], a: 1, why: 'ماضي: did + مصدر.' },
      { q: '___ she review the code?', options: ['Do', 'Does', 'Is'], a: 1, why: 'she مع المضارع: Does.' },
      { q: 'Why ___ the build failing?', options: ['is', 'does', 'do'], a: 0, why: 'be كفعل أساسي: is.' },
      { q: 'How long ___ it take?', options: ['does', 'do', 'is'], a: 0, why: 'it مع المضارع: does.' },
      { q: 'What ___ you working on?', options: ['do', 'are', 'is'], a: 1, why: 'مضارع مستمر: are you working.' },
    ],
  },
  {
    id: 'conditionals',
    ar: 'الجمل الشرطية',
    en: 'First conditional',
    rule: 'if + مضارع بسيط، وبعدها will + مصدر. ممنوع نحط will بعد if. ده للاحتمال الحقيقي في المستقبل.',
    examples: [
      { en: 'If the tests pass, we will merge tonight.', ar: 'لو التستات نجحت، هدمج الليلة.' },
      { en: 'If you need help, let me know.', ar: 'لو محتاج مساعدة، قولي.' },
      { en: 'I will call you when the build finishes.', ar: 'هكلمك لما البناء يخلص.' },
    ],
    ex: [
      { q: 'If the tests pass, we ___ merge.', options: ['will', 'would', 'are'], a: 0, why: 'النتيجة: will + مصدر.' },
      { q: 'If it ___ tomorrow, we will work from home.', options: ['will rain', 'rains', 'rained'], a: 1, why: 'بعد if مضارع بسيط، مش will.' },
      { q: 'I will send it when I ___ the approval.', options: ['will get', 'get', 'got'], a: 1, why: 'بعد when نفس القاعدة: مضارع.' },
      { q: 'If you ___ any questions, ask me.', options: ['will have', 'have', 'had'], a: 1, why: 'بعد if مضارع بسيط.' },
      { q: 'Unless we fix this, the release ___ late.', options: ['will be', 'is', 'was'], a: 0, why: 'unless = if not، والنتيجة will.' },
    ],
  },
  {
    id: 'phrasal',
    ar: 'أفعال مركبة شغل',
    en: 'Work phrasal verbs',
    rule: 'أفعال زي follow up (يتابع), take over (يستلم), look into (يحقق), run into (يقابل مشكلة), put off (يأجل), sign off (يوافق نهائي), roll out (ينشر). الفعل بيتغير معاه حرف الجر وبيغير المعنى خالص.',
    examples: [
      { en: 'I will follow up with the client tomorrow.', ar: 'هتابع مع العميل بكرة.' },
      { en: 'We need to look into this bug.', ar: 'لازم نحقق في الباج ده.' },
      { en: 'The release was put off until Monday.', ar: 'الإصدار اتأجل للاتنين.' },
    ],
    ex: [
      { q: 'Can you ___ this bug before Friday?', options: ['look into', 'look after', 'look at'], a: 0, why: 'look into = يحقق في.' },
      { q: 'The manager will ___ the project next month.', options: ['take over', 'take off', 'take up'], a: 0, why: 'take over = يستلم المسؤولية.' },
      { q: 'We had to ___ the launch because of the outage.', options: ['put off', 'put on', 'put up'], a: 0, why: 'put off = يأجل.' },
      { q: 'I will ___ the invoice on Monday.', options: ['follow up on', 'follow up', 'follow on'], a: 0, why: 'follow up on something = يتابع حاجة.' },
      { q: 'The feature will ___ next week.', options: ['roll out', 'roll in', 'roll up'], a: 0, why: 'roll out = ينشر تدريجيًا.' },
    ],
  },
];

function stats() {
  const s = store.state;
  if (!s.grammar || typeof s.grammar !== 'object') s.grammar = {};
  return s.grammar;
}

/** Weakest rules first, for the home card and the student plan. */
export function weakRules(limit = 3) {
  const st = stats();
  return RULES
    .map((r) => {
      const rec = st[r.id] || { seen: 0, correct: 0 };
      const pct = rec.seen ? Math.round((rec.correct / rec.seen) * 100) : null;
      return { rule: r, seen: rec.seen, correct: rec.correct, pct };
    })
    .filter((x) => x.seen > 0 && x.pct < 80)
    .sort((a, b) => a.pct - b.pct)
    .slice(0, limit);
}

let current = null;

export function renderGrammar() {
  const host = $('gramCard');
  if (!host) return;
  const st = stats();
  const done = RULES.filter((r) => (st[r.id] || {}).seen > 0).length;
  const weak = weakRules(3);
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">القواعد <em>Grammar</em></span>
      <span class="pill">${done}/${RULES.length} قاعدة اتجربت</span>
    </div>
    ${weak.length ? `<div class="status bad mt">أضعف قواعد عندك: ${weak.map((w) => `${esc(w.rule.ar)} (${w.pct}%)`).join(' · ')}</div>` : '<p class="muted">ابدأ بقاعدة، وكل إجابة بتتسجل عشان نعرف إيه اللي محتاج تكرار.</p>'}
    <div class="mt" id="gramList">
      ${RULES.map((r) => {
        const rec = st[r.id] || { seen: 0, correct: 0 };
        const pct = rec.seen ? Math.round((rec.correct / rec.seen) * 100) : null;
        return `<button class="btn sm gram-rule" data-rule="${esc(r.id)}">
          <b>${esc(r.ar)}</b> <small>${esc(r.en)}</small>
          <span class="pill ${pct === null ? '' : pct >= 80 ? 'ok' : 'bad'}">${pct === null ? 'جديد' : pct + '%'}</span>
        </button>`;
      }).join('')}
    </div>
    <div id="gramArea" class="mt"></div>`;
  host.querySelectorAll('[data-rule]').forEach((b) => { b.onclick = () => openRule(b.dataset.rule); });
}

export function openRule(id) {
  const rule = RULES.find((r) => r.id === id);
  if (!rule) return;
  current = { rule, i: 0, correct: 0, total: rule.ex.length };
  const area = $('gramArea');
  if (!area) return;
  area.innerHTML = `
    <div class="card soft">
      <h3>${esc(rule.ar)} <em>${esc(rule.en)}</em></h3>
      <p dir="rtl">${esc(rule.rule)}</p>
      <ul class="plan-list" dir="ltr">${rule.examples.map((e) => `<li><span class="plan-ico">•</span><span class="plan-txt"><b>${esc(e.en)}</b><small dir="rtl">${esc(e.ar)}</small></span></li>`).join('')}</ul>
      <div class="row gap wrap mt"><button class="btn primary" id="gramStart">ابدأ التمرين (${rule.ex.length} أسئلة)</button></div>
    </div>
    <div id="gramQ" class="mt"></div>`;
  $('gramStart').onclick = askQuestion;
  area.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

function askQuestion() {
  const { rule } = current;
  const area = $('gramQ');
  if (!area) return;
  if (current.i >= rule.ex.length) { finishRule(); return; }
  const q = rule.ex[current.i];
  area.innerHTML = `
    <div class="muted">سؤال ${current.i + 1} من ${rule.ex.length}</div>
    <div class="srs-front" dir="ltr">${esc(q.q)}</div>
    <div class="row gap wrap mt">${q.options.map((o, i) => `<button class="btn gram-opt" data-i="${i}" dir="ltr">${esc(o)}</button>`).join('')}</div>
    <div id="gramFb" class="mt"></div>`;
  area.querySelectorAll('[data-i]').forEach((b) => {
    b.onclick = () => {
      const i = Number(b.dataset.i);
      const ok = i === q.a;
      const st = stats();
      const rec = st[rule.id] || { seen: 0, correct: 0 };
      rec.seen += 1;
      if (ok) rec.correct += 1;
      rec.lastAt = new Date().toISOString();
      st[rule.id] = rec;
      store.save();
      if (ok) current.correct += 1;
      else recordMistake({ correct: q.options[q.a], given: q.options[i], prompt: q.q, source: 'grammar:' + rule.id });
      $('gramFb').innerHTML = `
        <div class="status ${ok ? 'ok' : 'bad'}">${ok ? 'صح ✅' : 'الصح: <b dir="ltr">' + esc(q.options[q.a]) + '</b>'} — <span dir="rtl">${esc(q.why)}</span></div>
        <div class="row gap wrap mt"><button class="btn sm primary" id="gramNext">${current.i + 1 >= rule.ex.length ? 'خلص' : 'اللي بعده'}</button></div>`;
      $('gramNext').onclick = () => { current.i += 1; askQuestion(); };
      area.querySelectorAll('[data-i]').forEach((x) => { x.disabled = true; });
    };
  });
}

function finishRule() {
  const { rule, correct, total } = current;
  const score = Math.round((correct / total) * 100);
  award(correct * 2, 'grammar');
  recordResult({ type: 'grammar', score, total, correct, weak: correct === total ? [] : [rule.ar], label: 'قواعد: ' + rule.ar });
  const area = $('gramQ');
  if (area) {
    area.innerHTML = `
      <div class="status ${score >= 80 ? 'ok' : 'bad'}">${correct} من ${total} — ${score}%</div>
      <p class="muted" dir="rtl">${score >= 80 ? 'القاعدة ثابتة، هترجع في المراجعة بعد فترة.' : 'القاعدة دي محتاجة تكرار، هتظهر في المراجعة والخطة اليومية.'}</p>
      <div class="row gap wrap mt">
        <button class="btn sm" id="gramAgain">جرب تاني</button>
        <button class="btn sm primary" id="gramBack">قاعدة تانية</button>
      </div>`;
    $('gramAgain').onclick = () => openRule(rule.id);
    $('gramBack').onclick = () => { renderGrammar(); };
  }
  renderGrammar();
}

export function initGrammar() {
  renderGrammar();
}
