import json, io

def append(name, rows):
    cur = json.load(io.open(name + '.json', encoding='utf-8'))
    cur.extend(rows)
    io.open(name + '.json', 'w', encoding='utf-8').write(json.dumps(cur, ensure_ascii=False, indent=0))
    print(name, len(cur))

def fam(cat, head_en, head_ar, mods):
    append(cat, [[(en + ' ' + head_en).strip(), (head_ar + ' ' + ar).strip()] for en, ar in mods])

# ================= technology =================
fam('technology', 'processor', 'معالج', [('graphics', 'رسوميات'), ('signal', 'إشارات'), ('network', 'شبكة'), ('audio', 'صوت'),
    ('image', 'صور'), ('video', 'فيديو'), ('embedded', 'مدمج'), ('multi core', 'متعدد الأنوية')])
fam('technology', 'controller', 'متحكم', [('memory', 'ذاكرة'), ('disk', 'قرص'), ('network', 'شبكة'), ('display', 'عرض'),
    ('usb', 'USB'), ('raid', 'RAID'), ('charge', 'شحن'), ('interrupt', 'مقاطعة')])
fam('technology', 'memory', 'ذاكرة', [('cache', 'كاش'), ('flash', 'فلاش'), ('virtual', 'افتراضية'), ('shared', 'مشتركة'),
    ('read only', 'للقراءة فقط'), ('random access', 'عشوائية الوصول'), ('video', 'فيديو'), ('buffer', 'مؤقتة')])
fam('technology', 'card', 'كرت', [('graphics', 'رسوميات'), ('sound', 'صوت'), ('network', 'شبكة'), ('memory', 'ذاكرة'),
    ('capture', 'التقاط'), ('expansion', 'توسعة'), ('riser', 'رافع'), ('sim', 'SIM')])
fam('technology', 'device', 'جهاز', [('input', 'إدخال'), ('output', 'إخراج'), ('storage', 'تخزين'), ('wearable', 'قابل للارتداء'),
    ('mobile', 'محمول'), ('embedded', 'مدمج'), ('peripheral', 'طرفي'), ('medical', 'طبي'), ('smart home', 'منزل ذكي')])
fam('technology', 'screen', 'شاشة', [('touch', 'لمس'), ('oled', 'OLED'), ('lcd', 'LCD'), ('curved', 'منحنية'),
    ('external', 'خارجية'), ('primary', 'رئيسية'), ('high refresh', 'تحديث عالي')])
fam('technology', 'battery', 'بطارية', [('lithium ion', 'ليثيوم أيون'), ('lithium polymer', 'ليثيوم بوليمر'), ('backup', 'احتياطية'),
    ('external', 'خارجية'), ('rechargeable', 'قابلة للشحن'), ('solid state', 'صلبة')])
fam('technology', 'protocol', 'بروتوكول', [('network', 'شبكة'), ('transfer', 'نقل'), ('messaging', 'رسائل'), ('security', 'أمان'),
    ('routing', 'توجيه'), ('synchronization', 'مزامنة'), ('discovery', 'اكتشاف')])
fam('technology', 'standard', 'معيار', [('wireless', 'لاسلكي'), ('charging', 'شحن'), ('video', 'فيديو'), ('audio', 'صوت'),
    ('storage', 'تخزين'), ('security', 'أمان'), ('display', 'عرض')])

# ================= internet =================
fam('internet', 'domain', 'نطاق', [('primary', 'أساسي'), ('secondary', 'ثانوي'), ('internationalized', 'دولي'), ('expired', 'منتهي'),
    ('premium', 'مميز'), ('parked', 'موقوف'), ('redirected', 'محوّل'), ('verified', 'موثّق')])
fam('internet', 'link', 'رابط', [('deep', 'عميق'), ('universal', 'شامل'), ('affiliate', 'تسويقي'), ('sponsored', 'مدفوع'),
    ('broken', 'مكسور'), ('permanent', 'دائم'), ('shortened', 'مختصر'), ('tracking', 'تتبّع'), ('download', 'تحميل')])
fam('internet', 'page', 'صفحة', [('landing', 'هبوط'), ('error', 'خطأ'), ('archive', 'أرشيف'), ('login', 'دخول'),
    ('checkout', 'دفع'), ('status', 'حالة'), ('contact', 'تواصل'), ('privacy', 'خصوصية'), ('terms', 'شروط')])
fam('internet', 'cookie', 'كوكي', [('session', 'جلسة'), ('persistent', 'دائم'), ('secure', 'آمن'), ('http only', 'HTTP فقط'),
    ('third party', 'طرف ثالث'), ('tracking', 'تتبّع'), ('consent', 'موافقة')])
