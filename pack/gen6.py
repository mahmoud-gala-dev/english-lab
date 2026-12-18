import json, io

def append(name, rows):
    cur = json.load(io.open(name + '.json', encoding='utf-8'))
    cur.extend(rows)
    io.open(name + '.json', 'w', encoding='utf-8').write(json.dumps(cur, ensure_ascii=False, indent=0))

def fam(cat, head_en, head_ar, mods):
    append(cat, [[(en + ' ' + head_en).strip(), (head_ar + ' ' + ar).strip()] for en, ar in mods])

# ---------- AI ----------
fam('ai', 'context', 'سياق', [('long', 'طويل'), ('short', 'قصير'), ('shared', 'مشترك'), ('conversation', 'محادثة'),
    ('document', 'مستند'), ('retrieved', 'مسترجع'), ('cached', 'مخزّن')])
fam('ai', 'vector', 'متجه', [('query', 'استعلام'), ('document', 'مستند'), ('sparse', 'متناثر'), ('dense', 'كثيف'),
    ('normalized', 'مطبّع'), ('indexed', 'مفهرس')])
fam('ai', 'batch', 'دفعة', [('training', 'تدريب'), ('inference', 'استدلال'), ('embedding', 'تمثيل'), ('evaluation', 'تقييم'),
    ('nightly', 'ليلية'), ('small', 'صغيرة')])
fam('ai', 'score', 'درجة', [('confidence', 'ثقة'), ('similarity', 'تشابه'), ('relevance', 'صلة'), ('quality', 'جودة'),
    ('risk', 'مخاطرة'), ('toxicity', 'سمّية')])
fam('ai', 'pipeline', 'خط', [('training', 'تدريب'), ('inference', 'استدلال'), ('evaluation', 'تقييم'), ('data', 'بيانات'),
    ('annotation', 'تعليق'), ('retrieval', 'استرجاع')])
fam('ai', 'feature', 'خاصية', [('input', 'إدخال'), ('derived', 'مشتقة'), ('sparse', 'متناثرة'), ('numeric', 'عددية'),
    ('categorical', 'فئوية'), ('text', 'نصية')])
fam('ai', 'loss', 'خسارة', [('training', 'تدريب'), ('validation', 'تحقق'), ('contrastive', 'تباينية'), ('cross entropy', 'إنتروبيا متقاطعة')])
fam('ai', 'decoding', 'فك ترميز', [('greedy', 'جشع'), ('beam', 'شعاعي'), ('sampling', 'بالعيّنات'), ('constrained', 'مقيّد')])

# ---------- programming ----------
fam('programming', 'array', 'مصفوفة', [('sorted', 'مرتّبة'), ('sparse', 'متناثرة'), ('dynamic', 'ديناميكية'),
    ('associative', 'ترابطية'), ('nested', 'متداخلة'), ('typed', 'محددة النوع')])
fam('programming', 'object', 'كائن', [('immutable', 'ثابت'), ('serializable', 'قابل للتسلسل'), ('proxy', 'وسيط'),
    ('frozen', 'مجمّد'), ('plain', 'بسيط'), ('nested', 'متداخل')])
fam('programming', 'class', 'صنف', [('abstract', 'مجرّد'), ('sealed', 'مغلق'), ('final', 'نهائي'), ('base', 'أساسي'),
    ('helper', 'مساعدة'), ('wrapper', 'غلاف')])
fam('programming', 'method', 'دالة', [('static', 'ساكنة'), ('instance', 'نسخة'), ('abstract', 'مجرّدة'),
    ('override', 'معاد تعريفها'), ('factory', 'مصنعة'), ('hook', 'خطاف')])
fam('programming', 'type', 'نوع', [('generic', 'عام'), ('union', 'اتحاد'), ('optional', 'اختياري'), ('nullable', 'يقبل عدم القيمة'),
    ('literal', 'حرفي'), ('inferred', 'مستنتج'), ('primitive', 'بدائي')])
fam('programming', 'error', 'خطأ', [('syntax', 'صياغة'), ('runtime', 'وقت التشغيل'), ('type', 'نوع'), ('network', 'شبكة'),
    ('validation', 'تحقق'), ('permission', 'صلاحية'), ('timeout', 'مهلة'), ('internal', 'داخلي')])
fam('programming', 'message', 'رسالة', [('error', 'خطأ'), ('warning', 'تحذير'), ('info', 'معلومة'), ('debug', 'تنقيح'),
    ('system', 'نظام'), ('queued', 'مصفوفة')])
fam('programming', 'limit', 'حد', [('rate', 'معدّل'), ('memory', 'ذاكرة'), ('time', 'زمن'), ('size', 'حجم'),
    ('retry', 'محاولات'), ('concurrency', 'تزامن'), ('depth', 'عمق')])
fam('programming', 'index', 'فهرس', [('primary', 'أساسي'), ('secondary', 'ثانوي'), ('composite', 'مركّب'), ('unique', 'فريد'),
    ('partial', 'جزئي'), ('inverted', 'معكوس')])
