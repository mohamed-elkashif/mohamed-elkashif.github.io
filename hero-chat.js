/* أول شاشة: محادثة صغيرة بتتحرك لوحدها — رسالة بتتكتب حرف حرف، ورد بيطلع تحتها.
   الكلام كله من كلام محمد الكاشف المنشور على الموقع (قصايده).
   ملف واحد، من غير أي مكتبة، من غير سيرفر، ومن غير صور زيادة. */
(function () {
  var tag = document.querySelector('.hero .tagline');
  if (!tag) return;

  var CONVS = [
    [
      { who: 'v', t: 'بتكتب إيه يا أستاذ محمد؟' },
      { who: 'h', t: 'شعر بالعامية المصرية. الديوان اسمه «نوستالجيا»، ولسه ما اتنشرش.' },
      { who: 'v', t: 'اقرا لي حاجة منه.' },
      { who: 'h', t: 'عدى الزمان ومعاه حياتنا وذكريات… بنحكي ونتحسر على اللي فات', tag: 'من «نوستالجيا»' }
    ],
    [
      { who: 'v', t: 'ليه بتكتب بالعامية؟' },
      { who: 'h', t: 'عشان الكلام يطلع زي ما هو، من غير تجميل.' },
      { who: 'v', t: 'قولي حاجة من قصايدك.' },
      { who: 'h', t: 'اطمني… أنا خلاص بخير، أنا بخير بس مش قادر أنساكي', tag: 'من «اطمني»' }
    ],
    [
      { who: 'v', t: 'إنت منين؟' },
      { who: 'h', t: 'من أرمنت.' },
      { who: 'v', t: 'واكتبت عنها؟' },
      { who: 'h', t: 'ميته أشوفك يا قلبي اطمنت… دا حبيبي حبيبي ف أسنا، وأنا بلدي أرمنت', tag: 'من «أرمنت»' }
    ]
  ];

  var css = [
    '.hc-hide{position:absolute!important;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}',
    '.hc{max-width:440px;margin:1.4rem auto 0;padding:14px 14px 9px;background:linear-gradient(170deg,#FBFAF3,#F3F0E4);border:1px solid #D7D1C5;border-radius:12px;box-shadow:0 24px 48px -40px rgba(30,58,27,.75);direction:rtl;text-align:right;font-family:var(--sans,"PlexAr",sans-serif);font-size:1rem;line-height:1.7}',
    '@media(min-width:900px){.hero.has-photo .hc{margin:1.4rem 0 0 auto}}',
    '.hc-msgs{position:relative;transition:opacity .35s ease}',
    '.hc-measure{position:absolute;top:0;left:0;right:0;visibility:hidden;pointer-events:none;display:flex;flex-direction:column;gap:8px}',
    '.hc-live{position:relative;display:flex;flex-direction:column;justify-content:flex-end;gap:8px}',
    '.hc-msgs.out{opacity:0}',
    '.hc-row{display:flex;align-items:flex-end;gap:6px;animation:hcIn .3s ease both}',
    '.hc-v{justify-content:flex-start}',
    '.hc-h{justify-content:flex-end;flex-direction:row-reverse}',
    '.hc-b{max-width:84%;padding:7px 12px;border-radius:14px;font-size:.95rem;line-height:1.8;word-break:break-word}',
    '.hc-v .hc-b{background:#fff;border:1px solid #E4DFD2;border-start-start-radius:4px;color:#33452C}',
    '.hc-h .hc-b{background:#EAF0DC;border:1px solid #C7D2B2;border-start-end-radius:4px;color:#1E3A1B}',
    '.hc-av{width:22px;height:22px;border-radius:50%;object-fit:cover;border:1px solid #C7D2B2;flex:0 0 auto;margin-bottom:2px}',
    '.hc-tag{display:block;margin-top:5px;padding-top:4px;border-top:1px solid #C7D2B2;font-size:.75rem;line-height:1.6;color:#5C6B4A}',
    '.hc-caret{display:inline-block;width:1px;height:1em;margin-inline-start:2px;background:#32551F;vertical-align:-.15em;animation:hcBlink 1s steps(1) infinite}',
    '.hc-dots{display:flex;gap:4px;padding:11px 13px}',
    '.hc-dots i{width:5px;height:5px;border-radius:50%;background:#6C7561;animation:hcDot 1.2s infinite}',
    '.hc-dots i:nth-child(2){animation-delay:.18s}',
    '.hc-dots i:nth-child(3){animation-delay:.36s}',
    '.hc-foot{margin-top:9px;font-size:.72rem;line-height:1.6;color:#6C7561}',
    '@keyframes hcIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}',
    '@keyframes hcBlink{0%,49%{opacity:1}50%,100%{opacity:0}}',
    '@keyframes hcDot{0%,60%,100%{opacity:.35;transform:none}30%{opacity:1;transform:translateY(-2px)}}',
    '@media(prefers-reduced-motion:reduce){.hc-row,.hc-caret,.hc-dots i{animation:none}.hc-msgs{transition:none}}',
    '.hc-static .hc-row{animation:none}',
    '@media(min-width:900px){.hero.has-photo{padding-top:2.4rem;padding-bottom:2.6rem}.hero.has-photo .rule{margin:.9rem auto}}',
    '@media(min-width:900px) and (max-height:850px){.hero.has-photo{padding-top:1rem;padding-bottom:1.2rem}.hero.has-photo .brand img{width:min(410px,84vw)}.hero.has-photo .portrait{width:205px}.hero.has-photo .rule{margin:.55rem auto}.hero.has-photo .hc{margin-top:.9rem}.hero.has-photo .btn{margin-top:1.2rem}}',
    '@media(max-width:899px){.hero.has-photo{padding-top:2.2rem;padding-bottom:4rem;gap:1.4rem}.hero.has-photo .rule{margin:1rem auto}.hero.has-photo .portrait{width:min(168px,44vw)}.hero.has-photo .hc{margin-top:1.1rem}}',
    '@media(max-width:520px){.hc{max-width:100%;padding:12px 12px 8px;font-size:.98rem}.hc-b{max-width:88%;font-size:.93rem}}'
  ].join('');

  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  tag.classList.add('hc-hide');

  var AV = 'portrait-hero.webp';

  function tagEl(txt) {
    var s = document.createElement('span');
    s.className = 'hc-tag';
    s.textContent = txt;
    return s;
  }

  function row(who) {
    var r = document.createElement('div');
    r.className = 'hc-row ' + (who === 'h' ? 'hc-h' : 'hc-v');
    if (who === 'h') {
      var im = document.createElement('img');
      im.className = 'hc-av';
      im.src = AV;
      im.alt = '';
      im.width = 22; im.height = 22;
      im.loading = 'lazy';
      im.onerror = function () { im.remove(); };
      r.appendChild(im);
    }
    var b = document.createElement('div');
    b.className = 'hc-b';
    r.appendChild(b);
    return { row: r, bubble: b };
  }

  // صندوق المحادثة
  var box = document.createElement('div');
  box.className = 'hc';
  box.setAttribute('aria-hidden', 'true');
  var msgs = document.createElement('div');
  msgs.className = 'hc-msgs';
  var measure = document.createElement('div');
  measure.className = 'hc-measure';
  var live = document.createElement('div');
  live.className = 'hc-live';
  msgs.appendChild(measure);
  msgs.appendChild(live);
  var foot = document.createElement('p');
  foot.className = 'hc-foot';
  foot.textContent = 'من كلامه هو: قصايده وكتاباته';
  box.appendChild(msgs);
  box.appendChild(foot);
  tag.parentNode.insertBefore(box, tag.nextSibling);

  // طول ثابت = أطول محادثة، عشان الصفحة ما تنطشش بين محادثة ومحادثة
  function fit() {
    var max = 0;
    measure.innerHTML = '';
    for (var i = 0; i < CONVS.length; i++) {
      var g = document.createElement('div');
      g.className = 'hc-grp';
      g.style.cssText = 'display:flex;flex-direction:column;gap:8px';
      for (var j = 0; j < CONVS[i].length; j++) {
        var m = CONVS[i][j];
        var p = row(m.who);
        p.bubble.textContent = m.t;
        if (m.tag) p.bubble.appendChild(tagEl(m.tag));
        g.appendChild(p.row);
      }
      measure.appendChild(g);
      var h = g.offsetHeight;
      if (h > max) max = h;
      if (i < CONVS.length - 1) measure.removeChild(g);
    }
    if (max) msgs.style.height = Math.ceil(max) + 'px';
  }

  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(fit, 200);
  });

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var staticMode = /(^|[?&])hc=static(&|$)/.test(location.search) || reduce;
  var mN = /[?&]hcN=(\d)/.exec(location.search);

  function addMessage(m, done) {
    var p = row(m.who);
    var span = document.createElement('span');
    span.className = 'hc-t';
    p.bubble.appendChild(span);
    live.appendChild(p.row);

    if (staticMode) {
      span.textContent = m.t;
      if (m.tag) p.bubble.appendChild(tagEl(m.tag));
      done && done();
      return;
    }

    var caret = document.createElement('span');
    caret.className = 'hc-caret';
    p.bubble.appendChild(caret);

    var i = 0;
    var speed = m.who === 'v' ? 40 : 20;
    (function step() {
      if (i <= m.t.length) {
        span.textContent = m.t.slice(0, i);
        i++;
        setTimeout(step, speed + (m.t[i] === ' ' ? 25 : 0));
      } else {
        caret.remove();
        if (m.tag) p.bubble.appendChild(tagEl(m.tag));
        setTimeout(function () { done && done(); }, 380);
      }
    })();
  }

  function dots(done) {
    var p = row('h');
    p.bubble.className = 'hc-b hc-dots';
    p.bubble.innerHTML = '<i></i><i></i><i></i>';
    live.appendChild(p.row);
    setTimeout(function () {
      p.row.remove();
      done && done();
    }, 850);
  }

  function play(list, after) {
    if (staticMode) {
      for (var s = 0; s < list.length; s++) addMessage(list[s], null);
      return;
    }
    var q = list.slice();
    (function next() {
      if (!q.length) {
        if (staticMode || !after) return;
        setTimeout(function () {
          msgs.classList.add('out');
          setTimeout(function () {
            live.innerHTML = '';
            msgs.classList.remove('out');
            after();
          }, 380);
        }, 4200);
        return;
      }
      var m = q.shift();
      if (m.who === 'v') {
        addMessage(m, function () { setTimeout(next, 420); });
      } else {
        dots(function () { addMessage(m, function () { setTimeout(next, 380); }); });
      }
    })();
  }

  var idx = 0;
  function run() {
    live.innerHTML = '';
    play(CONVS[idx], function () {
      idx = (idx + 1) % CONVS.length;
      run();
    });
  }

  if (staticMode) {
    box.classList.add('hc-static');
    play(CONVS[mN ? Math.min(+mN[1], CONVS.length - 1) : 0], null);
  } else {
    var started = false;
    var start = function () { if (started) return; started = true; run(); };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        for (var i = 0; i < es.length; i++) if (es[i].isIntersecting) start();
      }, { threshold: 0.15 });
      io.observe(box);
    }
    setTimeout(start, 2500);
  }
})();
