// phrases.js — مكتبة العبارات: the short work phrases he actually says.
// 9 categories, 2-5 words each, with the situation that calls for it.
// The sound is the browser's own speech (window.speechSynthesis), not a human recording,
// and the card says so.
import { store, esc, toast, speak, addToBank, normEn } from './core.js';

const $ = (id) => document.getElementById(id);

export const PHRASE_CATS = [
  { id: 'standup', name: 'ستانداب', en: 'Standup' },
  { id: 'help', name: 'طلب مساعدة', en: 'Ask for help' },
  { id: 'disagree', name: 'اعتراض مؤدب', en: 'Push back' },
  { id: 'delivery', name: 'تسليم شغل', en: 'Deliver' },
  { id: 'apology', name: 'اعتذار', en: 'Apologise' },
  { id: 'followup', name: 'متابعة', en: 'Follow up' },
  { id: 'interview', name: 'انترفيو', en: 'Interview' },
  { id: 'meeting', name: 'اجتماع', en: 'Meeting' },
  { id: 'email', name: 'إيميل قصير', en: 'Short email' },
];

/* [English, المصري, امتى تتقال] */
const DATA = {
  standup: [
    ['No blockers on my side', 'مفيش حاجة واقفة معايا', 'لما تسأل عن العوائق في الستانداب'],
    ['I am picking up the next ticket', 'هبدأ التذكرة اللي بعدها', 'لما تخلص حاجة وتقول هتعمل إيه'],
    ['Still on it from yesterday', 'لسه شغال على نفس الحاجة من امبارح', 'لما الشغل لسه مكمّل'],
    ['That is done, moving on', 'ده خلص، بكمّل', 'لما تقفل مهمة وتنتقل'],
    ['I need a hand with this', 'محتاج إيد معايا في ده', 'لما تحتاج مساعدة'],
    ['I will have an update by noon', 'هيبقى عندي تحديث قبل الضهر', 'لما محدش عارف الحالة دلوقتي'],
    ['Nothing new today', 'مفيش جديد النهاردة', 'لما مفيش تقدم يستاهل الكلام'],
    ['Same as yesterday', 'زي امبارح', 'لما الحالة م ما اتغيرتش'],
    ['I am blocked on the review', 'واقف على المراجعة', 'لما مستني حد يراجع'],
    ['It is in review now', 'داخل المراجعة دلوقتي', 'لما تخلص وتستنى رأي'],
    ['On track for Friday', 'ماشي في ميعاد الجمعة', 'لما تسأل عن الميعاد'],
    ['Slightly behind, still fine', 'متأخر شوية بس تمام', 'لما تكون ورا الجدول شوية'],
    ['I split it into two tasks', 'قسمتها لتاسكين', 'لما الشغل يكبر'],
    ['That is out of my lane', 'ده مش في نطاقي', 'لما حد يطلب حاجة مش شغلك'],
    ['I will pair with him on it', 'هعملها معاه', 'لما تحتاج تتعاون'],
    ['It is a one-line fix', 'تصليح سطر واحد', 'لما الحل بسيط'],
    ['Give me ten minutes', 'اديني عشر دقايق', 'لما تحتاج وقت قصير'],
    ['I am on it now', 'أنا شغال عليه دلوقتي', 'لما تاخد مهمة'],
    ['Let me check and confirm', 'خليني أشوف وأأكد', 'لما مش متأكد من رقم'],
    ['Nothing to report yet', 'مفيش حاجة أقولها لسه', 'لما لسه مبدئتش'],
    ['It is done and deployed', 'خلص واتنشر', 'لما الشغل يوصل'],
    ['I will take the next one', 'هاخد اللي بعده', 'لما تخلص وتطلب شغل'],
    ['I am pairing on it today', 'هعملها مع حد النهاردة', 'لما تتعاون'],
    ['That is my next task', 'دي المهمة اللي بعدها', 'لما تحدد الخطوة الجاية'],
    ['I will need a second pair of eyes', 'محتاج عين تانية', 'لما تحتاج مراجعة سريعة'],
    ['Yesterday was mostly reviews', 'امبارح كان مراجعات', 'لما تشرح يومك'],
  ],
  help: [
    ['Could you give me a hand?', 'تقدر تساعدني؟', 'لما تحتاج مساعدة مباشرة'],
    ['I am stuck on this error', 'واقف على الخطأ ده', 'لما تعلق في مشكلة'],
    ['Do you have five minutes?', 'عندك خمس دقايق؟', 'لما تحتاج وقت من زميل'],
    ['Can you take a look?', 'تقدر تبص عليه؟', 'لما تحتاج عين تانية'],
    ['Which file is this in?', 'ده في أنهي ملف؟', 'لما تدور على مكان كود'],
    ['How do you usually do this?', 'بتعمل ده إزاي عادة؟', 'لما تتعلّم طريقة الفريق'],
    ['I tried restarting it', 'جربت أعيد تشغيله', 'لما تشرح اللي جربته'],
    ['It works on my machine', 'شغال عندي', 'لما المشكلة مش بتتحاكى'],
    ['Could you share the logs?', 'تقدر تبعت اللوجز؟', 'لما تحتاج تفاصيل'],
    ['Who owns this service?', 'مين مسؤول عن السيرفس دي؟', 'لما تعرف مين تسأل'],
    ['I need access to the repo', 'محتاج صلاحية على الريبو', 'لما تحتاج صلاحيات'],
    ['Is there a doc for this?', 'فيه دوك لده؟', 'لما تدور على شرح'],
    ['I cannot reproduce it', 'مش قادر أعمله ريبروديوس', 'لما المشكلة مش بتحصل معاك'],
    ['Can we look at it together?', 'نقدر نبص عليها مع بعض؟', 'لما تحتاج جلسة مشتركة'],
    ['Which branch should I use?', 'أستخدم أنهي فرع؟', 'لما تبدأ شغل جديد'],
    ['Could you unblock me?', 'تقدر تشيل العائق ده؟', 'لما محتاج قرار من حد'],
    ['I do not have permission', 'مش عندي صلاحية', 'لما تتصادم بصلاحيات'],
    ['Ping me when you are free', 'كلمني لما تفضى', 'لما مش عايز تقاطع'],
    ['It is a quick question', 'سؤال سريع', 'لما محتاج إجابة صغيرة'],
    ['Can you point me to the owner?', 'تدلّني على المسؤول؟', 'لما تدور على حد'],
    ['Can you walk me through it', 'تقدر تمشّي معايا خطوة خطوة', 'لما تحتاج شرح عملي'],
    ['I am missing context here', 'ناقصني سياق', 'لما مش فاهم الطلب'],
    ['Which one should I pick?', 'اختار أنهي واحد؟', 'لما تحتاج قرار'],
  ],
  disagree: [
    ['I see it differently', 'أنا شايفها غير كده', 'لما تختلف في الرأي'],
    ['I am not sure that is right', 'مش متأكد إن ده صح', 'لما تشك في طرح'],
    ['Can we check the numbers?', 'نتأكد من الأرقام؟', 'لما الأرقام مش مقنعة'],
    ['That adds risk', 'ده بيزوّد المخاطرة', 'لما الحل خطر'],
    ['I would rather not ship it today', 'أفضّل ماننشرهاش النهاردة', 'لما الجودة مش جاهزة'],
    ['What if it breaks?', 'لو باظ؟', 'لما مفيش خطة بديلة'],
    ['I think we are missing a case', 'فيه حالة ناقصة', 'لما تلاقي ثغرة'],
    ['That is a fair point', 'دي نقطة عادلة', 'لما توافق جزئيًا'],
    ['Let us hear the other side', 'خلينا نسمع الرأي التاني', 'لما النقاش يميل لجهة'],
    ['I would push back on that', 'أعارض ده', 'لما محتاج تعترض بصراحة'],
    ['Can we timebox this?', 'نحدد وقت للكلام ده؟', 'لما النقاش يطول'],
    ['That changes the scope', 'ده بيغيّر النطاق', 'لما الطلب يكبر'],
    ['I need to think about it', 'محتاج أفكر', 'لما مش جاهز تقرر'],
    ['Let us take it offline', 'خلينا نكمّلها برة', 'لما النقاش مش مناسب للاجتماع'],
    ['Not now, but soon', 'مش دلوقتي، بس قريب', 'لما تأجل بذوق'],
    ['I agree with the goal', 'أنا مع الهدف', 'لما تختلف في الطريقة بس'],
    ['That is not what I meant', 'ده مش اللي قصدته', 'لما حد يفهمك غلط'],
    ['Can we test that assumption?', 'نتأكد من الافتراض ده؟', 'لما الفكرة مبنية على تخمين'],
    ['I would rather fix the cause', 'أفضّل نصلّح السبب', 'لما الحل سطحي'],
    ['Fair enough, let us do it', 'تمام، خلينا نعملها', 'لما تقتنع'],
    ['I would rather wait a day', 'أفضّل نستنى يوم', 'لما الجودة مش جاهزة'],
    ['That will bite us later', 'ده هيوجعنا بعدين', 'لما الحل السريع خطر'],
  ],
  delivery: [
    ['It is ready for review', 'جاهز للمراجعة', 'لما تخلص شغل'],
    ['I pushed the fix', 'رفعت التصليح', 'لما تحل مشكلة'],
    ['It is deployed to staging', 'اتنشر على الستيجنج', 'لما تخلص اختبار'],
    ['The build is green', 'البناء نجح', 'لما التستات تعدي'],
    ['I added tests for it', 'ضفت تستات', 'لما تسلّم كود'],
    ['Here is the pull request', 'ده الـ PR', 'لما تطلب مراجعة'],
    ['It is behind a flag', 'ورا فيتشر فلاج', 'لما الميزة مش جاهزة للكل'],
    ['I updated the docs', 'حدّثت الدوك', 'لما تغيّر سلوك'],
    ['It is on main now', 'بقى على main', 'لما يتدمج'],
    ['Ready when you are', 'جاهز لما تحب', 'لما تسلّم شغل'],
    ['I will ship it after standup', 'هنشرها بعد الستانداب', 'لما تحدد وقت النشر'],
    ['The migration is done', 'المايجريشن خلص', 'لما تخلص قاعدة البيانات'],
    ['I rolled it back', 'رجعت النسخة', 'لما حاجة تبوظ'],
    ['It is a small change', 'تغيير صغير', 'لما توضح حجم الشغل'],
    ['I left a note in the ticket', 'كتبت ملاحظة في التذكرة', 'لما تشرح قرار'],
    ['Two files changed', 'اتغير ملفين', 'لما توضح حجم الـ PR'],
    ['It is backwards compatible', 'متوافق مع القديم', 'لما تغيّر API'],
    ['I tested it on mobile', 'جربته على الموبايل', 'لما تأكد حاجة'],
    ['The PR is merged', 'الـ PR اتدمج', 'لما تخلص'],
    ['I will follow up tomorrow', 'هتابع بكرة', 'لما تحتاج متابعة'],
    ['It is ready to merge', 'جاهز للدمج', 'لما تخلص مراجعة'],
    ['I kept it small on purpose', 'خليتها صغيرة بقصد', 'لما تشرح حجم التغيير'],
  ],
  apology: [
    ['Sorry for the delay', 'آسف على التأخير', 'لما تتأخر في رد'],
    ['That was my mistake', 'الغلط غلطي', 'لما تغلط'],
    ['I should have flagged it earlier', 'كان لازم أنبّه بدري', 'لما تكتشف مشكلة متأخر'],
    ['It will not happen again', 'مش هتتكرر', 'لما تعتذر وتلتزم'],
    ['I am fixing it now', 'بصلّحها دلوقتي', 'لما تعتذر وتتحرك'],
    ['Thanks for catching that', 'شكرًا إنك لاحظتها', 'لما حد يلقط غلطك'],
    ['I missed your message', 'ماشوفتش رسالتك', 'لما ترد متأخر'],
    ['I misunderstood the request', 'فهمت الطلب غلط', 'لما تعمل حاجة مش مطلوبة'],
    ['Sorry, I was on another call', 'آسف، كنت في مكالمة', 'لما متأخر في رد'],
    ['I dropped the ball on this', 'قصّرت في ده', 'لما تنسى حاجة'],
    ['Let me make it right', 'خليني أصلّحها', 'لما تعتذر وتقترح حل'],
    ['I sent it to the wrong person', 'بعتّه لشخص غلط', 'لما تعمل غلطة في الإرسال'],
    ['I should have asked first', 'كان لازم أسأل الأول', 'لما تتصرف من غير موافقة'],
    ['It is on me this time', 'المرة دي عليّا', 'لما تتحمل المسؤولية'],
    ['Thanks for your patience', 'شكرًا على صبرك', 'لما حد يستنى'],
    ['I will double-check next time', 'هتأكد مرتين المرة الجاية', 'لما تغلط في تفصيلة'],
    ['That was not my intention', 'ده مكانش قصدي', 'لما كلامك يتفهم غلط'],
    ['Apologies for the noise', 'آسف على الدوشة', 'لما تعمل ضجة في الشات'],
    ['I will own the follow-up', 'هتابع أنا', 'لما تعتذر وتتحرك'],
  ],
  followup: [
    ['Just checking in on this', 'بتابع في الموضوع ده', 'لما متابع طلب'],
    ['Any update on this?', 'فيه تحديث؟', 'لما مستني رد'],
    ['Gentle reminder on this', 'تذكير لطيف', 'لما محتاج رد من غير ضغط'],
    ['Is this still on your radar?', 'لسه في بالك؟', 'لما الطلب نام'],
    ['Can I close this?', 'أقفله؟', 'لما الشغل يخلص'],
    ['I will ping you next week', 'هكلمك الأسبوع الجاي', 'لما تأجل'],
    ['Let me know if it slips', 'قولي لو اتأخر', 'لما تعتمد على حد'],
    ['Following up on my last message', 'بتابع رسالتي الأخيرة', 'لما مفيش رد'],
    ['Do you need anything from me?', 'محتاج مني حاجة؟', 'لما تساعد حد'],
    ['I have not heard back yet', 'لسه مجاليش رد', 'لما توضح الحالة'],
    ['Shall we set a time?', 'نحدد وقت؟', 'لما محتاج اجتماع'],
    ['It is still pending', 'لسه معلّق', 'لما تسأل عن الحالة'],
    ['I will chase it up', 'هتابعها', 'لما تاخد مسؤولية المتابعة'],
    ['Thanks for the quick reply', 'شكرًا على الرد السريع', 'لما حد يرد بسرعة'],
    ['Let us keep this moving', 'خلينا نكمّل', 'لما الشغل يبطأ'],
    ['Back to this after the weekend', 'نرجع لها بعد الويكند', 'لما تأجل'],
    ['Any blockers I can clear?', 'فيه حاجة أشيلها؟', 'لما تساعد فريقك'],
    ['I am waiting on the vendor', 'مستني المورّد', 'لما العائق خارجي'],
    ['Let us sync tomorrow', 'نتكلم بكرة', 'لما تحتاج متابعة'],
    ['Just a nudge on this', 'تذكير بسيط', 'لما مفيش رد'],
    ['Is this still needed?', 'لسه محتاجين ده؟', 'لما الطلب يقدم'],
  ],
  interview: [
    ['Tell me about yourself', 'احكيلي عن نفسك', 'لما تبدأ الانترفيو'],
    ['I have five years of experience', 'عندي خمس سنين خبرة', 'لما تسأل عن خبرتك'],
    ['My strength is debugging', 'قوتي في الديباج'],
    ['I am learning Go now', 'بتعلم Go دلوقتي', 'لما تسأل عن التعلم'],
    ['Why are you leaving?', 'ليه سايب شغلك؟', 'لما تسأل عن السبب'],
    ['I want more ownership', 'عايز مسؤولية أكتر', 'لما تشرح هدفك'],
    ['Can you walk me through it?', 'تقدر تشرحها خطوة خطوة؟', 'لما تسأل عن تفاصيل'],
    ['I handled that migration', 'أنا عملت المايجريشن دي', 'لما تسأل عن إنجاز'],
    ['We had a tight deadline', 'كان عندنا ميعاد ضيق', 'لما تسأل عن ضغط'],
    ['I would do it differently now', 'كنت هعملها بشكل تاني دلوقتي', 'لما تسأل عن غلطة'],
    ['What does success look like?', 'النجاح شكله إيه؟', 'لما تسأل عن الدور'],
    ['How big is the team?', 'الفريق كام واحد؟', 'لما تسأل عن الفريق'],
    ['Do you have any questions?', 'عندك أسئلة؟', 'لما الانترفيو يخلص'],
    ['I am looking for growth', 'بدور على نمو', 'لما تسأل عن هدفك'],
    ['It was a team effort', 'كان مجهود فريق', 'لما تحكي نجاح'],
    ['I own that part of the system', 'أنا مسؤول عن الجزء ده', 'لما تسأل عن دورك'],
    ['I can start in two weeks', 'أقدر أبدأ بعد أسبوعين', 'لما تسأل عن المعاد'],
    ['What is the on-call rotation?', 'نظام الأون كول إيه؟', 'لما تسأل عن الشغل'],
    ['Thank you for your time', 'شكرًا على وقتك', 'لما تخلص'],
    ['I am excited about this role', 'متحمس للدور ده', 'لما تقفل الانترفيو'],
    ['I learn fast on the job', 'بتعلم بسرعة في الشغل', 'لما تسأل عن التعلم'],
    ['I prefer clear feedback', 'بحب الفيدباك الواضح', 'لما تسأل عن طريقة العمل'],
  ],
  meeting: [
    ['Can everyone hear me?', 'كل الناس سامعاني؟', 'لما تبدأ مكالمة'],
    ['Let us start with the agenda', 'نبدأ بالأجندة', 'لما تفتح اجتماع'],
    ['Could you share your screen?', 'تشيّر شاشتك؟', 'لما محتاج عرض'],
    ['Sorry, you are breaking up', 'الصوت بيقطع', 'لما الاتصال وحش'],
    ['Can we come back to that?', 'نرجع للنقطة دي؟', 'لما الموضوع يتشعب'],
    ['I will take notes', 'هكتب الملاحظات', 'لما تحتاج توثيق'],
    ['Who is taking this action?', 'مين هيعمل ده؟', 'لما تقفل نقطة'],
    ['Let us timebox it', 'نحدد وقت', 'لما النقاش يطول'],
    ['That is a separate topic', 'ده موضوع تاني', 'لما حد يخرج عن الأجندة'],
    ['We are running out of time', 'الوقت بيخلص', 'لما تقرب النهاية'],
    ['I will send the notes', 'هبعت الملاحظات', 'لما تخلص'],
    ['Can you repeat that?', 'تعيد تاني؟', 'لما تفوتك نقطة'],
    ['Let us vote on it', 'خلينا نصوّت', 'لما مفيش اتفاق'],
    ['Any objections?', 'فيه اعتراض؟', 'لما تقفل قرار'],
    ['Let us park that', 'نأجلها', 'لما موضوع ياخد وقت'],
    ['Who is the owner here?', 'مين المسؤول هنا؟', 'لما مفيش وضوح'],
    ['That works for me', 'ده تمام معايا', 'لما توافق'],
    ['Can we do it async?', 'نعملها على الشات؟', 'لما الاجتماع مش ضروري'],
    ['Thanks everyone', 'شكرًا للجميع', 'لما تخلص'],
    ['Let us keep it short', 'خلينا نختصر', 'لما الوقت ضيق'],
    ['I will follow up after', 'هتابع بعد كده', 'لما تقفل نقطة'],
    ['Can you hear me now?', 'سامعني دلوقتي؟', 'لما الصوت يقطع'],
    ['Let us park it for now', 'نأجلها دلوقتي', 'لما الوقت يخلص'],
    ['I will share the deck after', 'هبعت العرض بعد كده', 'لما تعرض حاجة'],
  ],
  email: [
    ['Just a quick note', 'ملاحظة سريعة', 'لما تفتح إيميل قصير'],
    ['Thanks for the update', 'شكرًا على التحديث', 'لما ترد على تحديث'],
    ['Please find it attached', 'الملف مرفق', 'لما تبعت مرفق'],
    ['Let me know if that works', 'قولي لو ده تمام', 'لما تقترح حاجة'],
    ['Happy to jump on a call', 'ممكن نتكلم في مكالمة', 'لما الكلام يطول'],
    ['I will follow up next week', 'هتابع الأسبوع الجاي', 'لما تقفل إيميل'],
    ['Sorry for the short notice', 'آسف على التنبيه المتأخر', 'لما تبعت حاجة مفاجئة'],
    ['Circling back on this', 'برجع للموضوع ده', 'لما تتابع'],
    ['Could you confirm by Friday?', 'تأكدلي قبل الجمعة؟', 'لما تحتاج رد بموعد'],
    ['No action needed', 'مفيش حاجة مطلوبة', 'لما تبعت للعلم'],
    ['Copying the team', 'بضيف الفريق في النسخة', 'لما تعمل CC'],
    ['Thanks in advance', 'شكرًا مقدمًا', 'لما تطلب حاجة'],
    ['As discussed', 'زي ما اتكلمنا', 'لما تبدأ إيميل'],
    ['Please disregard my last email', 'اتجاهلوا إيميلي الأخير', 'لما تغلط في إرسال'],
    ['I am out of office', 'أنا برة المكتب', 'لما تسافر'],
    ['Back on Monday', 'هرجع الاتنين', 'لما تحدد الرجوع'],
    ['Let me know your thoughts', 'قولي رأيك', 'لما تطلب رأي'],
    ['Short answer: yes', 'الإجابة: أيوه', 'لما ترد بسرعة'],
    ['Best regards', 'مع أطيب التحيات', 'لما تقفل إيميل'],
    ['Just bumping this', 'برفع الموضوع تاني', 'لما مفيش رد'],
    ['See the thread below', 'التفاصيل تحت', 'لما تحيل لموضوع قديم'],
    ['I will keep you posted', 'هخليك في الصورة', 'لما توعد بتحديث'],
    ['Quick question below', 'سؤال سريع تحت', 'لما تفتح إيميل'],
    ['Thanks for flagging this', 'شكرًا إنك نبّهت', 'لما حد ينبهك لمشكلة'],
  ],
};

