/**
 * محرك حساب المواريث — «رواق الكاشف»
 *
 * قواعد الحساب مكتوبة بالكود ومأخوذة من نصوص قانون المواريث المصري رقم ٧٧ لسنة ١٩٤٣
 * (آخر تعديل ٢٠١٧) مع قواعد الفرائض المتعارف عليها. المحرك لا يستنتج ولا يخمّن:
 * كل نصيب يطلع مع سبب مكتوب ومرجع (رقم المادة). وأي حالة بره القواعد المغطاة ترجع
 * بحالة «مراجعة مختص» بدل ما تخترع أرقام.
 *
 * المراجع:
 *  - قانون المواريث رقم ٧٧ لسنة ١٩٤٣ — النص الكامل منشور على:
 *    https://alhasswalawfirm.com/law-library/law-77-1943
 *  - موانع الإرث: م ٥، ٦ | الفروض: م ٨–١٤ | العول: م ١٥ | التعصيب: م ١٦–٢١
 *  - الجد مع الإخوة: م ٢٢ | الحجب: م ٢٣–٢٩ | الرد: م ٣٠ | ذوو الأرحام: م ٣١–٣٨
 */

/* ------------------------- حساب الكسور بدقة ------------------------- */

function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a || 1;
}

export function frac(n, d = 1) {
  if (d === 0) throw new Error('zero denominator');
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

export const ZERO = frac(0, 1);
export const ONE = frac(1, 1);

export const add = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a, b) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a, b) => frac(a.n * b.n, a.d * b.d);
export const div = (a, b) => frac(a.n * b.d, a.d * b.n);
export const cmp = (a, b) => {
  const l = a.n * b.d;
  const r = b.n * a.d;
  return l < r ? -1 : l > r ? 1 : 0;
};
export const eq = (a, b) => cmp(a, b) === 0;
export const gt = (a, b) => cmp(a, b) > 0;
export const maxF = (...xs) => xs.reduce((m, x) => (gt(x, m) ? x : m), xs[0]);
export const minF = (...xs) => xs.reduce((m, x) => (gt(m, x) ? x : m), xs[0]);
export const fstr = (f) => (f.d === 1 ? String(f.n) : `${f.n}/${f.d}`);
export const fpct = (f) => Math.round((f.n / f.d) * 100000) / 1000;

/* ------------------------------ التعريفات ------------------------------ */

export const HEIR_LABELS = {
  husband: 'الزوج',
  wives: 'الزوجة',
  father: 'الأب',
  mother: 'الأم',
  grandfather: 'الجد الصحيح',
  gmotherM: 'الجدة (لأم)',
  gmotherP: 'الجدة (لأب)',
  sons: 'الابن',
  daughters: 'البنت',
  grandsons: 'ابن الابن',
  granddaughters: 'بنت الابن',
  fullBrothers: 'الأخ الشقيق',
  fullSisters: 'الأخت الشقيقة',
  patBrothers: 'الأخ لأب',
  patSisters: 'الأخت لأب',
  matSiblings: 'الأخ/الأخت لأم',
  uncles: 'العم',
  uncleSons: 'ابن العم',
};

const PLURAL = {
  sons: 'أبناء',
  daughters: 'بنات',
  grandsons: 'أبناء الابن',
  granddaughters: 'بنات الابن',
  fullBrothers: 'إخوة أشقاء',
  fullSisters: 'أخوات شقيقات',
  patBrothers: 'إخوة لأب',
  patSisters: 'أخوات لأب',
  matSiblings: 'إخوة لأم',
  wives: 'زوجات',
  uncles: 'أعمام',
  uncleSons: 'أبناء عم',
};

export function heirLabel(key, count) {
  if (count > 1 && PLURAL[key]) return PLURAL[key];
  return HEIR_LABELS[key] || key;
}

/* --------------------------- المحرك الأساسي --------------------------- */

