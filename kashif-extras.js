/* إضافات موقع محمد الكاشف: تقويم اليوم + ساوند كلاود + (في صفحة الأخبار) أخبار إسكندرية وحرارة الجمهورية.
   الملف ده لوحده، ومش بيلمس window.POSTS. الصفحة الرئيسية محتاجة بس سطر واحد قبل </body>:
   <script defer src="kashif-extras.js?v=1"></script> */
(function () {
  'use strict';
  var TZ = 'Africa/Cairo';
  var SC_PROFILE = 'https://soundcloud.com/mohammed-elkashif';
  var SC_EMBED = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(SC_PROFILE) +
    '&color=%23c9a45c&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=false';

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function fmt(d, opt) { return new Intl.DateTimeFormat('ar-EG', Object.assign({ timeZone: TZ }, opt)).format(d); }
  function cairoParts(d) {
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d).split('-');
    return { y: +p[0], m: +p[1], d: +p[2] };
  }

  var css = '' +
  '.kx-sec{max-width:760px;margin:0 auto;padding:4rem 1.2rem;border-top:1px solid #D7D1C5}' +
  '.kx-sec h2{font-family:var(--display,Amiri,serif);font-weight:700;font-size:2rem;color:var(--gold-l,#1E3A1B);margin:.2rem 0 .6rem;line-height:1.5}' +
  '.kx-eyebrow{display:block;font-family:var(--latin,Georgia,serif);letter-spacing:.3em;text-transform:uppercase;color:var(--gold,#32551F);font-size:.85rem}' +
  '.kx-card{border:1px solid #D7D1C5;background:linear-gradient(170deg,#EFEBDE,#F4F1E8);padding:1.3rem 1.1rem;margin-top:1rem}' +
  '.kx-date{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}' +
  '.kx-day{font-family:var(--display,Amiri,serif);font-weight:700;font-size:1.9rem;color:var(--gold-l,#1E3A1B);line-height:1.4}' +
  '.kx-sub{font-size:.9rem;color:var(--mist,#6C7561);line-height:1.7}' +
  '.kx-big{font-family:var(--display,Amiri,serif);font-weight:700;font-size:3.4rem;line-height:1;color:var(--gold,#32551F);border:1px solid #D7D1C5;padding:.6rem .9rem}' +
  '.kx-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:1.1rem;text-align:center;font-size:.95rem}' +
  '.kx-grid b{font-weight:400;color:var(--mist,#6C7561);font-size:.78rem;padding:.2rem 0}' +
  '.kx-grid span{padding:.35rem 0;border-radius:3px;color:var(--ivory,#1E3A1B)}' +
  '.kx-grid span.on{background:var(--gold,#32551F);color:#F4F1E8;font-weight:700}' +
  '.kx-grid span.fri{color:var(--gold-l,#1E3A1B)}' +
  '.kx-links{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:1.1rem}' +
  '.kx-btn{display:inline-block;border:1px solid var(--gold,#32551F);color:var(--gold-l,#1E3A1B);padding:.55rem 1.1rem;font-size:.95rem;background:transparent;font-family:inherit;cursor:pointer;line-height:1.6}' +
  '.kx-btn[hidden]{display:none}' +
  '.kx-btn.solid{background:var(--gold,#32551F);color:#F4F1E8}' +
  '.kx-sc iframe{width:100%;height:380px;border:0;display:block;margin-top:1rem;background:#EFEBDE}' +
  '.kx-news a.it{display:block;padding:.9rem 0;border-bottom:1px solid #D7D1C5;line-height:1.8}' +
  '.kx-news a.it:last-child{border-bottom:0}' +
  '.kx-news a.it .t{display:block;color:var(--ivory,#1E3A1B);font-size:1.02rem}' +
  '.kx-news a.it .m{display:block;color:var(--mist,#6C7561);font-size:.8rem}' +
  '.kx-msg{color:var(--mist,#6C7561);font-size:.95rem;padding:.8rem 0;line-height:1.9}' +
  '.kx-wx{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:1rem}' +
  '.kx-wx .c{border:1px solid #D7D1C5;padding:.65rem .7rem;background:#EFEBDE;line-height:1.5;min-width:0}' +
  '.kx-wx .n{font-size:.95rem;color:var(--ivory,#1E3A1B)}' +
  '.kx-wx .d{font-size:.75rem;color:var(--mist,#6C7561)}' +
  '.kx-wx .t{direction:rtl;font-family:var(--display,Amiri,serif);font-weight:700;font-size:1.7rem;color:var(--gold-l,#1E3A1B);line-height:1.3}' +
  '.kx-wx .r{font-size:.78rem;color:var(--gold,#32551F)}' +
  '.kx-wx .c.hot .t{color:#A4D023}.kx-wx .c.cold .t{color:#32551F}' +
  '.kx-tools{display:flex;gap:.6rem;flex-wrap:wrap;align-items:center;margin-top:.8rem}' +
  '.kx-sel{background:#EFEBDE;color:var(--ivory,#1E3A1B);border:1px solid #D7D1C5;padding:.45rem .7rem;font-family:inherit;font-size:.9rem}' +
  '.kx-top{max-width:760px;margin:0 auto;padding:.9rem 1.2rem 0;display:flex;justify-content:space-between;font-size:.9rem;color:var(--gold-l,#1E3A1B)}';
  var st = el('style'); st.textContent = css; document.head.appendChild(st);

  /* ===== التقويم ===== */
  function calendarCard(withLinks) {
    var now = new Date(), cp = cairoParts(now);
    var card = el('div', 'kx-card');
    var head = el('div', 'kx-date');
    var left = el('div');
    left.appendChild(el('div', 'kx-day', fmt(now, { weekday: 'long' })));
    left.appendChild(el('div', 'kx-sub', fmt(now, { day: 'numeric', month: 'long', year: 'numeric' })));
    var hij = '';
    try { hij = new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).format(now); } catch (e) {}
    if (hij) left.appendChild(el('div', 'kx-sub', hij));
    head.appendChild(left);
    head.appendChild(el('div', 'kx-big', fmt(now, { day: 'numeric' })));
    card.appendChild(head);

    var grid = el('div', 'kx-grid');
    ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].forEach(function (n) { grid.appendChild(el('b', '', n)); });
    var first = new Date(Date.UTC(cp.y, cp.m - 1, 1)).getUTCDay(); // 0=Sun
    var offset = (first + 1) % 7; // Saturday-first week
    var dim = new Date(Date.UTC(cp.y, cp.m, 0)).getUTCDate();
    var nf = new Intl.NumberFormat('ar-EG');
    for (var i = 0; i < offset; i++) grid.appendChild(el('span'));
    for (var d = 1; d <= dim; d++) {
      var s = el('span', '', nf.format(d));
      if (d === cp.d) s.className = 'on';
      else if ((offset + d - 1) % 7 === 6) s.className = 'fri';
      grid.appendChild(s);
    }
    card.appendChild(el('div', 'kx-sub', '')).style.marginTop = '.9rem';
    card.lastChild.textContent = fmt(now, { month: 'long', year: 'numeric' });
    card.appendChild(grid);
    if (withLinks) {
      var l = el('div', 'kx-links');
      var a = el('a', 'kx-btn solid', 'أخبار إسكندرية وحرارة الجمهورية'); a.href = 'news.html'; l.appendChild(a);
      var b2 = el('a', 'kx-btn', 'صوتي على ساوند كلاود'); b2.href = '#sound'; l.appendChild(b2);
      card.appendChild(l);
    }
    return card;
  }

  /* ===== ساوند كلاود ===== */
  function soundSection() {
    var s = el('section', 'kx-sec kx-sc'); s.id = 'sound';
    s.appendChild(el('span', 'kx-eyebrow', 'Sound'));
    s.appendChild(el('h2', '', 'صوتي على ساوند كلاود'));
    s.appendChild(el('p', 'kx-sub', 'قصايد بصوتي، وأغاني من ديوان «نوستالجيا».'));
    var card = el('div', 'kx-card');
    var box = el('div');
    var play = el('button', 'kx-btn solid', '▶ شغّل هنا'); play.type = 'button';
    play.onclick = function () {
      var go = function () {
        var f = document.createElement('iframe'); f.src = SC_EMBED; f.title = 'ساوند كلاود محمد الكاشف';
        f.allow = 'autoplay'; f.loading = 'lazy'; box.appendChild(f); play.hidden = true;
      };
      if (window.MKConsent) window.MKConsent.requireExternal(go); else go();
    };
    var a = el('a', 'kx-btn', 'افتح حسابي على ساوند كلاود'); a.href = SC_PROFILE; a.target = '_blank'; a.rel = 'noopener';
    var l = el('div', 'kx-links'); l.appendChild(play); l.appendChild(a);
    card.appendChild(l); card.appendChild(box);
    s.appendChild(card);
    return s;
  }

  /* ===== الطقس ===== */
  var GOV = [
    ['القاهرة', 30.04, 31.24], ['الجيزة', 30.01, 31.21], ['الإسكندرية', 31.20, 29.92], ['القليوبية', 30.46, 31.18],
    ['الشرقية', 30.59, 31.50], ['الدقهلية', 31.04, 31.38], ['الغربية', 30.79, 31.00], ['المنوفية', 30.55, 31.01],
    ['كفر الشيخ', 31.11, 30.94], ['البحيرة', 31.04, 30.47], ['دمياط', 31.42, 31.81], ['بورسعيد', 31.27, 32.30],
    ['الإسماعيلية', 30.60, 32.27], ['السويس', 29.97, 32.55], ['شمال سيناء', 31.13, 33.80], ['جنوب سيناء', 28.24, 33.62],
    ['مطروح', 31.35, 27.24], ['الفيوم', 29.31, 30.84], ['بني سويف', 29.07, 31.10], ['المنيا', 28.11, 30.75],
    ['أسيوط', 27.18, 31.18], ['سوهاج', 26.56, 31.69], ['قنا', 26.16, 32.72], ['الأقصر', 25.70, 32.64],
    ['أسوان', 24.09, 32.90], ['البحر الأحمر', 27.26, 33.81], ['الوادي الجديد', 25.45, 30.55]
  ];
  function wcode(c) {
    if (c === 0) return 'صافي'; if (c <= 2) return 'غائم جزئيا'; if (c === 3) return 'غائم';
    if (c === 45 || c === 48) return 'شبورة'; if (c >= 51 && c <= 57) return 'رذاذ';
    if (c >= 61 && c <= 67) return 'مطر'; if (c >= 71 && c <= 77) return 'ثلج'; if (c >= 80 && c <= 82) return 'أمطار متفرقة';
    if (c >= 95) return 'رعد'; return '';
  }
  var nf0 = new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 0 });
  function loadWeather(box, status) {
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + GOV.map(function (g) { return g[1]; }).join(',') +
      '&longitude=' + GOV.map(function (g) { return g[2]; }).join(',') +
      '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=' + encodeURIComponent(TZ);
    function render(data, ts, cached) {
      box.textContent = '';
      var rows = GOV.map(function (g, i) {
        var r = data[i]; return { n: g[0], t: r.current.temperature_2m, c: r.current.weather_code, hi: r.daily.temperature_2m_max[0], lo: r.daily.temperature_2m_min[0] };
      });
      var mode = box._mode || 'name';
      if (mode === 'hot') rows.sort(function (a, b) { return b.t - a.t; });
      if (mode === 'cold') rows.sort(function (a, b) { return a.t - b.t; });
      rows.forEach(function (r) {
        var c = el('div', 'c' + (r.t >= 28 ? ' hot' : r.t <= 12 ? ' cold' : ''));
        c.appendChild(el('div', 'n', r.n));
        c.appendChild(el('div', 't', nf0.format(r.t) + '\u200e°'));
        c.appendChild(el('div', 'r', 'العظمى ' + nf0.format(r.hi) + '\u200f° · الصغرى ' + nf0.format(r.lo) + '\u200f°'));
        c.appendChild(el('div', 'd', wcode(r.c)));
        box.appendChild(c);
      });
      status.textContent = (cached ? 'آخر بيانات محفوظة · ' : 'محدّث ') + fmt(new Date(ts), { hour: 'numeric', minute: '2-digit' }) + ' بتوقيت القاهرة · المصدر: Open-Meteo';
    }
    box._rerender = function () { var c = null; try { c = JSON.parse(localStorage.getItem('kx-wx')); } catch (e) {} if (c) render(c.d, c.t, false); };
    fetch(url).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      if (!Array.isArray(d)) d = [d];
      try { localStorage.setItem('kx-wx', JSON.stringify({ d: d, t: Date.now() })); } catch (e) {}
      render(d, Date.now(), false);
    }).catch(function () {
      var c = null; try { c = JSON.parse(localStorage.getItem('kx-wx')); } catch (e) {}
      if (c) render(c.d, c.t, true);
      else { box.textContent = ''; status.textContent = 'مش قادر أجيب درجات الحرارة دلوقتي. جرّب تاني لما النت يبقى أحسن.'; }
    });
  }

  /* ===== أخبار إسكندرية ===== */
  var GN = 'https://news.google.com/rss/search?q=' + encodeURIComponent('الإسكندرية when:7d') + '&hl=ar&gl=EG&ceid=EG:ar';
  function agoText(d) {
    var m = Math.round((Date.now() - d.getTime()) / 60000);
    if (m < 2) return 'دلوقتي'; if (m < 60) return 'من ' + nf0.format(m) + ' دقيقة';
    var h = Math.round(m / 60); if (h < 24) return 'من ' + nf0.format(h) + ' ساعة';
    return 'من ' + nf0.format(Math.round(h / 24)) + ' يوم';
  }
  function loadNews(box, status) {
    function render(items, ts, cached) {
      box.textContent = '';
      items.slice(0, 15).forEach(function (it) {
        var a = el('a', 'it'); a.href = it.link; a.target = '_blank'; a.rel = 'noopener';
        a.appendChild(el('span', 't', it.title));
        a.appendChild(el('span', 'm', (it.source ? it.source + ' · ' : '') + (it.date ? agoText(new Date(it.date)) : '')));
        box.appendChild(a);
      });
      status.textContent = (cached ? 'آخر أخبار محفوظة · ' : 'محدّث ') + fmt(new Date(ts), { hour: 'numeric', minute: '2-digit' }) + ' · المصدر: أخبار Google من المواقع الإخبارية المصرية';
    }
    function norm(t) { var i = t.lastIndexOf(' - '); return i > 0 ? [t.slice(0, i), t.slice(i + 3)] : [t, '']; }
    function viaJson() {
      return fetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(GN)).then(function (r) { return r.json(); }).then(function (j) {
        if (j.status !== 'ok' || !j.items || !j.items.length) throw 0;
        return j.items.map(function (x) { var n = norm(x.title); return { title: n[0], source: n[1], link: x.link, date: x.pubDate ? x.pubDate.replace(' ', 'T') + 'Z' : '' }; });
      });
    }
    function viaProxy() {
      return fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(GN)).then(function (r) { return r.text(); }).then(function (x) {
        var doc = new DOMParser().parseFromString(x, 'text/xml'), out = [];
        Array.prototype.forEach.call(doc.querySelectorAll('item'), function (i) {
          var n = norm(i.querySelector('title').textContent), p = i.querySelector('pubDate');
          out.push({ title: n[0], source: n[1], link: i.querySelector('link').textContent, date: p ? new Date(p.textContent).toISOString() : '' });
        });
        if (!out.length) throw 0; return out;
      });
    }
    function viaFile() {
      return fetch('news.json?t=' + Math.floor(Date.now() / 600000)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
        if (!j.items || !j.items.length) throw 0;
        return j.items;
      });
    }
    viaFile().catch(viaJson).catch(viaProxy).then(function (items) {
      try { localStorage.setItem('kx-news', JSON.stringify({ d: items, t: Date.now() })); } catch (e) {}
      render(items, Date.now(), false);
    }).catch(function () {
      var c = null; try { c = JSON.parse(localStorage.getItem('kx-news')); } catch (e) {}
      if (c) render(c.d, c.t, true);
      else {
        box.textContent = ''; status.textContent = 'الأخبار مش بتحمّل دلوقتي.';
        var a = el('a', 'kx-btn', 'افتح أخبار الإسكندرية على Google News'); a.href = 'https://news.google.com/search?q=' + encodeURIComponent('الإسكندرية') + '&hl=ar&gl=EG&ceid=EG:ar';
        a.target = '_blank'; a.rel = 'noopener'; box.appendChild(a);
      }
    });
  }

  /* ===== صفحة الأخبار ===== */
  function newsPage(root) {
    var top = el('div', 'kx-top');
    var back = el('a', '', '→ الموقع'); back.href = './'; top.appendChild(back);
    root.parentNode.insertBefore(top, root);
    var s0 = el('section', 'kx-sec'); s0.style.borderTop = '0'; s0.style.paddingBottom = '1rem';
    s0.appendChild(el('span', 'kx-eyebrow', 'Today'));
    s0.appendChild(el('h2', '', 'النهارده'));
    s0.appendChild(calendarCard(false));
    root.appendChild(s0);

    var s1 = el('section', 'kx-sec kx-news'); s1.id = 'alex';
    s1.appendChild(el('span', 'kx-eyebrow', 'Alexandria'));
    s1.appendChild(el('h2', '', 'أخبار إسكندرية'));
    var nb = el('div', 'kx-card'); var nbox = el('div', 'kx-msg', 'بحمّل الأخبار…'); var nst = el('p', 'kx-sub');
    nb.appendChild(nbox); nb.appendChild(nst); s1.appendChild(nb); root.appendChild(s1);
    loadNews(nbox, nst);

    var s2 = el('section', 'kx-sec'); s2.id = 'weather';
    s2.appendChild(el('span', 'kx-eyebrow', 'Weather'));
    s2.appendChild(el('h2', '', 'درجات الحرارة في الجمهورية'));
    s2.appendChild(el('p', 'kx-sub', 'الدرجة دلوقتي في عاصمة كل محافظة، مع العظمى والصغرى النهارده.'));
    var tools = el('div', 'kx-tools'), sel = el('select', 'kx-sel');
    [['name', 'ترتيب المحافظات'], ['hot', 'الأعلى حرارة أولا'], ['cold', 'الأقل حرارة أولا']].forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; sel.appendChild(op); });
    tools.appendChild(sel); s2.appendChild(tools);
    var wbox = el('div', 'kx-wx'); var wst = el('p', 'kx-sub'); wst.style.marginTop = '.8rem';
    wbox.textContent = ''; s2.appendChild(wbox); s2.appendChild(wst); root.appendChild(s2);
    wst.textContent = 'بحمّل درجات الحرارة…';
    sel.onchange = function () { wbox._mode = sel.value; wbox._rerender && wbox._rerender(); };
    loadWeather(wbox, wst);

    var f = el('footer', 'kx-foot');
    f.appendChild(el('p', '', 'محمد الكاشف'));
    var fr = el('p');
    var home = el('a', '', 'الموقع'); home.href = './';
    var pa = el('a', '', 'سياسة الخصوصية'); pa.href = 'privacy.html';
    var ca = el('a', '', 'إعدادات الكوكيز'); ca.href = '#'; ca.setAttribute('data-cc-open', '1');
    fr.appendChild(home); fr.appendChild(el('span', '', ' · '));
    fr.appendChild(pa); fr.appendChild(el('span', '', ' · '));
    fr.appendChild(ca);
    f.appendChild(fr);
    document.body.appendChild(f);
  }

  /* ===== الصفحة الرئيسية ===== */
  function homePage() {
    var main = document.getElementById('top'); if (!main) return;
    var nav = document.querySelector('.nav nav');
    if (nav && !nav.querySelector('a[href="news.html"]')) { var n = el('a', '', 'أخبار'); n.href = 'news.html'; nav.insertBefore(n, nav.firstChild); }
    if (!document.getElementById('today')) {
      var s = el('section', 'kx-sec'); s.id = 'today';
      s.appendChild(el('span', 'kx-eyebrow', 'Today'));
      s.appendChild(el('h2', '', 'النهارده'));
      s.appendChild(calendarCard(true));
      var about = document.getElementById('about');
      if (about) main.insertBefore(s, about); else main.appendChild(s);
    }
    if (!document.getElementById('sound')) {
      var v = document.getElementById('video'), snd = soundSection();
      if (v) main.insertBefore(snd, v); else main.appendChild(snd);
    }
  }

  function init() {
    var st = document.createElement('style');
    st.textContent = '.kx-foot{max-width:760px;margin:0 auto;padding:1.6rem 1.2rem 2.4rem;border-top:1px solid #D7D1C5;' +
      'color:var(--mist,#6C7561);font-size:.85rem;line-height:2;text-align:center}' +
      '.kx-foot a{color:var(--gold,#32551F);text-decoration:none;border-bottom:1px solid #D7D1C5}' +
      '.kx-foot p{margin:.2rem 0}';
    document.head.appendChild(st);
    var nr = document.getElementById('news-root');
    if (nr) newsPage(nr); else homePage();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
