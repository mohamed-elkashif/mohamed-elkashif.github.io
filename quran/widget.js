/**
 * مساعد الرواق — واجهة الزرار والشات والمواريث والفتاوى
 *
 * بيتحقن في صفحة رواق الكاشف من غير ما يلمس تصميمها أو شعارها:
 * زرار عائم واحد + شيت من تحت فيه ٣ تابات.
 *
 * الاستخدام:
 *   <script type="module" src="/rawaaq/rawaaq-assistant.js"
 *           data-endpoint="https://rawaaq-assistant.mhmmdelkashif.workers.dev"
 *           data-theme="cream"></script>
 */

import { computeMirath, parseHeirs, fstr } from './mirath-engine.js';

const script =
  document.currentScript ||
  document.querySelector('script[src*="rawaaq-assistant.js"], script[src*="widget.js"]');
const GLOBAL_CFG = (typeof window !== 'undefined' && window.RAWAQ_CFG) || {};
const CFG = {
  endpoint:
    GLOBAL_CFG.endpoint || (script && script.dataset.endpoint) || 'https://rawaaq-assistant.mhmmdelkashif.workers.dev',
  theme: GLOBAL_CFG.theme || (script && script.dataset.theme) || 'cream',
  offset: GLOBAL_CFG.offset || (script && script.dataset.offset) || '76',
  title: GLOBAL_CFG.title || (script && script.dataset.title) || 'مساعد الرواق',
};

const HEIR_ORDER = [
  ['husband', 'الزوج'], ['wives', 'الزوجة'], ['father', 'الأب'], ['mother', 'الأم'],
  ['grandfather', 'الجد'], ['gmotherM', 'جدة لأم'], ['gmotherP', 'جدة لأب'],
  ['sons', 'الابن'], ['daughters', 'البنت'], ['grandsons', 'ابن الابن'], ['granddaughters', 'بنت الابن'],
  ['fullBrothers', 'أخ شقيق'], ['fullSisters', 'أخت شقيقة'], ['patBrothers', 'أخ لأب'],
  ['patSisters', 'أخت لأب'], ['matSiblings', 'أخ/أخت لأم'], ['uncles', 'عم'], ['uncleSons', 'ابن عم'],
];

const FATWA_LINKS = [
  ['طلب فتوى — دار الإفتاء المصرية', 'https://www.dar-alifta.org/ar/fatwa/fatwa-request'],
  ['بحث الفتاوى — دار الإفتاء المصرية', 'https://www.dar-alifta.org/ar/fatwaresearch'],
  ['كل الفتاوى — دار الإفتاء المصرية', 'https://www.dar-alifta.org/ar/fatwa'],
  ['بوابة الأزهر الإلكترونية', 'https://azhar.eg/'],
];

const STARTERS = [
  'ما معنى الصبر في القرآن؟',
  'فسّر لي آية الكرسي',
  'آيات عن بر الوالدين',
  'إيه الفرق بين الحمد والشكر في القرآن؟',
];

/* ------------------------------ التنسيق ------------------------------ */

