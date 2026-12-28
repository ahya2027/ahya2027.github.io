/* التحليل: مستوى كل مهارة، نقاط الضعف، أنماط الأخطاء، تقدير العلامة */
(function (root) {
  'use strict';
  var U = root.U || require('./util.js'), B = root.Bank || require('./bank.js');
  var S = { WEAK: 0.6, GOOD: 0.8, SURE: 4 };
  var DECAY = 0.88, K = 2;

  /* محاولة: {id,t,d,m,mode,ttl,lim,q:[[id,choice,ms,first,flag]]} حيث choice = -1 للسؤال المتروك */
  /* ورقة سُلّمت قبل حل 60% منها: الأسئلة المتروكة لم يصل إليها الطالب، فلا تدخل في التشخيص */
  S.cut = function (a) { var n = 0; a.q.forEach(function (x) { if (x[1] >= 0) n++; }); return n < a.q.length * 0.6; };
  S.answers = function (atts) {
    var out = [];
    atts.slice().sort(function (a, b) { return a.t - b.t; }).forEach(function (a) {
      var cut = S.cut(a);
      a.q.forEach(function (x, i) {
        var q = B.byId[x[0]]; if (!q || (cut && x[1] < 0)) return;
        out.push({ q: q, ok: x[1] === q.a, blank: x[1] < 0, t: a.t, ms: x[2] || 0, first: x[3] == null ? x[1] : x[3], c: x[1], pos: i, n: a.q.length, att: a });
      });
    });
    return out;
  };

  /* تقدير مرجّح: الإجابات الأحدث أثقل، ومع قلة البيانات يقترب التقدير من مستوى الدرس ثم المستوى العام */
  function est(list, prior) {
    var w = 1, sw = 0, so = 0;
    for (var i = list.length - 1; i >= 0; i--) { sw += w; if (list[i].ok) so += w; w *= DECAY; }
    return (so + K * prior) / (sw + K);
  }
  function pack(list, prior) {
    var ok = 0, bl = 0; list.forEach(function (a) { if (a.ok) ok++; if (a.blank) bl++; });
    var e = est(list, prior);
    return { n: list.length, ok: ok, blank: bl, est: e, sure: list.length >= S.SURE, last: list.length ? list[list.length - 1].t : 0,
      state: !list.length ? 0 : e < S.WEAK ? 1 : e < S.GOOD ? 2 : 3 };
  }

  S.build = function (atts, branch) {
    var A = S.answers(atts), T = B.tree, o = { answers: A, n: A.length, tests: atts.length };
    var all = {}; B.lessons(branch).forEach(function (l) { all[l] = 1; });
    A = A.filter(function (a) { return all[a.q.l]; });
    var ov = est(A, 0.6); o.overall = A.length ? ov : null;
    var gl = U.group(A, function (a) { return a.q.l; }), gs = U.group(A, function (a) { return B.key(a.q); });
    var gk = U.group(A, function (a) { return a.q.k; }), gv = U.group(A, function (a) { return a.q.v; });
    o.lesson = {}; o.skill = {}; o.kind = []; o.level = [];
    B.lessons(branch).forEach(function (l) {
      o.lesson[l] = pack(gl[l] || [], ov);
      T.lessons[l].sk.forEach(function (s, i) { var k = l + '.' + i; o.skill[k] = pack(gs[k] || [], gl[l] ? o.lesson[l].est : ov); });
    });
    T.kinds.forEach(function (k, i) { o.kind.push(pack(gk[i] || [], ov)); });
    T.levels.forEach(function (k, i) { o.level.push(pack(gv[i] || [], ov)); });
    var sh = B.share(branch), measured = 0, keys = Object.keys(o.skill);
    keys.forEach(function (k) { if (o.skill[k].n) measured++; });
    o.measured = measured; o.total = keys.length;
    /* الأولوية = النقص × وزن الدرس في الامتحان × قوة الدليل */
    o.weak = keys.filter(function (k) { var x = o.skill[k]; return x.n && x.ok < x.n && x.state < 3; }).map(function (k) {
      var x = o.skill[k], l = +k.split('.')[0], cnt = T.lessons[l].sk.length;
      return { key: k, l: l, est: x.est, n: x.n, ok: x.ok, sure: x.sure, state: x.state, pr: (1 - x.est) * (0.5 + 0.5 * Math.min(1, sh[l] / cnt * 60)) * (x.sure ? 1 : 0.55 + 0.1 * x.n) };
    }).sort(function (a, b) { return a.state - b.state || b.pr - a.pr; });
    o.weakKinds = o.kind.map(function (x, i) { return { i: i, x: x }; }).filter(function (z) { return z.x.n >= 5 && z.x.est < S.WEAK; }).map(function (z) { return z.i; });
    o.patterns = S.patterns(A, o);
    o.expect = S.expect(o, branch);
    return o;
  };

  /* أنماط الإجابة: تُعرض فقط عندما تكفي البيانات */
  S.patterns = function (A, o) {
    var out = [], ex = A.filter(function (a) { return a.att.mode === 'exam'; });
    if (ex.length >= 20) {
      var r2w = 0, w2r = 0; ex.forEach(function (a) { if (a.first !== a.c && a.first >= 0) { var f = a.first === a.q.a; if (f && !a.ok) r2w++; if (!f && a.ok) w2r++; } });
      if (r2w >= 2 && r2w > w2r) out.push({ id: 'change', n: r2w, m: w2r });
      else if (w2r >= 3 && w2r > r2w) out.push({ id: 'changeok', n: w2r, m: r2w });
      var bl = ex.filter(function (a) { return a.blank; }).length; if (bl >= 2) out.push({ id: 'blank', n: bl });
      var fast = ex.filter(function (a) { return !a.blank && a.ms > 0 && a.ms < 8000; }), fw = fast.filter(function (a) { return !a.ok; }).length;
      var slow = ex.filter(function (a) { return !a.blank && a.ms >= 8000; }), sr = slow.length ? slow.filter(function (a) { return a.ok; }).length / slow.length : 0;
      if (fast.length >= 5 && fw / fast.length > 0.45 && sr > 1 - fw / fast.length + 0.1) out.push({ id: 'rush', n: fw, of: fast.length });
      var full = ex.filter(function (a) { return a.n >= 30; });
      if (full.length >= 80) {
        var s = full.filter(function (a) { return a.pos < a.n * 0.75; }), e = full.filter(function (a) { return a.pos >= a.n * 0.75; });
        var rs = s.filter(ok).length / s.length, re = e.filter(ok).length / e.length;
        if (rs - re >= 0.12) out.push({ id: 'tired', a: rs, b: re });
      }
    }
    var L = o.level; if (L[0].n >= 8 && L[0].ok / L[0].n < 0.7) out.push({ id: 'basics', n: L[0].n - L[0].ok, of: L[0].n });
    return out;
    function ok(a) { return a.ok; }
  };

  /* تقدير العلامة من 40 مع هامش، بعد 60 إجابة على الأقل */
  S.expect = function (o, branch) {
    if (o.n < 60) return null;
    var sh = B.share(branch), m = 0, v = 0;
    Object.keys(sh).forEach(function (l) { var p = o.lesson[l].est; m += sh[l] * p; v += sh[l] * p * (1 - p); });
    var sd = Math.sqrt(40 * v + 1600 * 0.0016);
    return { mid: Math.round(m * 40), lo: Math.max(0, Math.round(m * 40 - 1.2 * sd)), hi: Math.min(40, Math.round(m * 40 + 1.2 * sd)) };
  };

  S.score = function (a) {
    var ok = 0, bl = 0; a.q.forEach(function (x) { var q = B.byId[x[0]]; if (q && x[1] === q.a) ok++; if (x[1] < 0) bl++; });
    return { ok: ok, blank: bl, n: a.q.length, r: a.q.length ? ok / a.q.length : 0 };
  };

  /* دفتر الأخطاء: المراجعة بعد يوم ثم 3 ثم 7 أيام، ثم يخرج السؤال من الدفتر */
  S.GAPS = [1, 3, 7];
  S.box = function (box, att, today) {
    var cut = S.cut(att);
    att.q.forEach(function (x) {
      var q = B.byId[x[0]]; if (!q || (cut && x[1] < 0)) return;
      if (x[1] !== q.a) box[q.id] = [0, U.addDays(today, 1)];
      else if (box[q.id]) { var st = box[q.id][0] + 1; if (st >= S.GAPS.length) delete box[q.id]; else box[q.id] = [st, U.addDays(today, S.GAPS[st])]; }
    });
    return box;
  };
  /* إعادة بناء الدفتر من السجل كاملًا، بعد حذف اختبار مثلًا */
  S.rebox = function (atts) { var b = {}; atts.slice().sort(function (x, y) { return x.t - y.t; }).forEach(function (a) { S.box(b, a, U.ymd(new Date(a.t))); }); return b; };
  S.due = function (box, today, branch) {
    var ok = {}; B.lessons(branch).forEach(function (l) { ok[l] = 1; });
    return Object.keys(box).filter(function (id) { return B.byId[id] && ok[B.byId[id].l] && box[id][1] <= today; }).sort(function (a, b) { return box[a][1] < box[b][1] ? -1 : box[a][1] > box[b][1] ? 1 : box[a][0] - box[b][0]; });
  };
  S.seen = function (atts) {
    var o = {}; atts.forEach(function (a) { a.q.forEach(function (x) { var s = o[x[0]] || (o[x[0]] = [0, 0]); s[0]++; s[1] = Math.max(s[1], a.t); }); }); return o;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = S;
  root.Stats = S;
})(typeof window !== 'undefined' ? window : globalThis);
