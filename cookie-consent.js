/* بانر الكوكيز والتخزين — مواقع محمد الكاشف
   طريقة الاستخدام:
     <script src="/cookie-consent.js" data-policy="/privacy.html" data-theme="cream" defer></script>
   خيارات السكربت:
     data-theme  = silver | green | navy   (ألوان البانر؛ silver هو الافتراضي، و«cream» اسم قديم بقى بياخد نفس ألوان الفضي/الأسود)
     data-policy = مسار صفحة سياسة الخصوصية (لو مش موجود، بيبقى privacy.html جنب السكربت)
     data-footer = "1" لو عايز شريط صغير في آخر الصفحة فيه لينكات الخصوصية وإعدادات الكوكيز
   اللي بيتحفظ: مفتاح واحد اسمه mk-consent-v1 في التخزين المحلي (مش كوكي).
   الواجهة البرمجية: window.MKConsent = { value(), external(), set(), open(), requireExternal(cb) }
*/
(function () {
  'use strict';
  if (window.MKConsent) return;

  var KEY = 'mk-consent-v1';
  var me = document.currentScript;
  if (!me) {
    var all = document.getElementsByTagName('script');
    for (var i = all.length - 1; i >= 0; i--) {
      if ((all[i].src || '').indexOf('cookie-consent') > -1) { me = all[i]; break; }
    }
  }
  var themeName = (me && me.getAttribute('data-theme')) || 'silver';
  var policy = (me && me.getAttribute('data-policy')) || '';
  if (!policy) {
    try { policy = new URL('privacy.html', (me && me.src) || location.href).href; }
    catch (e) { policy = 'privacy.html'; }
  }
  var footerMode = (me && me.getAttribute('data-footer')) || '';

  /* الفضي/الأسود — هوية محمد الكاشف الجديدة (أسود وفضي، ولمسة ذهبية في الأكسنت) */
  var SILVER = { bg: '#0E0F11', ink: '#EDEFF2', muted: '#A3A7AD', accent: '#C9CDD3', line: '#2B2E33', on: '#0E0F11',
    font: "'PlexAr',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif" };

  var THEMES = {
    silver: SILVER,
    /* «cream» اسم قديم — سايبينه شغال بس بقى بياخد ألوان الفضي/الأسود عشان الصفحات القديمة تتحدث مع نفسها */
    cream: SILVER,
    green: { bg: '#F7FAF3', ink: '#17301F', muted: '#5C6B5A', accent: '#2E6B43', line: '#CBD8C8', on: '#F7FBF4',
      font: "'Noto Kufi Arabic','PlexAr',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" },
    navy: { bg: '#16233a', ink: '#f4eee2', muted: '#9fb0c9', accent: '#d8b25a', line: '#2b3d5c', on: '#1a1206',
      font: "'Cairo',system-ui,-apple-system,'Segoe UI',sans-serif" }
  };
  var T = THEMES[themeName] || THEMES.silver;

  /* ---------- التخزين ---------- */
  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || o.v !== 1) return null;
      return { v: 1, ts: o.ts || 0, external: !!o.external };
    } catch (e) { return null; }
  }
  function write(o) {
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
  }
  function current() { return read() || { v: 1, ts: 0, external: false }; }

  var pending = null;

  /* ---------- ستايل ---------- */
  function injectCSS() {
    if (document.getElementById('mkcc-style')) return;
    var s = document.createElement('style');
    s.id = 'mkcc-style';
    s.textContent =
      '#mkcc{position:fixed;inset-inline:0;bottom:0;z-index:2147483000;display:flex;justify-content:center;' +
      'padding:12px;font-family:' + T.font + ';direction:rtl;text-align:right}' +
      '#mkcc *{box-sizing:border-box}' +
      '#mkcc .mkcc-sheet{position:relative;width:100%;max-width:560px;background:' + T.bg + ';color:' + T.ink + ';' +
      'border:1px solid ' + T.line + ';border-radius:16px;padding:18px 18px 16px;' +
      'box-shadow:0 18px 48px -18px rgba(0,0,0,.45),0 2px 8px rgba(0,0,0,.08);font-size:14px;line-height:1.95;' +
      'animation:mkcc-in .28s ease-out}' +
      '@keyframes mkcc-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}' +
      '#mkcc h2{font-size:1.05rem;margin:0 0 6px;font-weight:700;color:' + T.ink + ';line-height:1.6}' +
      '#mkcc p{margin:0 0 10px;color:' + T.muted + ';font-size:.88rem;line-height:1.9}' +
      '#mkcc .mkcc-policy{display:inline-block;color:' + T.accent + ';text-decoration:none;font-size:.85rem;' +
      'border-bottom:1px solid ' + T.accent + ';margin-bottom:12px}' +
      '#mkcc .mkcc-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
      '#mkcc button{font-family:inherit;font-size:.88rem;line-height:1.4;padding:11px 16px;border-radius:10px;' +
      'cursor:pointer;border:1px solid ' + T.accent + ';background:transparent;color:' + T.accent + ';min-height:42px}' +
      '#mkcc button:hover{opacity:.9}' +
      '#mkcc button.mkcc-primary{background:' + T.accent + ';color:' + T.on + ';border-color:' + T.accent + '}' +
      '#mkcc button.mkcc-ghost{border-color:transparent;text-decoration:underline;padding-inline:6px;color:' + T.muted + '}' +
      '#mkcc .mkcc-x{position:absolute;top:6px;left:8px;border:0;background:transparent;color:' + T.muted + ';' +
      'font-size:20px;line-height:1;padding:6px 8px;min-height:0;border-radius:8px}' +
      '#mkcc .mkcc-item{display:flex;gap:10px;align-items:flex-start;border-top:1px solid ' + T.line + ';padding:12px 0}' +
      '#mkcc .mkcc-item:first-of-type{border-top:0}' +
      '#mkcc .mkcc-item .mkcc-t{font-size:.92rem;font-weight:700;color:' + T.ink + ';line-height:1.6}' +
      '#mkcc .mkcc-item .mkcc-d{font-size:.8rem;color:' + T.muted + ';line-height:1.8;margin:2px 0 0}' +
      '#mkcc .mkcc-fixed{font-size:.75rem;color:' + T.accent + ';border:1px solid ' + T.line + ';border-radius:999px;' +
      'padding:3px 10px;white-space:nowrap}' +
      '#mkcc .mkcc-sw{flex:0 0 auto;margin-inline-start:auto;position:relative;width:46px;height:26px;border-radius:999px;' +
      'background:' + T.line + ';border:0;cursor:pointer;transition:background .18s}' +
      '#mkcc .mkcc-sw[aria-checked="true"]{background:' + T.accent + '}' +
      '#mkcc .mkcc-sw i{position:absolute;top:3px;inset-inline-start:3px;width:20px;height:20px;border-radius:50%;' +
      'background:#fff;transition:transform .18s;display:block}' +
      '#mkcc .mkcc-sw[aria-checked="true"] i{transform:translateX(-20px)}' +
      '#mkcc .mkcc-note{font-size:.78rem;color:' + T.muted + ';background:rgba(0,0,0,.03);border-radius:8px;' +
      'padding:8px 10px;margin:10px 0 12px;line-height:1.8}' +
      '#mkcc .mkcc-save{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}' +
      '.mkcc-foot{max-width:760px;margin:0 auto;padding:22px 18px 34px;text-align:center;font-size:.8rem;' +
      'line-height:2;color:' + T.muted + ';font-family:' + T.font + ';direction:rtl}' +
      '.mkcc-foot a{color:' + T.accent + ';text-decoration:none;border-bottom:1px solid ' + T.line + ';margin:0 6px}' +
      '.mkcc-chip{position:fixed;inset-inline-start:10px;bottom:calc(86px + env(safe-area-inset-bottom,0px));z-index:900;' +
      'display:inline-flex;align-items:center;gap:8px;background:' + T.bg + ';color:' + T.muted + ';border:1px solid ' + T.line + ';' +
      'border-radius:999px;padding:5px 11px;font-family:' + T.font + ';font-size:11px;line-height:1.7;direction:rtl;' +
      'box-shadow:0 2px 10px -4px rgba(0,0,0,.28);opacity:.92}' +
      '.mkcc-chip a{color:' + T.accent + ';text-decoration:none}';
    document.head.appendChild(s);
  }

  /* ---------- الواجهة ---------- */
  var box, sheet;

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  function policyLink() {
    var a = el('a', 'mkcc-policy', 'سياسة الخصوصية ←');
    a.href = policy;
    return a;
  }

  function bannerView() {
    sheet.textContent = '';
    var x = el('button', 'mkcc-x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', 'إغلاق');
    x.onclick = hide;
    sheet.appendChild(x);
    sheet.appendChild(el('h2', '', 'الكوكيز والتخزين على جهازك'));
    sheet.appendChild(el('p', '',
      'الموقع بيستخدم تخزين محلي ضروري عشان يشتغل (زي حفظ إعداداتك ومكان وقوفك). ' +
      'وفيه خدمات خارجية زي ساوند كلاود ويوتيوب بتشتغل بس لما تدوس عليها، وبتستأذنك قبلها. ' +
      'مفيش تحليلات ولا إعلانات ولا تتبع في الموقع.'));
    sheet.appendChild(policyLink());
    var row = el('div', 'mkcc-row');
    var yes = el('button', 'mkcc-primary', 'قبول الكل');
    yes.type = 'button';
    yes.onclick = function () { set({ external: true }); };
    var no = el('button', '', 'رفض غير الضروري');
    no.type = 'button';
    no.onclick = function () { set({ external: false }); };
    var cust = el('button', 'mkcc-ghost', 'تخصيص');
    cust.type = 'button';
    cust.onclick = function () { settingsView(); };
    row.appendChild(yes); row.appendChild(no); row.appendChild(cust);
    sheet.appendChild(row);
  }

  function settingsView(hint) {
    sheet.textContent = '';
    var x = el('button', 'mkcc-x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', 'إغلاق');
    x.onclick = hide;
    sheet.appendChild(x);
    sheet.appendChild(el('h2', '', 'تخصيص الكوكيز والتخزين'));

    var cur = current();

    // ضروري
    var i1 = el('div', 'mkcc-item');
    var d1 = el('div');
    d1.appendChild(el('div', 'mkcc-t', 'ضروري — شغّال دايمًا'));
    d1.appendChild(el('p', 'mkcc-d', 'تخزين بسيط على جهازك بيخلي الموقع يشتغل صح: اختيارك هنا، وإعداداتك، ومكان وقوفك في القارئ. مفيش حاجة منه بتتبعت لأي حد.'));
    i1.appendChild(d1);
    i1.appendChild(el('span', 'mkcc-fixed', 'مقفول'));
    sheet.appendChild(i1);

    // خارجي
    var i2 = el('div', 'mkcc-item');
    var d2 = el('div');
    d2.appendChild(el('div', 'mkcc-t', 'خدمات خارجية'));
    d2.appendChild(el('p', 'mkcc-d', 'ساوند كلاود، يوتيوب، والخطوط والموديلات اللي بتتحمّل من سيرفرات برّه. لو رفضت، الموقع شغّال عادي، بس المشغلات دي مش هتشتغل لحد ما توافق.'));
    i2.appendChild(d2);
    var sw = el('button', 'mkcc-sw');
    sw.type = 'button';
    sw.setAttribute('role', 'switch');
    sw.setAttribute('aria-checked', cur.external ? 'true' : 'false');
    sw.setAttribute('aria-label', 'خدمات خارجية');
    sw.appendChild(el('i'));
    sw.onclick = function () {
      sw.setAttribute('aria-checked', sw.getAttribute('aria-checked') === 'true' ? 'false' : 'true');
    };
    i2.appendChild(sw);
    sheet.appendChild(i2);

    sheet.appendChild(el('div', 'mkcc-note',
      'مفيش تحليلات ولا إعلانات ولا بيكسلات تتبع في الموقع، فمفيش حاجة تانية تختارها.'));
    if (hint) sheet.appendChild(el('p', '', hint));
    sheet.appendChild(policyLink());

    var save = el('div', 'mkcc-save');
    var b = el('button', 'mkcc-primary', 'احفظ اختياري');
    b.type = 'button';
    b.onclick = function () {
      set({ external: sw.getAttribute('aria-checked') === 'true' });
    };
    var c = el('button', '', 'إلغاء');
    c.type = 'button';
    c.onclick = hide;
    save.appendChild(b); save.appendChild(c);
    sheet.appendChild(save);
  }

  function show(view) {
    injectCSS();
    if (!box) {
      box = el('div', '');
      box.id = 'mkcc';
      box.setAttribute('role', 'region');
      box.setAttribute('aria-label', 'الكوكيز والتخزين');
      sheet = el('div', 'mkcc-sheet');
      box.appendChild(sheet);
      document.body.appendChild(box);
    }
    box.style.display = 'flex';
    if (view === 'settings') settingsView(); else bannerView();
  }

  function hide() {
    if (box) box.style.display = 'none';
    pending = null;
  }

  function set(patch) {
    var cur = current();
    var next = { v: 1, ts: Date.now(), external: patch && 'external' in patch ? !!patch.external : cur.external };
    write(next);
    if (box) box.style.display = 'none';
    try {
      window.dispatchEvent(new CustomEvent('mk-consent', { detail: next }));
    } catch (e) {}
    var cb = pending; pending = null;
    if (cb && next.external) { try { cb(); } catch (e) {} }
  }

  /* ---------- شريط الفوتر الاختياري ---------- */
  function addFooter(mode) {
    injectCSS();
    var chip = mode === 'chip';
    if (document.querySelector(chip ? '.mkcc-chip' : '.mkcc-foot')) return;
    var f = el('div', chip ? 'mkcc-chip' : 'mkcc-foot');
    var a = el('a', '', 'سياسة الخصوصية'); a.href = policy;
    var b = el('a', '', 'إعدادات الكوكيز');
    b.href = '#';
    b.setAttribute('data-cc-open', '1');
    f.appendChild(a);
    f.appendChild(el('span', '', chip ? '·' : ' · '));
    f.appendChild(b);
    if (!chip) f.appendChild(el('span', '', ' · محمد الكاشف'));
    document.body.appendChild(f);
  }

  /* ---------- التهيئة ---------- */
  function boot() {
    var choice = read();
    if (!choice) show('banner');
    if (footerMode) addFooter(footerMode);
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      while (t && t !== document) {
        if (t.getAttribute && t.getAttribute('data-cc-open') != null) {
          ev.preventDefault();
          show('settings');
          return;
        }
        t = t.parentNode;
      }
    }, false);
  }

  window.MKConsent = {
    KEY: KEY,
    value: function () { return read(); },
    external: function () { return current().external; },
    set: set,
    open: function () { show('settings'); },
    requireExternal: function (cb) {
      if (current().external) { cb(); return; }
      pending = cb;
      show('settings');
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