const CSS = `
.rq-root,.rq-root *{-webkit-text-fill-color:currentColor}
.rq-root{--rq-sheet:#FBF8EF;--rq-card:#FFFFFF;--rq-card2:#EAE2CC;--rq-ink:#16240F;--rq-muted:#4A5540;
  --rq-gold:#8A6A1F;--rq-gold-b:#6B4F10;--rq-line:#D5C9AC;--rq-line2:#A99E80;--rq-head:#1E3A1B;--rq-head-ink:#FFFFFF;
  --rq-field-bg:#FFFFFF;--rq-field-ink:#16240F;--rq-field-line:#A99E80;--rq-scheme:light;
  --rq-fab-bg:#1E3A1B;--rq-fab-ink:#F7F3E6;--rq-fab-line:rgba(201,162,74,.65);
  --rq-shadow:0 18px 44px -18px rgba(10,20,8,.55);
  font-family:var(--body,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif)}
.rq-root[data-theme="navy"]{--rq-sheet:#0E1A2B;--rq-card:#16263C;--rq-card2:#1C2F4A;--rq-ink:#F2EEE4;
  --rq-muted:#C3CEDF;--rq-gold:#E8C576;--rq-line:#2B3D5C;--rq-line2:#3A5175;--rq-head:#0A1220;
  --rq-head-ink:#FFFFFF;--rq-field-bg:#0B1526;--rq-field-ink:#F2EEE4;--rq-field-line:#3A5175;--rq-scheme:dark;
  --rq-fab-bg:#F2EEE4;--rq-fab-ink:#0E1A2B;--rq-fab-line:#0A1220;
  --rq-shadow:0 18px 44px -18px rgba(0,0,0,.85)}
.rq-fab{position:fixed;inset-inline-start:14px;bottom:calc(var(--rq-offset,80px) + env(safe-area-inset-bottom));
  z-index:2147483000;display:inline-flex;align-items:center;gap:8px;padding:11px 17px;border-radius:999px;
  border:1.5px solid var(--rq-fab-line);background:var(--rq-fab-bg);color:var(--rq-fab-ink);
  box-shadow:0 8px 22px -10px rgba(30,58,27,.55);font:600 13.5px/1 inherit;cursor:pointer;
  -webkit-tap-highlight-color:transparent;transition:transform .18s ease,box-shadow .18s ease,opacity .18s ease}
.rq-fab:hover{transform:translateY(-1px)}
.rq-fab.rq-hide{opacity:0;transform:translateY(16px) scale(.94);pointer-events:none}
.rq-fab:active{transform:translateY(0)}
.rq-fab svg{width:18px;height:18px;flex:0 0 auto;color:var(--rq-gold)}
.rq-fab .rq-dot{position:absolute;top:-2px;inset-inline-end:-2px;width:9px;height:9px;border-radius:50%;
  background:var(--rq-gold);box-shadow:0 0 0 2px var(--rq-fab-bg)}
.rq-sheet{position:fixed;inset:0;z-index:2147483001;display:none;align-items:flex-end;justify-content:center;
  background:rgba(8,12,6,.66);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.rq-sheet[data-open="1"]{display:flex}
.rq-card{width:100%;max-width:560px;max-height:88vh;background:var(--rq-sheet);background-color:var(--rq-sheet);
  color-scheme:var(--rq-scheme,light);
  color:var(--rq-ink);border:1px solid var(--rq-line);border-bottom:0;border-radius:22px 22px 0 0;
  box-shadow:var(--rq-shadow);display:flex;flex-direction:column;overflow:hidden;animation:rq-up .22s ease}
@keyframes rq-up{from{transform:translateY(18px);opacity:.7}to{transform:translateY(0);opacity:1}}
.rq-head{display:flex;align-items:center;gap:10px;padding:12px 14px 10px;background:var(--rq-head);
  color:var(--rq-head-ink);border-bottom:1px solid var(--rq-head)}
.rq-head h3{margin:0;font-size:15px;font-weight:700;color:var(--rq-head-ink)}
.rq-head .rq-sub{font-size:11px;color:var(--rq-head-ink);opacity:.82;margin-top:2px}
.rq-close{margin-inline-start:auto;width:32px;height:32px;border-radius:50%;border:1px solid rgba(246,243,232,.45);
  background:transparent;color:var(--rq-head-ink);cursor:pointer;font-size:16px;line-height:1;display:grid;place-items:center}
.rq-tabs{display:flex;gap:6px;padding:8px 12px 0;background:var(--rq-card2);border-bottom:1px solid var(--rq-line)}
.rq-tab{flex:1;padding:9px 6px;border-radius:10px 10px 0 0;border:1px solid var(--rq-line);border-bottom:0;
  background:var(--rq-card2);color:var(--rq-ink);opacity:1;font:600 12.5px/1 inherit;cursor:pointer;
  -webkit-text-fill-color:var(--rq-ink)}
.rq-tab[data-on="1"]{background:var(--rq-sheet);color:var(--rq-head);-webkit-text-fill-color:var(--rq-head);
  border-color:var(--rq-gold);box-shadow:inset 0 -2px 0 var(--rq-gold)}
.rq-body{overflow:auto;padding:12px 14px 14px;flex:1;-webkit-overflow-scrolling:touch;
  background:var(--rq-sheet);background-color:var(--rq-sheet)}
.rq-pane{display:none}
.rq-pane[data-on="1"]{display:block}
.rq-note{font-size:13.5px;font-weight:500;color:#12200C;-webkit-text-fill-color:#12200C;line-height:1.9;background:var(--rq-card);
  border:1px solid var(--rq-line);border-radius:12px;padding:8px 10px;margin:0 0 10px}
.rq-msg{max-width:94%;margin:0 0 10px;padding:11px 13px;border-radius:14px;font-size:15px;font-weight:500;line-height:1.95;
  white-space:pre-wrap;word-break:break-word}
.rq-msg.me{margin-inline-start:auto;background:#E7EFD8;color:#16240F;-webkit-text-fill-color:#16240F;border:1px solid #C9D6B2;border-start-end-radius:4px}
.rq-msg.bot{background:var(--rq-card);color:#12200C;-webkit-text-fill-color:#12200C;border:1px solid var(--rq-line);border-start-start-radius:4px}
.rq-msg.bot .rq-src{display:block;margin-top:9px;padding-top:7px;border-top:1px dashed var(--rq-line2);font-size:13px;font-weight:600;color:#12200C;-webkit-text-fill-color:#12200C}
.rq-msg.bot .rq-src a{color:#5E4510;-webkit-text-fill-color:#5E4510;text-decoration:underline;text-underline-offset:2px;margin-inline-end:8px;display:inline-block}
.rq-ayah{margin:8px 0 0;padding:10px 12px;border-radius:10px;background:var(--rq-card2);color:#12200C;-webkit-text-fill-color:#12200C;
  border:1px solid var(--rq-line);font-size:14px;font-weight:500;line-height:1.95}
.rq-ayah b{color:#5E4510;-webkit-text-fill-color:#5E4510;font-weight:700;font-size:13px}
.rq-ayah .rq-q{font-family:var(--quran,serif);font-size:17px;font-weight:500;color:#12200C;-webkit-text-fill-color:#12200C;line-height:2.15;display:block;margin:6px 0}
.rq-ayah .rq-more{border:0;background:transparent;color:#5E4510;-webkit-text-fill-color:#5E4510;font:700 13px/1 inherit;cursor:pointer;padding:3px 0;text-decoration:underline}
.rq-ayah .rq-ayahl{display:inline-block;margin-top:6px;color:#5E4510;-webkit-text-fill-color:#5E4510;font-size:12.5px;font-weight:600;text-decoration:underline}
.rq-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
.rq-chip{border:1px solid var(--rq-line2);background:var(--rq-card);color:var(--rq-ink);-webkit-text-fill-color:var(--rq-ink);border-radius:999px;
  padding:6px 11px;font:500 12px/1 inherit;cursor:pointer}
.rq-chip:hover{background:var(--rq-card2)}
.rq-row{display:flex;gap:8px;align-items:flex-end;position:sticky;bottom:0;background:var(--rq-sheet);
  background-color:var(--rq-sheet);padding-top:8px;border-top:1px solid var(--rq-line)}
.rq-input{flex:1;height:42px;min-height:42px;max-height:110px;resize:none;overflow:auto;border:1px solid var(--rq-field-line);
  border-radius:12px;padding:10px 12px;font:400 13.5px/1.6 inherit;background:var(--rq-field-bg);color:var(--rq-field-ink)}
.rq-send{border:1px solid var(--rq-gold-b);background:var(--rq-gold);color:#FFFFFF;-webkit-text-fill-color:#FFFFFF;
  border-radius:12px;padding:0 16px;height:42px;font:700 13px/1 inherit;cursor:pointer;
  box-shadow:0 4px 12px -6px rgba(107,79,16,.8)}
.rq-send[disabled]{opacity:.5;cursor:default}
.rq-think{display:inline-flex;align-items:center;gap:6px;font-size:13.5px;color:#12200C;-webkit-text-fill-color:#12200C;margin:2px 0 8px}
.rq-think i{width:6px;height:6px;border-radius:50%;background:var(--rq-gold);animation:rq-b 1s infinite}
.rq-think i:nth-child(2){animation-delay:.15s}.rq-think i:nth-child(3){animation-delay:.3s}
@keyframes rq-b{0%,100%{opacity:.25}50%{opacity:1}}
.rq-err{font-size:12.5px;color:#7A1E10;background:#FBEAE5;border:1px solid #D9A79B;
  border-radius:10px;padding:8px 10px;margin:0 0 8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.rq-err button{border:1px solid #C68B7C;background:#FFFFFF;color:#7A1E10;border-radius:8px;
  padding:4px 9px;font:600 12px/1 inherit;cursor:pointer}
.rq-label{font-size:13px;font-weight:700;margin:12px 0 6px;color:#12200C;-webkit-text-fill-color:#12200C}
.rq-area{width:100%;min-height:64px;border:1px solid var(--rq-field-line);border-radius:12px;padding:9px 11px;
  font:400 13px/1.7 inherit;background:var(--rq-field-bg);color:var(--rq-field-ink);resize:vertical}
.rq-hrow{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px}
.rq-hchip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--rq-line);border-radius:999px;
  padding:5px 8px 5px 10px;font-size:12px;background:var(--rq-card);color:var(--rq-ink)}
.rq-hchip button{border:0;background:transparent;color:var(--rq-ink);font:700 12px/1 inherit;cursor:pointer;padding:0 2px}
.rq-hchip .rq-x{color:var(--rq-muted)}
.rq-btn{border:1px solid var(--rq-line2);background:var(--rq-card2);color:var(--rq-ink);border-radius:11px;
  padding:9px 13px;font:600 12.5px/1 inherit;cursor:pointer}
.rq-btn.ghost{background:var(--rq-sheet)}
.rq-table{width:100%;border-collapse:collapse;font-size:13.5px;margin:8px 0;background:var(--rq-sheet);color:#12200C;-webkit-text-fill-color:#12200C}
.rq-table th,.rq-table td{border-bottom:1px solid var(--rq-line);padding:6px 4px;text-align:start}
.rq-table th{font-weight:700;color:#12200C;-webkit-text-fill-color:#12200C;font-size:12.5px;background:var(--rq-card2)}
.rq-frac{font-weight:700;color:var(--rq-gold);white-space:nowrap}
.rq-steps{margin:8px 0 0;padding-inline-start:18px;font-size:13.5px;font-weight:500;line-height:1.95;color:#12200C;-webkit-text-fill-color:#12200C}
.rq-steps li{margin-bottom:6px}
.rq-steps .rq-ref{color:#12200C;-webkit-text-fill-color:#12200C;font-size:12.5px}
.rq-warn{font-size:12px;line-height:1.8;border-radius:10px;padding:8px 10px;margin:8px 0 0;color:#6B3B00;
  border:1px solid #D9B27A;background:#FBF0DC}
.rq-link{display:block;padding:10px 12px;border:1px solid var(--rq-line);border-radius:12px;margin-bottom:8px;
  color:var(--rq-ink);text-decoration:none;font-size:13px;background:var(--rq-card)}
.rq-link small{display:block;color:#3B4A34;-webkit-text-fill-color:#3B4A34;font-size:11.5px;margin-top:3px;direction:ltr;text-align:start}
.rq-input::placeholder,.rq-area::placeholder{color:var(--rq-muted);opacity:1}
.rq-root[data-theme="navy"] .rq-msg.me{background:#22385A;color:#F2EEE4;border-color:#3A5175}
.rq-foot{font-size:11.5px;color:#3B4A34;-webkit-text-fill-color:#3B4A34;text-align:center;padding:6px 0 2px;line-height:1.6}
@media(min-width:640px){.rq-sheet{align-items:center}.rq-card{border-radius:22px;max-height:82vh}}
`;