export function computeMirath(input = {}) {
  const warnings = [];
  const steps = [];
  const special = [];
  const blocked = [];

  const c = (v) => Math.max(0, Math.min(99, Math.round(Number(v) || 0)));
  const n = {
    husband: c(input.husband) ? 1 : 0,
    wives: Math.min(4, c(input.wives)),
    father: c(input.father) ? 1 : 0,
    mother: c(input.mother) ? 1 : 0,
    grandfather: c(input.grandfather) ? 1 : 0,
    gmotherM: c(input.gmotherM) ? 1 : 0,
    gmotherP: c(input.gmotherP) ? 1 : 0,
    sons: c(input.sons),
    daughters: c(input.daughters),
    grandsons: c(input.grandsons),
    granddaughters: c(input.granddaughters),
    fullBrothers: c(input.fullBrothers),
    fullSisters: c(input.fullSisters),
    patBrothers: c(input.patBrothers),
    patSisters: c(input.patSisters),
    matSiblings: c(input.matSiblings),
    uncles: c(input.uncles),
    uncleSons: c(input.uncleSons),
  };

  if (n.husband && n.wives) {
    warnings.push('مينفعش زوج وزوجة في نفس الحالة: الميت ذكر أو أنثى، واحدة بس.');
    n.wives = 0;
  }

  /* ------------------------------ الحجب ------------------------------ */
  const block = (key, why) => {
    if (n[key] > 0) {
      blocked.push({ key, label: heirLabel(key, n[key]), count: n[key], why });
      n[key] = 0;
    }
  };

  if (n.sons > 0) {
    block('grandsons', 'ابن الابن محجوب بالابن (م ٢٧)');
    block('granddaughters', 'بنت الابن محجوبة بالابن (م ٢٧)');
  }
  if (n.father) block('grandfather', 'الجد محجوب بالأب (م ٨، ٩)');
  if (n.mother) {
    block('gmotherM', 'الجدة محجوبة بالأم (م ٢٥)');
    block('gmotherP', 'الجدة محجوبة بالأم (م ٢٥)');
  }
  if (n.father) block('gmotherP', 'الجدة لأب محجوبة بالأب (م ٢٥)');
  if (n.grandfather) block('gmotherP', 'الجدة لأب محجوبة بالجد الصحيح (م ٢٥)');

  const hasSons = n.sons > 0;
  const hasGrandsons = n.grandsons > 0;
  const hasMaleDesc = hasSons || hasGrandsons;
  const hasDaughters = n.daughters > 0;
  const hasGranddaughters = n.granddaughters > 0;
  const hasFemaleDesc = hasDaughters || hasGranddaughters;
  const hasDesc = hasMaleDesc || hasFemaleDesc;

  if (hasMaleDesc) {
    block('fullBrothers', 'الإخوة محجوبون بالفرع الوارث الذكر (م ٢٨)');
    block('fullSisters', 'الأخوات محجوبات بالفرع الوارث الذكر (م ٢٨)');
    block('patBrothers', 'الإخوة لأب محجوبون بالفرع الوارث الذكر (م ٢٩)');
    block('patSisters', 'الأخوات لأب محجوبات بالفرع الوارث الذكر (م ٢٩)');
  }
  if (n.father) {
    block('fullBrothers', 'الإخوة محجوبون بالأب (م ٢٨)');
    block('fullSisters', 'الأخوات محجوبات بالأب (م ٢٨)');
    block('patBrothers', 'الإخوة لأب محجوبون بالأب (م ٢٩)');
    block('patSisters', 'الأخوات لأب محجوبات بالأب (م ٢٩)');
  }
  if (hasDesc || n.father || n.grandfather) {
    block('matSiblings', 'الإخوة لأم محجوبون بالفرع الوارث أو بالأصل الذكر (م ٢٦)');
  }
  if (n.fullBrothers > 0) {
    block('patBrothers', 'الأخ لأب محجوب بالأخ الشقيق (م ١٨، ٢٩)');
    block('patSisters', 'الأخت لأب محجوبة بالأخ الشقيق (م ٢٩)');
  }
  if (n.fullSisters >= 2) {
    block('patSisters', 'الأخت لأب محجوبة بأختين شقيقتين أو أكثر (م ٢٩)');
  }
  if (hasDaughters && n.daughters >= 2) {
    block('granddaughters', 'بنت الابن محجوبة ببنتين أو أكثر (م ٢٧)');
  }
  if (n.grandfather && n.father) block('grandfather', 'الجد محجوب بالأب');

  const sibTotal =
    n.fullBrothers + n.fullSisters + n.patBrothers + n.patSisters + n.matSiblings;
  const anyHeir =
    Object.keys(n).some((k) => n[k] > 0);

  if (!anyHeir) {
    return {
      ok: false,
      status: 'review',
      warnings: ['مفيش ورثة محددين.'],
      heirs: [],
      steps: [],
      special,
      blocked,
      review: 'مفيش وارث محدد — لازم تحدد الورثة الأول.',
    };
  }

  /* ------------------------------ الفروض ------------------------------ */
  const fards = {}; // key -> {share, reason, ref}
  const give = (key, share, reason, ref) => {
    fards[key] = { share, reason, ref };
  };

  if (n.husband) {
    give(
      'husband',
      hasDesc ? frac(1, 4) : frac(1, 2),
      hasDesc ? 'الربع لوجود الفرع الوارث' : 'النصف لعدم وجود الفرع الوارث',
      'قانون المواريث م ١١',
    );
  }
  if (n.wives) {
    give(
      'wives',
      hasDesc ? frac(1, 8) : frac(1, 4),
      hasDesc ? 'الثمن لوجود الفرع الوارث' : 'الربع لعدم وجود الفرع الوارث',
      'قانون المواريث م ١١',
    );
  }

  // الأم — ومعها حالة العمريتين (م ١٤)
  const onlySpouseAndFather =
    (n.husband || n.wives) &&
    n.father &&
    !hasDesc &&
    sibTotal === 0 &&
    !n.grandfather &&
    !n.gmotherM &&
    !n.gmotherP;

  if (n.mother) {
    if (onlySpouseAndFather) {
      special.push('العمريتان (الغراوان)');
      const spouseShare = (fards.husband && fards.husband.share) || (fards.wives && fards.wives.share) || ZERO;
      const rest = sub(ONE, spouseShare);
      give(
        'mother',
        mul(rest, frac(1, 3)),
        'ثلث الباقي بعد فرض الزوج (العمريتان)، مش ثلث التركة',
        'قانون المواريث م ١٤',
      );
    } else if (hasDesc || sibTotal >= 2) {
      give(
        'mother',
        frac(1, 6),
        hasDesc
          ? 'السدس لوجود الفرع الوارث'
          : 'السدس لوجود اثنين أو أكثر من الإخوة والأخوات',
        'قانون المواريث م ١٤',
      );
    } else {
      give('mother', frac(1, 3), 'الثلث لعدم وجود الفرع الوارث وأقل من اثنين من الإخوة', 'قانون المواريث م ١٤');
    }
  }

  if (n.gmotherM || n.gmotherP) {
    const count = (n.gmotherM ? 1 : 0) + (n.gmotherP ? 1 : 0);
    const share = count === 2 ? frac(1, 12) : frac(1, 6);
    if (n.gmotherM) give('gmotherM', share, 'السدس للجدة (يقسم بين الجدات بالسوية)', 'قانون المواريث م ١٤');
    if (n.gmotherP) give('gmotherP', share, 'السدس للجدة (يقسم بين الجدات بالسوية)', 'قانون المواريث م ١٤');
  }

  // الأب
  if (n.father) {
    if (hasMaleDesc) {
      give('father', frac(1, 6), 'السدس لوجود الفرع الوارث الذكر، والباقي للابن', 'قانون المواريث م ٩');
    } else if (hasFemaleDesc) {
      give('father', frac(1, 6), 'السدس فرضًا لوجود البنت/بنت الابن، والباقي له تعصيبًا', 'قانون المواريث م ٢١');
    }
    // غير كده: الأب عصبة بالنفس (م ١٦، ١٧)
  }

  // الجد الصحيح
  let grandfatherMode = null;
  if (n.grandfather) {
    if (hasMaleDesc) {
      give('grandfather', frac(1, 6), 'السدس لوجود الفرع الوارث الذكر', 'قانون المواريث م ٩');
    } else if (hasFemaleDesc && sibTotal === 0) {
      give('grandfather', frac(1, 6), 'السدس فرضًا لوجود الفرع الوارث من الإناث، والباقي له تعصيبًا', 'قانون المواريث م ٢١');
    } else if (sibTotal > 0) {
      grandfatherMode = 'with-siblings';
    }
  }

  // البنات
  if (n.daughters) {
    if (n.sons) {
      // عصبة بالغير مع الأبناء — يتحسب في التعصيب
    } else if (n.daughters === 1) {
      give('daughters', frac(1, 2), 'النصف للبنت الواحدة', 'قانون المواريث م ١٢ (أ)');
    } else {
      give('daughters', frac(2, 3), 'الثلثان للبنتين فأكثر', 'قانون المواريث م ١٢ (أ)');
    }
  }

  // بنات الابن
  if (n.granddaughters) {
    if (n.grandsons) {
      // عصبة بالغير مع أبناء الابن
    } else if (!hasDaughters) {
      if (n.granddaughters === 1) {
        give('granddaughters', frac(1, 2), 'النصف لبنت الابن الواحدة', 'قانون المواريث م ١٢ (ب)');
      } else {
        give('granddaughters', frac(2, 3), 'الثلثان لبنتي الابن فأكثر', 'قانون المواريث م ١٢ (ب)');
      }
    } else if (n.daughters === 1) {
      give('granddaughters', frac(1, 6), 'السدس تكملة الثلثين مع البنت الواحدة', 'قانون المواريث م ١٢ (ب)');
    }
  }

  // الأخوات الشقيقات
  let fullSistersAsabah = false;
  if (n.fullSisters) {
    if (n.fullBrothers) {
      // عصبة بالغير
    } else if (hasFemaleDesc) {
      fullSistersAsabah = true;
    } else if (n.fullSisters === 1) {
      give('fullSisters', frac(1, 2), 'النصف للأخت الشقيقة الواحدة', 'قانون المواريث م ١٣ (أ)');
    } else {
      give('fullSisters', frac(2, 3), 'الثلثان للأختين الشقيقتين فأكثر', 'قانون المواريث م ١٣ (أ)');
    }
  }

  // الأخوات لأب
  let patSistersAsabah = false;
  if (n.patSisters) {
    if (n.patBrothers) {
      // عصبة بالغير
    } else if (n.fullSisters === 1) {
      give('patSisters', frac(1, 6), 'السدس للأخت لأب مع الأخت الشقيقة الواحدة', 'قانون المواريث م ١٣ (ب)');
    } else if (n.fullSisters >= 2) {
      // محجوبة (اتحجبت فوق)
    } else if (hasFemaleDesc) {
      patSistersAsabah = true;
    } else if (n.patSisters === 1) {
      give('patSisters', frac(1, 2), 'النصف للأخت لأب الواحدة', 'قانون المواريث م ١٣ (ب)');
    } else {
      give('patSisters', frac(2, 3), 'الثلثان للأختين لأب فأكثر', 'قانون المواريث م ١٣ (ب)');
    }
  }

  // الإخوة لأم
  if (n.matSiblings) {
    give(
      'matSiblings',
      n.matSiblings === 1 ? frac(1, 6) : frac(1, 3),
      n.matSiblings === 1
        ? 'السدس للأخ/الأخت لأم الواحد، والذكر والأنثى فيه سواء'
        : 'الثلث للاثنين فأكثر من أولاد الأم، يقسم بينهم بالتساوي',
      'قانون المواريث م ١٠',
    );
  }

  /* --------------------- حالة الجد مع الإخوة (م ٢٢) --------------------- */
  let grandTotal = Object.values(fards).reduce((s, f) => add(s, f.share), ZERO);
  let grandfatherShare = null;

  if (grandfatherMode === 'with-siblings') {
    const rest = sub(ONE, grandTotal);
    const maleSibs = n.fullBrothers + n.patBrothers;
    const femaleSibs = n.fullSisters + n.patSisters;
    const sistersAsabah = fullSistersAsabah || patSistersAsabah;

    // المقاسمة: الجد كأخ مع الإخوة (للذكر مثل حظ الأنثيين)
    const units = 2 + 2 * maleSibs + femaleSibs;
    const muqasama = gt(rest, ZERO) ? mul(rest, frac(2, units)) : ZERO;
    const sixth = frac(1, 6);

    let chosen;
    let how;
    if (maleSibs > 0 || sistersAsabah) {
      // الحالة الأولى: المقاسمة كأخ
      chosen = maxF(muqasama, sixth);
      how =
        eq(chosen, sixth) && gt(sixth, muqasama)
          ? 'المقاسمة كانت أقل من السدس، فيأخذ السدس (م ٢٢)'
          : 'المقاسمة مع الإخوة كأخ (م ٢٢، الحالة الأولى)';
      special.push('الجد مع الإخوة — مقاسمة');
    } else {
      // الحالة الثانية: الباقي بعد أصحاب الفروض، وبحد أدنى السدس
      chosen = maxF(rest, sixth);
      how =
        gt(rest, sixth) || eq(rest, sixth)
          ? 'الباقي بعد أصحاب الفروض تعصيبًا (م ٢٢، الحالة الثانية)'
          : 'الباقي أقل من السدس، فيأخذ السدس (م ٢٢)';
      special.push('الجد مع الإخوة — الباقي');
    }
    grandfatherShare = chosen;
    steps.push({ title: 'الجد مع الإخوة', detail: how, ref: 'قانون المواريث م ٢٢' });
    grandTotal = add(grandTotal, chosen);
  }

  /* ------------------------------ التعصيب ------------------------------ */
  const asabah = []; // {key, count, units}
  let asabahBasis = '';

  const shareResidual = () => {
    const rest = sub(ONE, grandTotal);
    return gt(rest, ZERO) ? rest : ZERO;
  };

  let residual = shareResidual();

  if (hasSons) {
    asabah.push({ key: 'sons', count: n.sons, units: 2 * n.sons });
    if (n.daughters) asabah.push({ key: 'daughters', count: n.daughters, units: n.daughters });
    asabahBasis = 'الباقي للابن والبنت، للذكر مثل حظ الأنثيين';
  } else if (hasGrandsons) {
    asabah.push({ key: 'grandsons', count: n.grandsons, units: 2 * n.grandsons });
    if (n.granddaughters) asabah.push({ key: 'granddaughters', count: n.granddaughters, units: n.granddaughters });
    asabahBasis = 'الباقي لابن الابن وبنت الابن، للذكر مثل حظ الأنثيين';
  } else if (n.father) {
    asabah.push({ key: 'father', count: 1, units: 1 });
    asabahBasis = hasFemaleDesc ? 'الباقي للأب تعصيبًا مع البنت/بنت الابن' : 'الباقي للأب تعصيبًا';
  } else if (n.grandfather && grandfatherMode !== 'with-siblings') {
    asabah.push({ key: 'grandfather', count: 1, units: 1 });
    asabahBasis = hasFemaleDesc ? 'الباقي للجد تعصيبًا مع البنت/بنت الابن' : 'الباقي للجد تعصيبًا';
  } else if (n.fullBrothers) {
    asabah.push({ key: 'fullBrothers', count: n.fullBrothers, units: 2 * n.fullBrothers });
    if (n.fullSisters) asabah.push({ key: 'fullSisters', count: n.fullSisters, units: n.fullSisters });
    asabahBasis = 'الباقي للإخوة الأشقاء، للذكر مثل حظ الأنثيين';
  } else if (fullSistersAsabah) {
    asabah.push({ key: 'fullSisters', count: n.fullSisters, units: n.fullSisters });
    asabahBasis = 'الباقي للأخوات الشقيقات مع البنت/بنت الابن (عصبة مع الغير)';
  } else if (n.patBrothers) {
    asabah.push({ key: 'patBrothers', count: n.patBrothers, units: 2 * n.patBrothers });
    if (n.patSisters) asabah.push({ key: 'patSisters', count: n.patSisters, units: n.patSisters });
    asabahBasis = 'الباقي للإخوة لأب، للذكر مثل حظ الأنثيين';
  } else if (patSistersAsabah) {
    asabah.push({ key: 'patSisters', count: n.patSisters, units: n.patSisters });
    asabahBasis = 'الباقي للأخوات لأب مع البنت/بنت الابن (عصبة مع الغير)';
  } else if (n.uncles) {
    asabah.push({ key: 'uncles', count: n.uncles, units: n.uncles });
    asabahBasis = 'الباقي للأعمام تعصيبًا';
  } else if (n.uncleSons) {
    asabah.push({ key: 'uncleSons', count: n.uncleSons, units: n.uncleSons });
    asabahBasis = 'الباقي لأبناء العم تعصيبًا';
  }

  /* ------------------------- المشتركة (م ١٠) ------------------------- */
  let mushtaraka = false;
  if (
    n.matSiblings >= 2 &&
    (n.fullBrothers > 0 || n.fullSisters > 0) &&
    !hasDesc &&
    !n.father &&
    !n.grandfather &&
    eq(grandTotal, ONE)
  ) {
    mushtaraka = true;
    special.push('المشتركة (الحمارية)');
  }

  const heirs = [];
  const addHeir = (key, count, share, basis, note) => {
    if (!share || share.n <= 0) return;
    const existing = heirs.find((h) => h.key === key);
    if (existing) {
      existing.share = add(existing.share, share);
      existing.basis = existing.basis === basis ? basis : 'فرض وتعصيب';
      if (note && !existing.note.includes(note)) existing.note = (existing.note + ' · ' + note).replace(/^ · /, '');
      return;
    }
    heirs.push({
      key,
      label: heirLabel(key, count),
      count,
      share,
      basis,
      note: note || '',
    });
  };

  if (grandfatherMode === 'with-siblings' && grandfatherShare) {
    addHeir('grandfather', 1, grandfatherShare, 'فرض وتعصيب', 'بعد المقاسمة/السدس طبقًا لم ٢٢');
  }

  for (const [key, f] of Object.entries(fards)) {
    const count = n[key] || 1;
    addHeir(key, count, f.share, 'فرض', f.reason);
  }

  if (asabah.length && !mushtaraka) {
    if (gt(residual, ZERO)) {
      const totalUnits = asabah.reduce((s, a) => s + a.units, 0);
      for (const a of asabah) {
        const part = mul(residual, frac(a.units, totalUnits));
        addHeir(a.key, a.count, part, 'تعصيب', asabahBasis);
      }
      steps.push({
        title: 'التعصيب',
        detail: asabahBasis + ` — الباقي بعد الفروض ${fstr(residual)} يقسم ${totalUnits} سهمًا.`,
        ref: 'قانون المواريث م ١٦–٢١',
      });
    } else {
      steps.push({
        title: 'العصبة',
        detail:
          'استغرقت الفروض التركة كلها، فلم يبقَ للعصبة شيء: ' +
          asabah.map((a) => heirLabel(a.key, a.count)).join('، '),
        ref: 'قانون المواريث م ١٦',
      });
      for (const a of asabah) {
        heirs.push({
          key: a.key,
          label: heirLabel(a.key, a.count),
          count: a.count,
          share: ZERO,
          basis: 'تعصيب',
          note: 'لم يتبقَّ له شيء لأن الفروض استغرقت التركة',
        });
      }
    }
  }

  /* ---------------------------- العول والرد ---------------------------- */
  let total = heirs.reduce((s, h) => add(s, h.share), ZERO);
  let awl = null;
  let radd = false;

  if (gt(total, ONE)) {
    const preTotal = total;
    for (const h of heirs) h.share = div(h.share, preTotal);
    total = ONE;
    const lcmOf = (xs) => xs.reduce((a, b) => { const g = gcd(a, b); return Math.abs(a * b) / g; }, 1);
    const aslAfter = lcmOf(heirs.map((h) => h.share.d));
    const aslBefore = Math.round((aslAfter * preTotal.d) / preTotal.n);
    awl = { asl: aslBefore, awlTo: aslAfter };
    steps.push({
      title: 'العول',
      detail: `مجموع الفروض ${fstr(preTotal)} أكبر من التركة، فتقسم التركة بينهم بنسبة أنصبائهم (أصل ${aslBefore} وعالت إلى ${aslAfter}).`,
      ref: 'قانون المواريث م ١٥',
    });
  } else if (gt(sub(ONE, total), ZERO) && !asabah.length) {
    const rest = sub(ONE, total);
    const spouseKeys = ['husband', 'wives'];
    const eligible = heirs.filter((h) => !spouseKeys.includes(h.key));
    if (eligible.length) {
      radd = true;
      const eligibleSum = eligible.reduce((s, h) => add(s, h.share), ZERO);
      steps.push({
        title: 'الرد',
        detail: `الباقي ${fstr(rest)} بعد الفروض ولا يوجد عصبة، فيرد على أصحاب الفروض النسبية (غير الزوجين) بنسبة فروضهم.`,
        ref: 'قانون المواريث م ٣٠',
      });
      for (const h of eligible) h.share = add(h.share, mul(rest, div(h.share, eligibleSum)));
    } else {
      // لا يوجد إلا الزوج/الزوجة: يأخذ الباقي
      steps.push({
        title: 'الباقي للزوج',
        detail: 'لا يوجد عصبة ولا صاحب فرض نسبي، فالباقي يرد على أحد الزوجين.',
        ref: 'قانون المواريث م ٣٠',
      });
      for (const h of heirs) h.share = add(h.share, rest);
    }
    total = ONE;
  }

  /* ------------------------- المشتركة: التنفيذ ------------------------- */
  if (mushtaraka) {
    const matShare = fards.matSiblings ? fards.matSiblings.share : ZERO;
    const heads = n.matSiblings + n.fullBrothers + n.fullSisters;
    const each = div(matShare, frac(heads, 1));
    // نشيل نصيب أولاد الأم الأصلي ونوزّع الثلث عليهم مع الأشقاء بالسوية
    const idx = heirs.findIndex((h) => h.key === 'matSiblings');
    if (idx >= 0) heirs.splice(idx, 1);
    addHeir('matSiblings', n.matSiblings, mul(each, frac(n.matSiblings, 1)), 'فرض (مشتركة)', 'يشترك في ثلث الإخوة لأم مع الأشقاء');
    if (n.fullBrothers) addHeir('fullBrothers', n.fullBrothers, mul(each, frac(n.fullBrothers, 1)), 'مشتركة', 'شارك أولاد الأم في ثلثهم لاستغراق الفروض');
    if (n.fullSisters) addHeir('fullSisters', n.fullSisters, mul(each, frac(n.fullSisters, 1)), 'مشتركة', 'شاركت أولاد الأم في ثلثهم لاستغراق الفروض');
    steps.push({
      title: 'المشتركة',
      detail: `الفروض استغرقت التركة، فأولاد الأم (${n.matSiblings}) يشتركون مع الأشقاء في ثلثهم بالتساوي — ${heads} رؤوس.`,
      ref: 'قانون المواريث م ١٠',
    });
    total = heirs.reduce((s, h) => add(s, h.share), ZERO);
  }

  /* --------------------------- الحالات المفتوحة --------------------------- */
  let review = null;
  const dhawuArham = heirs.length === 0;
  if (dhawuArham) {
    review =
      'مفيش وارث من أصحاب الفروض ولا العصبة في الحالة دي. التركة تروح لذوي الأرحام بترتيب القانون (م ٣١–٣٨) أو للخزانة العامة — الحالة دي محتاجة مراجعة مختص.';
  }
  if (!hasDesc && !n.father && !n.grandfather && !sibTotal && !n.husband && !n.wives && !n.gmotherM && !n.gmotherP) {
    review = review || 'الورثة المذكورين كلهم من العصبة البعيدة أو ذوي الأرحام — محتاجة مراجعة مختص.';
  }

  const order = [
    'husband', 'wives', 'father', 'mother', 'grandfather', 'gmotherM', 'gmotherP',
    'sons', 'daughters', 'grandsons', 'granddaughters',
    'fullBrothers', 'fullSisters', 'patBrothers', 'patSisters', 'matSiblings',
    'uncles', 'uncleSons',
  ];
  heirs.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));

  const lcm = (a, b) => {
    const g = gcd(a, b);
    return Math.abs(a * b) / g;
  };
  const aslLcm = heirs.reduce((acc, h) => lcm(acc, h.share.d), 1);

  return {
    ok: true,
    status: review ? 'review' : 'ok',
    review,
    warnings,
    heirs,
    steps,
    special,
    blocked,
    asl: awl ? awl.asl : aslLcm,
    awl,
    radd,
    total: fstr(total),
  };
}