export const PHRASES = Object.entries(DATA).flatMap(([cat, list]) =>
  list.map(([en, ar, when]) => ({ cat, en, ar, when })));

let currentCat = 'standup';

export function renderPhrases() {
  const host = $('phraseCard');
  if (!host) return;
  const bank = store.state.bank || [];
  const known = new Set(bank.map((e) => normEn(e.en)));
  const list = PHRASES.filter((p) => p.cat === currentCat);
  const mine = list.filter((p) => known.has(normEn(p.en))).length;
  host.innerHTML = `
    <div class="phr-head">
      <div>
        <h2 class="phr-title">مكتبة العبارات <em>Work phrases</em></h2>
        <p class="phr-sub">${PHRASES.length} عبارة شغل قصيرة في ${PHRASE_CATS.length} تصنيفات، كل واحدة بجملة موقف تقول امتى تتقال. الصوت من المتصفح (مش تسجيل بشري).</p>
      </div>
      <span class="phr-stat">${mine} من ${list.length} عندك</span>
    </div>
    <div class="phr-cats">
      ${PHRASE_CATS.map((c) => `<button class="phr-cat${c.id === currentCat ? ' on' : ''}" data-cat="${c.id}">${esc(c.name)}<em>${esc(c.en)}</em></button>`).join('')}
    </div>
    <div class="phr-list">
      ${list.map((p, i) => `
        <div class="phr-row">
          <div class="phr-main">
            <div class="phr-en" dir="ltr">${esc(p.en)}</div>
            <div class="phr-ar">${esc(p.ar)}</div>
            <div class="phr-when">امتى: ${esc(p.when)}</div>
          </div>
          <div class="phr-acts">
            <button class="icon-btn" data-phr-say="${i}" title="اسمعها">🔊</button>
            <button class="icon-btn" data-phr-save="${i}" title="احفظها في المحصلة" ${known.has(normEn(p.en)) ? 'disabled' : ''}>${known.has(normEn(p.en)) ? '✓' : '+'}</button>
          </div>
        </div>`).join('')}
    </div>`;
  host.querySelectorAll('[data-cat]').forEach((b) => {
    b.onclick = () => { currentCat = b.dataset.cat; renderPhrases(); };
  });
  host.querySelectorAll('[data-phr-say]').forEach((b) => {
    b.onclick = () => speak(list[Number(b.dataset.phrSay)].en);
  });
  host.querySelectorAll('[data-phr-save]').forEach((b) => {
    b.onclick = () => {
      const p = list[Number(b.dataset.phrSave)];
      const before = store.state.bank.length;
      addToBank({ kind: 'phrase', en: p.en, ar: p.ar, category: 'عبارات شغل', source: 'manual' });
      if (store.state.bank.length > before) {
        toast('اتحفظت في المحصلة', 'ok');
        if (window.__refreshBank) window.__refreshBank();
      } else toast('كانت موجودة', 'bad');
      renderPhrases();
    };
  });
}
