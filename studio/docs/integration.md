# استوديو الكاشف — عقد الدمج مع غلاف أندرويد (نبض)

النسخة: 1.0.0 · آخر تحديث: 13 ديسمبر 2026
الاستوديو صفحة ويب واحدة تعمل بالكامل على الجهاز (Web Audio API)، ومصمّمة تشتغل جوه WebView من غير أي اعتماد على الشبكة.
المصدر: `https://mohamed-elkashif.github.io/studio/` · المستودع: `mohamed-elkashif/mohamed-elkashif.github.io` في مجلد `studio/`.

---

## 1. الملفات اللي لازم تتحزم جوه الـAPK

كل الملفات دي محلية، مفيش أي رابط خارجي فيها (تم الفحص: صفر `http(s)://` في `index.html` و`app.js`، والخطوط والأيقونات كلها ملفات جوه المجلد).

| الملف | الحجم | إلزامي |
|---|---|---|
| index.html | 13 KB | نعم |
| app.js | 35 KB | نعم |
| lame.min.js | 156 KB | نعم (ترميز MP3 — LGPL-3.0، لازم يفضل ملف منفصل غير معدّل) |
| plex-400.woff2 | 44 KB | نعم (خط الواجهة) |
| plex-700.woff2 | 34 KB | نعم (خط العناوين) |
| powered-by.webp | 83 KB | نعم (فوتر الهوية) |
| icon.svg / icon-192.png / icon-512.png | 6 KB | مفيد للشاشة الأولى |
| manifest.json | 0.5 KB | اختياري (PWA) |
| LAME-LICENSE.txt | 0.5 KB | نعم (شرط ترخيص LGPL) |

الإجمالي ≈ 396 KB. انسخها كما هي في `assets/`، مع تعديل واحد: مسارات `../plex-400.woff2` و`../1-plex-700.woff2` و`../powered-by.webp` في `index.html` لازم تبقى بدون `../` (النسخة اللي في الـAPK مسوّاة كده بالفعل: `plex-400.woff2`, `plex-700.woff2`, `powered-by.webp`).

---

## 2. الأصل (origin) — شرط أساسي للميكروفون

`getUserMedia` و`AudioWorklet` و`IndexedDB` كلها محتاجة **سياق آمن (HTTPS)**. تحميل الصفحة بـ `file:///android_asset/...` **مش هيشغّل الميكروفون**. لازم تقدّم الملفات من أصل https وهمي:

```java
// في WebViewClient
@Override
public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
    Uri u = req.getUrl();
    if (u != null && "appassets.androidplatform.net".equals(u.getHost())) {
        String path = u.getPath();
        if (path == null || path.equals("/")) path = "/index.html";
        String asset = path.substring(1);
        String mime = mimeOf(asset); // html→text/html, js→application/javascript, woff2→font/woff2 ...
        return new WebResourceResponse(mime, "utf-8", 200, "OK",
                new HashMap<>(), getAssets().open(asset));
    }
    return super.shouldInterceptRequest(v, req);
}
// ثم
webView.loadUrl("https://appassets.androidplatform.net/index.html");
```

بديل جاهز: `androidx.webkit.WebViewAssetLoader` (نفس الفكرة، مكتبة رسمية من Google، Apache-2.0).

---

## 3. إعدادات WebView المطلوبة

```java
WebSettings s = webView.getSettings();
s.setJavaScriptEnabled(true);
s.setDomStorageEnabled(true);            // IndexedDB / التخزين المحلي للمشاريع
s.setDatabaseEnabled(true);
s.setMediaPlaybackRequiresUserGesture(false); // تشغيل الصوت من غير ضغطة إضافية
s.setAllowFileAccess(false);
s.setAllowContentAccess(false);
webView.setWebViewClient(new AssetClient());
webView.setWebChromeClient(new ChromeClient());
webView.addJavascriptInterface(new Bridge(), "AndroidBridge");
```