/* ------------------------- صياغة نتيجة للعرض ------------------------- */

export function mirathSummary(result) {
  if (!result || !result.ok) return result?.review || 'مش قادر أحسب الحالة دي.';
  const lines = [];
  lines.push('أصل المسألة: ' + (result.awl ? `${result.awl.asl} عالت إلى ${result.awl.awlTo}` : result.asl));
  for (const h of result.heirs) {
    lines.push(`${h.label}${h.count > 1 ? ` (${h.count})` : ''}: ${fstr(h.share)} — ${h.basis}${h.note ? ' — ' + h.note : ''}`);
  }
  return lines.join('\n');
}

/* ----------------------- قراءة الورثة من نص عربي ----------------------- */

const AR_DIGITS = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9 };

const NUMBER_WORDS = {
  'واحد': 1, 'واحده': 1, 'اثنان': 2, 'اثنين': 2, 'اثنتان': 2, 'اثنتين': 2,
  'ثلاث': 3, 'ثلاثه': 3, 'تلاته': 3, 'اربع': 4, 'اربعه': 4,
  'خمس': 5, 'خمسه': 5, 'ست': 6, 'سته': 6, 'سبع': 7, 'سبعه': 7,
  'ثماني': 8, 'ثمانيه': 8, 'تمانيه': 8, 'تسع': 9, 'تسعه': 9, 'عشر': 10, 'عشره': 10,
};

