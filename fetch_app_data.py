# -*- coding: utf-8 -*-
"""«لمة زمان» — أخبار حلوة ونتايج الرياضة للتطبيق.

بيجيبهم من RSS بتاع Google News (مجاني، من غير أي مفتاح) ويكتبهم في
app/good-news.json و app/sports.json. الـ workflow بيشغّله كل ساعة.
"""
import json, re, sys, time, urllib.request, urllib.parse, urllib.error
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from datetime import datetime, timezone

UA = {"User-Agent": "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/131.0 Safari/537.36"}
NOW = datetime.now(timezone.utc)
SOURCE_FAILS = 0


def gnews(q, days=2):
    url = ("https://news.google.com/rss/search?q=" + urllib.parse.quote(q + " when:%dd" % days)
           + "&hl=ar&gl=EG&ceid=EG:ar")
    root = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers=UA)
            root = ET.fromstring(urllib.request.urlopen(req, timeout=30).read())
            break
        except (urllib.error.HTTPError, urllib.error.URLError) as e:
            code = getattr(e, "code", None)
            if (code is not None and code not in (429, 500, 502, 503, 504)) or attempt == 2:
                raise
            time.sleep(5 * (attempt + 1))
    out = []
    for it in root.iter("item"):
        t = (it.findtext("title") or "").strip()
        src = (it.findtext("source") or "").strip()
        if src.startswith("http"):
            src = urllib.parse.urlparse(src).netloc or src
        for _ in range(3):
            if " - " not in t:
                break
            head, tail = t.rsplit(" - ", 1)
            if src and (tail == src or tail in src or src in tail):
                t = head
            else:
                break
        link = (it.findtext("link") or "").strip()
        try:
            d = parsedate_to_datetime(it.findtext("pubDate")).astimezone(timezone.utc)
            age = (NOW - d).total_seconds() / 3600
            ds = d.strftime("%Y-%m-%dT%H:%M:%SZ")
        except Exception:
            age, ds = 999, ""
        if t and link:
            out.append({"title": t, "source": src, "link": link, "date": ds, "age": age})
    return out


def norm(t):
    t = t.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا')
    t = t.replace('ى', 'ي').replace('ة', 'ه')
    t = re.sub(r'[\u064B-\u0652\u0640]', '', t)
    return t


def tokens(t):
    t = norm(t)
    return set(w for w in re.split(r'[^\w\u0600-\u06FF]+', t) if len(w) > 2)


def similar(tk, seen, thresh=0.6):
    if not tk:
        return False
    for other in seen:
        if len(tk & other) / max(1, len(tk | other)) >= thresh:
            return True
    return False


SPORT_STOP = set(norm(w) for w in ['الدوري', 'الإسباني', 'الإيطالي', 'الإنجليزي', 'أبطال', 'افريقيا',
                  'أفريقيا', 'أوروبا', 'المصري', 'السعودي', 'بثلاثية', 'برباعية',
                  'بهدفين', 'بنتيجة', 'مباراة', 'تعادل', 'يفوز', 'يهزم', 'يكتسح',
                  'يسحق', 'يتعادل', 'يتصدر', 'صدارته', 'مجموعته', 'مجموعة', 'الأولى',
                  'خسارة', 'انتصار', 'يلاكورة', 'الشهير'])


def same_match(tk, seen):
    core = tk - SPORT_STOP
    if len(core) < 2:
        return False
    for other in seen:
        if len(core & (other - SPORT_STOP)) >= 2:
            return True
    return False


# ---------- أخبار حلوة ----------
NEWS_QUERIES = [
    '"يرسم البسمة"',
    '"قصة أمل"',
    '"تحدى المستحيل"',
    '"قصة نجاح"',
    '"قصة كفاح"',
    '"تبرع بكليته" OR "تبرع بعضوه" OR "تبرعت بكليتها"',
    '"أنقذ حياة" OR "أنقذت حياة"',
    '"أول مصرية" OR "أول عربي"',
    '"يتحدى الإعاقة"',
    '"طفل موهوب" OR "موهبة استثنائية"',
]

