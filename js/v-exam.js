/* شاشة الامتحان والتدريب وورقة الإجابة */
(function () {
  'use strict';
  var esc = U.esc, ic = UI.ic, V = App.V, LET = ['أ', 'ب', 'ج', 'د'], tick = null, last = 0, qAt = 0;

  App.confirmNew = function (f) {
    if (!App.S.cur) return f();
    UI.ask('عندك اختبار لم ينتهِ', 'بدء اختبار جديد يحذف «' + App.S.cur.ttl + '» وإجاباتك فيه.', 'ابدأ الجديد', 'ارجع', true).then(function (y) { if (y) { App.S.cur = null; App.save('cur'); f(); } });
  };
  /* o = {m, ttl, mode, lim, ids, task, before} */
  App.start = function (o, sure) {
    var go = function () {
      if (!o.ids.length) return UI.toast('لا توجد أسئلة لهذا الاختيار');
      var r = U.rng(Date.now());
      App.S.cur = { id: U.uid(), t: Date.now(), m: o.m, ttl: o.ttl, mode: o.mode, lim: o.lim || 0, used: 0, i: 0, task: o.task || null, before: o.before || null,
        q: o.ids.map(function (id) { return [id, -1, 0, null, 0, U.shuffle([0, 1, 2, 3], r).join('')]; }) };
      App.save('cur'); App.go('exam');
    };
    if (sure || !App.S.cur) go(); else App.confirmNew(go);
  };
  var C = function () { return App.S.cur; };

  function markTime() { var c = C(); if (c && c.q[c.i] && qAt) { c.q[c.i][2] += Math.min(6e5, Date.now() - qAt); } qAt = Date.now(); }
  function options(x, q, lock) {
    var ord = x[5] || '0123';
    return '<ul class="op' + (lock ? ' done' : '') + '" role="radiogroup" aria-label="الخيارات">' + ord.split('').map(function (o, i) {
      o = +o; var on = x[1] === o, cls = lock ? (o === q.a ? 'is-ok' : on ? 'is-no' : '') : '';
      return '<li><button role="radio" aria-checked="' + on + '" class="' + cls + '" data-a="pick" data-o="' + o + '"' + (lock ? ' disabled style="color:inherit"' : '') + '><span class="o">' + LET[i] + UI.scrib + '</span><span class="t">' + UI.txt(q.o[o]) + (lock && o === q.a ? '<small class="ok">الإجابة الصحيحة' + (on ? '، وهي إجابتك' : '') + '</small>' : lock && on ? '<small class="bad">إجابتك</small>' : '') + '</span></button></li>';
    }).join('') + '</ul>';
  }
  App.optionsHtml = options;
  function feedback(x, q) {
    var s = Bank.tree.lessons[q.l].sk[q.s], ok = x[1] === q.a;
    return '<div class="fb ' + (ok ? 'ok' : 'no') + '" role="status"><b>' + (ok ? 'إجابة صحيحة' : 'إجابة خاطئة') + '</b>' + (ok ? '' : '<br>راجع «' + esc(s.n) + '» في الرزمة ص ' + s.p + '.') + '</div>';
  }
  function body() {
    var c = C(), x = c.q[c.i], q = Bank.byId[x[0]], lock = c.mode === 'train' && x[1] >= 0;
    return '<div class="q"><p class="qt" id="qt" tabindex="-1">' + UI.txt(q.q) + '</p>' + (q.i ? UI.fig(q.i, true) : '') + '<div id="opz">' + options(x, q, lock) + (lock ? feedback(x, q) : '') + '</div></div>';
  }
  function ticks() { var c = C(); return c.q.map(function (x, i) { var s = i === c.i ? 'c' : x[1] < 0 ? '' : c.mode === 'train' ? (x[1] === Bank.byId[x[0]].a ? 'k' : 'x') : 'd'; return '<i class="' + s + '"></i>'; }).join(''); }
  function sheet() {
    var c = C(), n = c.q.length, rows = Math.ceil(n / 2);
    return '<div class="ans" style="grid-template-rows:repeat(' + rows + ',auto)">' + c.q.map(function (x, i) {
      var ord = x[5], tr = c.mode === 'train' && x[1] >= 0, a = Bank.byId[x[0]].a;
      return '<button data-a="jump" data-i="' + i + '"' + (i === c.i ? ' aria-current="true"' : '') + ' aria-label="السؤال ' + (i + 1) + (x[1] < 0 ? '، دون إجابة' : '') + '"><b>' + (i + 1) + '</b>' + ord.split('').map(function (o, j) { o = +o; return '<i class="' + (tr ? (o === a ? 'k' : o === x[1] ? 'x' : '') : x[1] === o ? 'f' : '') + '">' + LET[j] + '</i>'; }).join('') + (x[4] ? '<u title="للمراجعة"></u>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function done() { return C().q.filter(function (x) { return x[1] >= 0; }).length; }
  function clock() { var c = C(); if (!c.lim) return U.dur(c.used); return U.dur(c.lim - c.used); }
  function foot() {
    var c = C(), x = c.q[c.i], end = c.i === c.q.length - 1;
    return '<div class="wrap">' + (c.mode === 'exam' ? '<button class="ib fl" data-a="flag" aria-pressed="' + !!x[4] + '" aria-label="علّم السؤال للمراجعة">' + ic('flag') + '</button>' : '') + '<button class="btn gh" data-a="prev"' + (c.i ? '' : ' disabled') + '>السابق</button><button class="btn" data-a="' + (end ? 'finish' : 'nextq') + '">' + (end ? (c.mode === 'train' ? 'اعرض النتيجة' : 'سلّم الورقة') : 'التالي') + '</button></div>';
  }
  function left() { var c = C(), n = c.q.length - done(); return n ? 'بقي ' + U.count(n, 'q') : 'أجبت عن الكل'; }

  /* يترك أسفل الصفحة مساحة بارتفاع شريط الأزرار الثابت */
  function pad() { var f = document.getElementById('xf'); if (f && App.view === 'exam') document.getElementById('app').style.paddingBottom = f.offsetHeight + 20 + 'px'; }
  window.addEventListener('resize', pad);

  function draw(focus) {
    var c = C(); markTime();
    document.getElementById('xq').innerHTML = body(); document.getElementById('xf').innerHTML = foot(); document.getElementById('tk').innerHTML = ticks(); pad();
    document.getElementById('sb').textContent = left(); var s = document.getElementById('sd'); if (s && s.offsetParent) s.innerHTML = sheet();
    if (focus) { window.scrollTo(0, 0); var f = document.getElementById('qt'); if (f) f.focus({ preventScroll: true }); }
    var nx = c.q[c.i + 1]; if (nx) { var q = Bank.byId[nx[0]]; if (q.i) { var im = new Image(); im.src = UI.src(q.i); } }
    App.save('cur');
  }

  V.exam = {
    full: true, cls: 'exam',
    html: function () {
      var c = C(); if (!c) { App.go('home', null, true); return false; }
      return '<header class="xt"><div class="wrap"><button class="ib" data-a="quitx" aria-label="خروج" style="margin-right:-10px">' + ic('x') + '</button><span class="clock' + (c.lim && c.lim - c.used < 300 ? ' low' : '') + '" id="ck">' + clock() + '</span><button class="sheetb" data-a="sheet">' + ic('grid') + '<span id="sb">' + left() + '</span></button></div><div class="ticks" id="tk">' + ticks() + '</div></header>' +
        '<div class="wrap xg"><div id="xq">' + body() + '</div><aside class="side pn" id="sd" aria-label="ورقة الإجابة">' + sheet() + '</aside></div><footer class="xb" id="xf">' + foot() + '</footer>';
    },
    after: function () {
      last = qAt = Date.now(); clearInterval(tick); var n = 0; pad();
      tick = setInterval(function () {
        var c = C(); if (!c || App.view !== 'exam') return clearInterval(tick); var now = Date.now();
        if (!document.hidden) c.used += Math.min(2, (now - last) / 1000); last = now;
        var e = document.getElementById('ck'); if (e) { e.textContent = clock(); if (c.lim && c.lim - c.used < 300) e.classList.add('low'); }
        if (c.lim && c.used >= c.lim) { clearInterval(tick); App.finish(true); } else if (++n % 10 === 0) Store.set('cur', c);
      }, 1000);
    },
    leave: function () { clearInterval(tick); if (C()) { markTime(); qAt = 0; App.save('cur'); } },
    quit: function () {
      var c = C(); if (!c) return App.go('home', null, true);
      UI.dialog('<h2>الخروج من ' + (c.m === 'mock' ? 'الامتحان' : 'الاختبار') + '؟</h2><p class="mut">إجاباتك محفوظة، ' + (c.lim ? 'والوقت يتوقف حتى تعود.' : 'وتستطيع إكماله من الشاشة الرئيسية.') + '</p><div class="acts"><button class="btn grow" data-r="out">اخرج وأكمل لاحقًا</button><button class="btn gh grow" data-r="end">' + (c.mode === 'train' ? 'أنهِ واعرض النتيجة' : 'سلّم الورقة الآن') + '</button></div>').then(function (r) { if (r === 'out') App.go('home', null, true); if (r === 'end') App.finish(); });
    }
  };
  document.addEventListener('visibilitychange', function () { if (App.view !== 'exam' || !C()) return; if (document.hidden) { markTime(); qAt = 0; App.save('cur'); } else { last = qAt = Date.now(); } });

  UI.act('quitx', function () { V.exam.quit(); });
  UI.act('pick', function (t) {
    var c = C(); if (!c || App.view !== 'exam') return; var x = c.q[c.i], q = Bank.byId[x[0]], o = +t.getAttribute('data-o');
    if (c.mode === 'train' && x[1] >= 0) return;
    if (x[3] == null) x[3] = o; x[1] = o; markTime();
    var z = document.getElementById('opz');
    if (c.mode === 'train') {
      z.innerHTML = options(x, q, true) + feedback(x, q);
      var gap = z.lastChild.getBoundingClientRect().bottom - document.getElementById('xf').getBoundingClientRect().top; if (gap > -12) window.scrollBy(0, gap + 12);
      if (Platform.kind === 'android' && window.AhyaAndroid.buzz) window.AhyaAndroid.buzz(o === q.a); }
    else { z.querySelectorAll('[role=radio]').forEach(function (b) { b.setAttribute('aria-checked', b === t); }); }
    document.getElementById('tk').innerHTML = ticks(); document.getElementById('sb').textContent = left(); var s = document.getElementById('sd'); if (s.offsetParent) s.innerHTML = sheet(); App.save('cur');
  });
  UI.act('nextq', function () { var c = C(); if (c.i < c.q.length - 1) { markTime(); c.i++; draw(true); } });
  UI.act('prev', function () { var c = C(); if (c.i) { markTime(); c.i--; draw(true); } });
  UI.act('jump', function (t) { var c = C(); markTime(); c.i = +t.getAttribute('data-i'); UI.close(); draw(true); });
  UI.act('flag', function () { var c = C(), x = c.q[c.i]; x[4] = x[4] ? 0 : 1; draw(); });
  UI.act('sheet', function () { UI.dialog('<h2>ورقة الإجابة</h2><p class="mut sm" style="margin-bottom:12px">اضغط أي صف للانتقال إليه.' + (C().mode === 'exam' ? ' النقطة تعني أنك علّمته للمراجعة.' : '') + '</p>' + sheet() + '<div class="acts"><button class="btn grow" data-r="end">' + (C().mode === 'train' ? 'أنهِ واعرض النتيجة' : 'سلّم الورقة') + '</button></div>').then(function (r) { if (r === 'end') askEnd(); }); });
  UI.act('finish', askEnd);
  function askEnd() {
    var c = C(), n = c.q.length - done(); if (c.mode === 'train' && !n) return App.finish();
    var fl = c.q.filter(function (x) { return x[4]; }).length;
    UI.ask(c.mode === 'train' ? 'إنهاء التدريب؟' : 'تسليم الورقة؟', (n ? 'بقي ' + U.count(n, 'q') + ' دون إجابة' + (c.mode === 'exam' ? ' وتُحسب خطأ' : ' ولن تُحسب') + '. ' : 'أجبت عن كل الأسئلة. ') + (fl ? 'علّمت ' + U.count(fl, 'q', true) + ' للمراجعة.' : ''), c.mode === 'train' ? 'اعرض النتيجة' : 'سلّم الآن', 'ارجع للأسئلة').then(function (y) { if (y) App.finish(); });
  }
  document.addEventListener('keydown', function (e) {
    if (App.view !== 'exam' || UI.open || !C() || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = { '1': 0, '2': 1, '3': 2, '4': 3, 'أ': 0, 'ب': 1, 'ج': 2, 'د': 3 }[e.key];
    if (k != null) { var b = document.querySelectorAll('#opz [role=radio]')[k]; if (b) b.click(); } else if (e.key === 'ArrowLeft') UI.on.nextq(); else if (e.key === 'ArrowRight') UI.on.prev();
  });

  /* إنهاء: يسجل المحاولة ويحدّث دفتر الأخطاء والخطة */
  App.finish = function (timeUp) {
    var c = C(); if (!c) return; markTime(); qAt = 0; clearInterval(tick);
    var q = c.q; if (c.mode === 'train') q = q.filter(function (x) { return x[1] >= 0; });
    if (!q.length) { App.S.cur = null; App.save('cur'); UI.toast('لم تُسجَّل أي إجابة'); return App.go('home', null, true); }
    var a = { id: c.id, t: c.t, d: Math.round(c.used), m: c.m, mode: c.mode, ttl: c.ttl, lim: c.lim, q: q.map(function (x) { return [x[0], x[1], Math.round(x[2]), x[3] == null ? x[1] : x[3], x[4], x[5]]; }) };
    if (c.before) a.before = c.before;
    App.record(a, c.task); App.S.cur = null; App.save('cur');
    if (timeUp) UI.toast('انتهى الوقت وسُلّمت الورقة'); App.go('result', a.id, true);
  };
  App.record = function (a, task) {
    var S = App.S; S.att.push(a); if (S.att.length > 400) S.att.shift(); Stats.box(S.box, a, U.ymd()); App.save('att'); App.save('box');
    if (task && S.plan) { var d = S.plan.days.filter(function (x) { return x.d === task[0]; })[0], t = d && d.t[task[1]]; if (t && !t.done) { t.done = Date.now(); App.save('plan'); App.sync(); } }
  };
})();
