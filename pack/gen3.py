import json, io

def append(name, rows):
    cur = json.load(io.open(name + '.json', encoding='utf-8'))
    cur.extend(rows)
    io.open(name + '.json', 'w', encoding='utf-8').write(json.dumps(cur, ensure_ascii=False, indent=0))
    print(name, len(cur))

def fam(cat, head_en, head_ar, mods):
    append(cat, [[(en + ' ' + head_en).strip(), (head_ar + ' ' + ar).strip()] for en, ar in mods])

# ---- technology families ----
fam('technology', 'monitor', 'مراقب', [('cpu', 'المعالج'), ('memory', 'الذاكرة'), ('disk', 'القرص'), ('network', 'الشبكة'),
    ('temperature', 'الحرارة'), ('fan', 'المروحة'), ('power', 'الطاقة'), ('bandwidth', 'عرض النطاق'), ('latency', 'التأخير'),
    ('security', 'الأمان'), ('uptime', 'زمن التشغيل'), ('battery', 'البطارية')])
fam('technology', 'drive', 'مشغّل', [('hard', 'صلب'), ('solid state', 'صلب إلكتروني'), ('optical', 'بصري'), ('flash', 'فلاش'),
    ('external', 'خارجي'), ('network', 'شبكي'), ('tape', 'شرائط'), ('boot', 'إقلاع')])
fam('technology', 'port', 'منفذ', [('usb', 'USB'), ('hdmi', 'HDMI'), ('ethernet', 'إيثرنت'), ('serial', 'تسلسلي'),
    ('parallel', 'متواز'), ('display', 'عرض'), ('audio', 'صوت'), ('power', 'طاقة'), ('charging', 'شحن'), ('debug', 'تنقيح')])
fam('technology', 'cable', 'كابل', [('usb', 'USB'), ('hdmi', 'HDMI'), ('ethernet', 'إيثرنت'), ('power', 'طاقة'),
    ('audio', 'صوت'), ('video', 'فيديو'), ('extension', 'تمديد'), ('adapter', 'محوّل'), ('charging', 'شحن'), ('fiber', 'ألياف')])
fam('technology', 'chip', 'شريحة', [('graphics', 'رسوميات'), ('network', 'شبكة'), ('sound', 'صوت'), ('memory', 'ذاكرة'),
    ('security', 'أمان'), ('sensor', 'حسّاس'), ('controller', 'تحكم'), ('logic', 'منطق'), ('radio', 'راديو'), ('power', 'طاقة')])
fam('technology', 'sensor', 'حسّاس', [('temperature', 'حرارة'), ('pressure', 'ضغط'), ('motion', 'حركة'), ('light', 'ضوء'),
    ('proximity', 'قرب'), ('humidity', 'رطوبة'), ('gas', 'غاز'), ('current', 'تيار'), ('voltage', 'جهد'), ('hall', 'مجال مغناطيسي')])
fam('technology', 'module', 'وحدة', [('memory', 'ذاكرة'), ('camera', 'كاميرا'), ('wifi', 'واي فاي'), ('bluetooth', 'بلوتوث'),
    ('gps', 'تحديد مواقع'), ('power', 'طاقة'), ('display', 'عرض'), ('audio', 'صوت'), ('storage', 'تخزين')])
fam('technology', 'unit', 'وحدة', [('power', 'طاقة'), ('control', 'تحكم'), ('processing', 'معالجة'), ('storage', 'تخزين'),
    ('display', 'عرض'), ('input', 'إدخال'), ('output', 'إخراج'), ('cooling', 'تبريد')])
fam('technology', 'interface', 'واجهة', [('display', 'عرض'), ('storage', 'تخزين'), ('network', 'شبكة'), ('audio', 'صوت'),
    ('usb', 'USB'), ('serial', 'تسلسلي'), ('wireless', 'لاسلكي'), ('user', 'مستخدم')])

# ---- internet families ----
fam('internet', 'request', 'طلب', [('http', 'HTTP'), ('https', 'HTTPS'), ('api', 'واجهة برمجية'), ('preflight', 'تمهيدي'),
    ('cross origin', 'متقاطع المصدر'), ('batch', 'دُفعي'), ('retry', 'معاد'), ('idempotent', 'متكرر بأمان'), ('authenticated', 'مصادَق')])
