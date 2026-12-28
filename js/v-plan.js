/* الخطة الدراسية: العرض والإعداد */
(function () {
  'use strict';
  var esc = U.esc, ic = UI.ic, V = App.V, D = null, WD = [6, 0, 1, 2, 3, 4, 5], WN = { 6: 'سبت', 0: 'أحد', 1: 'اثنين', 2: 'ثلاثاء', 3: 'أربعاء', 4: 'خميس', 5: 'جمعة' };

  function dayHtml(p, x, today) {
    var m = U.sum(x.t.map(function (t) { return t.m; }));
    return '<div class="day' + (x.d === today ? ' now' : '') + '"><div class="dh"><b>' + U.relDay(x.d) + '</b><span>' + U.count(m, 'min') + '</span></div>' + x.t.map(function (t, i) {
      var s = Plan.sub(t), go = t.done || t.k === 'extra' ? '' : '<button class="go" data-a="tgoto" data-d="' + x.d + '" data-i="' + i + '">' + (t.k === 'study' || t.k === 'light' ? 'افتح' : 'ابدأ') + '</button>';
      return '<div class="tk' + (t.done ? ' dn' : '') + '"><button class="ck" role="checkbox" aria-checked="' + !!t.done + '" data-a="tdone" data-d="' + x.d + '" data-i="' + i + '" aria-label="' + esc(Plan.title(t)) + '"><span class="bx"></span></button><div class="g"><b>' + esc(Plan.title(t)) + '</b><small>' + (s ? s + '، ' : '') + U.count(t.m, 'min') + '</small></div>' + go + '</div>';
    }).join('') + '</div>';
  }

  V.plan = {
    all: false,
    html: function () {
      var p = App.S.plan, today = U.ymd();
      if (!p) return UI.top('الخطة الدراسية') + '<main class="wrap"><section class="pn empty"><h2>لا توجد خطة بعد</h2><p>حدد موعد الامتحان وأيامك في الأسبوع وما بقي عليك من دروس، ونوزّعها مع التدريب والمراجعة والامتحانات التجريبية.</p><button class="btn" data-a="go" data-to="planedit">اعمل خطتي</button></section></main>';
      var g = Plan.progress(p), ms = Plan.missed(p, today), left = Math.max(0, U.diffDays(today, p.cfg.exam)), up = p.days.filter(function (x) { return x.d >= today; }), old = p.days.filter(function (x) { return x.d < today; }), show = V.plan.all ? up : up.slice(0, 7);
      var i = p.info || {}, warn = '';
      if (i.left && i.left.length) { var ls = {}; i.left.forEach(function (t) { if (t.l != null) ls[Bank.lesson(t.l).name] = 1; }); warn = '<section class="note r"><b>الوقت لا يكفي لكل الدروس.</b> لم تتسع الخطة لـ: ' + esc(Object.keys(ls).join('، ')) + '. تحتاج نحو ' + U.count(i.want, 'min') + ' في الجلسة، أو أيامًا أكثر.</section>'; }
      else if (i.scale < 0.95) warn = '<section class="note">الوقت ضيق، فقصّرنا وقت كل درس بنسبة ' + Math.round((1 - i.scale) * 100) + '%. الأفضل ' + U.count(i.want, 'min') + ' في الجلسة.</section>';
      return UI.top('الخطة الدراسية', false, '<button class="ib" data-a="planpdf" aria-label="احفظ الخطة PDF">' + ic('pdf') + '</button><a class="ib" href="#planedit" aria-label="عدّل الخطة" style="color:inherit">' + ic('edit') + '</a>') +
        '<main class="wrap"><section class="pn pad"><div class="sh"><b>' + (left ? 'بقي ' + U.count(left, 'day') + ' على الامتحان' : 'حان موعد الامتحان') + '</b><span class="mut sm">' + U.dateWords(p.cfg.exam, true) + '</span></div><div class="pg"><i style="width:' + Math.round(g.r * 100) + '%"></i></div><p class="mut sm" style="margin-top:7px">أنجزت ' + g.done + ' من ' + g.n + ' مهمة</p></section>' +
        (ms ? '<section class="note"><b>فاتتك ' + (ms === 1 ? 'مهمة واحدة' : ms === 2 ? 'مهمتان' : ms + (ms < 11 ? ' مهام' : ' مهمة')) + '.</b> نعيد توزيعها على الأيام الباقية.<div class="acts" style="margin-top:8px"><button class="btn sm" data-a="pshift">أعد توزيع ما فاتني</button></div></section>' : '') + warn +
        '<section><h2 style="margin-bottom:10px">الأيام القادمة</h2>' + (show.length ? '<div class="pn">' + show.map(function (x) { return dayHtml(p, x, today); }).join('') + '</div>' : '<p class="mut">انتهت أيام الخطة. بالتوفيق في الامتحان.</p>') + (up.length > 7 ? '<button class="lk" data-a="pall">' + (V.plan.all ? 'اعرض الأسبوع فقط' : 'اعرض كل الأيام (' + up.length + ')') + '</button>' : '') + '</section>' +
        '<section><h2>التذكيرات</h2>' + remind(p) + '</section>' +
        (old.length ? '<section><details><summary class="lk" style="cursor:pointer">الأيام السابقة</summary><div class="pn" style="margin-top:8px">' + old.slice().reverse().map(function (x) { return dayHtml(p, x, today); }).join('') + '</div></details></section>' : '') + '</main>';
    }
  };
  function remind(p) {
    if (Platform.notify.on) return UI.sw('premind', p.cfg.remind && Platform.notify.allowed(), 'ذكّرني بموعد الدراسة', 'إشعار الساعة ' + p.cfg.time + ' في أيام الخطة، حتى والتطبيق مغلق');
    return '<p class="lead" style="margin-bottom:12px">نزّل ملف التقويم وافتحه من هاتفك، فيذكّرك تقويم الهاتف قبل كل جلسة بـ10 دقائق (الساعة ' + p.cfg.time + ').</p><button class="btn gh" data-a="pics">' + ic('bell') + 'أضف المواعيد إلى تقويم الهاتف</button>';
  }
  UI.act('premind', function () {
    var p = App.S.plan; if (p.cfg.remind && Platform.notify.allowed()) { p.cfg.remind = false; App.save('plan'); App.sync(); return App.render(true); }
    Platform.notify.ask().then(function (ok) { p.cfg.remind = ok; App.save('plan'); App.sync(); App.render(true); UI.toast(ok ? 'فُعّلت التذكيرات' : 'اسمح بالإشعارات من إعدادات الهاتف ليصلك التذكير'); });
  });
  UI.act('pics', function () { Platform.file(Plan.ics(App.S.plan), 'خطة_الأحياء.ics', 'text/calendar').then(function (r) { UI.toast(r.ok ? 'افتح الملف ليضيف المواعيد إلى التقويم' : r.msg); }); });
  UI.act('planpdf', function () { App.pdf({ kind: 'plan', title: 'خطة دراسة الأحياء' }); });
  UI.act('pall', function () { V.plan.all = !V.plan.all; App.render(true); });
  UI.act('pshift', function () { var n = Plan.shift(App.S.plan, U.ymd(), App.info()); if (n.err) return UI.toast('لم يبقَ أيام كافية قبل الامتحان. عدّل الخطة.'); App.S.plan = n; App.save('plan'); App.sync(); App.render(true); UI.toast('وُزعت المهام على الأيام الباقية'); });
  function task(t) { var d = t.getAttribute('data-d'), i = +t.getAttribute('data-i'), x = Plan.day(App.S.plan, d); return { d: d, i: i, t: x.t[i] }; }
  UI.act('tdone', function (t) { var k = task(t); k.t.done = k.t.done ? 0 : Date.now(); App.save('plan'); App.sync(); App.render(true); });
  UI.act('tgoto', function (el) {
    var k = task(el), t = k.t, id = [k.d, k.i];
    switch (t.k) {
      case 'study': return App.go('lesson', t.l + 1);
      case 'drill': return App.lessonTest(t.l, 20, 'lesson', id);
      case 'review': return App.lessonTest(t.l, 10, 'review', id);
      case 'cure': return App.S.att.length ? App.startCure(15, id) : UI.on.diag();
      case 'mix': var ls = {}; App.S.plan.days.forEach(function (x) { if (x.d <= k.d) x.t.forEach(function (y) { if (y.l != null) ls[y.l] = 1; }); }); var ks = Bank.allKeys(App.branch()).filter(function (z) { return ls[+z.split('.')[0]]; }); return App.start({ m: 'custom', ttl: 'اختبار منوّع', mode: 'train', task: id, ids: Picker.spread(Bank.find({ keys: ks }), 20, Date.now(), App.ctx()) });
      case 'mock': return App.start({ m: 'mock', ttl: 'امتحان تجريبي', mode: 'exam', lim: Picker.MOCK_MIN * 60, task: id, ids: Picker.mock(App.branch(), Date.now(), App.ctx()) });
      case 'fix': var ids = Stats.due(App.S.box, '9999-12-31', App.branch()).slice(0, 20); return ids.length ? App.start({ m: 'review', ttl: 'دفتر الأخطاء', mode: 'train', task: id, ids: ids }) : UI.toast('دفتر الأخطاء فارغ');
      case 'light': return App.start({ m: 'custom', ttl: 'الرسومات والجداول', mode: 'train', task: id, ids: Picker.spread(Bank.find({ keys: Bank.allKeys(App.branch()), kinds: [2, 3] }), 20, Date.now(), App.ctx()) });
    }
  });

  /* ---------- إعداد الخطة ---------- */
  function fresh() {
    var t = U.ymd(), p = App.S.plan, L = {}; if (p) { var c = JSON.parse(JSON.stringify(p.cfg)); if (c.start < t) c.start = t; return c; }
    var st = App.stats(); Bank.lessons(App.branch()).forEach(function (l) { var x = st.lesson[l]; L[l] = x.n >= 6 && x.state === 3 ? 'rev' : 'new'; });
    return { branch: App.branch(), start: t, exam: U.addDays(t, 60), days: [6, 0, 1, 3, 4], mins: 60, time: '17:00', lessons: L, order: 'book', extra: [], remind: false, tpl: 'm2' };
  }
  V.planedit = {
    html: function () {
      D = D || App.S.misc.draft || fresh(); D.branch = App.branch();
      return UI.top(App.S.plan ? 'عدّل الخطة' : 'خطة جديدة', 'plan') + '<main class="wrap" id="pe">' + form() + '</main>';
    },
    leave: function () { D = null; keep(); }
  };
  function form() {
    var ls = Bank.lessons(App.branch()), left = Math.max(0, U.diffDays(D.start, D.exam)), wks = left / 7, n = Plan.dates(D).length;
    return '<section><h2>جداول جاهزة</h2><p class="lead" style="margin-bottom:10px">اختر المدة، ثم عدّل ما تريد.</p><div class="tp">' + Plan.TPL.map(function (t) { return '<button data-a="ptpl" data-v="' + t.id + '" aria-pressed="' + (D.tpl === t.id) + '"><b>' + t.name + '</b><span>' + t.note + '، ' + U.count(t.m, 'min') + '</span></button>'; }).join('') + '</div></section>' +
      '<section><h2 style="margin-bottom:12px">المواعيد</h2><div class="two"><div><label class="lab" for="pst">بداية الخطة</label><input class="inp" type="date" id="pst" data-c="pst" min="' + U.ymd() + '" value="' + D.start + '"></div><div><label class="lab" for="pex">يوم الامتحان</label><input class="inp" type="date" id="pex" data-c="pex" min="' + U.addDays(D.start, 1) + '" value="' + D.exam + '"></div></div><p class="mut sm" style="margin-top:7px">عدّل يوم الامتحان عند إعلان الجدول الرسمي.</p>' +
      '<div class="field"><h3>أيام الدراسة في الأسبوع</h3><div class="wd">' + WD.map(function (d) { return '<button data-a="pwd" data-v="' + d + '" aria-pressed="' + (D.days.indexOf(d) >= 0) + '">' + WN[d] + '</button>'; }).join('') + '</div></div>' +
      '<div class="two" style="margin-top:22px"><div><span class="lab">الوقت في اليوم</span><div class="step" style="width:100%;justify-content:space-between"><button data-a="pmin" data-v="15" aria-label="زيادة">' + ic('plus') + '</button><output>' + D.mins + '</output><button data-a="pmin" data-v="-15" aria-label="إنقاص">' + ic('minus') + '</button></div><p class="mut sm" style="margin-top:4px">دقيقة</p></div><div><label class="lab" for="ptm">موعد البدء</label><input class="inp" type="time" id="ptm" data-c="ptm" value="' + D.time + '"></div></div>' +
      '<p class="note g" style="margin-top:14px">' + (n ? U.count(n, 'sess') + ' في ' + U.count(Math.max(1, Math.round(wks)), 'week', true) + '، مجموعها ' + U.durWords(n * D.mins * 60) + '.' : 'اختر يومًا واحدًا على الأقل، وموعد امتحان بعد البداية.') + '</p></section>' +
      '<section><h2>ما بقي عليك</h2><p class="lead" style="margin-bottom:10px">حدد حالة كل درس. الدرس المنتهي لا يدخل في الخطة.</p><div class="pn">' + ls.map(function (l) { var v = D.lessons[l] || 'new'; return '<div class="ls3"><span>' + esc(Bank.lesson(l).name) + '</span><select class="inp" data-c="pls" data-l="' + l + '" aria-label="' + esc(Bank.lesson(l).name) + '">' + [['new', 'لم أدرسه'], ['rev', 'يحتاج مراجعة'], ['done', 'أنهيته']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>'; }).join('') + '</div>' +
      (App.S.att.length ? '<div class="field"><h3>ترتيب الدروس</h3>' + UI.seg('pord', D.order, [['book', 'ترتيب الرزمة'], ['weak', 'الأضعف أولًا']]) + '</div>' : '') +
      '<div class="field"><h3>مهام أخرى تريد إضافتها</h3>' + (D.extra.length ? '<ul class="pn rows" style="margin-bottom:10px">' + D.extra.map(function (x, i) { return '<li class="ls3"><span>' + esc(x.x) + '، ' + U.count(x.m, 'min') + '</span><button class="ib" data-a="pxdel" data-i="' + i + '" aria-label="احذف">' + ic('trash') + '</button></li>'; }).join('') + '</ul>' : '') +
      '<div style="display:grid;grid-template-columns:minmax(0,1fr) 92px;grid-gap:8px"><input class="inp" id="pxt" maxlength="60" placeholder="مثال: حل أوراق عمل المدرسة" aria-label="اسم المهمة"><input class="inp" id="pxm" type="number" inputmode="numeric" min="10" max="180" step="5" value="30" aria-label="الدقائق"></div><button class="btn gh sm" style="margin-top:10px" data-a="pxadd">أضف المهمة</button></div></section>' +
      '<section><button class="btn w" data-a="pmake"' + (n ? '' : ' disabled') + '>' + (App.S.plan ? 'حدّث الخطة' : 'أنشئ الخطة') + '</button>' + (App.S.plan ? '<button class="btn dn w" style="margin-top:10px" data-a="pdel">احذف الخطة</button>' : '') + '</section>';
  }
  /* المسودة تُحفظ أولًا بأول حتى لا يضيع ما كتبه الطالب إن أُعيد تحميل الصفحة */
  function keep() { if (D) App.S.misc.draft = D; else delete App.S.misc.draft; App.save('misc'); }
  function re() { keep(); var y = window.pageYOffset; document.getElementById('pe').innerHTML = form(); window.scrollTo(0, y); }
  UI.act('ptpl', function (t) { var x = Plan.TPL.filter(function (z) { return z.id === t.getAttribute('data-v'); })[0]; D.tpl = x.id; D.exam = U.addDays(D.start, x.days); D.days = x.wd.slice(); D.mins = x.m; re(); });
  UI.act('pst', function (t) { if (t.value) { D.start = t.value < U.ymd() ? U.ymd() : t.value; if (D.exam <= D.start) D.exam = U.addDays(D.start, 30); D.tpl = ''; re(); } });
  UI.act('pex', function (t) { if (t.value) { D.exam = t.value; D.tpl = ''; re(); } });
  UI.act('ptm', function (t) { if (t.value) { D.time = t.value; keep(); } });
  UI.act('pwd', function (t) { var v = +t.getAttribute('data-v'), i = D.days.indexOf(v); if (i < 0) D.days.push(v); else D.days.splice(i, 1); D.tpl = ''; re(); });
  UI.act('pmin', function (t) { D.mins = U.clamp(D.mins + +t.getAttribute('data-v'), 30, 300); D.tpl = ''; re(); });
  UI.act('pls', function (t) { D.lessons[t.getAttribute('data-l')] = t.value; keep(); });
  UI.act('pord', function (t) { D.order = t.getAttribute('data-v'); re(); });
  UI.act('pxadd', function () { var x = document.getElementById('pxt').value.trim(), m = U.clamp(Math.round((+document.getElementById('pxm').value || 30) / 5) * 5, 10, 180); if (!x) return UI.toast('اكتب اسم المهمة أولًا'); D.extra.push({ x: x, m: m }); re(); });
  UI.act('pxdel', function (t) { D.extra.splice(+t.getAttribute('data-i'), 1); re(); });
  UI.act('pmake', function () {
    var p = Plan.make(D, App.info()); if (p.err) return UI.toast(p.err === 'date' ? 'اختر يوم امتحان بعد بداية الخطة' : 'لا يوجد يوم دراسة قبل الامتحان');
    if (!p.days.length) return UI.toast('كل الدروس منتهية. اترك درسًا واحدًا على الأقل.');
    App.S.plan = p; App.save('plan'); D = null; keep(); App.sync(); V.plan.all = false; App.go('plan', null, true); UI.toast('الخطة جاهزة');
    if (Platform.notify.on && !p.cfg.remind && !App.S.misc.askrem) setTimeout(function () { if (UI.open || !App.S.plan || App.S.plan.cfg.remind) return; App.S.misc.askrem = 1; App.save('misc'); UI.ask('أذكّرك بموعد الدراسة؟', 'يصلك إشعار الساعة ' + p.cfg.time + ' في أيام الخطة فيه مهام اليوم.', 'فعّل التذكيرات', 'لاحقًا').then(function (y) { if (y) UI.on.premind(); }); }, 350);
  });
  UI.act('pdel', function () { UI.ask('حذف الخطة؟', 'تُحذف المهام وعلامات الإنجاز. نتائج اختباراتك تبقى.', 'احذفها', 'إلغاء', true).then(function (y) { if (y) { App.S.plan = null; App.save('plan'); D = null; keep(); App.sync(); App.go('plan', null, true); } }); });
})();
