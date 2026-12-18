import json, io

def append(name, rows):
    cur = json.load(io.open(name + '.json', encoding='utf-8'))
    cur.extend(rows)
    io.open(name + '.json', 'w', encoding='utf-8').write(json.dumps(cur, ensure_ascii=False, indent=0))
    print(name, len(cur))

def pairs(txt):
    out = []
    for line in txt.strip().splitlines():
        line = line.strip()
        if not line or '|' not in line:
            continue
        en, ar = line.split('|', 1)
        out.append([en.strip(), ar.strip()])
    return out

# ---------- explicit vocabulary ----------
TECH = """
accelerometer|مقياس تسارع
active cooling|تبريد نشط
adapter card|كرت محوّل
ambient light sensor|حسّاس ضوء محيط
analog signal|إشارة تناظرية
audio codec|مُرمِّز صوت
backlight|إضاءة خلفية
bandwidth cap|حد عرض النطاق
battery cycle life|عمر دورات البطارية
battery health|صحة البطارية
biometric authentication|مصادقة حيوية
bluetooth low energy|بلوتوث منخفض الطاقة
boot time|زمن الإقلاع
bus speed|سرعة الناقل
cable modem|مودم كابل
capacitive touch|لمس سعوي
card reader|قارئ كروت
charge controller|منظم الشحن
chip architecture|معمارية الشريحة
cloud storage gateway|بوابة تخزين سحابي
coaxial cable|كابل محوري
color gamut|نطاق الألوان
compute node|عقدة حسابية
contactless payment|دفع بلا تلامس
contrast ratio|نسبة التباين
crop sensor|حسّاس اقتصاص
cryptographic chip|شريحة تشفير
data retention|مدة الاحتفاظ بالبيانات
dc motor|محرك تيار مستمر
device tree|شجرة الأجهزة
die size|حجم الشريحة
digital pen|قلم رقمي
display panel|لوحة العرض
dock station|قاعدة توصيل
dual band|نطاق مزدوج
dynamic range|المدى الديناميكي
efficiency curve|منحنى الكفاءة
electromagnetic pulse|نبضة كهرومغناطيسية
energy harvesting|حصاد الطاقة
ethernet cable|كابل إيثرنت
external drive|قرص خارجي
fan speed|سرعة المروحة
fiber optic cable|كابل ألياف بصرية
field of view|مجال الرؤية
fingerprint reader|قارئ بصمة
flash memory|ذاكرة فلاش
flexible display|شاشة مرنة
frame buffer|مخزن الإطارات
frequency band|نطاق ترددي
gigabit ethernet|إيثرنت جيجابت
graphics driver|تعريف الرسوميات
gyroscope|جيروسكوب
hardware acceleration|تسريع عتادي
hardware wallet|محفظة عتادية
heat pipe|أنبوب حراري
hot swap|تبديل ساخن
hybrid drive|قرص هجين
infrared sensor|حسّاس أشعة تحت حمرة
inkjet printer|طابعة نافثة للحبر
input device|جهاز إدخال
integrated circuit|دائرة متكاملة
interrupt request|طلب مقاطعة
keyboard layout|تخطيط لوحة المفاتيح
laser printer|طابعة ليزر
led matrix|مصفوفة LED
lens aperture|فتحة العدسة
liquid cooling|تبريد سائل
lithium battery|بطارية ليثيوم
logic gate|بوابة منطقية
magnetic storage|تخزين مغناطيسي
mechanical keyboard|كيبورد ميكانيكي
memory bus|ناقل الذاكرة
memory module|وحدة ذاكرة
micro sd card|كرت microSD
microphone array|مصفوفة ميكروفونات
microprocessor|معالج دقيق
mobile hotspot|نقطة اتصال محمولة
modular design|تصميم معياري
motion sensor|حسّاس حركة
network card|كرت شبكة
noise cancellation|إلغاء الضوضاء
optical drive|مشغّل بصري
optical zoom|تكبير بصري
output device|جهاز إخراج
overheating|ارتفاع حرارة
passive cooling|تبريد سلبي
photodiode|ثنائي ضوئي
pixel density|كثافة البكسلات
platter|قرص ممغنط
power adapter|محوّل طاقة
power efficiency|كفاءة الطاقة
printed circuit board|لوحة دوائر مطبوعة
projector|جهاز عرض
proximity sensor|حسّاس قرب
quantum dot|نقطة كمية
radio frequency|ترددات راديوية
rare earth magnet|مغناطيس أرضي نادر
read write head|رأس القراءة والكتابة
regenerative braking|فرملة استردادية
remote control|تحكم عن بُعد
resistive touch|لمس مقاومي
robot arm|ذراع روبوت
sata cable|كابل SATA
screen protector|حامي شاشة
sd card|كرت SD
security chip|شريحة أمان
semiconductor fab|مصنع أشباه موصلات
silicon wafer|شريحة سيليكون
smart card|كرت ذكي
solar panel|لوح شمسي
sound card|كرت صوت
speaker driver|مشغّل الصوت
spindle speed|سرعة الدوران
storage controller|متحكم التخزين
switching power supply|مزوّد طاقة مبدّل
system on chip|نظام على شريحة
tactile feedback|رد فعل لمسي
thermal camera|كاميرا حرارية
thermal design power|حد التصميم الحراري
touch digitizer|رقمنة اللمس
trackball|كرة تتبع
trackpad|لوحة تتبع
transfer rate|معدّل النقل
ultrasonic sensor|حسّاس فوق صوتي
usb hub|موزّع USB
vibration motor|محرك اهتزاز
video card|كرت شاشة
virtual desktop|سطح مكتب افتراضي
voltage regulator|منظّم جهد
watt hour|واط ساعة
wear leveling|توزيع التآكل
wifi antenna|هوائي واي فاي
wifi channel|قناة واي فاي
wireless charging|شحن لاسلكي
zoom lens|عدسة تكبير
"""

