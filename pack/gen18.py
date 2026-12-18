import json, io

def append(name, rows):
    cur = json.load(io.open('src/' + name + '.json', encoding='utf-8'))
    cur.extend(rows)
    io.open('src/' + name + '.json', 'w', encoding='utf-8').write(json.dumps(cur, ensure_ascii=False, indent=0))

append('ai', [
 ['prompt score', 'درجة الأمر'], ['answer draft', 'مسودة الإجابة'],
 ['model note', 'ملاحظة الموديل'], ['output variant', 'نسخة المخرجات'],
 ['sample size eval', 'حجم عينة التقييم'], ['error tag', 'وسم الخطأ'],
 ['fix queue', 'طابور الإصلاح'], ['review queue', 'طابور المراجعة'],
 ['quality bar', 'معيار الجودة'], ['ship decision', 'قرار الإطلاق'],
 ['risk note', 'ملاحظة المخاطر'], ['audit trail ai', 'مسار تدقيق الذكاء'],
])

append('programming', [
 ['assert helper', 'مساعد التحقق'], ['fixture loader', 'محمل بيانات الاختبار'],
 ['snapshot file', 'ملف اللقطة'], ['report artifact', 'ناتج التقرير'],
 ['job matrix', 'مصفوفة المهام'], ['build stage', 'مرحلة البناء'],
 ['deploy stage', 'مرحلة النشر'], ['test stage', 'مرحلة الاختبار'],
 ['lint stage', 'مرحلة التنسيق'], ['env matrix', 'مصفوفة البيئات'],
 ['cache restore', 'استعادة الكاش'], ['cache save', 'حفظ الكاش'],
])

append('technology', [
 ['cable spool', 'بكرة كابل'], ['wall plate screw', 'مسمار لوح الحائط'],
 ['rack shelf', 'رف داخلي'], ['rack blank', 'لوح رف فارغ'],
 ['psu tester', 'فاحص مزود الطاقة'], ['fan splitter', 'مقسم المراوح'],
 ['usb extension', 'وصلة USB'], ['hdmi adapter', 'محول HDMI'],
 ['audio adapter', 'محول صوت'], ['network tap', 'منفذ مراقبة الشبكة'],
])

append('internet', [
 ['web clip', 'مقتطف ويب'], ['share preview', 'معاينة المشاركة'],
 ['link card', 'بطاقة الرابط'], ['embed frame', 'إطار مضمّن'],
 ['site search', 'بحث الموقع'], ['saved filter', 'فلتر محفوظ'],
 ['view counter', 'عداد المشاهدات'], ['reaction picker', 'منتقي التفاعل'],
])

append('hosting', [
 ['panel user', 'مستخدم اللوحة'], ['panel role', 'دور اللوحة'],
 ['account note', 'ملاحظة الحساب'], ['support pin', 'رمز الدعم'],
 ['service id', 'معرف الخدمة'], ['plan code', 'كود الخطة'],
 ['renewal date', 'تاريخ التجديد'], ['grace window', 'نافذة السماح'],
 ['suspend reason', 'سبب الإيقاف'], ['reactivate request', 'طلب إعادة التنشيط'],
])
print('done')
