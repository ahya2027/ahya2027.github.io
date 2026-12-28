/* بنك الأسئلة: التحميل والفهرسة والتصفية */
(function (root) {
  'use strict';
  var B = { tree: null, q: [], byId: {}, byLesson: [], ready: false };

  /* قالب السؤال: النص دون الأرقام والرموز، لمنع تكرار الفكرة نفسها في الاختبار الواحد */
  B.tpl = function (s) {
    return s.replace(/[\u200e\u200f]/g, '').replace(/[A-Za-z0-9\u1d2c-\u1d48\u02b3\u02b7\u207a\u207b\u207f\u2080-\u2089\u2032°%/:.,()×•→+\-–]+/g, '').replace(/\s+/g, ' ').trim();
  };

  B.init = function (tree, rows) {
    B.tree = tree; B.q = rows; B.byId = {}; B.byLesson = tree.lessons.map(function () { return []; });
    rows.forEach(function (q) { B.byId[q.id] = q; B.byLesson[q.l].push(q); q.t = B.tpl(q.q); });
    B.keys = [];
    tree.lessons.forEach(function (L, l) { L.sk.forEach(function (s, i) { B.keys.push(l + '.' + i); }); });
    B.ready = true; return B;
  };

  /* الدروس المطلوبة للفرع: الزراعي يستثني الدروس المقررة على العلمي فقط */
  B.lessons = function (branch) {
    var out = [];
    B.tree.lessons.forEach(function (L, i) { if (branch !== 'agr' || !L.sci) out.push(i); });
    return out;
  };
  B.allKeys = function (branch) {
    var ok = {}; B.lessons(branch).forEach(function (l) { ok[l] = 1; });
    return B.keys.filter(function (k) { return ok[+k.split('.')[0]]; });
  };
  /* وزن كل درس في الامتحان، تقدير من حجم الدرس في الرزمة */
  B.share = function (branch) {
    var ls = B.lessons(branch), t = 0, o = {};
    ls.forEach(function (l) { t += B.tree.lessons[l].w; });
    ls.forEach(function (l) { o[l] = B.tree.lessons[l].w / t; });
    return o;
  };
  B.skill = function (key) { var a = key.split('.'); return B.tree.lessons[+a[0]].sk[+a[1]]; };
  B.lesson = function (l) { return B.tree.lessons[l]; };
  B.key = function (q) { return q.l + '.' + q.s; };

  /* f = {keys:[..], kinds:[..], levels:[..], src:'all'|'new'|'wrong'} */
  B.find = function (f, ctx) {
    var ks = {}, kd = {}, lv = {}, seen = (ctx && ctx.seen) || {}, box = (ctx && ctx.box) || {};
    (f.keys || []).forEach(function (k) { ks[k] = 1; });
    (f.kinds || []).forEach(function (k) { kd[k] = 1; });
    (f.levels || []).forEach(function (k) { lv[k] = 1; });
    var ak = !(f.kinds && f.kinds.length), al = !(f.levels && f.levels.length);
    return B.q.filter(function (q) {
      if (!ks[q.l + '.' + q.s]) return false;
      if (!ak && !kd[q.k]) return false;
      if (!al && !lv[q.v]) return false;
      if (f.src === 'new' && seen[q.id]) return false;
      if (f.src === 'wrong' && !box[q.id]) return false;
      return true;
    });
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = B;
  root.Bank = B;
})(typeof window !== 'undefined' ? window : globalThis);