fam('internet', 'certificate', 'شهادة', [('wildcard', 'شامل النطاقات'), ('self signed', 'موقّعة ذاتيًا'), ('ev', 'تحقق موسّع'),
    ('client', 'عميل'), ('intermediate', 'وسيطة'), ('root', 'جذرية'), ('expired', 'منتهية')])
fam('internet', 'email', 'بريد', [('transactional', 'معاملات'), ('marketing', 'تسويقي'), ('bulk', 'جماعي'), ('html', 'HTML'),
    ('plain text', 'نص عادي'), ('verification', 'تحقق'), ('notification', 'إشعار')])
fam('internet', 'cache', 'كاش', [('browser', 'متصفح'), ('cdn', 'شبكة توصيل'), ('server', 'سيرفر'), ('page', 'صفحة'),
    ('image', 'صور'), ('api', 'واجهة'), ('stale', 'قديم')])
fam('internet', 'analytics', 'تحليلات', [('web', 'ويب'), ('traffic', 'زيارات'), ('conversion', 'تحويل'), ('product', 'منتج'),
    ('campaign', 'حملات'), ('realtime', 'لحظية'), ('privacy first', 'خصوصية أولًا')])

# ================= hosting =================
fam('hosting', 'account', 'حساب', [('hosting', 'استضافة'), ('email', 'بريد'), ('ftp', 'FTP'), ('database', 'قواعد بيانات'),
    ('reseller', 'موزع'), ('billing', 'فوترة'), ('admin', 'إدارة')])
fam('hosting', 'server', 'سيرفر', [('mail', 'بريد'), ('web', 'ويب'), ('database', 'قواعد بيانات'), ('file', 'ملفات'),
    ('application', 'تطبيقات'), ('proxy', 'وسيط'), ('dns', 'أسماء نطاقات'), ('build', 'بناء'), ('staging', 'تجهيز'), ('backup', 'نسخ')])
fam('hosting', 'environment', 'بيئة', [('production', 'إنتاج'), ('staging', 'تجهيز'), ('development', 'تطوير'), ('testing', 'اختبار'),
    ('sandbox', 'معزولة'), ('containerized', 'حاويات'), ('serverless', 'بلا سيرفرات')])
fam('hosting', 'bandwidth', 'عرض النطاق', [('monthly', 'شهري'), ('unlimited', 'غير محدود'), ('dedicated', 'مخصص'),
    ('shared', 'مشترك'), ('burstable', 'متغيّر'), ('measured', 'مقاس')])
fam('hosting', 'traffic', 'حركة', [('inbound', 'داخلة'), ('outbound', 'خارجة'), ('encrypted', 'مشفّرة'), ('burst', 'مفاجئة'),
    ('peak', 'ذروة'), ('malicious', 'خبيثة'), ('cached', 'مخزّنة')])
fam('hosting', 'storage', 'تخزين', [('block', 'كتل'), ('object', 'كائنات'), ('file', 'ملفات'), ('archive', 'أرشيف'),
    ('hot', 'ساخن'), ('cold', 'بارد'), ('encrypted', 'مشفّر'), ('replicated', 'مكرّر'), ('snapshot', 'لقطات')])
fam('hosting', 'dns', 'DNS', [('zone', 'منطقة'), ('record', 'سجل'), ('propagation', 'انتشار'), ('hosting', 'استضافة'),
    ('failover', 'تحويل احتياطي'), ('load balancing', 'توزيع حمل'), ('sec', 'تأمين')])

# ================= programming =================
fam('programming', 'api', 'واجهة', [('rest', 'REST'), ('graphql', 'GraphQL'), ('grpc', 'gRPC'), ('public', 'عامة'),
    ('internal', 'داخلية'), ('versioned', 'بإصدارات'), ('deprecated', 'متوقفة'), ('documented', 'موثّقة'), ('rate limited', 'محدودة المعدّل')])
fam('programming', 'endpoint', 'نقطة نهاية', [('rest', 'REST'), ('graphql', 'GraphQL'), ('health', 'فحص حالة'),
    ('authenticated', 'مصادَقة'), ('public', 'عامة'), ('cached', 'مخزّنة'), ('deprecated', 'متوقفة')])
fam('programming', 'request', 'طلب', [('asynchronous', 'غير متزامن'), ('synchronous', 'متزامن'), ('batched', 'دُفعي'),
    ('retried', 'معاد'), ('throttled', 'مقيّد'), ('cancelled', 'ملغى'), ('streamed', 'متدفق')])
fam('programming', 'exception', 'استثناء', [('unchecked', 'غير مفحوص'), ('checked', 'مفحوص'), ('custom', 'مخصص'),
    ('runtime', 'وقت التشغيل'), ('network', 'شبكة'), ('validation', 'تحقق'), ('unhandled', 'غير معالج')])
