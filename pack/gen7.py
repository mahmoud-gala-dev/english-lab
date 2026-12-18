import json, io

def append(name, rows):
    cur = json.load(io.open(name + '.json', encoding='utf-8'))
    cur.extend(rows)
    io.open(name + '.json', 'w', encoding='utf-8').write(json.dumps(cur, ensure_ascii=False, indent=0))

def fam(cat, head_en, head_ar, mods):
    append(cat, [[(en + ' ' + head_en).strip(), (head_ar + ' ' + ar).strip()] for en, ar in mods])

# ===== programming (biggest field: languages, frameworks, tools, concepts) =====
fam('programming', 'language', 'لغة', [('compiled', 'مترجمة'), ('interpreted', 'مفسّرة'), ('statically typed', 'ثابتة الأنواع'),
    ('dynamically typed', 'ديناميكية الأنواع'), ('functional', 'وظيفية'), ('object oriented', 'كائنية'), ('scripting', 'سكربتية'),
    ('markup', 'ترميز'), ('query', 'استعلامات'), ('assembly', 'تجميع'), ('domain specific', 'خاصة بمجال')])
fam('programming', 'framework', 'إطار', [('web', 'ويب'), ('testing', 'اختبار'), ('ui', 'واجهات'), ('backend', 'خلفي'),
    ('frontend', 'أمامي'), ('mobile', 'موبايل'), ('machine learning', 'تعلّم آلي')])
fam('programming', 'library', 'مكتبة', [('standard', 'قياسية'), ('third party', 'طرف ثالث'), ('ui component', 'مكوّنات واجهة'),
    ('http client', 'عميل HTTP'), ('date time', 'تاريخ ووقت'), ('charting', 'رسوم بيانية')])
fam('programming', 'server', 'سيرفر', [('web', 'ويب'), ('application', 'تطبيقات'), ('database', 'قواعد بيانات'),
    ('mail', 'بريد'), ('proxy', 'وسيط'), ('cache', 'كاش'), ('build', 'بناء')])
fam('programming', 'file', 'ملف', [('source', 'مصدر'), ('config', 'إعدادات'), ('log', 'سجل'), ('lock', 'قفل'),
    ('binary', 'ثنائي'), ('temporary', 'مؤقت'), ('manifest', 'تعريف'), ('license', 'رخصة')])
fam('programming', 'folder', 'مجلد', [('source', 'مصدر'), ('build', 'بناء'), ('output', 'مخرجات'), ('asset', 'أصول'),
    ('test', 'اختبار'), ('config', 'إعدادات'), ('temp', 'مؤقت')])
fam('programming', 'variable', 'متغيّر', [('global', 'عام'), ('local', 'محلي'), ('static', 'ساكن'), ('environment', 'بيئة'),
    ('boolean', 'منطقي'), ('numeric', 'عددي'), ('string', 'نصي')])
fam('programming', 'statement', 'جملة', [('if', 'شرطية'), ('switch', 'تبديل'), ('return', 'إرجاع'), ('import', 'استيراد'),
    ('break', 'كسر'), ('continue', 'متابعة'), ('throw', 'رمي استثناء')])
fam('programming', 'operator', 'معامل', [('logical', 'منطقي'), ('arithmetic', 'حسابي'), ('comparison', 'مقارنة'),
    ('assignment', 'إسناد'), ('bitwise', 'بتي'), ('ternary', 'ثلاثي')])
fam('programming', 'container', 'حاوية', [('image', 'صورة'), ('registry', 'سجل'), ('runtime', 'مشغّل'), ('orchestrator', 'منسّق'),
    ('volume', 'وحدة تخزين'), ('network', 'شبكة')])
fam('programming', 'branch', 'فرع', [('main', 'رئيسي'), ('feature', 'ميزة'), ('release', 'إصدار'), ('hotfix', 'إصلاح عاجل'),
    ('protected', 'محمي'), ('stale', 'قديم')])
fam('programming', 'review', 'مراجعة', [('code', 'كود'), ('pull request', 'طلب دمج'), ('design', 'تصميم'), ('security', 'أمان'),
    ('performance', 'أداء'), ('pair', 'ثنائية')])
fam('programming', 'documentation', 'توثيق', [('api', 'واجهة'), ('code', 'كود'), ('user', 'مستخدم'), ('release', 'إصدار'),
    ('architecture', 'معمارية'), ('onboarding', 'تأهيل')])