مانيفست:
```xml
<uses-permission android:name="android.permission.RECORD_AUDIO" />
```
مفيش `INTERNET` — الاستوديو مش محتاجها، ووجودها مش لازم. (لو نبض بيستخدم الشبكة لعناصره التانية، سيبها في مانيفست نبض عادي؛ الاستوديو نفسه مش بيطلب أي اتصال.)

minSdk المقترح: 29 (أندرويد 10) عشان الحفظ عبر MediaStore من غير أي إذن تخزين.

---

## 4. صلاحية الميكروفون

```java
public class ChromeClient extends WebChromeClient {
    @Override public void onPermissionRequest(final PermissionRequest request) {
        runOnUiThread(() -> {
            boolean wantsAudio = false;
            for (String r : request.getResources())
                if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) wantsAudio = true;
            if (!wantsAudio) { request.deny(); return; }
            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                request.grant(new String[]{ PermissionRequest.RESOURCE_AUDIO_CAPTURE });
            } else {
                pendingAudio = request;                       // احتفظ بالطلب
                requestPermissions(new String[]{ Manifest.permission.RECORD_AUDIO }, REQ_MIC);
            }
        });
    }
    @Override public void onPermissionRequestCanceled(PermissionRequest r) { pendingAudio = null; }
}

@Override public void onRequestPermissionsResult(int code, String[] p, int[] g) {
    if (code == REQ_MIC && pendingAudio != null) {
        if (g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED)
            pendingAudio.grant(new String[]{ PermissionRequest.RESOURCE_AUDIO_CAPTURE });
        else pendingAudio.deny();
        pendingAudio = null;
        return;
    }
    super.onRequestPermissionsResult(code, p, g);
}
```

نقطة مهمة: الطلب بيوصل من الصفحة عند أول ضغطة على «● تسجيل». لو الإذن مرفوض، الاستوديو بيعرض رسالة عربية واضحة جوه الصفحة (مش بيقف).

---

## 5. الجسر: حفظ ومشاركة الملفات المصدّرة

الاستوديو بينادي الجسر ده تلقائيًا وقت التصدير لو موجود. **كل الدوال تُنادى من خيط JS، فنفّذ الشغل التقيل على خيط خلفي.**

```java
public class Bridge {
    @JavascriptInterface
    public void saveAndShare(String base64, String filename, String mime) { /* انظر تحت */ }

    @JavascriptInterface
    public void toast(String message) { /* Toast اختياري */ }

    @JavascriptInterface
    public String platform() { return "android"; }   // يرجع "android"
}
```

### العقد بالتفصيل

| العنصر | القيمة |
|---|---|
| الاسم في `window` | `AndroidBridge` |
| الدالة | `saveAndShare(base64: string, filename: string, mime: string): void` |
| `base64` | محتوى الملف **بدون** بادئة `data:` |
| `filename` | اسم المشروع + `.wav` أو `.mp3` (مثال: `مشروع ١.wav`) |
| `mime` | `audio/wav` أو `audio/mpeg` |
| المتوقع | يحفظ الملف في مجلد التنزيلات، يظهر Toast، ثم يفتح ورقة المشاركة (ACTION_SEND) |
| الدوال الاختيارية | `toast(String)`، `platform(): String` |

كشف القدرة من ناحية الصفحة (ده اللي بيحصل فعليًا):
```js
if (window.AndroidBridge && window.AndroidBridge.saveAndShare) { /* استخدم الجسر */ }
else { /* تنزيل عادي بـ <a download> للمتصفح */ }
```

تنفيذ مرجعي للحفظ + المشاركة (API 29+، بدون أي إذن تخزين):