NET = """
abuse report|بلاغ إساءة
acceptable use policy|سياسة الاستخدام المقبول
affiliate link|رابط تسويق بالعمولة
api key|مفتاح واجهة برمجية
api rate limit|حد معدّل الواجهة
application firewall|جدار حماية تطبيقات
archive page|صفحة أرشيف
authentication cookie|كوكي مصادقة
authoritative server|سيرفر مرجعي
bandwidth throttling|تقييد عرض النطاق
banner ad|إعلان بانر
blacklist feed|قائمة حظر
bookmark sync|مزامنة المفضلة
breadcrumb navigation|مسار تنقل
browser cache|كاش المتصفح
browser fingerprint|بصمة المتصفح
bulk redirect|تحويل جماعي
cache busting|تجاوز الكاش
canonical tag|وسم العنوان الأساسي
captcha challenge|تحدي إثبات الإنسان
checkout flow|مسار الدفع
client certificate|شهادة العميل
click fraud|احتيال نقرات
comment spam|سبام التعليقات
content delivery|توصيل المحتوى
content moderation|مراجعة المحتوى
cookie banner|لافتة الكوكيز
cookie consent|موافقة الكوكيز
crawl delay|تأخير الزحف
cross origin request|طلب من مصدر متقاطع
custom domain|نطاق مخصص
dark pattern|نمط خادع
data breach|تسرّب بيانات
delegation record|سجل تفويض
digest authentication|مصادقة بالملخص
directory listing|قائمة مجلد
dns over https|DNS عبر HTTPS
dnssec|تأمين DNS
domain age|عمر النطاق
domain lock|قفل النطاق
domain transfer|نقل النطاق
dynamic dns|DNS ديناميكي
email alias|عنوان بريد بديل
email header|ترويسة بريد
email spoofing|انتحال بريد
endpoint security|أمان الأجهزة الطرفية
error page|صفحة خطأ
favicon|أيقونة الموقع
feed reader|قارئ تغذيات
firewall rule|قاعدة جدار حماية
form spam|سبام النماذج
full text search|بحث نصي كامل
geo blocking|حجب جغرافي
geo targeting|استهداف جغرافي
guest post|مقال ضيف
hard bounce|ارتداد دائم
hidden field|حقل مخفي
honeypot|مصيدة
host header|ترويسة المضيف
hotlink|سحب مباشر للملف
http header|ترويسة HTTP
http method|طريقة HTTP
http request|طلب HTTP
http response|استجابة HTTP
identity provider|مزوّد الهوية
image cdn|شبكة توصيل صور
impression count|عدد مرات الظهور
inbound link|رابط وارد
interstitial ad|إعلان بيني
ip geolocation|تحديد الموقع بالعنوان
keyword research|بحث الكلمات المفتاحية
landing page|صفحة هبوط
lazy image|صورة بتحميل مؤجل
link building|بناء الروابط
local seo|تحسين محلي
log file rotation|تدوير ملفات السجل
mail relay|مرحّل بريد
meta description|وصف ميتا
meta keywords|كلمات مفتاحية ميتا
mobile first|الموبايل أولًا
native ad|إعلان أصلي
nofollow link|رابط nofollow
off page seo|تحسين خارج الصفحة
on page seo|تحسين داخل الصفحة
open graph|وسوم Open Graph
organic traffic|زيارات طبيعية
outbound link|رابط خارج
page authority|قوة الصفحة
page speed|سرعة الصفحة
paid search|بحث مدفوع
password reset|إعادة تعيين كلمة المرور
payment gateway|بوابة دفع
pay per click|الدفع لكل نقرة
permission prompt|طلب إذن
phishing email|بريد تصيّد
privacy policy|سياسة خصوصية
proxy log|سجل الوسيط
publish date|تاريخ النشر
referrer header|ترويسة المرجع
regional cdn|شبكة إقليمية
renewal date|تاريخ التجديد
replay attack|هجوم إعادة إرسال
resource hint|تلميح موارد
responsive design|تصميم متجاوب
returning visitor|زائر عائد
root domain|النطاق الجذري
safelist|قائمة آمنة
schema markup|ترميز مخطّط
scroll depth|عمق التمرير
search console|وحدة تحكم البحث
secure cookie|كوكي آمن
server log|سجل السيرفر
session id|معرّف الجلسة
sitemap index|فهرس خرائط الموقع
soft bounce|ارتداد مؤقت
spam score|درجة السبام
ssl renewal|تجديد الشهادة
staging domain|نطاق تجهيز
subscriber list|قائمة مشتركين
testimonials|شهادات عملاء
third party script|سكربت طرف ثالث
time on page|زمن البقاء بالصفحة
tracking script|سكربت تتبّع
traffic spike|قفزة زيارات
trust seal|شارة ثقة
unique visitor|زائر فريد
user agent|وكيل المستخدم
utm campaign|حملة UTM
verification record|سجل تحقق
virtual host|مضيف افتراضي
web analytics tag|وسم تحليلات
webhook event|حدث خطاف
"""

