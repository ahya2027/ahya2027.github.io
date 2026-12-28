/* أدوات عامة: نصوص عربية، أعداد، تواريخ، عناصر الصفحة */
(function (root) {
  'use strict';
  var U = {};

  U.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* لا ينقسم التزاوج على سطرين، والمعادلة الطويلة تنكسر بعد الإشارة لا قبلها */
  U.nb = function (s) { return s.replace(/ × /g, '\u00a0×\u00a0').replace(/ ([→+=]) /g, '\u00a0$1 ').replace(/([35]′) (?=[ACGTU]{3})/g, '$1\u00a0').replace(/([ACGTU]{3}) (?=[35]′)/g, '$1\u00a0'); };

  /* صيغة العدد والمعدود: n سؤال */
  var FORMS = {
    q: ['سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالًا', 'سؤال'],
    min: ['دقيقة واحدة', 'دقيقتان', 'دقائق', 'دقيقة', 'دقيقة'],
    hour: ['ساعة واحدة', 'ساعتان', 'ساعات', 'ساعة', 'ساعة'],
    day: ['يوم واحد', 'يومان', 'أيام', 'يومًا', 'يوم'],
    week: ['أسبوع واحد', 'أسبوعان', 'أسابيع', 'أسبوعًا', 'أسبوع'],
    skill: ['مهارة واحدة', 'مهارتان', 'مهارات', 'مهارة', 'مهارة'],
    test: ['اختبار واحد', 'اختباران', 'اختبارات', 'اختبارًا', 'اختبار'],
    lesson: ['درس واحد', 'درسان', 'دروس', 'درسًا', 'درس'],
    ans: ['إجابة واحدة', 'إجابتان', 'إجابات', 'إجابة', 'إجابة'],
    sess: ['جلسة واحدة', 'جلستان', 'جلسات', 'جلسة', 'جلسة'],
    page: ['صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة', 'صفحة'],
    form: ['نموذج واحد', 'نموذجان', 'نماذج', 'نموذجًا', 'نموذج'],
    time: ['مرة واحدة', 'مرتان', 'مرات', 'مرة', 'مرة']
  };
  /* gen = بعد حرف جر: سؤالين بدل سؤالان */
  U.count = function (n, kind, gen) {
    var f = FORMS[kind], m = n % 100;
    if (n === 1) return f[0];
    if (n === 2) return gen ? f[1].replace(/ان$/, 'ين') : f[1];
    if (n === 0) return '0 ' + f[4];
    if (m >= 3 && m <= 10) return n + ' ' + f[2];
    if (m >= 11) return n + ' ' + f[3];
    return n + ' ' + f[4];
  };

  U.pct = function (x) { return Math.round(x * 100) + '%'; };

  U.dur = function (sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    var p = function (x) { return (x < 10 ? '0' : '') + x; };
    return (h ? h + ':' + p(m) : m) + ':' + p(s);
  };
  U.durWords = function (sec) {
    var m = Math.round(sec / 60), h = Math.floor(m / 60); m = m % 60;
    if (sec < 60) return Math.round(sec) + ' ثانية';
    if (!h) return U.count(m, 'min');
    return U.count(h, 'hour') + (m ? ' و' + U.count(m, 'min') : '');
  };

  /* التاريخ المحلي بصيغة YYYY-MM-DD */
  U.ymd = function (d) {
    d = d || new Date();
    var p = function (x) { return (x < 10 ? '0' : '') + x; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };
  U.parse = function (s) { var a = String(s).split('-'); return new Date(+a[0], +a[1] - 1, +a[2], 12); };
  U.addDays = function (s, n) { var d = U.parse(s); d.setDate(d.getDate() + n); return U.ymd(d); };
  U.diffDays = function (a, b) { return Math.round((U.parse(b) - U.parse(a)) / 864e5); };
  U.DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  U.MONTHS = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
  U.dateWords = function (s, year) {
    var d = typeof s === 'string' ? U.parse(s) : s;
    return d.getDate() + ' ' + U.MONTHS[d.getMonth()] + (year ? ' ' + d.getFullYear() : '');
  };
  U.dayName = function (s) { return U.DAYS[(typeof s === 'string' ? U.parse(s) : s).getDay()]; };
  U.relDay = function (s) {
    var n = U.diffDays(U.ymd(), s);
    if (n === 0) return 'اليوم'; if (n === 1) return 'غدًا'; if (n === -1) return 'أمس';
    return U.dayName(s) + ' ' + U.dateWords(s);
  };

  /* مولّد عشوائي ببذرة، ليعطي النتيجة نفسها للاختبار نفسه */
  U.rng = function (seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0; var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  U.shuffle = function (arr, r) {
    var a = arr.slice(); r = r || Math.random;
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  U.sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
  U.uid = function () { return Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); };
  U.group = function (a, f) { var o = {}; a.forEach(function (x) { var k = f(x); (o[k] = o[k] || []).push(x); }); return o; };
  U.clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };

  if (typeof module !== 'undefined' && module.exports) module.exports = U;
  root.U = U;
})(typeof window !== 'undefined' ? window : globalThis);