# كلام ممنوع: سياسة وحكومة، جرايم وكوارث، رياضة وشركات، إعلانات فنية
BAD = [
    'سياس', 'رئيس', 'رئاسة', 'حكوم', 'وزار', 'وزير', 'نائب', 'برلمان', 'مجلس', 'قنصلي', 'سفار',
    'أمير', 'يرعى', 'برعاية', 'ندوة', 'ملتقى', 'مؤتمر', 'اتفاقية', 'مذكرة تفاهم', 'هيئة',
    'مديرية', 'مديريات', 'محافظ', 'بلدية', 'شرطة', 'نيابة', 'لجنة', 'فعاليات', 'احتفالية',
    'يعتمد', 'القوائم', 'حفل إعلان', 'استقبل', 'تنسيق', 'توطين', 'مبادرة وطنية', 'تتلقى',
    'مسابقة', 'باب المشاركة', 'ينظم', 'يفتتح', 'يعلن', 'تعلن', 'اعتماد',
    'هجوم', 'مقتل', 'قتل', 'حرب', 'أزم', 'اعتقال', 'جريم', 'حادث', 'انفجار', 'غزة', 'إيران',
    'ترامب', 'إسرائيل', 'عسكر', 'جيش', 'مظاهر', 'احتجاج', 'سجن', 'محاكم', 'فساد', 'مخدر',
    'انتحار', 'وفاة', 'توفى', 'زلزال', 'فيضان', 'حرائق', 'جفاف', 'مجاعة', 'تهديد', 'إرهاب',
    'انتخابات', 'صفق', 'عقوبات', 'قرض', 'تضخم', 'دولار', 'اقتصاد', 'بورصة', 'أسعار',
    'مباراة', 'لاعب', 'فريق', 'مدرب', 'ملعب', 'دوري', 'كأس', 'هدف', 'أهداف',
    'شركة', 'تحصد', 'بنك', 'حملة تسويقية', 'شراكة', 'مؤشر', 'فرع', 'صناعات',
    'مأساة', 'مأساوي', 'قصف', 'إنتحال', 'مفقود', 'جثة', 'تشييع', 'عزاء', 'جنازة',
    'فيتنام', 'Vietnam', 'إعلان', 'مسلسل', 'فيلم', 'دراما', 'الفنان', 'الفنانة',
    'مهرجان', 'حفل', 'ألبوم', 'أغنية', 'على المحك', 'يحتفل', 'يدعم', 'عيد الاتحاد',
]

STORY = ['يرسم البسمة', 'قصة أمل', 'كفاح', 'تحدى المستحيل', 'يتحدى', 'أنقذ', 'إنقاذ',
         'تبرع', 'شفاء', 'تعافى', 'نجحت العملية', 'أول مصرية', 'أول عربي', 'إعاقة']

PERSON = ['طفل', 'طفلة', 'أطفال', 'شاب', 'شابة', 'شباب', 'سيدة', 'امرأة', 'مسن', 'مسنة',
          'أسرة', 'عائلة', 'معلم', 'معلمة', 'طالب', 'طالبة', 'طبيب', 'طبيبة', 'ممرض',
          'ممرضة', 'أم ', 'جدة', 'مواطن', 'لاجئ', 'فتاة', 'فتى', 'رجل', 'بطل', 'بطلة',
          'موهوب', 'موهبة', 'شقيق', 'شقيقة', 'ابن', 'ابنة']

GOOD = ['قصة', 'نجاح', 'تكريم', 'تطوع', 'متطوع', 'موهوب', 'موهبة', 'شفاء', 'تعافى',
        'نجحت', 'أنقذ', 'إنقاذ', 'ساعد', 'مساعدة', 'خير', 'كرم', 'سعادة', 'فرح',
        'إلهام', 'ملهم', 'تفوق', 'اختراع', 'اكتشاف', 'يتعلم', 'تعلم', 'وفاء',
        'صداقة', 'يحوّل', 'صنع', 'يتحدى', 'كفاح', 'حلم', 'أمل', 'بطل', 'بطلة']


def news_score(t):
    s = 0
    if any(w in t for w in STORY):
        s += 3
    if any(w in t for w in PERSON):
        s += 2
    if 'قصة' in t:
        s += 1
    if any(w in t for w in GOOD):
        s += 1
    return s