export function normalizeArabic(s) {
  return String(s || '')
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS[d]))
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[،؛؟!.,:()\-–—«»"']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const DICT = {
  husband: ['زوج', 'زوجها'],
  wives: ['زوجه', 'زوجته', 'زوجات', 'زوجتان', 'زوجتين', 'زوجاته'],
  father: ['اب', 'ابو', 'ابوه', 'ابيه', 'ابيها', 'ابوها', 'والد', 'والده', 'والدها'],
  mother: ['ام', 'امه', 'امها', 'امي'],
  grandfather: ['جد', 'جدي'],
  grandmother: ['جده'],
  sons: ['ابن', 'ابنان', 'ابنين', 'ابناء', 'ابنائه', 'ابنائها', 'اولاد', 'اولاده', 'اولادها', 'ولد', 'ولدين', 'ابني'],
  daughters: ['بنت', 'بنتان', 'بنتين', 'بنات', 'بناته', 'بناتها', 'بنتي', 'بنته'],
  siblingsMale: ['اخ', 'اخوان', 'اخوين', 'اخوه', 'اخوته', 'اخوتها', 'اخيها'],
  sistersFemale: ['اخت', 'اختان', 'اختين', 'اخوات', 'اخته', 'اخواته', 'اختيها'],
  uncles: ['عم', 'اعمام'],
};

