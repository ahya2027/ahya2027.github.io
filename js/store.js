/* حفظ بيانات الطالب على جهازه فقط */
(function (root) {
  'use strict';
  var PRE = 'ahya27.', mem = {}, ok = true;
  try { root.localStorage.setItem(PRE + 't', '1'); root.localStorage.removeItem(PRE + 't'); } catch (e) { ok = false; }
  var Store = {
    ok: ok, KEYS: ['prof', 'att', 'box', 'plan', 'misc', 'cur'],
    get: function (k, def) {
      try { var s = ok ? root.localStorage.getItem(PRE + k) : mem[k]; return s == null ? def : JSON.parse(s); } catch (e) { return def; }
    },
    set: function (k, v) {
      var s = JSON.stringify(v);
      try { if (ok) { if (v == null) root.localStorage.removeItem(PRE + k); else root.localStorage.setItem(PRE + k, s); } else mem[k] = s; return true; } catch (e) { return false; }
    },
    backup: function () { var o = { app: 'ahya27', v: 1, at: new Date().toISOString() }; Store.KEYS.forEach(function (k) { var x = Store.get(k, null); if (x != null) o[k] = x; }); return JSON.stringify(o); },
    restore: function (txt) {
      var o, safe = { '<': '‹', '>': '›', '"': '”' }; try { o = JSON.parse(txt, function (k, v) { return typeof v === 'string' ? v.replace(/[<>"]/g, function (c) { return safe[c]; }) : v; }); } catch (e) { return false; }
      if (!o || o.app !== 'ahya27' || !Array.isArray(o.att || [])) return false;
      /* لا نقبل من الملف إلا رموزًا وتواريخ بالشكل المتوقع */
      var id = /^[A-Za-z0-9]{1,24}$/, qid = /^[A-Z]{3}-[A-Z0-9]{2,6}$/, day = /^\d{4}-\d\d-\d\d$/, good = function (a) { return a && id.test(a.id) && Array.isArray(a.q) && a.q.every(function (x) { return Array.isArray(x) && qid.test(x[0]); }); };
      o.att = (o.att || []).filter(good).map(function (a) { a.ttl = String(a.ttl || 'اختبار'); return a; });
      if (o.cur && !good(o.cur)) delete o.cur;
      var c = o.plan && o.plan.cfg; if (o.box) Object.keys(o.box).forEach(function (k) { if (!qid.test(k) || !o.box[k]) delete o.box[k]; });
      if (o.plan && !(c && day.test(c.exam) && day.test(c.start) && /^\d\d:\d\d$/.test(c.time) && isFinite(c.mins) && Array.isArray(c.days) && c.lessons && Array.isArray(c.extra) && Array.isArray(o.plan.days) && o.plan.days.every(function (x) { return day.test(x.d) && Array.isArray(x.t); }))) delete o.plan;
      if (o.misc) { delete o.misc.job; delete o.misc.draft; delete o.misc.askrem; delete o.misc.noinst; o.misc.papers = (o.misc.papers || []).filter(function (p) { return p && id.test(p.id) && Array.isArray(p.q) && /^.?$/.test(p.form || ''); }); }
      Store.KEYS.forEach(function (k) { Store.set(k, o[k] == null ? null : o[k]); }); return true;
    },
    clear: function () { Store.KEYS.forEach(function (k) { Store.set(k, null); }); }
  };
  root.Store = Store;
})(window);
