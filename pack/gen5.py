import json, io

def append(name, rows):
    cur = json.load(io.open(name + '.json', encoding='utf-8'))
    cur.extend(rows)
    io.open(name + '.json', 'w', encoding='utf-8').write(json.dumps(cur, ensure_ascii=False, indent=0))

def fam(cat, head_en, head_ar, mods):
    append(cat, [[(en + ' ' + head_en).strip(), (head_ar + ' ' + ar).strip()] for en, ar in mods])

# ---------- technology ----------
fam('technology', 'display', 'شاشة', [('retina', 'عالي الكثافة'), ('amoled', 'AMOLED'), ('ips', 'IPS'), ('tn', 'TN'),
    ('e ink', 'حبر إلكتروني'), ('secondary', 'ثانوية'), ('foldable', 'قابلة للطي')])
fam('technology', 'camera', 'كاميرا', [('front', 'أمامية'), ('rear', 'خلفية'), ('wide angle', 'واسعة'), ('telephoto', 'تقريب'),
    ('depth', 'عمق'), ('thermal', 'حرارية'), ('security', 'مراقبة')])
fam('technology', 'speaker', 'مكبّر صوت', [('bluetooth', 'بلوتوث'), ('smart', 'ذكي'), ('studio', 'استوديو'),
    ('portable', 'محمول'), ('surround', 'محيطي'), ('built in', 'مدمج')])
fam('technology', 'microphone', 'ميكروفون', [('condenser', 'مكثف'), ('dynamic', 'ديناميكي'), ('usb', 'USB'),
    ('lavalier', 'مثبّت'), ('array', 'مصفوفة'), ('noise cancelling', 'عازل ضوضاء')])
fam('technology', 'printer', 'طابعة', [('laser', 'ليزر'), ('inkjet', 'نافثة حبر'), ('thermal', 'حرارية'), ('3d', 'ثلاثية الأبعاد'),
    ('label', 'ملصقات'), ('network', 'شبكية')])
fam('technology', 'keyboard', 'لوحة مفاتيح', [('mechanical', 'ميكانيكية'), ('membrane', 'غشائية'), ('wireless', 'لاسلكية'),
    ('compact', 'مدمجة'), ('gaming', 'ألعاب'), ('ergonomic', 'مريحة')])
fam('technology', 'cooling', 'تبريد', [('liquid', 'سائل'), ('air', 'هوائي'), ('passive', 'سلبي'), ('active', 'نشط'),
    ('vapor chamber', 'غرفة بخار')])
fam('technology', 'power', 'طاقة', [('consumption', 'استهلاك'), ('efficiency', 'كفاءة'), ('rating', 'تصنيف'),
    ('budget', 'ميزانية'), ('draw', 'سحب'), ('surge', 'اندفاع'), ('backup', 'احتياطي')])

# ---------- internet ----------
fam('internet', 'traffic', 'زيارات', [('organic', 'طبيعية'), ('paid', 'مدفوعة'), ('referral', 'إحالة'), ('direct', 'مباشرة'),
    ('social', 'اجتماعية'), ('bot', 'آلية'), ('spike', 'مفاجئة')])
fam('internet', 'content', 'محتوى', [('static', 'ثابت'), ('dynamic', 'ديناميكي'), ('user generated', 'من المستخدمين'),
    ('gated', 'مقيّد'), ('duplicate', 'مكرّر'), ('localized', 'مترجم محليًا'), ('evergreen', 'دائم الفائدة')])
fam('internet', 'browser', 'متصفح', [('headless', 'بلا واجهة'), ('mobile', 'موبايل'), ('desktop', 'سطح مكتب'),
    ('default', 'افتراضي'), ('legacy', 'قديم'), ('embedded', 'مدمج')])
fam('internet', 'session', 'جلسة', [('anonymous', 'مجهولة'), ('authenticated', 'مصادَقة'), ('expired', 'منتهية'),
    ('concurrent', 'متزامنة'), ('persistent', 'دائمة')])
fam('internet', 'account', 'حساب', [('verified', 'موثّق'), ('suspended', 'موقوف'), ('premium', 'مميز'), ('guest', 'زائر'),
    ('service', 'خدمة'), ('admin', 'إدارة')])
fam('internet', 'content security', 'أمان المحتوى', [('policy', 'سياسة'), ('report', 'تقرير'), ('header', 'ترويسة'),
    ('violation', 'مخالفة')])
fam('internet', 'traffic shaping', 'تشكيل الحركة', [('policy', 'سياسة'), ('rule', 'قاعدة'), ('queue', 'طابور'), ('class', 'فئة')])

# ---------- hosting ----------
fam('hosting', 'security', 'أمان', [('firewall', 'جدار حماية'), ('scanner', 'فاحص'), ('patch', 'تحديث'),
    ('certificate', 'شهادة'), ('audit', 'تدقيق'), ('hardening', 'تحصين'), ('incident', 'حادث')])
fam('hosting', 'performance', 'أداء', [('tuning', 'ضبط'), ('monitor', 'مراقب'), ('test', 'اختبار'), ('budget', 'ميزانية'),
    ('baseline', 'خط أساس'), ('profile', 'بصمة')])
fam('hosting', 'cache', 'كاش', [('layer', 'طبقة'), ('purge', 'مسح'), ('warmup', 'تهيئة'), ('ttl', 'مدة صلاحية'),
    ('hit rate', 'نسبة إصابة'), ('miss', 'فقدان')])
fam('hosting', 'uptime', 'زمن تشغيل', [('report', 'تقرير'), ('monitor', 'مراقب'), ('sla', 'اتفاقية مستوى'), ('target', 'هدف')])
fam('hosting', 'domain', 'نطاق', [('parking', 'إيقاف'), ('forwarding', 'تحويل'), ('privacy', 'خصوصية'), ('transfer lock', 'قفل نقل'),
    ('auto renew', 'تجديد تلقائي')])