HOST = """
account suspended|حساب موقوف
additional ip|عنوان IP إضافي
annual billing|فوترة سنوية
api token|توكن واجهة
application hosting|استضافة تطبيقات
auto scaling group|مجموعة توسع تلقائي
backup rotation|تدوير النسخ
bandwidth graph|رسم عرض النطاق
billing cycle|دورة الفوترة
block storage volume|وحدة تخزين كتل
browser caching rule|قاعدة كاش المتصفح
build command|أمر البناء
certificate pinning|تثبيت الشهادة
cluster node|عقدة عنقود
cold start|بداية باردة
compute instance|نسخة حسابية
container image|صورة حاوية
control panel login|دخول لوحة التحكم
cron schedule|جدولة مهمة
custom nameserver|خادم أسماء مخصص
daily backup|نسخة يومية
database dump|نسخة قاعدة بيانات
database replica|نسخة قاعدة بيانات
dedicated bandwidth|نطاق مخصص
dns template|قالب DNS
domain alias|اسم نطاق بديل
downgrade plan|تخفيض الخطة
egress traffic|حركة خارجة
elastic ip|عنوان IP مرن
email quota|حصة البريد
entry process|عملية دخول
environment file|ملف بيئة
failover ip|عنوان IP احتياطي
file permissions|صلاحيات الملفات
firewall group|مجموعة جدار حماية
free trial|تجربة مجانية
ftp account|حساب FTP
git hook|خطاف Git
grace period|فترة سماح
health endpoint|نقطة فحص الحالة
high availability|توافر عالٍ
hosting plan|خطة استضافة
hourly billing|فوترة بالساعة
http compression|ضغط HTTP
image registry|سجل صور
inbound traffic|حركة داخلة
instance type|نوع النسخة
ip allocation|تخصيص عنوان
kernel version|إصدار النواة
key pair|زوج مفاتيح
lamp stack|حزمة LAMP
load balancer pool|مجموعة موزع الحمل
log retention|احتفاظ بالسجلات
managed database|قاعدة بيانات مُدارة
memory overcommit|تجاوز الذاكرة
migration checklist|قائمة النقل
monthly transfer|نقل شهري
mount point|نقطة تحميل
nameserver change|تغيير خادم الأسماء
network acl|قائمة تحكم شبكة
object bucket|حاوية كائنات
one click restore|استعادة بضغطة
operating system template|قالب نظام تشغيل
outbound limit|حد خارجي
panel user|مستخدم اللوحة
password policy|سياسة كلمات المرور
php extension|إضافة PHP
plan upgrade|ترقية الخطة
private network|شبكة خاصة
provisioning|تجهيز الموارد
public ip|عنوان IP عام
quota alert|تنبيه الحصة
ram upgrade|ترقية الذاكرة
region selection|اختيار المنطقة
reserved instance|نسخة محجوزة
resolver config|إعداد المحلل
resource pool|مجموعة موارد
restart policy|سياسة إعادة التشغيل
root access|دخول الجذر
scheduled task|مهمة مجدولة
security group|مجموعة أمان
server location|موقع السيرفر
shared ip|عنوان مشترك
snapshot policy|سياسة اللقطات
ssh tunnel|نفق SSH
staging site|موقع تجهيز
storage class|فئة التخزين
subdomain mapping|ربط نطاق فرعي
support ticket|تذكرة دعم
suspended domain|نطاق موقوف
swap file|ملف تبديل
temp directory|مجلد مؤقت
termination protection|حماية من الحذف
traffic quota|حصة الترافيك
transfer limit|حد النقل
uptime guarantee|ضمان التشغيل
user isolation|عزل المستخدمين
virtual private cloud|سحابة خاصة افتراضية
volume snapshot|لقطة وحدة تخزين
web hosting panel|لوحة استضافة
web server config|إعداد سيرفر الويب
wordpress toolkit|أدوات ووردبريس
zone transfer|نقل المنطقة
"""