```java
io.execute(() -> {
    try {
        byte[] data = Base64.decode(base64, Base64.DEFAULT);
        ContentValues v = new ContentValues();
        v.put(MediaStore.Downloads.DISPLAY_NAME, filename);
        v.put(MediaStore.Downloads.MIME_TYPE, mime);
        v.put(MediaStore.Downloads.RELATIVE_PATH, "Download");
        v.put(MediaStore.Downloads.IS_PENDING, 1);
        ContentResolver cr = getContentResolver();
        Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        try (OutputStream os = cr.openOutputStream(uri)) { os.write(data); }
        ContentValues done = new ContentValues();
        done.put(MediaStore.Downloads.IS_PENDING, 0);
        cr.update(uri, done, null, null);

        runOnUiThread(() -> {
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType(mime);
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(Intent.createChooser(send, "مشاركة الملف"));
        });
    } catch (Exception e) { /* Toast بالخطأ */ }
});
```

### حدود الحجم
- الملف بيمر كـ Base64 عبر الجسر: 30 ثانية ستيريو 48k WAV ≈ 5.5 ميجا → ≈ 7.4 ميجا نص.
- آمن لحد ~3 دقائق. فوق كده استخدم دالة إضافية اختيارية `saveChunk(base64, index, isLast, filename, mime)` وحدّث `app.js` عندك، أو خلّي الاستوديو يقصّر التصدير.

---

## 6. واجهة الاستضافة (اختياري لكن موصى بها)

الاستوديو بيصدّر كائن عام تقدر تنادي منه من خارج الصفحة:

```js
window.KashifStudio.version           // "1.0.0"
window.KashifStudio.exportWav()       // Promise<void> — يصدّر WAV (بيمر على الجسر لو موجود)
window.KashifStudio.exportMp3(kbps)   // Promise<void> — kbps: 128 | 192 | 320
window.KashifStudio.isRecording()     // boolean
window.KashifStudio.hasBridge()       // boolean — هل الجسر موجود
window.KashifStudio.platform()        // "android" أو "web"
```

وحدث جاهزية:
```js
window.addEventListener('kashifstudio:ready', e => { /* e.detail.version */ });
```
بيتبعت مرة واحدة بعد تحميل الصفحة وبناء الواجهة.

لو نبض عايز يعرض الاستوديو في **iframe** جوه واجهته: لازم `allow="microphone; autoplay"` على الـiframe، وإلا الميكروفون هيترفض. الأبسط: WebView تانية أو شاشة كاملة للاستوديو.

---

## 7. التخزين

- المشاريع بتتحفظ في IndexedDB باسم قاعدة `kashif-studio` (متجر واحد `projects`).
- بيانات المشروع = JSON + عينات الصوت كـ Float32Array، على الجهاز، مفيش رفع لأي سيرفر.
- في WebView التخزين مربوط بمسار الأصل `https://appassets.androidplatform.net`، فيفضل موجود بين التشغيلات طول ما التطبيق متسطّب. مسح بيانات التطبيق بيمسح المشاريع.

---

## 8. الأداء — أرقام مقاسة وتوقعات الموبايل

قياس فعلي في Chrome (سطح مكتب، 4 مسارات × 30 ثانية، كل المؤثرات شغالة، 48 kHz):

| العملية | الزمن | النسبة للزمن الحقيقي |
|---|---|---|
| رندر الميكس (OfflineAudioContext) | 1,361 ms | ≈ 22× أسرع من الزمن الحقيقي |
| ترميز WAV (5.5 ميجا) | 39 ms | ≈ 770× |
| ترميز MP3 ‏192 kbps (704 كيلو) | 1,008 ms | ≈ 30× |

على موبايل متوسط التوقعات: أبطأ من 5 لـ10 مرات، يعني 30 ثانية صوت → رندر في حدود 7–14 ثانية، وMP3 في حدود 5–10 ثواني.

