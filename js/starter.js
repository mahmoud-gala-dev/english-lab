// starter.js — ready-made starter content: 500 core words + 30 work sentences,
// grouped by situation, with Egyptian Arabic meanings. Loaded with one button and
// passed through the normal duplicate guard, so nothing he already has is doubled.

export const GROUPS = [
  {
    id: 'travel', name: 'المطار والسفر', nameEn: 'Airport & travel', icon: '✈️',
    words: `airport|مطار
flight|رحلة جوية
plane|طيارة
ticket|تذكرة
boarding pass|بطاقة الصعود
passport|جواز سفر
visa|تأشيرة
luggage|شنط
suitcase|شنطة سفر
carry-on|شنطة يد
check-in|تسجيل الوصول
departure|المغادرة
arrival|الوصول
gate|بوابة
terminal|صالة المطار
delay|تأخير
cancelled|ملغية
on time|في الميعاد
boarding|الصعود للطيارة
takeoff|الإقلاع
landing|الهبوط
customs|الجمارك
security check|التفتيش الأمني
immigration|الجوازات
seat belt|حزام الأمان
aisle seat|كرسي الممر
window seat|كرسي الشباك
overhead bin|الرف الفوقاني
connecting flight|رحلة مواصلة
layover|ترانزيت
one-way|اتجاه واحد
round trip|ذهاب وعودة
return ticket|تذكرة عودة
extra baggage|شنط زيادة
lost luggage|شنط ضايعة
flight number|رقم الرحلة
destination|الوجهة
origin|مكان الانطلاق
crew|طاقم الطيارة
pilot|الطيار
stewardess|مضيفة الطيران
taxi|تاكسي
shuttle bus|أتوبيس نقل
train station|محطة القطر
platform|رصيف
rent a car|أجّر عربية
driver|سواق
route|الطريق
traffic jam|زحمة
fuel|بنزين`
  },
  {
    id: 'hotel', name: 'الفندق', nameEn: 'Hotel', icon: '🏨',
    words: `hotel|فندق
reservation|حجز
booking|حجز
reception|الاستقبال
check out|تسجيل الخروج
room key|مفتاح الأوضة
single room|أوضة فردية
double room|أوضة مزدوجة
suite|سويت
floor|دور
elevator|أسانسير
breakfast included|الفطار شامل
room service|خدمة الأوض
housekeeping|التنظيف
towel|فوطة
pillow|مخدة
blanket|بطانية
air conditioning|تكييف
hot water|مية سخنة
noise|دوشة
view|منظر
balcony|بلكونة
wifi password|باسورد الواي فاي
extra bed|سرير زيادة
late check out|خروج متأخر
damage|تلف
deposit|تأمين
receipt|إيصال
complaint|شكوى
review|تقييم`
  },
  {
    id: 'food', name: 'الأكل والمطعم', nameEn: 'Food & restaurant', icon: '🍽️',
    words: `menu|قائمة الأكل
order|يطلب
waiter|جرسون
table for two|ترابيزة لاتنين
bill|الحساب
tip|بقشيش
starter|مقبلات
main course|الطبق الأساسي
dessert|حلو
drink|مشروب
water|مية
bread|عيش
rice|رز
chicken|فراخ
beef|لحمة
fish|سمك
vegetables|خضار
salad|سلطة
soup|شوربة
cheese|جبنة
egg|بيضة
milk|لبن
sugar|سكر
salt|ملح
pepper|فلفل
spicy|حرّاق
sweet|حلو
sour|حامض
fresh|طازة
frozen|مجمد
grilled|مشوي
fried|مقلي
boiled|مسلوق
baked|في الفرن
takeaway|تيك أواي
delivery|دليفري
portion|حصة
allergic|عنده حساسية
vegetarian|نباتي
hungry|جعان
thirsty|عطشان
taste|طعم
delicious|لذيذ
recipe|وصفة
kitchen|مطبخ
fridge|تلاجة
plate|طبق
cup|كوباية
fork|شوكة
knife|سكينة`
  },
  {
    id: 'interview', name: 'المقابلة والشغل', nameEn: 'Interview & job', icon: '💼',
    words: `interview|مقابلة
resume|سيرة ذاتية
cover letter|خطاب تقديم
position|وظيفة
candidate|متقدم للوظيفة
recruiter|مسؤول التوظيف
salary|مرتب
negotiate|يتفاوض
offer|عرض عمل
contract|عقد
probation period|فترة تجربة
notice period|فترة الإخطار
experience|خبرة
skills|مهارات
strength|نقطة قوة
weakness|نقطة ضعف
team player|بيشتغل في فريق
deadline|آخر ميعاد
responsibility|مسؤولية
achievement|إنجاز
promotion|ترقية
resign|يستقيل
manager|مدير
colleague|زميل
client|عميل
stakeholder|صاحب مصلحة
onboarding|التدريب الأولي
remote work|شغل من البيت
full time|دوام كامل
part time|دوام جزئي
freelance|عمل حر
overtime|ساعات إضافية
bonus|مكافأة
benefits|مميزات
annual leave|إجازة سنوية
sick leave|إجازة مرضية
performance review|تقييم الأداء
feedback|تغذية راجعة
goal|هدف
target|مستهدف
KPI|مؤشر أداء
training|تدريب
certificate|شهادة
degree|شهادة جامعية
career path|مسار مهني
hire|يوظف
fire|يفصل
apply|يتقدم
shortlist|القائمة القصيرة
reference|توصية`
  },
  {
    id: 'dev', name: 'البرمجة والكود', nameEn: 'Code & dev', icon: '💻',
    words: `repository|مستودع الكود
commit|حفظ التعديلات
branch|فرع
merge|دمج
conflict|تعارض
pull request|طلب دمج
review|مراجعة
approve|موافقة
comment|تعليق
issue|مشكلة مسجلة
bug|خطأ برمجي
fix|إصلاح
hotfix|إصلاح عاجل
feature|خاصية
refactor|إعادة تنظيم الكود
deploy|نشر
release|إصدار
rollback|رجوع للنسخة السابقة
build|بناء
pipeline|خط التنفيذ
test|اختبار
unit test|اختبار وحدة
coverage|نسبة التغطية
regression|خلل رجعي
debug|تتبع الخطأ
log|سجل
stack trace|تتبع الاستدعاءات
error|خطأ
warning|تحذير
exception|استثناء
crash|انهيار
performance|أداء
memory leak|تسريب ذاكرة
cache|كاش
database|قاعدة بيانات
query|استعلام
index|فهرس
migration|ترحيل
schema|هيكل البيانات
API|واجهة برمجية
endpoint|نقطة نهاية
request|طلب
response|رد
payload|البيانات المرسلة
authentication|التحقق من الهوية
authorization|الصلاحيات
token|مفتاح دخول
environment|بيئة التشغيل
variable|متغير
function|دالة
loop|حلقة تكرار
array|مصفوفة
object|كائن
string|نص
boolean|قيمة صح أو خطأ
null|لا قيمة
dependency|حزمة يعتمد عليها
package|حزمة
version|نسخة
documentation|توثيق
lint|فحص التنسيق
duplicate code|كود مكرر
deadline pressure|ضغط المواعيد`
  },
  {
    id: 'email', name: 'الإيميلات والمكتب', nameEn: 'Email & office', icon: '✉️',
    words: `email|إيميل
inbox|صندوق الوارد
attachment|مرفق
reply|رد
forward|تحويل
cc|نسخة
bcc|نسخة مخفية
subject line|عنوان الرسالة
signature|توقيع
draft|مسودة
follow up|متابعة
reminder|تذكير
urgent|عاجل
as soon as possible|في أقرب وقت
regarding|بخصوص
please find attached|مرفق طيه
looking forward|متطلع
kind regards|تحياتي
apologies for the delay|أسف على التأخير
thank you in advance|شكرًا مقدمًا
confirm|يأكد
cancel|يلغي
reschedule|يعيد الجدولة
update|تحديث
summary|ملخص
report|تقرير
spreadsheet|جدول بيانات
presentation|عرض تقديمي
document|مستند
folder|مجلد
file|ملف
backup|نسخة احتياطية
password|باسورد
printer|طابعة
scanner|سكانر
photocopy|نسخة ورقية
meeting room|قاعة اجتماع
whiteboard|سبورة
agenda|جدول الأعمال
minutes|محضر الاجتماع
attendee|حاضر
action item|نقطة تنفيذ
decision|قرار
approval|موافقة
budget|ميزانية
invoice|فاتورة
purchase order|أمر شراء
expense|مصروف
reimbursement|استرداد مصاريف
timesheet|كشف ساعات العمل
on behalf of|باسم
per my last email|زي ما قلت في الإيميل اللي فات
loop in|يضيف حد في المحادثة
touch base|يتواصل سريعًا
circle back|يرجع للموضوع بعدين
at your earliest convenience|في أقرب وقت يناسبك
please advise|قولي رأيك
noted|وصل واتفهم`
  },
  {
    id: 'meetings', name: 'الاجتماعات', nameEn: 'Meetings', icon: '🗓️',
    words: `standup|اجتماع يومي قصير
kickoff|اجتماع البداية
sync|تزامن سريع
one-on-one|اجتماع فردي
retrospective|مراجعة ما بعد المهمة
brainstorm|عصف ذهني
scope|نطاق العمل
blocker|عائق
priority|أولوية
timeline|الجدول الزمني
milestone|مرحلة أساسية
deliverable|مخرج مطلوب
owner|المسؤول
deadline extension|تمديد الموعد
consensus|توافق
vote|تصويت
postpone|يأجل
wrap up|ينهي
take notes|يدون ملاحظات
clarify|يوضح
summarise|يلخص
interrupt|يقاطع
agree|يوافق
disagree|يعترض
suggest|يقترح
proposal|اقتراح
concern|قلق أو تحفظ
next steps|الخطوات الجاية
parking lot|مواضيع مؤجلة
timeboxed|محدد بوقت`
  },
  {
    id: 'home', name: 'البيت والحياة اليومية', nameEn: 'Home & daily life', icon: '🏠',
    words: `home|بيت
apartment|شقة
neighbour|جار
landlord|صاحب الشقة
rent|إيجار
electricity|كهربا
water bill|فاتورة مية
gas|غاز
internet|إنترنت
furniture|أثاث
sofa|كنبة
bed|سرير
table|ترابيزة
chair|كرسي
door|باب
window|شباك
light|نور
switch|مفتاح كهربا
plug|فيشة
charger|شاحن
battery|بطارية
washing machine|غسالة
dishwasher|غسالة أطباق
vacuum cleaner|مكنسة كهربا
iron|مكوة
clean|ينظف
tidy|مرتب
messy|مكركب
repair|يصلح
broken|مكسور
leak|تسريب
neighbourhood|الحتة
street|شارع
building|عمارة
floor number|رقم الدور
elevator broken|الأسانسير خربان
garbage|زبالة
recycling|إعادة تدوير
key|مفتاح
lock|قفل
alarm|منبه
routine|روتين
laundry|غسيل
dishes|أطباق
sweep|يكنس
water the plants|يسقي الزرع
feed the cat|ياكل القطة
walk the dog|يمشي الكلب
wake up early|يصحي بدري`
  },
  {
    id: 'health', name: 'الصحة', nameEn: 'Health', icon: '🩺',
    words: `health|صحة
doctor|دكتور
clinic|عيادة
hospital|مستشفى
appointment|ميعاد
symptom|عَرَض
pain|ألم
headache|صداع
fever|سخونية
cough|كحة
cold|زكام
sore throat|التهاب في الزور
stomach ache|وجع في البطن
allergy|حساسية
medicine|دوا
prescription|روشتة
dose|جرعة
side effect|عرض جانبي
pharmacy|صيدلية
injection|حقنة
blood test|تحليل دم
x-ray|أشعة
treatment|علاج
recovery|شفاء
rest|راحة
sleep|نوم
exercise|تمرين
diet|نظام أكل
weight|وزن
stress|توتر
injury|إصابة
emergency|حالة طارئة
ambulance|إسعاف
insurance|تأمين
checkup|فحص دوري
healthy|صحي
tired|تعبان
dizzy|دايخ
nausea|غثيان
recover|يتعافى`
  },
  {
    id: 'feelings', name: 'المشاعر', nameEn: 'Feelings', icon: '💬',
    words: `happy|مبسوط
sad|زعلان
angry|متضايق
annoyed|مضايق
calm|هادي
nervous|متوتر
worried|قلقان
excited|متحمس
bored|زهقان
confident|واثق
shy|خجول
proud|فخور
embarrassed|محرج
grateful|شاكر
jealous|غيران
lonely|حاسس بوحدة
hopeful|متفائل
disappointed|مخيبة أمل
confused|مشوش
relieved|مرتاح
overwhelmed|مضغوط
motivated|متحفز
frustrated|محبط
curious|فضولي
patient|صبور
honest|صادق
kind|طيب
rude|وقح
polite|مؤدب
funny|مضحك
serious|جدي
stubborn|عنيد
generous|كريم
reliable|معتمد عليه
lazy|كسول
brave|شجاع
sensitive|حساس
easy-going|بسيط ومرن
mood|مزاج
feel|يحس`
  },
  {
    id: 'time', name: 'الوقت والأرقام', nameEn: 'Time & numbers', icon: '⏰',
    words: `today|النهارده
tomorrow|بكرة
yesterday|امبارح
morning|الصبح
noon|الظهر
afternoon|بعد الضهر
evening|بالليل بدري
night|الليل
midnight|نص الليل
week|أسبوع
month|شهر
year|سنة
hour|ساعة
minute|دقيقة
second|ثانية
early|بدري
late|متأخر
soon|قريب
later|بعدين
already|خالص
still|لسه
yet|لسه (في النفي والسؤال)
always|دايمًا
usually|عادة
sometimes|أوقات
rarely|نادرًا
never|عمره ما
often|كتير
once|مرة
twice|مرتين
daily|يومي
weekly|أسبوعي
monthly|شهري
annual|سنوي
quarter|ربع سنة
century|قرن
decade|عقد
deadline day|يوم التسليم
on time|في الميعاد
in advance|مقدمًا
delay|تأخير
schedule|جدول
calendar|تقويم
date|تاريخ
appointment time|ميعاد
half|نص
third|تلت
double|ضعف
percent|في المية
average|متوسط`
  },
  {
    id: 'money', name: 'الفلوس والتسوق', nameEn: 'Money & shopping', icon: '💳',
    words: `money|فلوس
price|سعر
cost|تكلفة
cheap|رخيص
expensive|غالي
discount|خصم
offer|عرض
sale|تخفيضات
receipt|إيصال
invoice|فاتورة
cash|كاش
card|كارت
credit|آجل
debit|خصم مباشر
change|الباقي
refund|استرداد
warranty|ضمان
return policy|سياسة الاسترجاع
exchange|استبدال
shopping list|قائمة مشتريات
cart|سلة
checkout|إتمام الشراء
order number|رقم الطلب
shipping|الشحن
delivery date|ميعاد التسليم
tracking number|رقم التتبع
packaging|التغليف
damaged item|منتج تالف
size|مقاس
brand|ماركة
quality|جودة
budget|ميزانية
save|يوفر
spend|يصرف
borrow|يستلف
lend|يسلف
debt|دين
loan|قرض
salary day|يوم المرتب
savings|مدخرات`
  },
];