append('technology', pairs(TECH))
append('internet', pairs(NET))
append('hosting', pairs(HOST))

# ---------- generated families: real terms, Arabic composed from curated parts ----------
def fam(cat, head_en, head_ar, mods, sep=' '):
    rows = []
    for en, ar in mods:
        rows.append([(en + sep + head_en).strip(), (head_ar + ' ' + ar).strip()])
    append(cat, rows)

# HTTP status errors
codes = [('400', 'طلب غير صالح'), ('401', 'غير مصرح'), ('403', 'محجوب'), ('404', 'غير موجود'), ('405', 'طريقة غير مسموحة'),
         ('408', 'انتهاء المهلة'), ('409', 'تعارض'), ('410', 'محذوف نهائيًا'), ('413', 'حجم كبير جدًا'), ('415', 'نوع غير مدعوم'),
         ('418', 'إبريق شاي'), ('422', 'بيانات غير قابلة للمعالجة'), ('429', 'طلبات كثيرة'), ('500', 'خطأ داخلي'),
         ('501', 'غير منفّذ'), ('502', 'بوابة خاطئة'), ('503', 'خدمة غير متاحة'), ('504', 'بوابة انتهت مهلتها')]
append('internet', [[f'http {c} error', f'خطأ {c} — {ar}'] for c, ar in codes])

# Git commands
git = [('clone', 'استنساخ مستودع'), ('pull', 'سحب التحديثات'), ('push', 'رفع التغييرات'), ('fetch', 'جلب بلا دمج'),
       ('merge', 'دمج فرع'), ('rebase', 'إعادة تأسيس الفرع'), ('reset', 'إرجاع التغييرات'), ('revert', 'التراجع عن كوميت'),
       ('stash', 'تخزين مؤقت للتغييرات'), ('tag', 'وسم إصدار'), ('blame', 'نسبة الأسطر لكاتبها'), ('bisect', 'تضييق نطاق الخطأ'),
       ('cherry-pick', 'نقل كوميت واحد'), ('log', 'سجل الكوميتات'), ('diff', 'فرق التغييرات'), ('status', 'حالة المستودع'),
       ('checkout', 'التبديل لفرع'), ('branch', 'إنشاء فرع'), ('remote', 'إدارة المستودع البعيد'), ('submodule', 'مستودع فرعي'),
       ('worktree', 'شجرة عمل إضافية'), ('reflog', 'سجل المراجع'), ('gc', 'تنظيف المستودع'), ('hooks', 'خطافات Git')]