**نقاط لازم تتاخد في الحساب جوه نبض:**
1. **`encodeMp3` متزامن (synchronous)** — بيقفل خيط الواجهة طول الترميز. على موبايل ده هيبان كـ«تجميد» من 5 لـ10 ثواني. الحل المقترح في المرحلة الجاية: نقل الترميز لـ Web Worker (lamejs بيشتغل في Worker عادي) مع شريط تقدّم. WAV مش مشكلة (39 ms).
2. **AudioWorklet** مدعوم في WebView الحديث (Chromium 66+). لو الجهاز قديم جدًا، الاستوديو بيرجع تلقائيًا لـ ScriptProcessor (أبطأ وأقل استقرارًا، لكنه بيشتغل).
3. **التسجيل في الخلفية** مش مدعوم: لو المستخدم قفل الشاشة أو خرج من التطبيق، WebView بيوقف. لو نبض عايز تسجيل مستمر في الخلفية، ده محتاج خدمة أندرويد أصلية (Foreground Service) وتسجيل من طبقة أندرويد مش من الصفحة.
4. **الذاكرة**: مشروع 4 مسارات × 3 دقائق ≈ 4 × 33 MB في الذاكرة (Float32 عند 48k). الأجهزة الضعيفة ممكن تحصل فيها OOM لو المشروع طويل؛ الحل في المرحلة الجاية: تخزين العينات على القرص بدل الذاكرة.

---

## 9. قائمة تحقق على الجهاز (لازم تتعمل على موبايل حقيقي)

1. الصفحة تفتح من غير إنترنت (وضع الطيران) وتعرض الواجهة والخطوط صح.
2. الضغط على «● تسجيل» يظهر طلب إذن الميكروفون، وبعد الموافقة يبدأ المؤشر يتحرك.
3. تسجيل 10 ثواني → يظهر شكل الموجة على المسار.
4. «▶ تشغيل» يشتغل بسرعة، والعداد يمشي.
5. «تصدير WAV» → Toast «تم حفظ الملف» + ورقة مشاركة → الملف موجود في مجلد التنزيلات وبيفتح.
6. «تصدير MP3» → نفس السلوك + الملف بيتشغل.
7. المترونوم شغال مع صوت مسموع.
8. «حفظ» مشروع، قفل التطبيق، فتحه تاني → المشروع موجود في القائمة ويفتح.
9. قياس التأخير: السطر تحت زر التسجيل بيقول «تأخير الخرج على جهازك: … ms» — سجّل الرقم اللي ظهر على موبايل محمد.

---

## 10. اللي ما اتجربش (بصراحة)

- **مفيش جهاز أندرويد ولا محاكي** عند الوكيل اللي بنى ده: كل اللي فوق عن الـAPK مثبت بالبناء والتحقق الثابت فقط (توقيع سليم، صلاحية واحدة بس، الأصول جوه الحزمة، المانيفست صح) — لكن التشغيل الحقيقي، إذن الميكروفون، والحفظ/المشاركة لازم يتجربوا على موبايل.
- أرقام الأداء من سطح مكتب، مش من موبايل (التوقعات فوق تقديرية).
- WebView على iOS مختلف تمامًا: `WKWebView` بيحتاج `NSMicrophoneUsageDescription` + معالجة `WKUIDelegate` لطلب الميكروفون، ومفيش `addJavascriptInterface` (البديل `WKScriptMessageHandler`). لو نبض هيتعمل لـiOS، العقد نفسه لكن التنفيذ مختلف.

---

## 11. حالة البناء (لو رجعنا لـAPK مستقل)

- حزمة تجريبية مبنية ومتحققة: `com.kashif.studio`، نسخة 1.0.0، minSdk 29، target 34، صلاحية `RECORD_AUDIO` فقط، توقيع سليم (SHA-256 للشهادة: `208DAEAA9482EDBB68473A30AC6EC87F8CA4A9EFEA198E922F967D2F5D8D33E4`).
- **مش منشورة** على الموقع (اتشالت بعد تغيير الاتجاه)، وسكربت البناء موجود وجاهز.
- مفتاح التوقيع محفوظ في الخزنة في مدخلين: «استوديو الكاشف — مفتاح التوقيع (keystore base64)» و«استوديو الكاشف — كلمة سر مفتاح التوقيع».
- لما نبض يتسطّب على موبايل محمد، لازم يتسطّب بنفس مفتاح التوقيع لو هنرجع للـAPK المستقل، وإلا هيحتاج إلغاء تثبيت.
