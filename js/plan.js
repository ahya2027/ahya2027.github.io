/* الخطة الدراسية: توزيع الدروس والتدريب والمراجعة والامتحانات على أيام الطالب */
(function (root) {
  'use strict';
  var U = root.U || require('./util.js'), B = root.Bank || require('./bank.js');
  var P = { MOCK: 120, MIN: 10 };

  P.TPL = [
    { id: 'w2', name: 'أسبوعان', days: 14, wd: [0, 1, 2, 3, 4, 5, 6], m: 120, note: 'مراجعة مكثفة' },
    { id: 'm1', name: 'شهر', days: 30, wd: [6, 0, 1, 2, 3, 4], m: 90, note: '6 أيام في الأسبوع' },
    { id: 'm2', name: 'شهران', days: 60, wd: [6, 0, 1, 3, 4], m: 60, note: '5 أيام في الأسبوع' },
    { id: 'm3', name: '3 أشهر', days: 90, wd: [6, 1, 3, 4], m: 60, note: '4 أيام في الأسبوع' }
  ];

  P.range = function (l) { var a = B.lesson(l).pages.split('–'); return [+a[0], +(a[1] || a[0])]; };
  function pages(a, b) { return a === b ? '' + a : a + '–' + b; }

  /* الوقت اللازم لكل درس بالدقائق: دراسة، تدريب، مراجعة */
  P.load = function (l, st) {
    var w = B.lesson(l).w;
    return { study: Math.max(20, Math.round(w * (st === 'rev' ? 7 : 15) / 5) * 5), drill: w >= 4 ? 30 : 25, review: 15 };
  };

  P.dates = function (cfg, from) {
    var out = [], d = from || cfg.start, on = {};
    cfg.days.forEach(function (x) { on[x] = 1; });
    for (var i = 0; d < cfg.exam && i < 400; i++, d = U.addDays(d, 1)) if (on[U.parse(d).getDay()]) out.push(d);
    return out;
  };

  /* cfg = {branch,start,exam,days:[0..6],mins,time,lessons:{l:'new'|'rev'|'done'},order:'book'|'weak',extra:[{x,m}]}
     carry = {tasks:[...]} مهام متبقية عند إعادة الجدولة */
  P.make = function (cfg, info) {
    info = info || {};
    var from = info.from && info.from > cfg.start ? info.from : cfg.start;
    var S = P.dates(cfg, from), n = S.length, cap = cfg.mins;
    if (!n) return { err: cfg.exam <= from ? 'date' : 'days' };
    var days = S.map(function (d) { return { d: d, t: [], left: cap }; });

    /* الجزء الأخير للامتحانات التجريبية والمراجعة */
    var fin = n >= 4 ? U.clamp(Math.round(n * 0.2), 1, 10) : n >= 2 ? 1 : 0, study = days.slice(0, n - fin), tail = days.slice(n - fin);
    var put = function (day, t) { t.done = 0; day.t.push(t); day.left -= t.m; };
    tail.forEach(function (day, i) {
      var back = tail.length - 1 - i;
      if (back === 0 && tail.length > 1) { put(day, { k: 'light', m: Math.min(cap, 45) }); return; }
      if (back % 2 === 1 || tail.length === 1) put(day, { k: 'mock', m: P.MOCK });
      else if (i === 0) put(day, { k: 'cure', m: Math.min(30, cap) });
      else { put(day, { k: 'fix', m: Math.min(30, cap) }); if (cap >= 50) put(day, { k: 'cure', m: Math.min(30, cap - 30) }); }
    });
    if (study.length >= 10) { var mid = study[Math.floor(study.length * 0.55)]; mid.t = []; mid.left = 0; put(mid, { k: 'mock', m: P.MOCK }); mid.left = 0; }

    /* نقاط الضعف في آخر جلسة من كل أسبوع */
    var byW = U.group(study.filter(function (x) { return x.left > 0; }), function (x) { return Math.floor(U.diffDays(cfg.start, x.d) / 7); });
    Object.keys(byW).forEach(function (w, i) {
      var g = byW[w]; if (g.length >= 3 && cap >= 45 && (i > 0 || info.has)) { var last = g[g.length - 1]; last.res = 20; last.left -= 20; }
    });

    /* قائمة المهام */
    var ls = B.lessons(cfg.branch).filter(function (l) { return (cfg.lessons[l] || 'new') !== 'done'; }), Q = [];
    if (cfg.order === 'weak' && info.est) ls.sort(function (a, b) { return info.est[a] - info.est[b]; });
    var skip = info.skip || {};
    ls.forEach(function (l) {
      var st = cfg.lessons[l] || 'new', L = P.load(l, st), r = P.range(l), s = skip[l] || {};
      var a = s.p ? s.p + 1 : r[0];
      if (a <= r[1]) Q.push({ k: 'study', l: l, a: a, b: r[1], m: Math.max(15, Math.round(L.study * (r[1] - a + 1) / (r[1] - r[0] + 1) / 5) * 5) });
      if (!s.drill) Q.push({ k: 'drill', l: l, m: L.drill });
      if (!s.review) Q.push({ k: 'review', l: l, m: L.review, gap: 3 });
    });
    (cfg.extra || []).forEach(function (x) { if (!x.done) Q.push({ k: 'extra', x: x.x, m: x.m }); });

    var have = U.sum(study.map(function (x) { return Math.max(0, x.left); })), need = U.sum(Q.map(function (t) { return t.m; }));
    var scale = need > have * 0.96 ? Math.max(0.45, have * 0.96 / need) : 1;
    if (scale < 1) Q.forEach(function (t) { t.m = Math.max(P.MIN, Math.round(t.m * scale / 5) * 5); });

    /* توزيع بالترتيب، والمراجعة بعد 3 أيام على الأقل من التدريب */
    var main = Q.filter(function (t) { return t.k !== 'review'; }), rev = Q.filter(function (t) { return t.k === 'review'; }), at = {}, left = [], i = 0;
    /* توسيع التوزيع على كامل المدة إن كان الوقت أكثر من الحاجة */
    var slack = have - U.sum(Q.map(function (t) { return t.m; })), perDay = scale === 1 && slack > 0 ? Math.max(25, Math.ceil((cap - slack / Math.max(1, study.length) * 0.9) / 5) * 5) : cap;
    var budget = function (day) { return Math.max(0, Math.min(day.left, day.used == null ? perDay : perDay - day.used)); };
    main.forEach(function (t) {
      var rest = t.m, a = t.a, guard = 0;
      while (rest > 0 && guard++ < 60) {
        while (i < study.length && budget(study[i]) < Math.min(P.MIN, rest)) i++;
        if (i >= study.length) { left.push({ k: t.k, l: t.l, x: t.x }); break; }
        var day = study[i], room = Math.floor(budget(day) / 5) * 5, m = Math.min(rest, room);
        if (rest - m > 0 && rest - m < P.MIN) m = rest <= day.left ? rest : m - 5;
        if (t.k !== 'study' && m < rest) { if (day.left >= rest) m = rest; else { i++; continue; } }
        if (m < P.MIN && rest >= P.MIN) { i++; continue; }
        var o = { k: t.k, m: Math.round(m) };
        if (t.l != null) o.l = t.l; if (t.x) o.x = t.x;
        if (t.k === 'study') {
          var np = t.b - a + 1, share = rest <= m ? np : Math.max(1, Math.round(np * m / rest)); if (rest > m && share >= np) share = Math.max(1, np - 1);
          if (np <= 0) { a = t.b; np = 1; share = 1; }
          o.p = pages(a, a + share - 1); a = Math.min(t.b, a + share);
        }
        put(day, o); day.used = (day.used || 0) + o.m; rest -= m; if (t.k === 'drill') at[t.l] = day.d;
      }
    });
    rev.forEach(function (t) {
      if (!at[t.l] && !(skip[t.l] && skip[t.l].drill)) return;
      var ref = at[t.l] || from, ok = null, j;
      for (j = 0; j < study.length; j++) if (U.diffDays(ref, study[j].d) >= t.gap && study[j].left >= t.m) { ok = study[j]; break; }
      if (!ok) for (j = 0; j < tail.length - 1; j++) if (tail[j].t[0].k !== 'mock' && tail[j].left >= t.m) { ok = tail[j]; break; }
      if (ok) put(ok, { k: 'review', l: t.l, m: t.m });
    });
    study.forEach(function (x) { if (x.res) put(x, { k: 'cure', m: 20 }); });
    /* الأيام الخفيفة: اختبار منوّع مما سبقت دراسته */
    var known = Object.keys(at).map(function (l) { return at[l]; }).concat(Object.keys(skip).filter(function (l) { return skip[l].drill; }).map(function () { return from; })).sort();
    study.forEach(function (x) {
      var load = U.sum(x.t.map(function (t) { return t.m; }));
      if (x.left >= 25 && load < cap * 0.6 && known[2] && known[2] < x.d) put(x, { k: 'mix', m: 25 });
    });
    var RANK = { review: 2, extra: 3, mix: 4, cure: 5 };
    days = days.filter(function (x) { return x.t.length; }).map(function (x) {
      return { d: x.d, t: x.t.map(function (t, k) { return [t, k]; }).sort(function (a, b) { return (RANK[a[0].k] || 0) - (RANK[b[0].k] || 0) || a[1] - b[1]; }).map(function (z) { return z[0]; }) };
    });
    return { v: 1, cfg: cfg, days: days, info: { need: need, have: have, scale: scale, left: left, sessions: n, want: Math.ceil(need / 0.96 / Math.max(1, study.length) / 5) * 5 } };
  };

  /* إعادة توزيع المهام غير المنجزة ابتداءً من اليوم، مع إبقاء ما أُنجز في سجله */
  P.shift = function (plan, today, info) {
    var skip = {}, keep = [], cfg = JSON.parse(JSON.stringify(plan.cfg)), extraDone = {};
    plan.days.forEach(function (day) {
      var dn = day.t.filter(function (t) { return t.done; });
      dn.forEach(function (t) {
        if (t.k === 'extra') { extraDone[t.x] = 1; return; }
        if (t.l == null) return;
        var s = skip[t.l] = skip[t.l] || {};
        if (t.k === 'study') { var e = +String(t.p).split('–').pop(); s.p = Math.max(s.p || 0, e); }
        if (t.k === 'drill') s.drill = 1; if (t.k === 'review') s.review = 1;
      });
      if (dn.length) keep.push({ d: day.d, t: dn });
    });
    (cfg.extra || []).forEach(function (x) { if (extraDone[x.x]) x.done = 1; });
    info = info || {};
    var from = today, doneToday = keep.filter(function (k) { return k.d === today; })[0];
    if (doneToday) from = U.addDays(today, 1);
    var np = P.make(cfg, { from: from, skip: skip, est: info.est, has: info.has });
    if (np.err) return np;
    np.days = keep.filter(function (k) { return k.d <= today; }).concat(np.days); np.cfg = cfg;
    return np;
  };

  P.progress = function (plan) {
    var n = 0, d = 0, m = 0, dm = 0; plan.days.forEach(function (x) { x.t.forEach(function (t) { n++; m += t.m; if (t.done) { d++; dm += t.m; } }); });
    return { n: n, done: d, m: m, dm: dm, r: n ? d / n : 0 };
  };
  P.missed = function (plan, today) { var c = 0; plan.days.forEach(function (x) { if (x.d < today) x.t.forEach(function (t) { if (!t.done) c++; }); }); return c; };
  P.day = function (plan, d) { return plan.days.filter(function (x) { return x.d === d; })[0] || null; };
  P.next = function (plan, d) { return plan.days.filter(function (x) { return x.d > d; })[0] || null; };

  P.title = function (t) {
    var L = t.l != null ? B.lesson(t.l).name : '';
    switch (t.k) {
      case 'study': return 'ادرس ' + L;
      case 'drill': return 'تدرّب على ' + L;
      case 'review': return 'راجع ' + L;
      case 'cure': return 'عالج نقاط الضعف';
      case 'mix': return 'اختبار منوّع مما درست';
      case 'mock': return 'امتحان تجريبي كامل';
      case 'fix': return 'راجع أخطاء الامتحان التجريبي';
      case 'light': return 'مراجعة خفيفة قبل الامتحان';
      default: return t.x || 'مهمة';
    }
  };
  P.sub = function (t) {
    switch (t.k) {
      case 'study': return 'الرزمة ص ' + t.p;
      case 'drill': return '20 سؤالًا';
      case 'review': return '10 أسئلة';
      case 'mix': return '20 سؤالًا';
      case 'mock': return '40 سؤالًا';
      case 'cure': return '15 سؤالًا من أضعف مهاراتك';
      case 'fix': return 'من دفتر الأخطاء';
      case 'light': return 'الرسومات والقوانين فقط';
      default: return '';
    }
  };

  /* مواعيد التذكير القادمة */
  P.reminders = function (plan, now, max) {
    var hm = (plan.cfg.time || '17:00').split(':'), out = [];
    plan.days.forEach(function (x) {
      var left = x.t.filter(function (t) { return !t.done; }); if (!left.length || out.length >= (max || 60)) return;
      var d = U.parse(x.d); d.setHours(+hm[0], +hm[1], 0, 0); if (d.getTime() <= now) return;
      var m = U.sum(left.map(function (t) { return t.m; }));
      out.push({ at: d.getTime(), title: 'موعد الدراسة: ' + U.count(m, 'min'), text: left.map(P.title).join('، ') });
    });
    return out;
  };

  /* ملف تقويم يحمل التذكيرات إلى تقويم الهاتف */
  P.ics = function (plan, now) {
    var p = function (x) { return (x < 10 ? '0' : '') + x; };
    var f = function (d) { return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + 'T' + p(d.getHours()) + p(d.getMinutes()) + '00'; };
    var esc = function (s) { return s.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n'); };
    var fold = function (line) { var out = '', b = 0; for (var i = 0; i < line.length; i++) { var c = line.charCodeAt(i), w = c < 128 ? 1 : c < 2048 ? 2 : 3; if (b + w > 73) { out += '\r\n '; b = 1; } out += line[i]; b += w; } return out; };
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ahya 2027//Plan//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:خطة الأحياء'];
    var hm = (plan.cfg.time || '17:00').split(':'), st = new Date(now || Date.now());
    plan.days.forEach(function (x, i) {
      var left = x.t.filter(function (t) { return !t.done; }); if (!left.length) return;
      var d = U.parse(x.d); d.setHours(+hm[0], +hm[1], 0, 0); if (d.getTime() <= st.getTime()) return;
      var m = U.sum(left.map(function (t) { return t.m; })), e = new Date(d.getTime() + m * 6e4);
      L.push('BEGIN:VEVENT', 'UID:ahya-' + x.d + '-' + i + '@plan', 'DTSTAMP:' + f(st), 'DTSTART:' + f(d), 'DTEND:' + f(e), 'SUMMARY:' + esc('أحياء: ' + P.title(left[0]) + (left.length > 1 ? ' و' + (left.length - 1) + ' غيرها' : '')),
        'DESCRIPTION:' + esc(left.map(function (t) { var s = P.sub(t); return P.title(t) + (s ? ' (' + s + ')' : '') + '، ' + U.count(t.m, 'min'); }).join('\n')),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT10M', 'DESCRIPTION:' + esc('موعد دراسة الأحياء بعد 10 دقائق'), 'END:VALARM', 'END:VEVENT');
    });
    L.push('END:VCALENDAR'); return L.map(fold).join('\r\n') + '\r\n';
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  root.Plan = P;
})(typeof window !== 'undefined' ? window : globalThis);