export const SENTENCES = [
  {
    id: 's_airport', name: 'المطار', nameEn: 'Airport', icon: '✈️',
    lines: `My flight to Cairo has been delayed by two hours.|رحلتي للقاهرة اتأخرت ساعتين.
Could you tell me which gate my boarding starts from?|ممكن تقولي الصعود بيبدأ من أي بوابة؟
I only have a carry-on, so I will go straight to security.|معايا شنطة يد بس، فهروح على التفتيش على طول.
The connection in Dubai leaves me forty minutes to change planes.|الترانزيت في دبي سايبلي أربعين دقيقة بس لتغيير الطيارة.
My suitcase did not arrive on the belt, so I need to file a report.|شنطتي مجتش على السير، فمحتاج أعمل محضر.
I would like an aisle seat near the front if one is still available.|عايز كرسي ممر قدام لو لسه فيه.`
  },
  {
    id: 's_interview', name: 'المقابلة', nameEn: 'Interview', icon: '💼',
    lines: `I have been working as a backend developer for four years.|بشتغل باك إند من أربع سنين.
In my last role I owned the payments service end to end.|في شغلي اللي فات كنت مسؤول عن خدمة المدفوعات من الأول للآخر.
My biggest strength is turning vague requirements into a clear plan.|أقوى نقطة عندي إني أحوّل الطلبات الغامضة لخطة واضحة.
I want to move because I need more ownership and harder problems.|عايز أنقل عشان محتاج مسؤولية أكتر ومشاكل أصعب.
Could you tell me what success looks like in the first three months?|ممكن تقولي النجاح في أول تلات شهور شكله إيه؟
I am still interviewing elsewhere, but this role is my first choice.|لسه بعمل مقابلات تانية، بس الوظيفة دي اختياري الأول.
When would you like the decision by, so I can plan accordingly?|محتاجين القرار امتى عشان أرتب حاجتي؟
Thank you for the time, I enjoyed the technical discussion.|شكرًا على وقتكم، استمتعت بالنقاش التقني.`
  },
  {
    id: 's_code', name: 'مراجعة كود', nameEn: 'Code review', icon: '💻',
    lines: `This pull request touches the sync logic, so it needs a careful review.|الطلب ده بيلمس منطق المزامنة، فمحتاج مراجعة دقيقة.
The tests pass locally, but the pipeline is still failing on lint.|التستات بتنجح عندي، بس الخط لسه واقع على الفحص.
I would rename this variable, because it does not say what it holds.|كنت هغيّر اسم المتغير، لأنه مش بيقول هو شايل إيه.
This query will scan the whole table; we should add an index.|الاستعلام ده هيمسح الجدول كله، لازم نضيف فهرس.
Can you split this into two commits so the history stays readable?|ممكن تقسّمها لكميتين عشان التاريخ يفضل مفهوم؟
I left a comment where the error is swallowed silently.|سيبت تعليق عند المكان اللي الخطأ بيتخفي فيه.
Please add a regression test for the duplicate case before we merge.|ضيف تست للسلوك المكرر قبل ما ندمج.
I rolled the deploy back because the error rate doubled.|رجعت النشر لأن معدل الأخطاء بقى الضعف.`
  },
  {
    id: 's_email', name: 'إيميلات الشغل', nameEn: 'Work emails', icon: '✉️',
    lines: `I am following up on the invoice we sent last Tuesday.|بتابع بخصوص الفاتورة اللي بعتناها الثلاثاء اللي فات.
Please find the revised scope attached, with the two extra screens included.|مرفق النطاق المعدل، وفيه الشاشتين الزيادة.
Apologies for the delay, the release slipped because of a failed migration.|أسف على التأخير، الإصدار اتأخر بسبب ترحيل فشل.
Could you confirm by Thursday so we can keep the delivery date?|ممكن تأكد قبل الخميس عشان نحافظ على ميعاد التسليم؟
I have copied Ahmed so he has the full context for the handover.|ضفت أحمد في النسخة عشان يكون معاه السياق كامل للتسليم.
I will be out of office on Sunday and back on Monday morning.|هكون خارج المكتب يوم الأحد وأرجع الاثنين الصبح.
Let me know if you would rather discuss this on a quick call.|قولي لو تحب نتكلم فيها في مكالمة سريعة.
Thanks for the quick turnaround, the team reviewed it this morning.|شكرًا على السرعة، الفريق راجعها النهارده الصبح.`
  },
];