def good_news():
    global SOURCE_FAILS
    seen, seen_tokens, items = set(), [], []
    for q in NEWS_QUERIES:
        try:
            rows = gnews(q, 3)
        except Exception as e:
            print("news query failed", q, e, file=sys.stderr)
            if isinstance(e, (urllib.error.HTTPError, urllib.error.URLError)):
                SOURCE_FAILS += 1
            continue
        time.sleep(2)
        for r in rows:
            t = r["title"]
            if t in seen or any(b in t for b in BAD):
                continue
            if not any(g in t for g in GOOD):
                continue
            if not (any(p in t for p in PERSON) or 'قصة' in t or 'يحوّل' in t or 'كفاح' in t):
                continue
            tk = tokens(t)
            if similar(tk, seen_tokens):
                continue
            seen.add(t)
            seen_tokens.append(tk)
            r["score"] = news_score(t)
            items.append(r)
    items.sort(key=lambda x: (-x["score"], x["age"]))
    for r in items:
        r.pop("age", None)
        r.pop("score", None)
    return items[:8]


# ---------- الرياضة ----------
SPORT_QUERIES = [
    '"الدوري المصري"',
    '"دوري أبطال أوروبا"',
    '"الدوري السعودي"',
    '"الدوري الإنجليزي"',
    '"الدوري الإسباني" OR "الدوري الإيطالي"',
    '"دوري أبطال أفريقيا"',
    '"كأس مصر" OR "السوبر المصري"',
]

BAD_SPORT = [
    'وتشكيلة', 'الإحصاءات', 'القنوات الناقلة', 'موعد مباراة', 'التشكيل', 'بث مباشر',
    'مواعيد', 'قائمة', 'القمصان', 'ضد', 'الترتيب', 'برنامج', 'توقعات', 'تصريح',
    'فاشي', 'اعتزال', 'إصابة', 'غياب', 'استبعاد', 'إيقاف', 'رحيل', 'انتقال', 'تجديد',
    'تعاقد', 'تصريحات', 'أزمة', 'وفاة', 'إقالة', 'مفاوضات', 'راتب', 'غرامة', 'شكوى',
    'تحقيق', 'قرعة', 'يستضيف', 'استعدادات', 'مران', 'أفضل كرة', 'أرقام', 'يشيد',
    'الجماهيري', 'جماهيري', 'حضور',
]

STRONG = ['يفوز', 'فاز', 'هزم', 'يهزم', 'يتعادل', 'تعادل', 'يكتسح', 'سحق', 'يسحق',
          'يتأهل', 'تأهل', 'بثلاثية', 'برباعية', 'بهدفين', 'بنتيجة', 'بفارق', 'يصعد',
          'انتصار', 'خسارة', 'يخسر']


def sport():
    global SOURCE_FAILS
    seen, seen_tokens, items = set(), [], []
    for q in SPORT_QUERIES:
        try:
            rows = gnews(q, 2)
        except Exception as e:
            print("sport query failed", q, e, file=sys.stderr)
            if isinstance(e, (urllib.error.HTTPError, urllib.error.URLError)):
                SOURCE_FAILS += 1
            continue
        time.sleep(2)
        for r in rows:
            t = r["title"]
            if t in seen or any(b in t for b in BAD_SPORT):
                continue
            # "اسم اللاعب: كلام" = تصريح مش نتيجة
            m = re.match(r'^([^:«»]{1,20}):\s', t)
            if m and ' ' not in m.group(1).strip():
                continue
            if not any(w in t for w in STRONG):
                continue
            tk = tokens(t)
            if same_match(tk, seen_tokens):
                continue
            seen.add(t)
            seen_tokens.append(tk)
            r["score"] = (3 if any(w in t for w in ['يكتسح', 'سحق', 'يسحق', 'بثلاثية', 'برباعية',
                                                     'بهدفين', 'بنتيجة']) else 2)
            items.append(r)
    items.sort(key=lambda x: (-x["score"], x["age"]))
    for r in items:
        r.pop("age", None)
        r.pop("score", None)
    return items[:8]


def write(path, items):
    out = {"updated": NOW.strftime("%Y-%m-%dT%H:%M:%SZ"), "items": items}
    with open(path, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(path, len(items), "items")


news = good_news()
sp = sport()
if news:
    write("app/good-news.json", news)
if sp:
    write("app/sports.json", sp)
if not news and not sp:
    if SOURCE_FAILS:
        print("WARNING: news source unavailable (%d failed queries) - keeping the previous feeds" % SOURCE_FAILS)
        sys.exit(0)
    sys.exit("no items")