fam('programming', 'key', 'مفتاح', [('primary', 'أساسي'), ('foreign', 'خارجي'), ('candidate', 'مرشح'), ('composite', 'مركّب'),
    ('natural', 'طبيعي'), ('surrogate', 'بديل')])

# ---------- internet ----------
fam('internet', 'redirect', 'تحويل', [('permanent', 'دائم'), ('temporary', 'مؤقت'), ('chain', 'سلسلة'), ('loop', 'حلقة'),
    ('client side', 'من العميل'), ('server side', 'من السيرفر')])
fam('internet', 'content', 'محتوى', [('mixed', 'مختلط'), ('dynamic', 'ديناميكي'), ('static', 'ثابت'), ('blocked', 'محجوب'),
    ('cached', 'مخزّن'), ('minified', 'مصغّر')])
fam('internet', 'load', 'تحميل', [('lazy', 'مؤجل'), ('eager', 'فوري'), ('balanced', 'موزّع'), ('prefetched', 'مسبق'),
    ('blocking', 'معطّل للعرض'), ('async', 'غير متزامن')])
fam('internet', 'token', 'توكن', [('access', 'وصول'), ('refresh', 'تحديث'), ('bearer', 'حامل'), ('session', 'جلسة'),
    ('one time', 'لمرة واحدة'), ('revoked', 'ملغى')])
fam('internet', 'bot', 'روبوت', [('search', 'بحث'), ('crawler', 'زاحف'), ('spam', 'سبام'), ('monitoring', 'مراقبة'),
    ('chat', 'محادثة'), ('scraper', 'كشط')])
fam('internet', 'notification', 'إشعار', [('push', 'فوري'), ('email', 'بريد'), ('in app', 'داخل التطبيق'), ('webhook', 'خطاف'),
    ('digest', 'ملخّص'), ('muted', 'مكتوم')])

# ---------- hosting ----------
fam('hosting', 'upgrade', 'ترقية', [('plan', 'خطة'), ('storage', 'تخزين'), ('bandwidth', 'عرض نطاق'), ('php version', 'إصدار PHP'),
    ('node version', 'إصدار نود'), ('database', 'قاعدة بيانات')])
fam('hosting', 'downtime', 'توقف', [('planned', 'مخطط'), ('unplanned', 'غير مخطط'), ('partial', 'جزئي'), ('window', 'نافذة')])
fam('hosting', 'scan', 'فحص', [('malware', 'برمجيات خبيثة'), ('vulnerability', 'ثغرات'), ('port', 'منافذ'),
    ('dependency', 'تبعيات'), ('scheduled', 'مجدول'), ('deep', 'عميق')])
fam('hosting', 'rule', 'قاعدة', [('firewall', 'جدار حماية'), ('redirect', 'تحويل'), ('rewrite', 'إعادة كتابة'),
    ('cache', 'كاش'), ('rate limit', 'حد معدّل'), ('access', 'وصول')])
fam('hosting', 'log', 'سجل', [('access', 'زيارات'), ('error', 'أخطاء'), ('audit', 'تدقيق'), ('mail', 'بريد'),
    ('slow query', 'استعلامات بطيئة'), ('rotation', 'تدوير')])
fam('hosting', 'user', 'مستخدم', [('panel', 'لوحة'), ('database', 'قاعدة بيانات'), ('ftp', 'FTP'), ('ssh', 'SSH'),
    ('email', 'بريد'), ('api', 'واجهة')])

# ---------- technology ----------
fam('technology', 'adapter', 'محوّل', [('power', 'طاقة'), ('usb', 'USB'), ('network', 'شبكة'), ('display', 'عرض'),
    ('audio', 'صوت'), ('bluetooth', 'بلوتوث')])
fam('technology', 'core', 'نواة', [('performance', 'أداء'), ('efficiency', 'كفاءة'), ('physical', 'فيزيائية'),
    ('logical', 'منطقية'), ('dedicated', 'مخصصة')])
fam('technology', 'bus', 'ناقل', [('memory', 'ذاكرة'), ('system', 'نظام'), ('usb', 'USB'), ('pcie', 'PCIe'), ('data', 'بيانات')])
fam('technology', 'thermal', 'حراري', [('design', 'تصميم'), ('throttling', 'خفض الأداء'), ('paste', 'معجون'), ('pad', 'وسادة'),
    ('camera', 'كاميرا'), ('profile', 'ملف أداء')])
fam('technology', 'firmware', 'برنامج ثابت', [('update', 'تحديث'), ('rollback', 'تراجع'), ('signed', 'موقّع'), ('beta', 'تجريبي')])
fam('technology', 'port', 'منفذ', [('charging', 'شحن'), ('data', 'بيانات'), ('display', 'عرض'), ('network', 'شبكة'),
    ('debug', 'تنقيح'), ('expansion', 'توسعة')])
print('done')
