/* السجل، تصحيح الورق، الإعدادات */
(function () {
  'use strict';
  var esc = U.esc, ic = UI.ic, V = App.V, LET = ['أ', 'ب', 'ج', 'د'];
  var MN = { mock: 'امتحان تجريبي', custom: 'اختبار', cure: 'علاج', diag: 'تشخيصي', lesson: 'تدريب', skill: 'تدريب', review: 'مراجعة', paper: 'على الورق' };

  /* رسم آخر النتائج: عمود لكل اختبار، والقيمة مكتوبة فوقه */
  function chart(L) {
    var n = L.length, W = 340, H = 168, b = 132, t = 22, w = W / Math.max(n, 6), bw = Math.min(24, w * 0.56);
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="نتائج آخر ' + U.count(n, 'test', true) + ': ' + L.map(function (x) { return U.pct(x.r); }).join('، ') + '"><path d="M0 ' + b + 'H' + W + '" stroke="var(--line)"/>' + L.map(function (x, i) {
      var cx = W - w * (i + 0.5), h = Math.max(3, (b - t) * x.r), y = b - h, d = new Date(x.t);
      return '<a href="#result-' + x.id + '" aria-label="' + esc(x.ttl) + '"><title>' + esc(x.ttl) + '، ' + x.ok + ' من ' + x.n + '</title><rect x="' + (cx - w / 2) + '" y="0" width="' + w + '" height="' + H + '" fill="transparent"/><path d="M' + (cx - bw / 2) + ' ' + b + 'V' + (y + 3) + 'q0-3 3-3h' + (bw - 6) + 'q3 0 3 3V' + b + 'z" fill="var(--pri)"/><text class="v" x="' + cx + '" y="' + (y - 6) + '" text-anchor="middle">' + Math.round(x.r * 100) + '</text><text x="' + cx + '" y="' + (b + 17) + '" text-anchor="middle">' + d.getDate() + '/' + (d.getMonth() + 1) + '</text></a>';
    }).join('') + '</svg>';
  }
  V.log = {
    n: 15,
    html: function () {
      var A = App.S.att.slice().reverse(), P = (App.S.misc.papers || []).filter(function (p) { return !p.done; }), full = App.S.att.filter(function (a) { return a.mode === 'exam' && a.q.length >= 10; }).slice(-10).map(function (a) { var s = Stats.score(a); return { id: a.id, t: a.t, ttl: a.ttl, r: s.r, ok: s.ok, n: s.n }; });
      var head = UI.top('سجلي', false, '<a class="ib" href="#prefs" aria-label="الإعدادات" style="color:inherit">' + ic('gear') + '</a>');
      if (!A.length && !P.length) return head + '<main class="wrap"><section class="pn empty"><h2>لم تقدّم أي اختبار بعد</h2><p>تظهر هنا نتائجك وتطور مستواك، وتستطيع فتح أي اختبار ومراجعة إجاباته.</p><button class="btn" data-a="mock">ابدأ امتحانًا تجريبيًا</button></section></main>';
      return head + '<main class="wrap">' + (full.length > 1 ? '<section><h2 style="margin-bottom:10px">نتائج الامتحانات من 100</h2><div class="pn pad">' + chart(full) + '</div></section>' : '') +
        (P.length ? '<section><h2>أوراق حفظتها PDF</h2><p class="lead" style="margin-bottom:10px">حللت الورقة؟ أدخل إجاباتك لتُصحح وتدخل في نقاط ضعفك.</p><ul class="pn rows">' + P.slice().reverse().slice(0, 8).map(function (p) { return '<li style="display:flex;align-items:center"><button class="rowb" data-a="go" data-to="paper" data-arg="' + p.id + '">' + ic('pdf') + '<span class="g"><b>' + esc(p.ttl) + (p.form ? '، نموذج ' + p.form : '') + '</b><span>' + U.count(p.q.length, 'q') + '، ' + U.dateWords(new Date(p.t)) + '</span></span><span class="lk">صحّحها</span></button><button class="ib" data-a="ppdel" data-id="' + p.id + '" aria-label="احذف">' + ic('trash') + '</button></li>'; }).join('') + '</ul></section>' : '') +
        (A.length ? '<section><h2 style="margin-bottom:10px">كل الاختبارات</h2><ul class="pn rows">' + A.slice(0, V.log.n).map(function (a) { var s = Stats.score(a); return '<li><a class="rowb" href="#result-' + a.id + '"><span class="g"><b>' + esc(a.ttl) + '</b><span>' + (MN[a.m] === a.ttl ? '' : MN[a.m] + '، ') + U.relDay(U.ymd(new Date(a.t))) + (a.d ? '، ' + U.durWords(a.d) : '') + '</span></span><span class="e b" style="color:var(--ink)">' + s.ok + ' من ' + s.n + '</span></a></li>'; }).join('') + '</ul>' + (A.length > V.log.n ? '<button class="lk" data-a="logmore">اعرض المزيد</button>' : '') + '</section>' : '') + '</main>';
    }
  };
  UI.act('logmore', function () { V.log.n += 25; App.render(true); });
  UI.act('ppdel', function (t) { var m = App.S.misc; m.papers = m.papers.filter(function (p) { return p.id !== t.getAttribute('data-id'); }); App.save('misc'); App.render(true); });

  /* ---------- إدخال إجابات الورقة ---------- */
  var ans = {};
  function pp(id) { return (App.S.misc.papers || []).filter(function (p) { return p.id === id; })[0]; }
  V.paper = {
    html: function (id) {
      var p = pp(id); if (!p) { App.go('log', null, true); return false; } if (ans.id !== id) ans = { id: id, a: {} };
      return UI.top('صحّح ورقتك', 'log') + '<main class="wrap"><section><h2>' + esc(p.ttl) + (p.form ? '، نموذج ' + p.form : '') + '</h2><p class="lead">ظلّل هنا الإجابات نفسها التي ظللتها على الورقة.</p></section><section class="pn">' + p.q.map(function (x, i) {
        return '<div class="wk" style="padding:7px 12px;display:flex;align-items:center"><b style="width:38px">' + (i + 1) + '</b>' + LET.map(function (l, j) { return '<button role="radio" aria-checked="' + (ans.a[i] === j) + '" data-a="ppick" data-i="' + i + '" data-j="' + j + '" aria-label="السؤال ' + (i + 1) + ' ' + l + '" style="padding:4px 0;flex:1;display:flex;justify-content:center"><span class="o" style="margin:0">' + l + UI.scrib + '</span></button>'; }).join('') + '</div>';
      }).join('') + '</section><section><button class="btn w" data-a="ppok">صحّح الورقة</button></section></main>';
    }
  };
  UI.act('ppick', function (t) { var i = +t.getAttribute('data-i'), j = +t.getAttribute('data-j'), on = ans.a[i] === j; if (on) delete ans.a[i]; else ans.a[i] = j; t.parentNode.querySelectorAll('[role=radio]').forEach(function (b) { b.setAttribute('aria-checked', !on && b === t); }); });
  UI.act('ppok', function () {
    var p = pp(ans.id), n = Object.keys(ans.a).length; if (!n) return UI.toast('أدخل إجاباتك أولًا');
    var go = function () { var a = { id: U.uid(), t: Date.now(), d: 0, m: 'paper', mode: 'exam', ttl: p.ttl, lim: 0, q: p.q.map(function (x, i) { var c = ans.a[i] == null ? -1 : +x[1][ans.a[i]]; return [x[0], c, 0, c, 0, x[1]]; }) }; App.record(a); p.done = 1; App.S.misc.papers = App.S.misc.papers.filter(function (z) { return !z.done; }); App.save('misc'); ans = {}; App.go('result', a.id, true); };
    if (n < p.q.length) UI.ask('أسئلة دون إجابة', 'بقي ' + U.count(p.q.length - n, 'q') + ' دون إجابة، وتُحسب خطأ.', 'صحّح الآن', 'أكمل الإدخال').then(function (y) { if (y) go(); }); else go();
  });

  /* ---------- الإعدادات ---------- */
  V.prefs = {
    html: function () {
      var p = App.S.prof, rep = App.S.misc.rep || [];
      return UI.top('الإعدادات', 'home') + '<main class="wrap"><section><label class="lab" for="pn">الاسم</label><input class="inp" id="pn" maxlength="40" data-c="pname" value="' + esc(p.name) + '" placeholder="يظهر في التقرير والخطة"></section>' +
        '<section><h2 style="margin-bottom:10px">الفرع</h2>' + UI.seg('pbranch', p.branch, [['sci', 'العلمي'], ['agr', 'الزراعي']]) + '</section>' +
        '<section><h2 style="margin-bottom:10px">حجم الخط</h2>' + UI.seg('pfs', p.fs, [[0, 'صغير'], [1, 'عادي'], [2, 'كبير']]) + '</section>' +
        '<section><h2 style="margin-bottom:10px">المظهر</h2>' + UI.seg('ptheme', p.theme, [['auto', 'حسب الجهاز'], ['light', 'فاتح'], ['dark', 'داكن']]) + '</section>' +
        '<section><h2>بياناتك</h2><p class="lead" style="margin-bottom:12px">' + (Store.ok ? 'نتائجك وخطتك محفوظة على هذا الجهاز فقط. احفظ نسخة احتياطية قبل تغيير الهاتف.' : 'هذا المتصفح يمنع الحفظ، فستضيع نتائجك عند إغلاق الصفحة. استخدم التطبيق أو متصفحًا آخر.') + '</p><div class="acts"><button class="btn gh grow" data-a="bkout">احفظ نسخة احتياطية</button><button class="btn gh grow" data-a="bkin">استرجع نسخة</button><button class="btn dn grow" data-a="wipe">احذف كل بياناتي</button></div><input type="file" id="bkf" accept=".json,application/json" data-c="bkfile" hidden></section>' +
        (rep.length ? '<section><h2>بلاغات الأخطاء</h2><p class="lead" style="margin-bottom:10px">عندك ' + rep.length + ' محفوظة. انسخها وأرسلها لمعلمك.</p><div class="acts"><button class="btn gh" data-a="repcopy">انسخ البلاغات</button><button class="btn gh" data-a="repclr">امسحها</button></div></section>' : '') +
        Site.rows() + '<section><h2>عن التطبيق</h2><p class="by">' + UI.AUTHOR + '</p><p class="lead">' + Bank.q.length + ' سؤالًا اختيارًا من متعدد على الرزمة التعليمية للعلوم الحياتية (العلمي والزراعي)' + ({ android: '، ويعمل دون إنترنت', web: '، ويعمل دون إنترنت بعد فتحه أول مرة', file: '، ويعمل دون إنترنت' }[Platform.kind] || '') + '. الإصدار ' + (window.AHYA_VERSION || '1.0') + '.</p></section></main>';
    }
  };
  UI.act('pname', function (t) { App.S.prof.name = t.value.trim(); App.save('prof'); });
  UI.act('pbranch', function (t) { var v = t.getAttribute('data-v'); if (v === App.S.prof.branch) return; App.S.prof.branch = v; App.save('prof'); App.render(true); UI.toast(App.S.plan ? 'تغيّر الفرع. حدّث الخطة لتناسب الدروس الجديدة.' : 'تغيّر الفرع'); });
  UI.act('pfs', function (t) { App.S.prof.fs = +t.getAttribute('data-v'); App.save('prof'); App.theme(); App.render(true); });
  UI.act('ptheme', function (t) { App.S.prof.theme = t.getAttribute('data-v'); App.save('prof'); App.theme(); App.render(true); });
  UI.act('bkout', function () { Platform.file(Store.backup(), 'نسخة_أحياء_' + U.ymd() + '.json', 'application/json', Platform.share ? 'share' : 'save').then(function (r) { UI.toast(r.ok ? 'حُفظت النسخة الاحتياطية' : r.msg); }); });
  UI.act('bkin', function () { document.getElementById('bkf').click(); });
  UI.act('bkfile', function (t) {
    var f = t.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () {
      UI.ask('استرجاع النسخة؟', 'تحل محل بياناتك الحالية على هذا الجهاز.', 'استرجع', 'إلغاء').then(function (y) { if (!y) return;
        /* نجرّب عرض الصفحات من النسخة قبل اعتمادها، ونعيد البيانات القديمة إن كان الملف تالفًا */
        var old = Store.backup(), ok = Store.restore(String(r.result));
        if (ok) try { App.load(); if (App.S.prof.branch) ['home', 'weak', 'plan', 'log'].forEach(function (v) { App.V[v].html(); }); } catch (e) { ok = false; Store.restore(old); App.load(); }
        if (!ok) return UI.toast('هذا الملف ليس نسخة احتياطية سليمة من التطبيق');
        App.theme(); App.sync(); App.go('home', null, true); App.render(); UI.toast('استُرجعت بياناتك');
      });
    }; r.readAsText(f); t.value = '';
  });
  UI.act('wipe', function () { UI.ask('حذف كل بياناتك؟', 'تُحذف النتائج والخطة ودفتر الأخطاء من هذا الجهاز، ولا يمكن استرجاعها دون نسخة احتياطية.', 'احذف الكل', 'إلغاء', true).then(function (y) { if (y) { Store.clear(); App.load(); App.sync(); App.theme(); App.go('home', null, true); App.render(); } }); });
  UI.act('repcopy', function () {
    var s = App.S.misc.rep.map(function (r) { var q = Bank.byId[r.id]; return r.id + '\n' + (q ? q.q : '') + '\nالبلاغ: ' + r.why + (r.note ? '، ' + r.note : ''); }).join('\n\n');
    Platform.copy(s).then(function (ok) { UI.toast(ok ? 'نُسخت البلاغات' : 'تعذّر النسخ من هذا المتصفح'); });
  });
  UI.act('repclr', function () { App.S.misc.rep = []; App.save('misc'); App.render(true); });
})();