fam('internet', 'response', 'استجابة', [('http', 'HTTP'), ('error', 'خطأ'), ('cached', 'مخزّنة'), ('partial', 'جزئية'),
    ('redirect', 'تحويل'), ('json', 'JSON'), ('empty', 'فارغة'), ('slow', 'بطيئة')])
fam('internet', 'policy', 'سياسة', [('cors', 'CORS'), ('csp', 'أمان المحتوى'), ('privacy', 'خصوصية'), ('cookie', 'كوكيز'),
    ('retention', 'احتفاظ'), ('password', 'كلمات مرور'), ('rate limit', 'حد المعدّل'), ('moderation', 'محتوى')])
fam('internet', 'header', 'ترويسة', [('request', 'طلب'), ('response', 'استجابة'), ('security', 'أمان'), ('cache', 'كاش'),
    ('authorization', 'تصريح'), ('content type', 'نوع محتوى'), ('referrer', 'مرجع'), ('cookie', 'كوكي')])
fam('internet', 'attack', 'هجوم', [('phishing', 'تصيّد'), ('ddos', 'حجب خدمة'), ('brute force', 'تخمين'), ('injection', 'حقن'),
    ('mitm', 'اعتراض وسطي'), ('replay', 'إعادة إرسال'), ('dictionary', 'قاموسي'), ('privilege escalation', 'رفع صلاحيات'),
    ('supply chain', 'سلسلة توريد'), ('social engineering', 'هندسة اجتماعية')])
fam('internet', 'scanner', 'ماسح', [('port', 'منافذ'), ('vulnerability', 'ثغرات'), ('malware', 'برمجيات خبيثة'),
    ('dependency', 'تبعيات'), ('ssl', 'شهادات'), ('dns', 'أسماء نطاقات'), ('email', 'بريد')])
fam('internet', 'proxy', 'وسيط', [('forward', 'أمامي'), ('reverse', 'عكسي'), ('transparent', 'شفاف'), ('socks', 'SOCKS'),
    ('http', 'HTTP'), ('caching', 'كاش'), ('load balancing', 'توزيع حمل')])

# ---- hosting families ----
fam('hosting', 'limit', 'حد', [('cpu', 'المعالج'), ('memory', 'الذاكرة'), ('disk', 'القرص'), ('bandwidth', 'عرض النطاق'),
    ('inode', 'عدد الملفات'), ('process', 'العمليات'), ('connection', 'الاتصالات'), ('email', 'البريد'), ('database', 'قواعد البيانات')])
fam('hosting', 'quota', 'حصة', [('disk', 'القرص'), ('bandwidth', 'عرض النطاق'), ('email', 'البريد'), ('database', 'قواعد البيانات'),
    ('inode', 'الملفات'), ('monthly', 'شهرية'), ('storage', 'التخزين')])
fam('hosting', 'panel', 'لوحة', [('control', 'تحكم'), ('admin', 'إدارة'), ('billing', 'فوترة'), ('dns', 'أسماء نطاقات'),
    ('mail', 'بريد'), ('database', 'قواعد بيانات'), ('file', 'ملفات')])
fam('hosting', 'migration', 'نقل', [('website', 'موقع'), ('database', 'قاعدة بيانات'), ('email', 'بريد'), ('dns', 'أسماء نطاقات'),
    ('server', 'سيرفر'), ('zero downtime', 'بدون توقف'), ('domain', 'نطاق')])
fam('hosting', 'backup', 'نسخة احتياطية', [('daily', 'يومية'), ('weekly', 'أسبوعية'), ('monthly', 'شهرية'), ('incremental', 'تزايدية'),
    ('full', 'كاملة'), ('encrypted', 'مشفّرة'), ('offsite', 'خارج الموقع'), ('snapshot', 'لقطة'), ('restore point', 'نقطة استعادة')])
fam('hosting', 'plan', 'خطة', [('shared', 'مشتركة'), ('cloud', 'سحابية'), ('vps', 'سيرفر افتراضي'), ('reseller', 'موزعين'),
    ('dedicated', 'مخصصة'), ('managed', 'مُدارة'), ('monthly', 'شهرية'), ('annual', 'سنوية'), ('trial', 'تجريبية')])