const KEY_OF = {};
for (const [key, words] of Object.entries(DICT)) for (const w of words) KEY_OF[w] = key;

const DUAL = new Set(['ابنان', 'ابنين', 'اخوان', 'اخوين', 'زوجتان', 'زوجتين', 'بنتان', 'بنتين', 'اختان', 'اختين']);
const SIBLINGS = new Set(['siblingsMale', 'sistersFemale']);
const QUALIFIERS = new Set(['لام', 'لاب', 'لابوين', 'شقيق', 'شقيقه', 'اشقاء', 'الابوين']);

function stemWord(w) {
  if (KEY_OF[w]) return w;
  let t = w;
  if (/^[وف]/.test(t) && t.length >= 3) t = t.slice(1);
  if (/^ال/.test(t) && t.length >= 4) t = t.slice(2);
  if (KEY_OF[t]) return t;
  if (/^[وف]/.test(t) && t.length >= 3) t = t.slice(1);
  if (KEY_OF[t]) return t;
  return t;
}

/**
 * يستخرج الورثة من نص عربي حر: «توفي عن زوجة وأم وأخوين لأم وأخ شقيق».
 * بيرجع {heirs, matched, notes}. الكلام غير المفهوم ما بيتحولش لوارث، والملاحظات
 * بتقول للمستخدم إيه اللي اتفسر وإيه اللي محتاج توضيح.
 */