# ===== technology =====
fam('technology', 'device', 'جهاز', [('input', 'إدخال'), ('output', 'إخراج'), ('storage', 'تخزين'), ('wearable', 'قابل للارتداء'),
    ('mobile', 'محمول'), ('embedded', 'مدمج'), ('peripheral', 'طرفي'), ('smart home', 'منزل ذكي'), ('medical', 'طبي')])
fam('technology', 'network', 'شبكة', [('local', 'محلية'), ('wide', 'واسعة'), ('wireless', 'لاسلكية'), ('mesh', 'شبكية'),
    ('private', 'خاصة'), ('virtual', 'افتراضية'), ('storage', 'تخزين')])
fam('technology', 'storage', 'تخزين', [('local', 'محلي'), ('network', 'شبكي'), ('cloud', 'سحابي'), ('flash', 'فلاش'),
    ('optical', 'بصري'), ('magnetic', 'مغناطيسي'), ('removable', 'قابل للإزالة')])
fam('technology', 'chip', 'شريحة', [('graphics', 'رسوميات'), ('network', 'شبكة'), ('sound', 'صوت'), ('memory', 'ذاكرة'),
    ('security', 'أمان'), ('sensor', 'حسّاس'), ('controller', 'تحكم'), ('logic', 'منطق')])
fam('technology', 'sensor', 'حسّاس', [('temperature', 'حرارة'), ('pressure', 'ضغط'), ('motion', 'حركة'), ('light', 'ضوء'),
    ('proximity', 'قرب'), ('humidity', 'رطوبة'), ('gas', 'غاز'), ('current', 'تيار')])
fam('technology', 'display', 'شاشة', [('touch', 'لمس'), ('oled', 'OLED'), ('lcd', 'LCD'), ('curved', 'منحنية'),
    ('external', 'خارجية'), ('primary', 'رئيسية')])
fam('technology', 'charger', 'شاحن', [('fast', 'سريع'), ('wireless', 'لاسلكي'), ('usb c', 'USB-C'), ('solar', 'شمسي'),
    ('portable', 'محمول'), ('car', 'سيارة')])
fam('technology', 'printer', 'طابعة', [('laser', 'ليزر'), ('inkjet', 'نافثة حبر'), ('thermal', 'حرارية'), ('3d', 'ثلاثية الأبعاد'),
    ('label', 'ملصقات'), ('network', 'شبكية')])
fam('technology', 'camera', 'كاميرا', [('front', 'أمامية'), ('rear', 'خلفية'), ('wide angle', 'واسعة'), ('telephoto', 'تقريب'),
    ('depth', 'عمق'), ('thermal', 'حرارية'), ('security', 'مراقبة')])
fam('technology', 'battery', 'بطارية', [('lithium ion', 'ليثيوم أيون'), ('lithium polymer', 'ليثيوم بوليمر'),
    ('backup', 'احتياطية'), ('external', 'خارجية'), ('rechargeable', 'قابلة للشحن')])
fam('technology', 'protocol', 'بروتوكول', [('network', 'شبكة'), ('transfer', 'نقل'), ('messaging', 'رسائل'), ('security', 'أمان'),
    ('routing', 'توجيه'), ('synchronization', 'مزامنة')])
fam('technology', 'benchmark', 'اختبار أداء', [('cpu', 'المعالج'), ('gpu', 'كرت الرسوميات'), ('disk', 'القرص'),
    ('network', 'الشبكة'), ('battery', 'البطارية'), ('browser', 'المتصفح')])

# ===== internet =====
fam('internet', 'page', 'صفحة', [('landing', 'هبوط'), ('error', 'خطأ'), ('archive', 'أرشيف'), ('login', 'دخول'),
    ('checkout', 'دفع'), ('status', 'حالة'), ('privacy', 'خصوصية'), ('terms', 'شروط')])
fam('internet', 'form', 'نموذج', [('login', 'دخول'), ('signup', 'تسجيل'), ('contact', 'تواصل'), ('search', 'بحث'),
    ('checkout', 'دفع'), ('survey', 'استبيان')])
fam('internet', 'policy', 'سياسة', [('privacy', 'خصوصية'), ('cookie', 'كوكيز'), ('retention', 'احتفاظ'), ('password', 'كلمات مرور'),
    ('rate limit', 'حد معدّل'), ('moderation', 'محتوى')])
fam('internet', 'account', 'حساب', [('verified', 'موثّق'), ('suspended', 'موقوف'), ('premium', 'مميز'), ('guest', 'زائر'),
    ('service', 'خدمة'), ('admin', 'إدارة')])
