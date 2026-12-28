/* البداية، الشاشة الرئيسية، صفحة الدرس */
(function () {
  'use strict';
  var esc = U.esc, ic = UI.ic, V = App.V;

  V.start = {
    full: true,
    html: function () {
      return '<div class="hero"><div class="wrap"><div><h1 tabindex="-1">أحياء 2027</h1><p class="by">' + UI.AUTHOR + '</p><p>أسئلة اختيار من متعدد على الرزمة التعليمية، وامتحانات بنظام 2027، وتشخيص لنقاط ضعفك.</p>' + Site.hero() + '</div>' + omr() + '</div><div class="stitch"></div></div>' +
        '<main class="wrap"><section><h2>اختر فرعك</h2><p class="lead">الفرع يحدد الدروس التي تدخل في امتحانك. تستطيع تغييره من الإعدادات.</p>' +
        '<ul class="pn rows" style="margin-top:14px"><li><button class="rowb" data-a="branch0" data-v="sci">' + ic('test') + '<span class="g"><b>الفرع العلمي</b><span>14 درسًا: كل دروس الرزمة</span></span>' + ic('next') + '</button></li>' +
        '<li><button class="rowb" data-a="branch0" data-v="agr">' + ic('test') + '<span class="g"><b>الفرع الزراعي</b><span>10 دروس: دون الأليلات المتعددة وأجهزة الهيكل والدوران والمناعة</span></span>' + ic('next') + '</button></li></ul></section></main>';
    }
  };
  UI.act('branch0', function (t) { App.S.prof.branch = t.getAttribute('data-v'); App.save('prof'); App.go('home', null, true); App.render(); });

  function omr() {
    var P = [[0, 1, 0, 0], [0, 0, 0, 1], [1, 0, 0, 0], [0, 0, 1, 0], [0, 1, 0, 0]];
    return '<div class="omr" aria-hidden="true">' + P.map(function (r) { return '<span><u></u>' + r.map(function (x) { return '<i' + (x ? ' class="f"' : '') + '></i>'; }).join('') + '</span>'; }).join('') + '</div>';
  }

  function hero() {
    var c = App.S.cur, br = App.branch() === 'agr' ? 'الزراعي' : 'العلمي', h;
    if (c) {
      var done = c.q.filter(function (x) { return x[1] >= 0; }).length;
      h = '<h1>عندك ' + (c.m === 'mock' ? 'امتحان' : 'اختبار') + ' لم ينتهِ</h1><p>' + esc(c.ttl) + ': أجبت عن ' + done + ' من ' + c.q.length + (c.lim ? '، وبقي ' + U.durWords(c.lim - c.used) : '') + '.</p><div class="acts"><button class="btn" data-a="go" data-to="exam">أكمل من حيث توقفت</button><button class="btn gh" data-a="dropcur">احذفه</button></div>';
    } else h = '<h1>امتحان تجريبي بنظام\u00a02027</h1><p>40 سؤالًا من كل دروس الفرع ' + br + '، والوقت ساعتان.</p><div class="acts"><button class="btn" data-a="mock">ابدأ الامتحان</button><button class="btn gh" data-a="go" data-to="test">اختبار على اختيارك</button></div>';
    return '<div class="hero"><div class="wrap"><div>' + h + '</div>' + omr() + '</div><div class="stitch"></div></div>';
  }
  UI.act('dropcur', function () { UI.ask('حذف الاختبار غير المكتمل؟', 'ستُحذف إجاباتك فيه ولن تُحسب في نقاط الضعف.', 'احذفه', 'إلغاء', true).then(function (y) { if (y) { App.S.cur = null; App.save('cur'); App.render(); } }); });

  function today() {
    var p = App.S.plan, d = U.ymd(); if (!p) return '<li><a class="rowb" href="#planedit">' + ic('plan') + '<span class="g"><b>اعمل خطتك الدراسية</b><span>حدد ما بقي عليك وأيامك، ونوزّع الدروس حتى الامتحان</span></span><span class="e">' + ic('next') + '</span></a></li>';
    var x = Plan.day(p, d), ms = Plan.missed(p, d), left = x ? x.t.filter(function (t) { return !t.done; }) : [];
    var sub = x ? (left.length ? left.map(Plan.title).join('، ') : 'أنجزت مهام اليوم كلها') : (Plan.next(p, d) ? 'لا مهام اليوم. الموعد التالي ' + U.relDay(Plan.next(p, d).d) : 'انتهت أيام الخطة');
    if (ms) sub += '. فاتتك ' + (ms === 1 ? 'مهمة واحدة' : ms === 2 ? 'مهمتان' : ms + (ms < 11 ? ' مهام' : ' مهمة'));
    return '<li><a class="rowb" href="#plan">' + ic('plan') + '<span class="g"><b>خطة اليوم</b><span>' + esc(sub) + '</span></span><span class="e">' + ic('next') + '</span></a></li>';
  }

  V.home = {
    html: function () {
      var st = App.stats(), T = Bank.tree, due = App.due().length, sci = App.branch() === 'sci', wk = st.weak.filter(function (w) { return w.state === 1; }).length;
      var top = '<header class="top"><div class="wrap"><div class="logo" style="color:var(--ink)">' + UI.logo + '<span>أحياء 2027<small class="by">' + UI.AUTHOR + '</small></span></div>' + (window.AhyaLink ? AhyaLink.share(ic('share')) : '') + '<a class="ib" href="#prefs" aria-label="الإعدادات" style="color:inherit">' + ic('gear') + '</a></div></header>';
      var acts = '<section><ul class="pn rows">' + (st.n ? '<li><a class="rowb" href="#weak">' + ic('weak') + '<span class="g"><b>عالج نقاط الضعف</b><span>' + (wk ? U.count(wk, 'skill') + ' تحتاج علاجًا' : 'لا توجد مهارات ضعيفة في اختباراتك') + (due ? '، و' + U.count(due, 'q') + ' حان وقت إعادتها' : '') + '</span></span><span class="e">' + ic('next') + '</span></a></li>' :
        '<li><button class="rowb" data-a="diag">' + ic('weak') + '<span class="g"><b>اختبار تشخيصي</b><span>سؤالان من كل درس، ' + U.count(Bank.lessons(App.branch()).length * 2, 'q') + '، لتعرف من أين تبدأ</span></span><span class="e">' + ic('next') + '</span></button></li>') + today() +
        '<li><a class="rowb" href="#test" >' + ic('pdf') + '<span class="g"><b>أسئلة على ورق A4</b><span>اختر الدروس ثم احفظ الأسئلة PDF للطباعة</span></span><span class="e">' + ic('next') + '</span></a></li></ul></section>';
      var map = '<section><div class="sh"><h2>خريطة المنهج</h2><span class="mut sm nw">' + (st.measured ? 'اختبرت ' + st.measured + ' من ' + U.count(st.total, 'skill', true) : U.count(st.total, 'skill')) + '</span></div><div class="pn map">' + T.units.map(function (u) {
        var ls = []; u.ch.forEach(function (c) { c.ls.forEach(function (l) { if (sci || !T.lessons[l].sci) ls.push(l); }); });
        return '<div><div class="un">' + esc(u.name) + ': ' + esc(u.title) + '</div><ul>' + ls.map(function (l) { var L = T.lessons[l]; return '<li><a href="#lesson-' + (l + 1) + '"><span class="nm">' + esc(L.name) + '</span><span class="bs" role="img" aria-label="' + L.sk.map(function (s, i) { return s.n + ': ' + UI.STATE[st.skill[l + '.' + i].state]; }).join('، ') + '">' + L.sk.map(function (s, i) { return UI.bb(st.skill[l + '.' + i]); }).join('') + '</span></a></li>'; }).join('') + '</ul></div>';
      }).join('') + '</div><p class="mut sm" style="margin-top:9px">كل دائرة مهارة في الدرس، وتُظلَّل حسب إجاباتك.</p>' + UI.legend + '</section>';
      return top + hero() + '<main class="wrap">' + Site.bar() + acts + map + '</main>';
    }
  };

  V.lesson = {
    html: function (a) {
      var l = +a - 1, L = Bank.tree.lessons[l]; if (!L) { App.go('home', null, true); return false; }
      var st = App.stats(), x = st.lesson[l] || { n: 0 }, qs = Bank.byLesson[l], kc = {}; qs.forEach(function (q) { kc[q.k] = (kc[q.k] || 0) + 1; });
      var where = ''; Bank.tree.units.forEach(function (u) { u.ch.forEach(function (c) { if (c.ls.indexOf(l) >= 0) where = u.name + '، فصل ' + c.name; }); });
      return UI.top(L.name, 'home') + '<main class="wrap"><section><p class="mut">' + esc(where) + '<br>الرزمة ص ' + L.pages + '، ' + U.count(qs.length, 'q') + '</p>' +
        '<div class="acts" style="margin-top:14px"><button class="btn grow" data-a="lesson20" data-l="' + l + '">تدرّب 20 سؤالًا</button><button class="btn gh grow" data-a="lessonpick" data-l="' + l + '">اختر الأسئلة أو احفظها PDF</button></div></section>' +
        '<section><div class="sh"><h2>مهارات الدرس</h2>' + (x.n ? '<span class="mut sm nw">' + x.ok + ' من ' + x.n + ' صحيحة</span>' : '') + '</div><ul class="pn rows">' + L.sk.map(function (s, i) {
          var k = l + '.' + i, y = st.skill[k] || { n: 0, state: 0 }, c = qs.filter(function (q) { return q.s === i; }).length;
          return '<li><button class="rowb" data-a="skill10" data-k="' + k + '">' + UI.bb(y).replace('class="bb', 'style="width:26px;height:26px;margin-left:13px" class="bb') + '<span class="g"><b>' + esc(s.n) + '</b><span>الرزمة ص ' + s.p + '، ' + (y.n ? 'أجبت ' + y.ok + ' من ' + y.n + ' صح' : U.count(c, 'q')) + '</span></span><span class="e">' + ic('next') + '</span></button></li>';
        }).join('') + '</ul><p class="mut sm" style="margin-top:9px">اضغط أي مهارة لتتدرب عليها 10 أسئلة.</p></section>' +
        '<section><h2 style="margin-bottom:10px">حسب نوع السؤال</h2><ul class="pn rows">' + Bank.tree.kinds.map(function (n, i) { return kc[i] ? '<li><button class="rowb" data-a="kind15" data-l="' + l + '" data-k="' + i + '"><span class="g"><b>' + n + '</b><span>' + U.count(kc[i], 'q') + '</span></span><span class="e">' + ic('next') + '</span></button></li>' : ''; }).join('') + '</ul></section></main>';
    }
  };
  UI.act('lesson20', function (t) { App.lessonTest(+t.getAttribute('data-l'), 20, 'lesson'); });
  UI.act('skill10', function (t) { var k = t.getAttribute('data-k'), s = Bank.skill(k); App.start({ m: 'skill', ttl: s.n, mode: 'train', ids: Picker.spread(Bank.find({ keys: [k] }), 10, Date.now(), App.ctx()) }); });
  UI.act('kind15', function (t) { var l = +t.getAttribute('data-l'), k = +t.getAttribute('data-k'); App.start({ m: 'lesson', ttl: Bank.lesson(l).name + ': ' + Bank.tree.kinds[k], mode: 'train', ids: Picker.spread(Bank.find({ keys: Bank.lesson(l).sk.map(function (s, i) { return l + '.' + i; }), kinds: [k] }), 15, Date.now(), App.ctx()) }); });
  UI.act('lessonpick', function (t) { var l = +t.getAttribute('data-l'); App.S.misc.b = Object.assign(App.V.test.def(), App.S.misc.b || {}, { keys: Bank.lesson(l).sk.map(function (s, i) { return l + '.' + i; }) }); App.save('misc'); App.V.test.open = {}; App.go('test'); });
  App.lessonTest = function (l, n, m, task) {
    App.start({ m: m, ttl: (m === 'review' ? 'مراجعة ' : '') + Bank.lesson(l).name, mode: 'train', task: task, ids: Picker.spread(Bank.find({ keys: Bank.lesson(l).sk.map(function (s, i) { return l + '.' + i; }) }), n, Date.now(), App.ctx()) });
  };
  UI.act('diag', function () { App.start({ m: 'diag', ttl: 'اختبار تشخيصي', mode: 'exam', lim: 0, ids: Picker.diag(App.branch(), Date.now(), App.ctx()) }); });
})();