# ---- programming families ----
fam('programming', 'pattern', 'نمط', [('factory', 'مصنع'), ('singleton', 'وحيد'), ('observer', 'مراقب'), ('adapter', 'محوّل'),
    ('decorator', 'مزيّن'), ('strategy', 'استراتيجية'), ('builder', 'بناء'), ('facade', 'واجهة مبسطة'), ('proxy', 'وسيط'),
    ('command', 'أمر'), ('iterator', 'مكرّر'), ('repository', 'مستودع'), ('circuit breaker', 'قاطع دائرة'), ('retry', 'إعادة محاولة')])
fam('programming', 'function', 'دالة', [('callback', 'رد'), ('anonymous', 'بلا اسم'), ('pure', 'نقية'), ('recursive', 'ذاتية الاستدعاء'),
    ('helper', 'مساعدة'), ('factory', 'مصنعة'), ('async', 'غير متزامنة'), ('lambda', 'لامدا'), ('getter', 'قراءة'), ('setter', 'كتابة')])
fam('programming', 'queue', 'طابور', [('message', 'رسائل'), ('job', 'مهام'), ('task', 'مهام'), ('dead letter', 'رسائل فاشلة'),
    ('priority', 'أولويات'), ('retry', 'إعادة محاولة'), ('event', 'أحداث')])
fam('programming', 'cache', 'كاش', [('memory', 'ذاكرة'), ('disk', 'قرص'), ('browser', 'متصفح'), ('edge', 'طرفي'),
    ('application', 'تطبيق'), ('session', 'جلسة'), ('query', 'استعلامات'), ('object', 'كائنات'), ('distributed', 'موزّع')])
fam('programming', 'flag', 'مفتاح', [('feature', 'ميزة'), ('debug', 'تنقيح'), ('beta', 'تجريبي'), ('deprecation', 'إيقاف تدريجي'),
    ('environment', 'بيئة'), ('permission', 'صلاحية'), ('config', 'إعداد')])
fam('programming', 'file', 'ملف', [('source', 'مصدر'), ('config', 'إعدادات'), ('log', 'سجل'), ('lock', 'قفل'), ('binary', 'ثنائي'),
    ('temporary', 'مؤقت'), ('manifest', 'تعريف'), ('backup', 'نسخة'), ('readme', 'دليل'), ('license', 'رخصة')])
fam('programming', 'mode', 'وضع', [('debug', 'تنقيح'), ('production', 'إنتاج'), ('development', 'تطوير'), ('test', 'اختبار'),
    ('strict', 'صارم'), ('silent', 'صامت'), ('offline', 'بلا إنترنت'), ('read only', 'قراءة فقط')])

# ---- ai families ----
fam('ai', 'model', 'موديل', [('language', 'لغوي'), ('vision', 'رؤية'), ('speech', 'كلام'), ('embedding', 'تمثيل متجهي'),
    ('reward', 'مكافأة'), ('base', 'أساسي'), ('fine tuned', 'مضبوط دقيق'), ('quantized', 'مكمّم'), ('student', 'طالب'),
    ('teacher', 'معلّم'), ('production', 'إنتاج'), ('open source', 'مفتوح المصدر')])
fam('ai', 'prompt', 'أمر', [('system', 'نظام'), ('user', 'مستخدم'), ('template', 'قالب'), ('few shot', 'بأمثلة قليلة'),
    ('zero shot', 'بدون أمثلة'), ('chain', 'سلسلة'), ('negative', 'سلبي'), ('safety', 'أمان')])
fam('ai', 'dataset', 'مجموعة بيانات', [('training', 'تدريب'), ('validation', 'تحقق'), ('test', 'اختبار'), ('labeled', 'معلّمة'),
    ('synthetic', 'مصنّعة'), ('imbalanced', 'غير متوازنة'), ('curated', 'منتقاة'), ('streaming', 'متدفقة')])
fam('ai', 'layer', 'طبقة', [('input', 'إدخال'), ('output', 'إخراج'), ('hidden', 'مخفية'), ('dense', 'كثيفة'), ('embedding', 'تمثيل'),
    ('attention', 'انتباه'), ('normalization', 'تطبيع'), ('dropout', 'إسقاط')])
fam('ai', 'metric', 'مقياس', [('accuracy', 'دقة'), ('precision', 'إحكام'), ('recall', 'استرجاع'), ('f1', 'F1'),
    ('bleu', 'BLEU'), ('rouge', 'ROUGE'), ('latency', 'تأخير'), ('throughput', 'إنتاجية'), ('cost per token', 'تكلفة التوكن')])

print('done')