function injectStyles() {
  if (document.getElementById('rq-styles')) return;
  const st = document.createElement('style');
  st.id = 'rq-styles';
  st.textContent = CSS;
  document.head.appendChild(st);
}

/* ------------------------------ الواجهة ------------------------------ */

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2).toLowerCase(), v);
    else node.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) node.appendChild(c);
  return node;
}

const ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 1 6 6c0 2.2-1.2 3.4-2.2 4.4-.8.8-1.3 1.6-1.3 2.6H9.5c0-1-.5-1.8-1.3-2.6C7.2 12.4 6 11.2 6 9a6 6 0 0 1 6-6z"/><path d="M9.5 19h5M10.5 21.5h3"/></svg>';

export function mountRawaqAssistant() {
  if (document.getElementById('rq-root')) return;
  injectStyles();

  const root = el('div', { id: 'rq-root', class: 'rq-root', 'data-theme': CFG.theme });
  root.style.setProperty('--rq-offset', `${CFG.offset}px`);

  const fab = el('button', { class: 'rq-fab', type: 'button', 'aria-label': CFG.title, html: ICON + `<span>${CFG.title}</span><span class="rq-dot"></span>` });
  (function autoHide(){
    let lastY = window.scrollY || 0, t = null;
    const onScroll = () => {
      const y = window.scrollY || 0;
      if (y > lastY + 8 && y > 140) fab.classList.add('rq-hide');
      else if (y < lastY - 8 || y < 60) fab.classList.remove('rq-hide');
      lastY = y;
      clearTimeout(t);
      t = setTimeout(() => fab.classList.remove('rq-hide'), 700);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
  })();

  const sheet = el('div', { class: 'rq-sheet', role: 'dialog', 'aria-modal': 'false', 'aria-label': CFG.title });

  const head = el('div', { class: 'rq-head' }, [
    el('div', {}, [el('h3', { text: CFG.title }), el('div', { class: 'rq-sub', text: 'قرآن وتفسير · مواريث · فتاوى' })]),
    el('button', { class: 'rq-close', type: 'button', 'aria-label': 'إغلاق', text: '✕' }),
  ]);

  const tabs = el('div', { class: 'rq-tabs' }, [
    el('button', { class: 'rq-tab', 'data-tab': 'ask', 'data-on': '1', type: 'button', text: 'اسأل' }),
    el('button', { class: 'rq-tab', 'data-tab': 'mirath', 'data-on': '0', type: 'button', text: 'المواريث' }),
    el('button', { class: 'rq-tab', 'data-tab': 'fatwa', 'data-on': '0', type: 'button', text: 'الفتاوى' }),
  ]);

  const body = el('div', { class: 'rq-body' });

  /* ---------- تاب: اسأل ---------- */
  const askPane = el('div', { class: 'rq-pane', 'data-pane': 'ask', 'data-on': '1' });
  const note = el('p', {
    class: 'rq-note',
    text:
      'المساعد يجاوب من نص القرآن والتفسير الميسر بس، وبيذكر المرجع. مش بيفتي: أي سؤال حكم بيحوّلك لدار الإفتاء المصرية. من غير حساب، ومفيش سؤال بيتحفظ.',
  });
  const chat = el('div', { class: 'rq-chat' });
  const starters = el('div', { class: 'rq-chips' });
  STARTERS.forEach((s) => starters.appendChild(el('button', { class: 'rq-chip', type: 'button', text: s, onclick: () => ask(s) })));
  const errBox = el('div', { class: 'rq-err', style: 'display:none' });
  const input = el('textarea', { class: 'rq-input', rows: '1', placeholder: 'اكتب سؤالك…' });
  const sendBtn = el('button', { class: 'rq-send', type: 'button', text: 'اسأل' });
  const row = el('div', { class: 'rq-row' }, [input, sendBtn]);
  askPane.append(note, starters, chat, errBox, row);

  /* ---------- تاب: المواريث ---------- */
  const mirPane = el('div', { class: 'rq-pane', 'data-pane': 'mirath', 'data-on': '0' });
  mirPane.appendChild(
    el('p', {
      class: 'rq-note',
      text:
        'الحساب بيتم بالكود على قواعد قانون المواريث المصري ٧٧ لسنة ١٩٤٣ (أصحاب الفروض، الحجب، التعصيب، الجد مع الإخوة، العول، الرد)، وكل خطوة بمرجعها. مفيش أرقام من الموديل.',
    }),
  );
  mirPane.appendChild(el('div', { class: 'rq-label', text: 'اكتب الورثة' }));
  const heirsInput = el('textarea', {
    class: 'rq-area',
    placeholder: 'مثال: توفي رجل عن زوجة وأم وأخوين لأم وأخ شقيق',
  });
  const parseBtn = el('button', { class: 'rq-btn', type: 'button', text: 'اقرأ الورثة', style: 'margin-top:8px' });
  const chipsRow = el('div', { class: 'rq-hrow', style: 'margin-top:10px' });
  const addRow = el('div', { class: 'rq-hrow' });
  const heirSelect = el('select', { class: 'rq-area', style: 'min-height:0;height:38px;flex:1;max-width:60%' });
  HEIR_ORDER.forEach(([k, label]) => heirSelect.appendChild(el('option', { value: k, text: label })));
  const addBtn = el('button', { class: 'rq-btn ghost', type: 'button', text: '+ أضف وارث' });
  addRow.append(heirSelect, addBtn);
  const estateInput = el('input', {
    class: 'rq-area',
    style: 'min-height:0;height:38px',
    type: 'number',
    inputmode: 'numeric',
    placeholder: 'قيمة التركة بالجنيه (اختياري)',
  });
  const calcBtn = el('button', { class: 'rq-btn', type: 'button', text: 'احسب', style: 'margin-top:10px' });
  const resetBtn = el('button', { class: 'rq-btn ghost', type: 'button', text: 'امسح', style: 'margin-top:10px' });
  const mirOut = el('div', {});
  mirPane.append(
    heirsInput,
    el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, [parseBtn, calcBtn, resetBtn]),
    chipsRow,
    addRow,
    el('div', { class: 'rq-label', text: 'قيمة التركة (اختياري)' }),
    estateInput,
    mirOut,
  );

  /* ---------- تاب: الفتاوى ---------- */
  const fatPane = el('div', { class: 'rq-pane', 'data-pane': 'fatwa', 'data-on': '0' });
  fatPane.appendChild(
    el('p', {
      class: 'rq-note',
      text:
        'إحنا مش بنفتي. ركن الفتاوى بيوصّلك للمصدر الرسمي: دار الإفتاء المصرية (طلب فتوى أو بحث في الفتاوى المنشورة) وبوابة الأزهر. الفتوى ترجعلك من أهلها بسندها.',
    }),
  );
  FATWA_LINKS.forEach(([label, url]) => {
    fatPane.appendChild(
      el('a', { class: 'rq-link', href: url, target: '_blank', rel: 'noopener noreferrer', html: `${label}<small>${url}</small>` }),
    );
  });
  fatPane.appendChild(
    el('p', {
      class: 'rq-note',
      text: 'لو سألت المساعد عن حكم شرعي، مش هيجاوب من نفسه — هيحوّلك على الصفحات دي.',
    }),
  );

  body.append(askPane, mirPane, fatPane);
  const foot = el('div', { class: 'rq-foot', text: 'مساعد الرواق · مجاني · بدون حساب · المصادر مذكورة في كل رد' });
  const card = el('div', { class: 'rq-card' }, [head, tabs, body, foot]);
  sheet.appendChild(card);
  root.append(fab, sheet);
  document.body.appendChild(root);

  /* ------------------------------ الحالة ------------------------------ */

  let busy = false;
  let lastQuestion = '';
  const heirs = {};

  function open(tab) {
    sheet.setAttribute('data-open', '1');
    if (tab) selectTab(tab);
    if (tab !== 'ask') return;
    setTimeout(() => input.focus({ preventScroll: true }), 120);
  }
  function close() {
    sheet.setAttribute('data-open', '0');
  }
  function selectTab(name) {
    tabs.querySelectorAll('.rq-tab').forEach((t) => t.setAttribute('data-on', t.dataset.tab === name ? '1' : '0'));
    body.querySelectorAll('.rq-pane').forEach((p) => p.setAttribute('data-on', p.dataset.pane === name ? '1' : '0'));
  }

  fab.addEventListener('click', () => open('ask'));
  head.querySelector('.rq-close').addEventListener('click', close);
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sheet.getAttribute('data-open') === '1') close();
  });
  tabs.addEventListener('click', (e) => {
    const t = e.target.closest('.rq-tab');
    if (t) selectTab(t.dataset.tab);
  });

  /* ------------------------------ الشات ------------------------------ */

  function bubble(text, who, extra) {
    const b = el('div', { class: `rq-msg ${who}` });
    b.appendChild(document.createTextNode(text));
    if (extra && extra.sources && extra.sources.length) {
      const src = el('span', { class: 'rq-src' });
      src.appendChild(document.createTextNode('المصادر: '));
      extra.sources.forEach((s) => src.appendChild(el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', text: s.title })));
      b.appendChild(src);
    }
    if (extra && extra.ayahs && extra.ayahs.length) {
      extra.ayahs.forEach((a) => {
        const box = el('div', { class: 'rq-ayah' });
        box.appendChild(el('b', { text: `سورة ${a.surahName} — الآية ${a.ayah}` }));
        box.appendChild(el('span', { class: 'rq-q', text: a.text }));
        if (a.tafsir) {
          const full = String(a.tafsir);
          const short = full.length > 220 ? full.slice(0, 220) + '…' : full;
          const t = el('span', { text: 'التفسير الميسر: ' + short });
          box.appendChild(t);
          if (full.length > 220) {
            const more = el('button', { class: 'rq-more', type: 'button', text: 'المزيد' });
            more.addEventListener('click', () => {
              t.textContent = 'التفسير الميسر: ' + full;
              more.remove();
            });
            box.appendChild(more);
          }
        }
        if (a.url) box.appendChild(el('a', { class: 'rq-ayahl', href: a.url, target: '_blank', rel: 'noopener noreferrer', text: 'افتح الآية في المصحف' }));
        b.appendChild(box);
      });
    }
    chat.appendChild(b);
    body.scrollTop = body.scrollHeight;
    return b;
  }

  function showError(msg) {
    errBox.innerHTML = '';
    errBox.appendChild(document.createTextNode(msg));
    if (lastQuestion) {
      errBox.appendChild(el('button', { type: 'button', text: 'جرّب تاني', onclick: () => ask(lastQuestion) }));
    }
    errBox.style.display = 'flex';
    body.scrollTop = body.scrollHeight;
  }

  async function ask(question) {
    const q = String(question || '').trim();
    if (!q || busy) return;
    busy = true;
    lastQuestion = q;
    sendBtn.disabled = true;
    errBox.style.display = 'none';
    starters.style.display = 'none';
    input.value = '';
    bubble(q, 'me');

    const think = el('div', { class: 'rq-think' }, [
      el('i'), el('i'), el('i'),
      el('span', { text: 'جاري التفكير… 0 ثانية' }),
    ]);
    chat.appendChild(think);
    body.scrollTop = body.scrollHeight;
    const started = Date.now();
    const timer = setInterval(() => {
      think.lastChild.textContent = `جاري التفكير… ${Math.round((Date.now() - started) / 1000)} ثانية`;
    }, 1000);

    try {
      const res = await fetch(`${CFG.endpoint}/ask`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: q }),
      });
      const data = await res.json().catch(() => null);
      think.remove();
      if (!data || data.ok === false) {
        showError((data && data.message) || 'مش قادر أوصل للمساعد دلوقتي. اتأكد من النت وجرّب تاني.');
        return;
      }
      bubble(data.text || 'مفيش رد.', 'bot', data);
    } catch (e) {
      think.remove();
      showError('مش قادر أوصل للمساعد دلوقتي. اتأكد من النت وجرّب تاني.');
    } finally {
      clearInterval(timer);
      busy = false;
      sendBtn.disabled = false;
    }
  }

  sendBtn.addEventListener('click', () => ask(input.value));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      ask(input.value);
    }
  });

  /* ------------------------------ المواريث ------------------------------ */

  function renderChips() {
    chipsRow.innerHTML = '';
    const keys = Object.keys(heirs).filter((k) => heirs[k] > 0);
    if (!keys.length) {
      chipsRow.appendChild(el('span', { class: 'rq-note', text: 'لسه مفيش ورثة. اكتب الجملة فوق أو أضف وارث من القائمة.' }));
      return;
    }
    keys.forEach((k) => {
      const label = (HEIR_ORDER.find(([key]) => key === k) || [k, k])[1];
      const chip = el('span', { class: 'rq-hchip' });
      chip.appendChild(el('button', { type: 'button', text: '−', onclick: () => bump(k, -1) }));
      chip.appendChild(document.createTextNode(`${label} ${heirs[k]}`));
      chip.appendChild(el('button', { type: 'button', text: '+', onclick: () => bump(k, 1) }));
      chip.appendChild(el('button', { class: 'rq-x', type: 'button', text: '✕', onclick: () => { delete heirs[k]; renderChips(); } }));
      chipsRow.appendChild(chip);
    });
  }

  function bump(k, d) {
    heirs[k] = Math.max(0, Math.min(20, (heirs[k] || 0) + d));
    if (k === 'wives') heirs[k] = Math.min(4, heirs[k]);
    if (!heirs[k]) delete heirs[k];
    renderChips();
  }

  parseBtn.addEventListener('click', () => {
    const parsed = parseHeirs(heirsInput.value);
    Object.keys(heirs).forEach((k) => delete heirs[k]);
    Object.assign(heirs, parsed.heirs);
    renderChips();
    if (parsed.notes && parsed.notes.length) {
      mirOut.innerHTML = '';
      mirOut.appendChild(el('p', { class: 'rq-note', text: 'ملاحظات القراءة: ' + parsed.notes.join(' — ') }));
    }
    if (!Object.keys(parsed.heirs).length) {
      mirOut.innerHTML = '';
      mirOut.appendChild(el('p', { class: 'rq-note', text: 'مش عارف أقرأ ورثة من الكلام ده. اكتبهم بالعربي زي: «زوجة، أم، أخ شقيق».' }));
    }
  });

  addBtn.addEventListener('click', () => {
    const k = heirSelect.value;
    bump(k, 1);
  });

  resetBtn.addEventListener('click', () => {
    Object.keys(heirs).forEach((k) => delete heirs[k]);
    heirsInput.value = '';
    estateInput.value = '';
    mirOut.innerHTML = '';
    renderChips();
  });

  calcBtn.addEventListener('click', () => {
    const keys = Object.keys(heirs).filter((k) => heirs[k] > 0);
    mirOut.innerHTML = '';
    if (!keys.length) {
      mirOut.appendChild(el('p', { class: 'rq-note', text: 'حدد الورثة الأول (اكتبهم أو أضفهم).' }));
      return;
    }
    const result = computeMirath(heirs);
    const estate = Number(estateInput.value) || 0;

    if (!result.ok) {
      mirOut.appendChild(el('p', { class: 'rq-warn', text: result.review || 'الحالة دي محتاجة مراجعة مختص.' }));
      return;
    }

    const table = el('table', { class: 'rq-table' });
    table.appendChild(
      el('tr', {}, [
        el('th', { text: 'الوارث' }),
        el('th', { text: 'النصيب' }),
        el('th', { text: '%' }),
        estate ? el('th', { text: 'بالمبلغ' }) : null,
        el('th', { text: 'طريقة الاستحقاق' }),
      ]),
    );
    result.heirs.forEach((h) => {
      const tr = el('tr', {}, [
        el('td', { text: h.count > 1 ? `${h.label} (${h.count})` : h.label }),
        el('td', { class: 'rq-frac', text: fstr(h.share) }),
        el('td', { text: Math.round((h.share.n / h.share.d) * 10000) / 100 + '%' }),
        estate ? el('td', { text: Math.round((estate * h.share.n) / h.share.d).toLocaleString('ar-EG') + ' ج' }) : null,
        el('td', { text: h.basis + (h.note ? ' — ' + h.note : '') }),
      ]);
      table.appendChild(tr);
    });
    mirOut.appendChild(
      el('p', {
        class: 'rq-note',
        text: `أصل المسألة: ${result.awl ? `${result.awl.asl} عالت إلى ${result.awl.awlTo}` : result.asl}` +
          (result.special.length ? ` · ${result.special.join(' · ')}` : ''),
      }),
    );
    mirOut.appendChild(table);

    if (result.steps.length) {
      const ol = el('ol', { class: 'rq-steps' });
      result.steps.forEach((s) => {
        const li = el('li', {}, [el('b', { text: s.title + ': ' }), document.createTextNode(s.detail + ' ')]);
        li.appendChild(el('span', { class: 'rq-ref', text: `[${s.ref}]` }));
        ol.appendChild(li);
      });
      mirOut.appendChild(ol);
    }
    if (result.blocked.length) {
      mirOut.appendChild(
        el('p', { class: 'rq-note', text: 'محجوبون: ' + result.blocked.map((b) => `${b.label} — ${b.why}`).join(' | ') }),
      );
    }
    if (result.review) mirOut.appendChild(el('p', { class: 'rq-warn', text: '⚠ ' + result.review }));
    mirOut.appendChild(
      el('p', {
        class: 'rq-warn',
        text:
          'تنبيه: ده حساب مبدئي على قواعد القانون ٧٧ لسنة ١٩٤٣. التقسيم النهائي وإعلام الوراثة يراجعهما مختص (محامي/قسمة شرعية) قبل أي تنفيذ.',
      }),
    );
    setTimeout(function () {
      try {
        var delta = mirOut.getBoundingClientRect().top - body.getBoundingClientRect().top;
        body.scrollTop = Math.max(0, body.scrollTop + delta - 8);
      } catch (e) {}
    }, 80);
  });

  renderChips();

  return { open, close };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => mountRawaqAssistant());
} else {
  mountRawaqAssistant();
}

window.RawaqAssistant = { mount: mountRawaqAssistant };