export function parseHeirs(text) {
  const norm = normalizeArabic(text);
  const raw = norm.split(' ').filter(Boolean);
  const toks = raw.map(stemWord);

  const out = {};
  const matched = [];
  const notes = [];
  const bump = (key, count, word) => {
    out[key] = (out[key] || 0) + count;
    matched.push({ key, word, count });
  };

  const countBefore = (i) => {
    const candidates = [raw[i - 1]];
    if (raw[i - 1] === 'من' || raw[i - 1] === 'عدد') candidates.push(raw[i - 2]);
    for (const w of candidates) {
      if (!w) continue;
      if (/^\d+$/.test(w)) return Math.max(1, Math.min(20, parseInt(w, 10)));
      const sw = stemWord(w);
      if (NUMBER_WORDS[w] != null) return NUMBER_WORDS[w];
      if (NUMBER_WORDS[sw] != null) return NUMBER_WORDS[sw];
    }
    return 1;
  };

  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    const nxt = toks[i + 1] || '';
    const nxt2 = toks[i + 2] || '';

    if (QUALIFIERS.has(t) && i > 0 && SIBLINGS.has(KEY_OF[toks[i - 1]])) continue;
    if (QUALIFIERS.has(t) && i > 1 && SIBLINGS.has(KEY_OF[toks[i - 2]])) continue;

    if (t === 'ابن' && (nxt === 'ابن' || nxt === 'الابن')) {
      bump('grandsons', countBefore(i), raw[i] + ' ' + raw[i + 1]);
      i++;
      continue;
    }
    if (t === 'بنت' && (nxt === 'ابن' || nxt === 'الابن')) {
      bump('granddaughters', countBefore(i), raw[i] + ' ' + raw[i + 1]);
      i++;
      continue;
    }
    if (t === 'ابن' && nxt === 'عم') {
      bump('uncleSons', countBefore(i), raw[i] + ' ' + raw[i + 1]);
      i++;
      continue;
    }

    const key = KEY_OF[t];
    if (!key) continue;
    const n = DUAL.has(t) ? 2 : countBefore(i);
    const q = QUALIFIERS.has(nxt) ? nxt : QUALIFIERS.has(nxt2) ? nxt2 : '';

    if (SIBLINGS.has(key)) {
      let k;
      if (q === 'لاب') k = key === 'siblingsMale' ? 'patBrothers' : 'patSisters';
      else if (q === 'لام') k = 'matSiblings';
      else k = key === 'siblingsMale' ? 'fullBrothers' : 'fullSisters';
      if (!q) notes.push(`${key === 'siblingsMale' ? 'الأخ' : 'الأخت'} اتقرأ شقيق لأن مفيش توضيح`);
      bump(k, n, raw[i]);
      continue;
    }

    if (key === 'grandmother') {
      if (nxt === 'لاب' || nxt2 === 'لاب') bump('gmotherP', n, raw[i]);
      else if (nxt === 'لام' || nxt2 === 'لام') bump('gmotherM', n, raw[i]);
      else {
        bump('gmotherM', n, raw[i]);
        notes.push('الجدة اتقرأت جدة لأم — حدد لو كانت لأب');
      }
      continue;
    }

    if (key === 'wives') bump('wives', Math.min(4, n), raw[i]);
    else bump(key, n, raw[i]);
  }

  if (out.husband && out.wives) {
    delete out.wives;
    notes.push('الميت مينفعش يكون له زوج وزوجة — اتقرأ الزوج بس');
  }
  if (out.sons && out.grandsons) {
    delete out.grandsons;
    notes.push('ابن الابن محجوب بالابن');
  }
  if (out.mother && (out.gmotherM || out.gmotherP)) {
    delete out.gmotherM;
    delete out.gmotherP;
    notes.push('الجدة محجوبة بالأم');
  }
  if (out.father && out.grandfather) {
    delete out.grandfather;
    notes.push('الجد محجوب بالأب');
  }

  return { heirs: out, matched, notes };
}

export default { computeMirath, parseHeirs, mirathSummary, fstr, frac, normalizeArabic };
