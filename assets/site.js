/* ============================================================
   محمد الكاشف — سكربت الموقع المشترك
   المظهر · شريط التقدم · الظهور عند التمرير · توهج الكروت
   المحفوظات · البحث والتصفية · النسخ والتوست · قائمة الجوال
   ============================================================ */
(function () {
  'use strict';

  var THEME_KEY = 'kashif_theme_v1';
  var SAVED_KEY = 'kashif_saved_v1';
  var root = document.documentElement;

  /* ---------- المظهر: ليلي / ورق كريمي ---------- */
  function readTheme() {
    try { return localStorage.getItem(THEME_KEY) || 'dark'; } catch (e) { return 'dark'; }
  }
  function applyTheme(t) {
    root.setAttribute('data-theme', t === 'light' ? 'light' : 'dark');
    var sun = document.getElementById('themeIconSun');
    var moon = document.getElementById('themeIconMoon');
    if (sun && moon) {
      sun.style.display = t === 'light' ? 'none' : '';
      moon.style.display = t === 'light' ? '' : 'none';
    }
    var btn = document.getElementById('themeToggle');
    if (btn) btn.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
  }
  applyTheme(readTheme());
  var themeBtn = document.getElementById('themeToggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      toast(next === 'light' ? 'مظهر الورق الكريمي' : 'المظهر الليلي');
    });
  }

  /* ---------- التوست ---------- */
  var toastEl = document.getElementById('toast');
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }
  window.kashifToast = toast;

  /* ---------- النسخ ---------- */
  function copyText(text, msg) {
    function done() { toast(msg || 'اتنسخ'); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('مش قادر أنسخ، اختار النص وانسخه بنفسك'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else { fallback(); }
  }
  window.kashifCopy = copyText;

  /* ---------- شريط التقدم + حالة الشريط ---------- */
  var progress = document.getElementById('scrollProgress');
  var topbar = document.getElementById('topbar');
  function onScroll() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (progress) progress.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
    if (topbar) topbar.classList.toggle('scrolled', y > 24);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- قائمة الجوال ---------- */
  var menuBtn = document.getElementById('menuToggle');
  var drawer = document.getElementById('mobileDrawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () {
      var open = drawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    drawer.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        drawer.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- الظهور عند التمرير ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- توهج الكروت عند حركة الماوس ---------- */
  function bindSpotlight(sel) {
    document.querySelectorAll(sel).forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
      });
    });
  }
  bindSpotlight('.card');
  bindSpotlight('.world-card');

  /* ---------- ميلان كارت الهيرو ---------- */
  var heroCard = document.getElementById('heroTiltCard');
  if (heroCard) {
    heroCard.addEventListener('mousemove', function (e) {
      var r = heroCard.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width;
      var py = (e.clientY - r.top) / r.height;
      heroCard.style.setProperty('--mx', (px * 100) + '%');
      heroCard.style.setProperty('--my', (py * 100) + '%');
      heroCard.style.transform = 'rotateY(' + ((px - .5) * -8) + 'deg) rotateX(' + ((py - .5) * 8) + 'deg) translateY(-4px)';
    });
    heroCard.addEventListener('mouseleave', function () { heroCard.style.transform = ''; });
  }

  /* ---------- المحفوظات ---------- */
  function readSaved() {
    try {
      var v = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function writeSaved(list) {
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(list)); } catch (e) {}
  }
  function isSaved(id) { return readSaved().indexOf(id) !== -1; }
  function savedCount() { return readSaved().length; }

  function paintSaved() {
    document.querySelectorAll('[data-bookmark]').forEach(function (btn) {
      var on = isSaved(btn.getAttribute('data-bookmark'));
      btn.classList.toggle('saved', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var label = btn.querySelector('.bm-label');
      if (label) label.textContent = on ? 'محفوظ' : 'حفظ المقال';
    });
    var badge = document.getElementById('savedBadge');
    var n = savedCount();
    if (badge) { badge.textContent = n; badge.classList.toggle('show', n > 0); }
    var cnt = document.getElementById('savedFilterCount');
    if (cnt) cnt.textContent = n;
  }

  function toggleSaved(id) {
    var list = readSaved();
    var i = list.indexOf(id);
    if (i === -1) { list.push(id); toast('اتحفظ في المحفوظات'); }
    else { list.splice(i, 1); toast('اتشال من المحفوظات'); }
    writeSaved(list);
    paintSaved();
    var ev = new CustomEvent('kashif:saved', { detail: { id: id } });
    document.dispatchEvent(ev);
  }

  document.querySelectorAll('[data-bookmark]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      toggleSaved(btn.getAttribute('data-bookmark'));
    });
  });
  paintSaved();

  var jump = document.getElementById('bookmarksJumpBtn');
  if (jump) {
    jump.addEventListener('click', function () {
      var target = document.getElementById('savedFilter');
      if (target) {
        document.querySelectorAll('.filter').forEach(function (b) { b.classList.remove('active'); });
        target.classList.add('active');
        target.click();
        var grid = document.getElementById('articlesGrid');
        if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (location.pathname.indexOf('posts.html') === -1) {
        location.href = 'posts.html?saved=1';
      }
    });
  }

  /* ---------- صفحة المنشورات: بحث + تصفية ---------- */
  var grid = document.getElementById('articlesGrid');
  if (grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.card'));
    var searchInput = document.getElementById('searchInput');
    var filterBtns = document.querySelectorAll('.filter');
    var empty = document.getElementById('emptyState');
    var state = { filter: 'all', q: '' };

    function apply() {
      var shown = 0;
      cards.forEach(function (c) {
        var cat = c.getAttribute('data-cat') || 'all';
        var hay = (c.getAttribute('data-search') || '') + ' ' + c.textContent;
        var okCat = state.filter === 'all' || (state.filter === 'saved' ? isSaved(c.getAttribute('data-id')) : cat === state.filter);
        var okQ = !state.q || hay.toLowerCase().indexOf(state.q.toLowerCase()) !== -1;
        var show = okCat && okQ;
        c.style.display = show ? '' : 'none';
        if (show) shown++;
      });
      if (empty) empty.classList.toggle('show', shown === 0);
    }

    filterBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        filterBtns.forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        state.filter = b.getAttribute('data-filter');
        apply();
      });
    });
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        state.q = searchInput.value.trim();
        apply();
      });
    }
    document.addEventListener('kashif:saved', apply);
    var params = new URLSearchParams(location.search);
    if (params.get('saved') === '1') {
      var sf = document.getElementById('savedFilter');
      if (sf) sf.click();
    }
    apply();
  }

  /* ---------- أزرار النسخ ---------- */
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var sel = btn.getAttribute('data-copy');
      var src = document.querySelector(sel);
      if (!src) return;
      var text = (src.getAttribute('data-copy-text') || src.textContent || '').trim();
      copyText(text, btn.getAttribute('data-copy-msg') || 'اتنسخ');
    });
  });
  document.querySelectorAll('[data-copy-url]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      copyText(location.href, 'اتنسخ لينك الصفحة');
    });
  });

  /* ---------- إغلاق القائمة بمفتاح Esc ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawer) {
      drawer.classList.remove('open');
      if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    }
  });
})();