fam('programming', 'event', 'حدث', [('click', 'نقر'), ('keydown', 'ضغط مفتاح'), ('submit', 'إرسال'), ('load', 'تحميل'),
    ('error', 'خطأ'), ('resize', 'تغيير حجم'), ('scroll', 'تمرير'), ('custom', 'مخصص'), ('bubbling', 'متقاطع'), ('delegated', 'مفوّض')])
fam('programming', 'worker', 'عامل', [('web', 'ويب'), ('service', 'خدمة'), ('background', 'خلفي'), ('queue', 'طابور'),
    ('cron', 'مجدول'), ('batch', 'دُفعي'), ('async', 'غير متزامن')])
fam('programming', 'test', 'اختبار', [('unit', 'وحدة'), ('integration', 'تكامل'), ('regression', 'انحدار'), ('smoke', 'دخان'),
    ('performance', 'أداء'), ('accessibility', 'إتاحة'), ('security', 'أمان'), ('snapshot', 'لقطة'), ('parameterized', 'مُعامَل')])
fam('programming', 'branch', 'فرع', [('main', 'رئيسي'), ('feature', 'ميزة'), ('release', 'إصدار'), ('hotfix', 'إصلاح عاجل'),
    ('develop', 'تطوير'), ('stale', 'قديم'), ('protected', 'محمي')])
fam('programming', 'build', 'بناء', [('debug', 'تنقيح'), ('release', 'إصدار'), ('incremental', 'تزايدي'), ('clean', 'نظيف'),
    ('reproducible', 'قابل للتكرار'), ('cached', 'مخزّن'), ('failed', 'فاشل')])
fam('programming', 'deployment', 'نشر', [('rolling', 'تدريجي'), ('blue green', 'أزرق-أخضر'), ('canary', 'كناري'),
    ('zero downtime', 'بلا توقف'), ('automated', 'آلي'), ('manual', 'يدوي'), ('rollback', 'تراجع')])
fam('programming', 'log', 'سجل', [('error', 'أخطاء'), ('access', 'وصول'), ('audit', 'تدقيق'), ('debug', 'تنقيح'),
    ('structured', 'منظّم'), ('rotated', 'مدوّر'), ('centralized', 'مركزي')])
fam('programming', 'id', 'مُعرِّف', [('user', 'مستخدم'), ('session', 'جلسة'), ('request', 'طلب'), ('correlation', 'ربط'),
    ('transaction', 'معاملة'), ('unique', 'فريد'), ('client', 'عميل')])

# ================= ai =================
fam('ai', 'training', 'تدريب', [('supervised', 'بإشراف'), ('unsupervised', 'بلا إشراف'), ('reinforcement', 'معزّز'),
    ('distributed', 'موزّع'), ('incremental', 'تزايدي'), ('curriculum', 'منهجي'), ('adversarial', 'خصومي')])
fam('ai', 'embedding', 'تمثيل متجهي', [('text', 'نص'), ('image', 'صور'), ('audio', 'صوت'), ('code', 'كود'),
    ('multimodal', 'متعدد الوسائط'), ('sparse', 'متناثر'), ('dense', 'كثيف')])
fam('ai', 'inference', 'استدلال', [('batch', 'دُفعي'), ('realtime', 'لحظي'), ('distributed', 'موزّع'), ('local', 'محلي'),
    ('remote', 'عن بُعد'), ('edge', 'طرفي'), ('cached', 'مخزّن')])
fam('ai', 'agent', 'وكيل', [('autonomous', 'مستقل'), ('tool using', 'يستخدم أدوات'), ('multi agent', 'متعدد الوكلاء'),
    ('planning', 'مخطِّط'), ('reflection', 'مراجعة ذاتية')])
fam('ai', 'evaluation', 'تقييم', [('automatic', 'آلي'), ('human', 'بشري'), ('offline', 'دون اتصال'), ('online', 'مباشر'),
    ('pairwise', 'ثنائي'), ('rubric based', 'بمعايير')])
fam('ai', 'tokenizer', 'مُقطّع نص', [('byte level', 'على مستوى البايت'), ('word level', 'على مستوى الكلمة'),
    ('subword', 'تحت الكلمة'), ('sentence piece', 'SentencePiece'), ('custom', 'مخصص')])
fam('ai', 'attention', 'انتباه', [('self', 'ذاتي'), ('cross', 'متقاطع'), ('multi head', 'متعدد الرؤوس'),
    ('sparse', 'متناثر'), ('causal', 'سببي'), ('flash', 'فلاش')])
print('done')
