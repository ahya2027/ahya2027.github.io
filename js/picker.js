/* اختيار الأسئلة: محاكاة الامتحان، الاختبار المخصص، اختبار العلاج */
(function (root) {
  'use strict';
  var U = root.U || require('./util.js'), B = root.Bank || require('./bank.js');
  var P = { MOCK_N: 40, MOCK_MIN: 120 };

  /* توزيع n على أوزان بحيث يكون المجموع n تمامًا والمتوسط مطابقًا للوزن */
  P.quota = function (weights, n, r) {
    var ks = U.shuffle(Object.keys(weights), r), t = U.sum(ks.map(function (k) { return weights[k]; })) || 1;
    var c = r(), prev = Math.floor(c), out = {};
    ks.forEach(function (k, i) {
      c += weights[k] / t * n;
      var now = i === ks.length - 1 ? prev + n - U.sum(Object.keys(out).map(function (x) { return out[x]; })) : Math.floor(c);
      out[k] = Math.max(0, now - prev); prev = now;
    });
    return out;
  };

  /* حالة الاختيار: تمنع تكرار السؤال والصورة وقالب السؤال */
  function State(r, ctx) { this.r = r; this.ids = {}; this.img = {}; this.tpl = {}; this.seen = (ctx && ctx.seen) || {}; this.out = []; this.lv = [0, 0, 0]; this.im = 0; }
  State.prototype.add = function (q) { this.ids[q.id] = 1; if (q.i) { this.img[q.i] = 1; this.im++; } this.tpl[q.t] = 1; this.lv[q.v]++; this.out.push(q); };
  /* ترتيب المرشحين: الجديد أولًا ثم الأقدم ظهورًا، مع خلط */
  State.prototype.order = function (list) {
    var s = this.seen, r = this.r;
    return list.map(function (q) { var x = s[q.id]; return { q: q, k: (x ? 1e3 * x[0] + x[1] / 1e10 : 0) + r() }; })
      .sort(function (a, b) { return a.k - b.k; }).map(function (x) { return x.q; });
  };
  State.prototype.take = function (list, want) {
    var me = this, i, q, pass;
    var tests = [
      function (q) { return (!want || want.v == null || q.v === want.v) && (!want || !want.kinds || want.kinds[q.k]) && !me.tpl[q.t] && !(q.i && me.img[q.i]) && !(q.i && want && want.maxImg != null && me.im >= want.maxImg); },
      function (q) { return !me.tpl[q.t] && !(q.i && me.img[q.i]) && !(q.i && want && want.maxImg != null && me.im >= want.maxImg); },
      function (q) { return !(q.i && me.img[q.i]); },
      function () { return true; }
    ];
    for (pass = 0; pass < tests.length; pass++) for (i = 0; i < list.length; i++) { q = list[i]; if (!me.ids[q.id] && tests[pass](q)) { me.add(q); return q; } }
    return null;
  };

  /* امتحان تجريبي كامل بنظام 2027 */
  P.mock = function (branch, seed, ctx) {
    var r = U.rng(seed), st = new State(r, ctx), quota = P.quota(B.share(branch), P.MOCK_N, r);
    var target = [0.3, 0.45, 0.25];
    U.shuffle(Object.keys(quota), r).forEach(function (l) {
      var by = U.group(B.byLesson[l], function (q) { return q.s; }), w = {};
      Object.keys(by).forEach(function (s) { w[s] = Math.sqrt(by[s].length); by[s] = st.order(by[s]); });
      var sk = P.quota(w, quota[l], r);
      Object.keys(sk).forEach(function (s) {
        for (var i = 0; i < sk[s]; i++) {
          var n = st.out.length + 1, best = 0, gap = -9;
          target.forEach(function (t, v) { var g = t * n - st.lv[v] + r() * 0.6; if (g > gap) { gap = g; best = v; } });
          st.take(by[s], { v: best, maxImg: 10 });
        }
      });
    });
    return U.shuffle(st.out, r).map(function (q) { return q.id; });
  };

  /* اختيار n سؤالًا من قائمة، موزعة بالتساوي على المهارات */
  P.spread = function (pool, n, seed, ctx, opt) {
    var r = U.rng(seed), st = new State(r, ctx), by = U.group(pool, B.key), ks = U.shuffle(Object.keys(by), r), c = {};
    ks.forEach(function (k) { by[k] = st.order(by[k]); c[k] = 0; });
    n = Math.min(n, pool.length);
    while (st.out.length < n) {
      ks = ks.filter(function (k) { return c[k] < by[k].length; });
      if (!ks.length) break;
      var m = Math.min.apply(null, ks.map(function (k) { return c[k]; }));
      var k = ks.filter(function (x) { return c[x] === m; })[0];
      st.take(by[k], opt); c[k]++;
    }
    return U.shuffle(st.out, r).map(function (q) { return q.id; });
  };

  /* اختبار تشخيصي: سؤالان من كل درس */
  P.diag = function (branch, seed, ctx) {
    var r = U.rng(seed), st = new State(r, ctx);
    B.lessons(branch).forEach(function (l) {
      var by = U.group(B.byLesson[l], function (q) { return q.s; }), ks = U.shuffle(Object.keys(by), r).slice(0, 2);
      ks.forEach(function (s, i) { st.take(st.order(by[s]), { v: i ? 1 : 0, maxImg: 7 }); });
    });
    return U.shuffle(st.out, r).map(function (q) { return q.id; });
  };

  /* اختبار العلاج: أسئلة سابقة حان وقت إعادتها + أسئلة جديدة من أضعف المهارات، من السهل إلى الصعب
     weak = [{key, est}] مرتبة حسب الأولوية، due = [id] */
  P.cure = function (n, weak, due, seed, ctx, weakKinds) {
    var r = U.rng(seed), st = new State(r, ctx), parts = [], old = 0;
    var maxOld = weak.length ? Math.round(n * 0.3) : n;
    due.slice(0, maxOld).forEach(function (id) { var q = B.byId[id]; if (q && !st.ids[id]) { st.add(q); old++; } });
    var m = Math.min(weak.length, Math.max(1, Math.round(n / 5))), rest = n - st.out.length;
    var ws = weak.slice(0, m), w = {}, kinds = null;
    if (weakKinds && weakKinds.length) { kinds = {}; weakKinds.forEach(function (k) { kinds[k] = 1; }); }
    ws.forEach(function (x) { w[x.key] = 1.2 - x.est; });
    var quota = ws.length ? P.quota(w, rest, r) : {};
    ws.forEach(function (x) { if (!quota[x.key] && rest >= m) { var big = Object.keys(quota).sort(function (a, b) { return quota[b] - quota[a]; })[0]; quota[big]--; quota[x.key] = 1; } });
    ws.forEach(function (x) {
      var a = x.key.split('.'), list = st.order(B.byLesson[+a[0]].filter(function (q) { return q.s === +a[1]; })), c = quota[x.key] || 0, got = 0, seq = [0, 1, 1, 2, 1, 2, 2];
      for (var i = 0; i < c; i++) if (st.take(list, { v: seq[Math.min(i, 6)], kinds: kinds && i % 2 ? kinds : null })) got++;
      if (got) parts.push({ key: x.key, n: got });
    });
    return { ids: st.out.map(function (q) { return q.id; }), parts: parts, old: old };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  root.Picker = P;
})(typeof window !== 'undefined' ? window : globalThis);