/** Flatten the starter content into bank entries. */
export function buildStarter(kinds = { words: true, sentences: true }) {
  const out = [];
  if (kinds.words) {
    for (const g of GROUPS) {
      for (const line of g.words.split('\n')) {
        const [en, ar] = line.split('|');
        if (!en || !ar) continue;
        out.push({
          kind: 'word',
          en: en.trim(),
          ar: ar.trim(),
          category: g.id,
          source: 'starter',
          notes: g.name,
        });
      }
    }
  }
  if (kinds.sentences) {
    for (const g of SENTENCES) {
      for (const line of g.lines.split('\n')) {
        const [en, ar] = line.split('|');
        if (!en || !ar) continue;
        out.push({
          kind: 'sentence',
          en: en.trim(),
          ar: ar.trim(),
          category: g.id,
          source: 'starter',
          notes: g.name,
        });
      }
    }
  }
  return out;
}

export function starterCounts() {
  let words = 0;
  let sentences = 0;
  for (const g of GROUPS) words += g.words.split('\n').filter((l) => l.includes('|')).length;
  for (const g of SENTENCES) sentences += g.lines.split('\n').filter((l) => l.includes('|')).length;
  return { words, sentences, groups: GROUPS.length, situations: SENTENCES.length };
}

/* ---------- the one-button loader (bank view) ---------- */
import { store, esc, toast, addToBank } from './core.js';
import { award } from './game.js';

