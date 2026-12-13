// packs.js — ready-made work-English sets that import into the bank as their own category
import { store, addToBank, toast, esc } from './core.js';

export const PACKS = [
  {
    id: 'standup',
    icon: '🗣️',
    title: 'Standup',
    ar: 'الستانداب اليومي',
    note: 'تلات جمل تقولهم كل يوم في الاجتماع',
    items: [
      ['Yesterday I finished the login screen.', 'امبارح خلصت شاشة الدخول.'],
      ['Today I am working on the payments bug.', 'النهارده شغال على مشكلة المدفوعات.'],
      ['I am blocked on the API key.', 'واقف مستني مفتاح الـ API.'],
      ['No blockers on my side.', 'مفيش حاجة واقفاني.'],
      ['I will need a review before I merge.', 'محتاج مراجعة قبل ما أعمل merge.'],
      ['I am picking up the next ticket.', 'هبدأ في التاسك اللي بعده.'],
      ['That took longer than expected.', 'خد وقت أكتر من المتوقع.'],
      ['I will pair with Sara on it.', 'هشتغل مع سارة عليها.'],
    ],
  },
  {
    id: 'pr',
    icon: '🔍',
    title: 'PR review',
    ar: 'مراجعة الكود',
    note: 'جمل تقولها وانت بتراجع أو بتتراجع',
    items: [
      ['Could you add a test for this case?', 'تقدر تضيف تست للحالة دي؟'],
      ['This function is doing too much.', 'الفانكشن دي بتعمل حاجات كتير.'],
      ['Nit: rename this variable.', 'ملاحظة صغيرة: غيّر اسم المتغير ده.'],
      ['I left a comment on line 42.', 'سيبت كومنت على السطر 42.'],
      ['LGTM, ship it.', 'شكله تمام، اعمل merge.'],
      ['This could break on empty input.', 'دي ممكن تكسر لو الإدخال فاضي.'],
      ['Can you split this into two commits?', 'تقدر تقسمها كوميتين؟'],
      ['I addressed all the comments.', 'عدّلت كل الكومنتات.'],
    ],
  },
  {
    id: 'email',
    icon: '✉️',
    title: 'Emails',
    ar: 'الإيميلات',
    note: 'افتتاحيات و closings جاهزة',
    items: [
      ['Just following up on my last email.', 'بتابع على إيميلي اللي فات.'],
      ['Please find the report attached.', 'التقرير مرفق.'],
      ['Let me know if you need anything else.', 'قولي لو محتاج أي حاجة تانية.'],
      ['Sorry for the late reply.', 'معلش على التأخير في الرد.'],
      ['I will get back to you by Thursday.', 'هرد عليك قبل الخميس.'],
      ['Could we move this to next week?', 'ينفع نأجلها للأسبوع الجاي؟'],
      ['Thanks for the quick turnaround.', 'شكرًا على السرعة.'],
      ['Best regards,', 'مع أطيب التحيات،'],
    ],
  },
  {
    id: 'interview',
    icon: '💼',
    title: 'Interview',
    ar: 'الانترفيو',
    note: 'إجابات قصيرة بتتفادى التلعثم',
    items: [
      ['Let me walk you through my last project.', 'خليني أحكيلك عن آخر مشروع.'],
      ['My main responsibility was the front end.', 'مسؤوليتي الأساسية كانت الواجهة.'],
      ['I chose this approach because it scales.', 'اخترت الطريقة دي لأنها بتكبر معانا.'],
      ['The hardest part was the deadline.', 'أصعب حاجة كانت الموعد.'],
      ['I would do it differently now.', 'لو رجعت تاني هعملها بشكل مختلف.'],
      ['Do you have any questions for me?', 'عندك أسئلة ليا؟'],
      ['I am looking for a team I can learn from.', 'بدور على فريق أتعلم منه.'],
      ['My notice period is one month.', 'مدة الإشعار شهر.'],
    ],
  },
  {
    id: 'comments',
    icon: '💬',
    title: 'Code comments',
    ar: 'كومنتات الكود',
    note: 'كومنتات إنجليزي بتتكتب كل يوم',
    items: [
      ['Falls back to the cached value.', 'بيرجع للقيمة المخزنة لو فشل.'],
      ['Retries twice before giving up.', 'بيعيد مرتين قبل ما يستسلم.'],
      ['Kept for backwards compatibility.', 'متسيب عشان التوافق مع القديم.'],
      ['Guards against empty input.', 'بيحمي من الإدخال الفاضي.'],
      ['Runs once on first load.', 'بيشتغل مرة واحدة أول تحميل.'],
      ['Do not call this before init.', 'متندهاش عليها قبل الـ init.'],
      ['Temporary workaround, remove later.', 'حل مؤقت، يتشال بعدين.'],
      ['Side effect: clears the cache.', 'أثر جانبي: بيفضي الكاش.'],
    ],
  },
];

const inBank = (en) => {
  const k = String(en || '').trim().toLowerCase();
  return (store.state.bank || []).some((e) => String(e.en || '').trim().toLowerCase() === k);
};

/** How many of a pack's lines are not in the bank yet. */
export function packGap(pack) {
  const missing = pack.items.filter(([en]) => !inBank(en)).length;
  return { missing, have: pack.items.length - missing, total: pack.items.length };
}

/** Add a whole pack; duplicates are skipped by addToBank itself. */
export function addPack(pack) {
  let added = 0;
  for (const [en, ar] of pack.items) {
    const before = store.state.bank.length;
    addToBank({ kind: 'phrase', en, ar, category: pack.title, source: 'pack' });
    if (store.state.bank.length > before) added += 1;
  }
  store.save();
  toast(added ? `اتضاف ${added} من ${pack.ar}` : `كل ${pack.ar} موجودين عندك بالفعل`);
  renderPacks();
  return added;
}

export function renderPacks() {
  const host = document.getElementById('packsOut');
  if (!host) return;
  host.innerHTML = PACKS.map((p) => {
    const g = packGap(p);
    return `<div class="pack-row">
      <div class="pack-head">
        <span class="pack-title">${p.icon} ${esc(p.title)} <em>${esc(p.ar)}</em></span>
        <span class="pill">${g.have} / ${g.total}</span>
      </div>
      <div class="pack-note">${esc(p.note)}</div>
      <div class="row gap wrap mt">
        <button class="btn sm primary" data-pack="${p.id}" ${g.missing ? '' : 'disabled'}>${g.missing ? `أضف ${g.missing} عنصر` : 'كله عندك'}</button>
      </div>
    </div>`;
  }).join('');
  host.querySelectorAll('[data-pack]').forEach((b) => {
    b.onclick = () => {
      const pack = PACKS.find((p) => p.id === b.dataset.pack);
      if (pack) addPack(pack);
    };
  });
}

export function initPacks() {
  renderPacks();
}