append('programming', [[f'git {en}', f'أمر git {en} — {ar}'] for en, ar in git])

# containers / kubernetes
k8s = [('pod', 'أصغر وحدة تشغيل'), ('service', 'خدمة شبكية'), ('ingress', 'مدخل حركة'), ('configmap', 'خريطة إعدادات'),
       ('secret', 'سر مشفّر'), ('helm chart', 'حزمة Helm'), ('namespace', 'فضاء أسماء'), ('deployment', 'نشر تطبيق'),
       ('statefulset', 'مجموعة حالة'), ('daemonset', 'مجموعة خدمة'), ('persistent volume', 'وحدة تخزين دائمة'),
       ('node pool', 'مجموعة عقد'), ('kubelet', 'وكيل العقدة'), ('kubectl', 'أداة إدارة العنقود'), ('control plane', 'مستوى التحكم'),
       ('worker node', 'عقدة عمل'), ('service mesh', 'شبكة خدمات'), ('sidecar', 'حاوية مرافقة')]
append('programming', [[f'kubernetes {en}', f'{ar} في Kubernetes'] for en, ar in k8s])

# docker
dock = [('build', 'بناء صورة'), ('run', 'تشغيل حاوية'), ('pull', 'سحب صورة'), ('push', 'رفع صورة'), ('compose', 'تشغيل عدة حاويات'),
        ('dockerfile', 'ملف تعريف الصورة'), ('image layer', 'طبقة صورة'), ('container registry', 'سجل الحاويات'), ('volume', 'وحدة تخزين'),
        ('network', 'شبكة حاويات'), ('healthcheck', 'فحص صحة الحاوية'), ('entrypoint', 'نقطة دخول الحاوية')]
append('programming', [[f'docker {en}', f'{ar} في دوكر'] for en, ar in dock])

# testing families
tests = [('unit', 'وحدة'), ('integration', 'تكامل'), ('end to end', 'من الطرف للطرف'), ('smoke', 'دخان'), ('regression', 'انحدار'),
         ('acceptance', 'قبول'), ('load', 'حمل'), ('stress', 'إجهاد'), ('soak', 'تحمّل طويل'), ('chaos', 'فوضى'),
         ('fuzz', 'إدخال عشوائي'), ('snapshot', 'لقطة'), ('contract', 'تعاقدي'), ('accessibility', 'إتاحة'), ('security', 'أمان')]
append('programming', [[f'{en} testing', f'اختبار {ar}'] for en, ar in tests])

# databases
db = [('primary key', 'مفتاح أساسي'), ('foreign key', 'مفتاح خارجي'), ('unique index', 'فهرس فريد'), ('clustered index', 'فهرس عنقودي'),
      ('covering index', 'فهرس مغطّي'), ('query plan', 'خطة تنفيذ'), ('full table scan', 'مسح كامل للجدول'),
      ('write ahead log', 'سجل الكتابة المسبقة'), ('sharding', 'تقسيم أفقي'), ('partitioning', 'تقسيم جدول'),
      ('replication lag', 'تأخر النسخ'), ('point in time recovery', 'استعادة لحظة زمنية'), ('connection string', 'سلسلة اتصال'),
      ('stored procedure', 'إجراء مخزّن'), ('trigger', 'محفّز'), ('view', 'عرض'), ('materialized view', 'عرض محسوب'),
      ('deadlock detection', 'كشف الجمود'), ('vacuum', 'تنظيف الجدول'), ('autovacuum', 'تنظيف تلقائي')]
append('programming', [[en, ar] for en, ar in db])