fam('internet', 'traffic', 'زيارات', [('organic', 'طبيعية'), ('paid', 'مدفوعة'), ('referral', 'إحالة'), ('direct', 'مباشرة'),
    ('social', 'اجتماعية'), ('bot', 'آلية')])
fam('internet', 'link', 'رابط', [('deep', 'عميق'), ('universal', 'شامل'), ('affiliate', 'تسويقي'), ('sponsored', 'مدفوع'),
    ('broken', 'مكسور'), ('permanent', 'دائم'), ('tracking', 'تتبّع')])
fam('internet', 'record', 'سجل', [('dns', 'DNS'), ('mx', 'بريد'), ('verification', 'تحقق'), ('wildcard', 'شامل'),
    ('reverse', 'عكسي'), ('glue', 'ربط')])
fam('internet', 'certificate', 'شهادة', [('wildcard', 'شامل النطاقات'), ('self signed', 'موقّعة ذاتيًا'), ('client', 'عميل'),
    ('intermediate', 'وسيطة'), ('root', 'جذرية'), ('expired', 'منتهية')])

# ===== hosting =====
fam('hosting', 'server', 'سيرفر', [('mail', 'بريد'), ('web', 'ويب'), ('database', 'قواعد بيانات'), ('file', 'ملفات'),
    ('application', 'تطبيقات'), ('proxy', 'وسيط'), ('dns', 'أسماء نطاقات'), ('backup', 'نسخ')])
fam('hosting', 'plan', 'خطة', [('shared', 'مشتركة'), ('cloud', 'سحابية'), ('vps', 'سيرفر افتراضي'), ('reseller', 'موزعين'),
    ('dedicated', 'مخصصة'), ('managed', 'مُدارة'), ('trial', 'تجريبية')])
fam('hosting', 'limit', 'حد', [('cpu', 'المعالج'), ('memory', 'الذاكرة'), ('disk', 'القرص'), ('bandwidth', 'عرض النطاق'),
    ('inode', 'عدد الملفات'), ('process', 'العمليات'), ('connection', 'الاتصالات')])
fam('hosting', 'backup', 'نسخة احتياطية', [('daily', 'يومية'), ('weekly', 'أسبوعية'), ('monthly', 'شهرية'),
    ('incremental', 'تزايدية'), ('full', 'كاملة'), ('encrypted', 'مشفّرة'), ('offsite', 'خارج الموقع')])
fam('hosting', 'migration', 'نقل', [('website', 'موقع'), ('database', 'قاعدة بيانات'), ('email', 'بريد'), ('dns', 'أسماء نطاقات'),
    ('server', 'سيرفر'), ('zero downtime', 'بدون توقف')])
fam('hosting', 'cache', 'كاش', [('page', 'صفحة'), ('object', 'كائنات'), ('opcode', 'أكواد'), ('edge', 'طرفي'),
    ('warm', 'مهيّأ'), ('purge', 'مسح')])

# ===== ai =====
fam('ai', 'model', 'موديل', [('language', 'لغوي'), ('vision', 'رؤية'), ('speech', 'كلام'), ('embedding', 'تمثيل متجهي'),
    ('reward', 'مكافأة'), ('base', 'أساسي'), ('production', 'إنتاج')])
fam('ai', 'prompt', 'أمر', [('system', 'نظام'), ('user', 'مستخدم'), ('template', 'قالب'), ('few shot', 'بأمثلة قليلة'),
    ('zero shot', 'بدون أمثلة'), ('safety', 'أمان')])
fam('ai', 'dataset', 'مجموعة بيانات', [('training', 'تدريب'), ('validation', 'تحقق'), ('test', 'اختبار'), ('labeled', 'معلّمة'),
    ('synthetic', 'مصنّعة'), ('curated', 'منتقاة')])
fam('ai', 'metric', 'مقياس', [('accuracy', 'دقة'), ('precision', 'إحكام'), ('recall', 'استرجاع'), ('latency', 'تأخير'),
    ('throughput', 'إنتاجية'), ('cost', 'تكلفة')])
fam('ai', 'layer', 'طبقة', [('input', 'إدخال'), ('output', 'إخراج'), ('hidden', 'مخفية'), ('dense', 'كثيفة'),
    ('attention', 'انتباه'), ('normalization', 'تطبيع')])
fam('ai', 'training', 'تدريب', [('supervised', 'بإشراف'), ('unsupervised', 'بلا إشراف'), ('reinforcement', 'معزّز'),
    ('distributed', 'موزّع'), ('incremental', 'تزايدي')])
print('done')
