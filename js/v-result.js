/* النتيجة ومراجعة الإجابات ونقاط الضعف */
(function () {
  'use strict';
  var esc = U.esc, ic = UI.ic, V = App.V;
  function att(id) { return App.S.att.filter(function (a) { return a.id === id; })[0]; }
  function groups(a, f) { var o = {}; a.q.forEach(function (x) { var q = Bank.byId[x[0]]; if (!q) return; var k = f(q), g = o[k] = o[k] || { n: 0, ok: 0 }; g.n++; if (x[1] === q.a) g.ok++; }); Object.keys(o).forEach(function (k) { var r = o[k].ok / o[k].n; o[k].state = r < 0.6 ? 1 : r < 0.8 ? 2 : 3; }); return o; }
  function word(r) { return r >= 0.9 ? 'ممتاز' : r >= 0.8 ? 'جيد جدًا' : r >= 0.65 ? 'جيد' : r >= 0.5 ? 'يحتاج مراجعة' : 'يحتاج علاجًا'; }

  V.result = {
    html: function (id) {
      var a = att(id); if (!a) { App.go('log', null, true); return false; }
      var s = Stats.score(a), T = Bank.tree, L = groups(a, function (q) { return q.l; }), K = groups(a, function (q) { return q.k; }), wrong = s.n - s.ok;
      var prev = App.S.att.filter(function (b) { return b.m === a.m && b.t < a.t && b.q.length === a.q.length; }).pop(), diff = prev ? s.ok - Stats.score(prev).ok : 0;
      var cmp = prev && (a.m === 'mock' || a.m === 'diag') ? (diff > 0 ? '<span class="ok b">أعلى بـ' + diff + ' من المرة السابقة</span>' : diff < 0 ? '<span class="bad b">أقل بـ' + -diff + ' من المرة السابقة</span>' : 'مثل المرة السابقة') : '';
      var ba = '';
      if (a.before) { var st = App.stats(); ba = '<section><h2 style="margin-bottom:10px">قبل العلاج وبعده</h2><div class="pn">' + Object.keys(a.before).map(function (k) { var y = st.skill[k]; if (!y) return ''; var u = Math.round(y.est * 100) - Math.round(a.before[k] * 100); return '<div class="ba"><span><b>' + esc(Bank.skill(k).n) + '</b><br><span class="mut sm">' + UI.STATE[y.state] + '</span></span><span class="n2 ' + (u > 0 ? 'ok' : u < 0 ? 'bad' : '') + '">من ' + U.pct(a.before[k]) + ' إلى ' + U.pct(y.est) + '</span></div>'; }).join('') + '</div></section>'; }
      return UI.top(a.ttl, 'home') + '<main class="wrap"><section class="pn"><div class="score"><div class="big">' + s.ok + '<small>من ' + s.n + '</small></div><div class="g"><b>' + word(s.r) + '، ' + U.pct(s.r) + '</b><br><span class="mut">' + [a.d ? 'الوقت ' + U.durWords(a.d) : '', s.blank ? U.count(s.blank, 'q') + ' دون إجابة' : ''].filter(Boolean).join('، ') + '</span>' + (cmp ? '<br>' + cmp : '') + '</div></div>' +
        '<div class="pad" style="padding-top:0"><div class="strip">' + a.q.map(function (x, i) { var q = Bank.byId[x[0]], ok = q && x[1] === q.a; return '<button data-a="torev" data-id="' + a.id + '" data-i="' + i + '" class="' + (ok ? '' : x[1] < 0 ? 'n' : 'x') + '" aria-label="' + (ok ? 'صحيح' : x[1] < 0 ? 'دون إجابة' : 'خطأ') + '">' + (ok ? ic('check') : x[1] < 0 ? '' : ic('x')) + '</button>'; }).join('') + '</div></div></section>' +
        '<section><div class="acts">' + (wrong ? '<button class="btn grow" data-a="cureatt" data-id="' + a.id + '">عالج أخطاء هذا الاختبار</button>' : '') + '<button class="btn gh grow" data-a="go" data-to="review" data-arg="' + a.id + '">راجع الإجابات</button><button class="btn gh grow" data-a="attpdf" data-id="' + a.id + '">احفظه PDF</button></div></section>' + ba +
        '<div class="cols" style="margin-top:30px"><section><h2 style="margin-bottom:10px">حسب الدرس</h2><div class="pn">' + Object.keys(L).sort(function (x, y) { return L[x].ok / L[x].n - L[y].ok / L[y].n; }).map(function (l) { return UI.bar(T.lessons[l].name, L[l], 'data-a="go" data-to="lesson" data-arg="' + (+l + 1) + '"'); }).join('') + '</div></section><section><h2 style="margin-bottom:10px">حسب نوع السؤال</h2><div class="pn">' + Object.keys(K).sort(function (x, y) { return K[x].ok / K[x].n - K[y].ok / K[y].n; }).map(function (k) { return UI.bar(T.kinds[k], K[k]); }).join('') + '</div></section></div><section><button class="lk bad" data-a="attdel" data-id="' + a.id + '">احذف هذا الاختبار من سجلي</button></section></main>';
    }
  };
  UI.act('attdel', function (t) { UI.ask('حذف هذا الاختبار؟', 'تُحذف نتيجته ولا تُحسب إجاباته في نقاط ضعفك.', 'احذفه', 'إلغاء', true).then(function (y) { if (!y) return; var S = App.S, id = t.getAttribute('data-id'); S.att = S.att.filter(function (a) { return a.id !== id; }); S.box = Stats.rebox(S.att); App.save('att'); App.save('box'); App.go('log', null, true); UI.toast('حُذف الاختبار'); }); });
  UI.act('torev', function (t) { V.review.at = +t.getAttribute('data-i'); V.review.f = 'all'; App.go('review', t.getAttribute('data-id')); });
  UI.act('cureatt', function (t) {
    var a = att(t.getAttribute('data-id')), ks = {}, bad = []; a.q.forEach(function (x) { var q = Bank.byId[x[0]]; if (q && x[1] !== q.a) { ks[Bank.key(q)] = 1; bad.push(q.id); } });
    var st = App.stats(), list = Object.keys(ks).filter(function (k) { return st.skill[k]; }).map(function (k) { return { key: k, est: st.skill[k].est }; }).sort(function (x, y) { return x.est - y.est; });
    startCure(U.clamp(bad.length * 2, 10, 20), list, bad, 'علاج الأخطاء');
  });
  UI.act('attpdf', function (t) { var a = att(t.getAttribute('data-id')); App.pdf({ kind: 'exam', title: a.m === 'mock' ? 'امتحان تجريبي في الأحياء' : a.ttl, ids: a.q.map(function (x) { return x[0]; }), ord: a.q.map(function (x) { return x[5] || '0123'; }), lim: a.m === 'mock' ? 120 : 0 }); });

  /* ---------- مراجعة الإجابات ---------- */
  V.review = {
    f: 'all', at: null,
    html: function (id) {
      var a = att(id); if (!a) { App.go('log', null, true); return false; }
      return UI.top('راجع الإجابات', 'log') + '<main class="wrap"><div id="rvs">' + seg(a) + '</div><div id="rvl" style="margin-top:8px">' + list(a) + '</div></main>';
    },
    after: function () { if (this.at != null) { var e = document.querySelector('[data-r="' + this.at + '"]'); this.at = null; if (e) { e.scrollIntoView(); window.scrollBy(0, -64); } } }
  };
  function cat(x) { var q = Bank.byId[x[0]]; return x[1] === q.a ? 'ok' : x[1] < 0 ? 'none' : 'bad'; }
  function seg(a) {
    var c = { bad: 0, none: 0, flag: 0 }; a.q.forEach(function (x) { var k = cat(x); if (c[k] != null) c[k]++; if (x[4]) c.flag++; });
    var L = [['all', 'الكل ' + a.q.length], ['bad', 'الخطأ ' + c.bad]]; if (c.none) L.push(['none', 'دون إجابة ' + c.none]); if (c.flag) L.push(['flag', 'المعلّمة ' + c.flag]); return UI.seg('rvf', V.review.f, L);
  }
  function list(a) {
    var f = V.review.f, h = a.q.map(function (x, i) {
      var q = Bank.byId[x[0]], k = cat(x); if (f === 'flag' ? !x[4] : f !== 'all' && f !== k) return '';
      var s = Bank.tree.lessons[q.l].sk[q.s];
      return '<article class="rv" data-r="' + i + '"><p class="meta">' + esc(Bank.tree.lessons[q.l].name) + ': ' + esc(s.n) + '، الرزمة ص ' + s.p + '</p><p class="qt">' + UI.txt(q.q) + '</p>' + (q.i ? UI.fig(q.i) : '') + App.optionsHtml(x, q, true) + (x[1] < 0 ? '<p class="sm mut" style="margin-top:8px">تركت هذا السؤال دون إجابة.</p>' : '') + '<button class="lk sm" data-a="report" data-id="' + q.id + '">بلّغ عن خطأ في السؤال</button></article>';
    }).join('');
    return '<div class="still">' + (h || '<p class="mut" style="padding:20px 0">لا توجد أسئلة هنا.</p>') + '</div>';
  }
  UI.act('rvf', function (t) { V.review.f = t.getAttribute('data-v'); var a = att(App.arg); document.getElementById('rvs').innerHTML = seg(a); document.getElementById('rvl').innerHTML = list(a); });
  UI.act('report', function (t) {
    var id = t.getAttribute('data-id'), q = Bank.byId[id];
    UI.dialog('<h2>بلّغ عن خطأ في السؤال</h2><p class="mut">' + esc(q.q.slice(0, 120)) + '</p><div class="field" style="margin-top:14px"><label class="lab" for="rpw">نوع الخطأ</label><select class="inp" id="rpw"><option>الإجابة الصحيحة خطأ</option><option>يوجد أكثر من إجابة صحيحة</option><option>خطأ في الكتابة</option><option>الشكل غير واضح</option><option>السؤال خارج الرزمة</option></select></div><div class="field" style="margin-top:14px"><label class="lab" for="rpt">ملاحظة</label><input class="inp" id="rpt" maxlength="200"></div><div class="acts"><button class="btn grow" data-a="reportok" data-id="' + id + '">احفظ البلاغ</button></div>');
  });
  UI.act('reportok', function (t) { var m = App.S.misc; m.rep = m.rep || []; m.rep.push({ id: t.getAttribute('data-id'), why: document.getElementById('rpw').value, note: document.getElementById('rpt').value.trim(), t: Date.now() }); App.save('misc'); UI.close(); UI.toast('حُفظ البلاغ. انسخ البلاغات من الإعدادات وأرسلها لمعلمك.'); });

  /* ---------- نقاط الضعف ---------- */
  function startCure(n, weak, due, ttl, task) {
    var st = App.stats(), c = Picker.cure(n, weak, due, Date.now(), App.ctx(), st.weakKinds), b = {};
    if (!c.ids.length) return UI.toast('لا توجد أخطاء مسجلة بعد. قدّم اختبارًا أولًا.');
    c.parts.forEach(function (p) { b[p.key] = st.skill[p.key] ? st.skill[p.key].est : 0; }); App.start({ m: 'cure', ttl: ttl || 'علاج نقاط الضعف', mode: 'train', ids: c.ids, before: c.parts.length ? b : null, task: task });
  }
  App.startCure = function (n, task) { startCure(n || 20, App.stats().weak, App.due(), null, task); };
  var N = 20;
  function plan20() { var st = App.stats(), d = App.due(), m = Math.min(st.weak.length, Math.max(1, Math.round(N / 5))), o = Math.min(d.length, st.weak.length ? Math.round(N * 0.3) : N); return { m: m, o: o }; }
  var PT = {
    change: ['swap', function (p) { return 'غيّرت ' + U.count(p.n, 'ans') + ' من صح إلى خطأ' + (p.m ? '، وصححت ' + p.m + ' فقط' : '') + '. لا تغيّر إجابتك إلا إذا وجدت سببًا واضحًا.'; }],
    changeok: ['swap', function (p) { return 'صححت ' + U.count(p.n, 'ans') + ' عند المراجعة. استمر في مراجعة ورقتك قبل التسليم.'; }],
    blank: ['blank', function (p) { return 'تركت ' + U.count(p.n, 'q', true) + ' دون إجابة. علّم السؤال الصعب وارجع إليه قبل التسليم.'; }],
    rush: ['bolt', function (p) { return 'أجبت عن ' + U.count(p.of, 'q', true) + ' في أقل من 8 ثوانٍ، وأخطأت في ' + p.n + ' منها. اقرأ الخيارات الأربعة قبل التظليل.'; }],
    tired: ['tired', function (p) { return 'دقتك في بداية الامتحان ' + U.pct(p.a) + ' وفي ربعه الأخير ' + U.pct(p.b) + '. تدرّب على امتحانات كاملة لتتعود على طول الوقت.'; }],
    basics: ['book', function (p) { return 'أخطأت في ' + p.n + ' من ' + U.count(p.of, 'q', true) + ' من المستوى السهل. ثبّت المفاهيم الأساسية قبل المسائل الصعبة.'; }]
  };
  V.weak = {
    all: false,
    html: function () {
      var st = App.stats(), T = Bank.tree, due = App.due(), box = Object.keys(App.S.box).length;
      if (!st.n) return UI.top('عالج نقاط الضعف') + '<main class="wrap"><section class="pn empty"><h2>لا توجد إجابات بعد</h2><p>قدّم امتحانًا تجريبيًا أو اختبارًا تشخيصيًا. نسجل كل إجابة، وبعد 3 أو 4 اختبارات تظهر نقاط ضعفك بدقة.</p><div class="acts" style="justify-content:center"><button class="btn" data-a="diag">ابدأ الاختبار التشخيصي</button><button class="btn gh" data-a="mock">امتحان تجريبي</button></div></section></main>';
      var p = plan20(), list = V.weak.all ? st.weak : st.weak.slice(0, 6), ex = st.expect;
      var cure = st.weak.length || box ? '<section class="pn pad"><h2>اختبار علاج</h2><p class="lead" style="margin-bottom:12px">' + (st.weak.length ? 'أسئلة جديدة من ' + (p.m === 1 ? 'أضعف مهارة عندك' : 'أضعف ' + U.count(p.m, 'skill') + ' عندك') : '') + (st.weak.length && p.o ? '، و' : '') + (p.o ? U.count(p.o, 'q') + ' أخطأت فيها من قبل' : '') + '، مع الإجابة بعد كل سؤال.</p>' + UI.seg('curen', N, [[10, '10 أسئلة'], [20, '20 سؤالًا'], [30, '30 سؤالًا']]) + '<button class="btn w" style="margin-top:12px" data-a="cure">ابدأ العلاج</button></section>' : '<section class="note g">لا توجد نقاط ضعف في إجاباتك المسجلة. جرّب امتحانًا كاملًا لتغطي مهارات أكثر.</section>';
      return UI.top('عالج نقاط الضعف') + '<main class="wrap"><section><p class="lead" style="margin:0">التشخيص من ' + U.count(st.tests, 'test', true) + ' و' + U.count(st.n, 'ans') + '. ' + (st.tests < 3 ? 'النتائج أولية، وتصير أثبت بعد 3 اختبارات.' : '') + '</p>' + (ex ? '<p style="margin-top:8px"><b>لو قدمت اليوم: بين ' + ex.lo + ' و' + ex.hi + ' من 40.</b> <span class="mut">تقدير من مستواك في كل درس.</span></p>' : '') + '</section>' + cure +
        (st.weak.length ? '<section><div class="sh"><h2>المهارات الأضعف</h2><span class="mut sm">الأهم أولًا</span></div><div class="pn">' + list.map(function (w) {
          var s = Bank.skill(w.key); return '<div class="wk"><div class="hd">' + UI.bb({ n: w.n, state: w.state, sure: w.sure }) + '<div class="g"><b>' + esc(s.n) + '</b><span class="mut sm">' + esc(T.lessons[w.l].name) + '، ص ' + s.p + '<br>' + (w.sure ? '' : 'مؤشر أولي: ') + 'أجبت ' + w.ok + ' من ' + w.n + ' صح</span></div><button class="btn gh sm" data-a="skill10" data-k="' + w.key + '">درّبني</button></div></div>';
        }).join('') + '</div>' + (st.weak.length > 6 ? '<button class="lk" data-a="wkall">' + (V.weak.all ? 'اعرض الأهم فقط' : 'اعرض كل المهارات الضعيفة (' + st.weak.length + ')') + '</button>' : '') + '</section>' : '') +
        (box ? '<section><h2>دفتر الأخطاء</h2><p class="lead" style="margin-bottom:12px">فيه ' + U.count(box, 'q') + (due.length ? '، منها ' + due.length + ' حان وقتها اليوم' : '، ولا شيء منها مستحق اليوم') + '. يعود السؤال بعد يوم ثم 3 أيام ثم أسبوع، ويخرج من الدفتر بعد 3 إجابات صحيحة.</p><div class="acts"><button class="btn gh grow" data-a="duego">' + (due.length ? 'أعد أسئلة اليوم' : 'راجع الدفتر الآن') + '</button><button class="btn gh grow" data-a="boxpdf">احفظ الدفتر PDF</button></div></section>' : '') +
        (st.patterns.length ? '<section><h2 style="margin-bottom:10px">ملاحظات على طريقة حلك</h2><div class="pn">' + st.patterns.map(function (x) { return '<div class="pat">' + ic(PT[x.id][0]) + '<span>' + PT[x.id][1](x) + '</span></div>'; }).join('') + '</div></section>' : '') +
        '<div class="cols" style="margin-top:30px"><section><h2 style="margin-bottom:10px">مستواك في الدروس</h2><div class="pn">' + Object.keys(st.lesson).map(function (l) { return UI.bar(T.lessons[l].name, st.lesson[l], 'data-a="go" data-to="lesson" data-arg="' + (+l + 1) + '"'); }).join('') + '</div></section><section><h2 style="margin-bottom:10px">مستواك في أنواع الأسئلة</h2><div class="pn">' + T.kinds.map(function (k, i) { return UI.bar(k, st.kind[i], 'data-a="kindgo" data-k="' + i + '"'); }).join('') + '</div><button class="btn gh w" style="margin-top:14px" data-a="reportpdf">' + ic('pdf') + 'تقرير مستواك PDF</button></section></div></main>';
    }
  };
  UI.act('curen', function (t) { N = +t.getAttribute('data-v'); App.render(true); });
  UI.act('cure', function () { App.startCure(N); });
  UI.act('wkall', function () { V.weak.all = !V.weak.all; App.render(true); });
  UI.act('kindgo', function (t) { var k = +t.getAttribute('data-k'); App.start({ m: 'custom', ttl: Bank.tree.kinds[k], mode: 'train', ids: Picker.spread(Bank.find({ keys: Bank.allKeys(App.branch()), kinds: [k] }), 15, Date.now(), App.ctx()) }); });
  UI.act('duego', function () { var d = App.due(), ids = (d.length ? d : Stats.due(App.S.box, '9999-12-31', App.branch())).slice(0, 30); App.start({ m: 'review', ttl: 'دفتر الأخطاء', mode: 'train', ids: ids }); });
  UI.act('boxpdf', function () { App.pdf({ kind: 'exam', title: 'دفتر أخطائي في الأحياء', ids: Stats.due(App.S.box, '9999-12-31', App.branch()) }); });
  UI.act('reportpdf', function () { App.pdf({ kind: 'report', title: 'تقرير المستوى في الأحياء' }); });
})();