const $ = (id) => document.getElementById(id);

export function renderStarter() {
  const host = $('starterCard');
  if (!host) return;
  const c = starterCounts();
  const mine = (store.state.bank || []).filter((e) => e.source === 'starter').length;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">محتوى جاهز <em>Starter pack</em></span>
      <span class="pill">${c.words} كلمة · ${c.sentences} جملة</span>
    </div>
    <p class="muted">أساسيات مقسمة على ${c.groups} موقف (سفر، شغل، كود، إيميلات، مطعم، صحة…) بمعاني مصرية. المكرر مش هيتضاعف: أي كلمة عندك بالفعل بتتخطى.</p>
    <div class="row gap wrap mt">
      <button class="btn primary" id="stWords">حمّل ${c.words} كلمة</button>
      <button class="btn" id="stSentences">حمّل ${c.sentences} جملة شغل</button>
      <button class="btn" id="stAll">حمّل الكل</button>
    </div>
    ${mine ? `<div class="muted mt">فيه ${mine} عنصر من الحزمة دي في محصلتك.</div>` : ''}
    <div class="mt" id="stOut"></div>`;
  const run = (kinds) => () => load(kinds);
  $('stWords').onclick = run({ words: true, sentences: false });
  $('stSentences').onclick = run({ words: false, sentences: true });
  $('stAll').onclick = run({ words: true, sentences: true });
}

function load(kinds) {
  const items = buildStarter(kinds);
  let added = 0;
  let skipped = 0;
  for (const it of items) {
    const before = store.state.bank.length;
    addToBank(it);
    if (store.state.bank.length > before) added += 1;
    else skipped += 1;
  }
  store.save();
  if (added) award(Math.min(50, Math.round(added / 5)), 'starter');
  renderStarter();
  // renderStarter rebuilds the card, so the message goes in after it
  const out = $('stOut');
  if (out) {
    out.innerHTML = `<div class="status ${added ? 'ok' : 'bad'}">اتضاف ${added} جديد${skipped ? ` · ${skipped} كان موجود فاتخطى` : ''}</div>`;
  }
  toast(`اتضاف ${added}`, added ? 'ok' : 'bad');
}