fam('hosting', 'ssh', 'SSH', [('key', 'مفتاح'), ('agent', 'وكيل'), ('config', 'إعداد'), ('tunnel', 'نفق'), ('port', 'منفذ'),
    ('fingerprint', 'بصمة')])
fam('hosting', 'ftp', 'FTP', [('passive mode', 'وضع سلبي'), ('active mode', 'وضع نشط'), ('over tls', 'عبر TLS'),
    ('user', 'مستخدم'), ('quota', 'حصة')])
fam('hosting', 'php', 'PHP', [('version', 'إصدار'), ('extension', 'إضافة'), ('ini', 'ملف إعداد'), ('fpm pool', 'مجموعة عمليات'),
    ('opcache', 'كاش الأكواد'), ('error log', 'سجل أخطاء')])
fam('hosting', 'mysql', 'MySQL', [('user', 'مستخدم'), ('database', 'قاعدة بيانات'), ('dump', 'نسخة'), ('import', 'استيراد'),
    ('charset', 'ترميز حروف'), ('collation', 'ترتيب مقارنة'), ('slow query', 'استعلام بطيء')])
fam('hosting', 'dns', 'DNS', [('zone file', 'ملف منطقة'), ('ttl', 'مدة صلاحية'), ('propagation', 'انتشار'),
    ('resolver', 'محلل'), ('nameserver', 'خادم أسماء'), ('record type', 'نوع سجل')])

# ---------- programming ----------
fam('programming', 'state', 'حالة', [('global', 'عامة'), ('local', 'محلية'), ('persisted', 'محفوظة'), ('derived', 'مشتقة'),
    ('initial', 'ابتدائية'), ('loading', 'تحميل'), ('error', 'خطأ'), ('empty', 'فارغة')])
fam('programming', 'handler', 'معالج', [('event', 'أحداث'), ('error', 'أخطاء'), ('request', 'طلبات'), ('response', 'استجابات'),
    ('click', 'نقر'), ('submit', 'إرسال'), ('route', 'مسارات')])
fam('programming', 'listener', 'مستمع', [('event', 'أحداث'), ('port', 'منفذ'), ('change', 'تغيير'), ('resize', 'تغيير حجم')])
fam('programming', 'validation', 'تحقق', [('input', 'مدخلات'), ('schema', 'مخطّط'), ('form', 'نموذج'), ('type', 'نوع'),
    ('server side', 'من السيرفر'), ('client side', 'من العميل')])
fam('programming', 'migration', 'ترحيل', [('database', 'قاعدة بيانات'), ('schema', 'مخطّط'), ('data', 'بيانات'),
    ('rollback', 'تراجع'), ('versioned', 'بإصدارات')])
fam('programming', 'dependency', 'تبعية', [('direct', 'مباشرة'), ('transitive', 'غير مباشرة'), ('dev', 'تطوير'),
    ('peer', 'مشتركة'), ('outdated', 'قديمة'), ('vulnerable', 'بها ثغرة')])
fam('programming', 'package', 'حزمة', [('npm', 'npm'), ('python', 'بايثون'), ('system', 'نظام'), ('binary', 'ثنائية'),
    ('source', 'مصدر'), ('optional', 'اختيارية')])
fam('programming', 'version', 'إصدار', [('major', 'رئيسي'), ('minor', 'ثانوي'), ('patch', 'تصحيحي'), ('beta', 'تجريبي'),
    ('stable', 'مستقر'), ('nightly', 'ليلي'), ('pinned', 'مثبّت')])
fam('programming', 'commit', 'كوميت', [('signed', 'موقّع'), ('merge', 'دمج'), ('squashed', 'مدموج'), ('reverted', 'مرجع'),
    ('atomic', 'ذري'), ('initial', 'أول')])
fam('programming', 'pipeline', 'خط', [('build', 'بناء'), ('test', 'اختبار'), ('deploy', 'نشر'), ('data', 'بيانات'),
    ('release', 'إصدار'), ('ci', 'تكامل مستمر')])
fam('programming', 'hook', 'خطاف', [('pre commit', 'قبل الكوميت'), ('post commit', 'بعد الكوميت'), ('pre push', 'قبل الرفع'),
    ('lifecycle', 'دورة حياة'), ('webhook', 'ويب')])

# ---------- ai ----------
fam('ai', 'alignment', 'مواءمة', [('safety', 'أمان'), ('value', 'قيم'), ('policy', 'سياسة'), ('human feedback', 'تغذية بشرية')])
fam('ai', 'hallucination', 'هلوسة', [('factual', 'واقعية'), ('citation', 'مرجعية'), ('numeric', 'عددية'), ('code', 'برمجية')])
fam('ai', 'retrieval', 'استرجاع', [('dense', 'كثيف'), ('sparse', 'متناثر'), ('hybrid', 'مختلط'), ('multimodal', 'متعدد الوسائط'),
    ('reranked', 'معاد ترتيبه')])
fam('ai', 'generation', 'توليد', [('text', 'نص'), ('image', 'صور'), ('audio', 'صوت'), ('video', 'فيديو'), ('code', 'كود'),
    ('augmented', 'معزّز')])
fam('ai', 'drift', 'انحراف', [('data', 'بيانات'), ('concept', 'مفهوم'), ('model', 'موديل'), ('feature', 'خصائص')])
fam('ai', 'label', 'تصنيف', [('training', 'تدريب'), ('gold', 'ذهبي'), ('noisy', 'مشوّش'), ('multi class', 'متعدد الأصناف'),
    ('binary', 'ثنائي')])
print('done')