# web frontend concepts
web = [('event listener', 'مستمع حدث'), ('event bubbling', 'فقاعات الأحداث'), ('event delegation', 'تفويض الأحداث'),
       ('dom node', 'عقدة DOM'), ('state management', 'إدارة الحالة'), ('props drilling', 'تمرير الخصائص'),
       ('component lifecycle', 'دورة حياة المكوّن'), ('bundle size', 'حجم الحزمة'), ('hot module replacement', 'استبدال الوحدة الساخن'),
       ('server side rendering', 'رسم من السيرفر'), ('static site generation', 'توليد موقع ثابت'), ('incremental regeneration', 'توليد تدريجي'),
       ('hydration', 'ترطيب الصفحة'), ('islands architecture', 'معمارية الجزر'), ('route guard', 'حارس المسار'),
       ('lazy route', 'مسار مؤجل'), ('form validation', 'تحقق النموذج'), ('controlled input', 'حقل متحكّم'),
       ('uncontrolled input', 'حقل غير متحكّم'), ('custom hook', 'خطاف مخصص'), ('context provider', 'مزوّد السياق'),
       ('portal', 'بوابة رسم'), ('ref forwarding', 'تمرير المرجع'), ('suspense boundary', 'حد الانتظار')]
append('programming', [[en, ar] for en, ar in web])

# cloud building blocks
cloud = [('virtual machine', 'آلة افتراضية'), ('object storage', 'تخزين كائنات'), ('block volume', 'وحدة كتلة'),
         ('load balancer', 'موزّع أحمال'), ('autoscaling group', 'مجموعة توسع تلقائي'), ('serverless function', 'دالة بلا سيرفر'),
         ('managed database', 'قاعدة بيانات مُدارة'), ('message queue', 'طابور رسائل'), ('iam role', 'دور صلاحيات'),
         ('iam policy', 'سياسة صلاحيات'), ('vpc', 'سحابة خاصة افتراضية'), ('nat gateway', 'بوابة ترجمة عناوين'),
         ('internet gateway', 'بوابة إنترنت'), ('peering connection', 'ربط شبكتين'), ('spot instance', 'نسخة بمزايدة'),
         ('on demand instance', 'نسخة عند الطلب'), ('reserved capacity', 'سعة محجوزة'), ('edge location', 'موقع طرفي'),
         ('cold storage', 'تخزين بارد'), ('warm storage', 'تخزين دافئ'), ('data egress', 'حركة بيانات خارجة'),
         ('service quota', 'حصة خدمة'), ('billing alarm', 'تنبيه فوترة'), ('cost allocation tag', 'وسم توزيع تكلفة')]
append('hosting', [[en, ar] for en, ar in cloud])

# hosting plan / billing families
plans = [('starter', 'مبتدئ'), ('basic', 'أساسية'), ('business', 'أعمال'), ('premium', 'متقدمة'), ('enterprise', 'مؤسسات'),
         ('developer', 'مطورين'), ('agency', 'وكالات'), ('ecommerce', 'تجارة إلكترونية'), ('wordpress', 'ووردبريس'),
         ('node.js', 'نود'), ('python', 'بايثون'), ('django', 'جانغو'), ('laravel', 'لارافيل')]
append('hosting', [[f'{en} hosting', f'استضافة {ar}'] for en, ar in plans])
append('hosting', [[f'{en} plan', f'خطة {ar}'] for en, ar in plans[:6]])
append('hosting', [[f'{en} server', f'سيرفر {ar}'] for en, ar in [('web', 'ويب'), ('mail', 'بريد'), ('database', 'قواعد بيانات'),
                                                                  ('file', 'ملفات'), ('application', 'تطبيقات'), ('proxy', 'وسيط'),
                                                                  ('dns', 'أسماء نطاقات'), ('backup', 'نسخ احتياطي'), ('build', 'بناء'),
                                                                  ('staging', 'تجهيز'), ('production', 'إنتاج'), ('test', 'اختبار')]])
# monitoring families
append('hosting', [[f'{en} alert', f'تنبيه {ar}'] for en, ar in [('cpu', 'معالج'), ('memory', 'ذاكرة'), ('disk', 'قرص'),
                                                                  ('network', 'شبكة'), ('uptime', 'تشغيل'), ('ssl expiry', 'انتهاء شهادة'),
                                                                  ('backup failure', 'فشل نسخة'), ('quota', 'حصة')]])
append('internet', [[f'{en} record', f'سجل {ar}'] for en, ar in [('dns', 'DNS'), ('mail', 'بريد'), ('verification', 'تحقق'),
                                                                 ('wildcard', 'شامل'), ('reverse', 'عكسي'), ('glue', 'ربط')]])
print('done')
