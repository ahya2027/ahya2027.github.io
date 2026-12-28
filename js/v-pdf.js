/* تجهيز ملف PDF بحجم A4: المعاينة والخيارات والحفظ */
(function () {
  'use strict';
  var esc = U.esc, ic = UI.ic, V = App.V, job = null, doc = null, pg = 0, seq = 0, res = null, cache = {}, FN = ['BioNaskh-Regular', 'BioNaskh-Bold', 'BioReadex-Regular', 'BioReadex-Bold'];
  var DEF = { style: 'deco', color: 'green', cols: 2, size: 1, num: false, key: 'none', sheet: false, fields: true, forms: 1, teacher: '', school: '' };

  /* j = {kind:'exam'|'plan'|'report', title, ids, ord, sel, mock, lim} */
  App.pdf = function (j) { if (j.kind === 'exam' && !j.ids.length) return UI.toast('لا توجد أسئلة لحفظها'); job = j; j.id = U.uid(); pg = 0; App.S.misc.job = j; App.save('misc'); App.go('pdf'); };
  function O() { return App.S.misc.pdf = Object.assign({}, DEF, App.S.misc.pdf || {}); }
  function numOn(o) { return o.num || o.sheet || o.key === 'page'; }

  function loadRes() {
    if (res) return res;
    return (res = Promise.all([App.fetch('data/shape.json', 'json')].concat(FN.map(function (f) { return App.fetch('fonts/' + f + '.ttf', 'bin'); }))).then(function (r) {
      Shape.init(r[0], window.bidi_js); var fonts = {}; FN.forEach(function (f, i) { fonts[f] = r[i + 1]; });
      var L = document.fonts && document.fonts.load ? Promise.all(['400 16px BioNaskh', '700 16px BioNaskh', '400 16px BioReadex', '700 16px BioReadex'].map(function (x) { return document.fonts.load(x, 'أبج'); })).catch(function () {}) : Promise.resolve();
      return L.then(function () { return fonts; });
    }).catch(function (e) { res = null; throw e; }));
  }
  function img(k) {
    if (cache[k]) return cache[k];
    return (cache[k] = new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { delete cache[k]; no(new Error(k)); }; i.src = UI.src(k); }));
  }
  var gcache = {};
  function gray(i, k) {
    if (gcache[k]) return gcache[k]; var c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; var x = c.getContext('2d'); x.drawImage(i, 0, 0);
    try { var d = x.getImageData(0, 0, c.width, c.height), a = d.data; for (var p = 0; p < a.length; p += 4) { var g = a[p] * 0.3 + a[p + 1] * 0.59 + a[p + 2] * 0.11; a[p] = a[p + 1] = a[p + 2] = g; } x.putImageData(d, 0, 0); } catch (e) {} return (gcache[k] = c);
  }

  function forms(o) {
    var n = o.forms, L = ['أ', 'ب', 'ج', 'د'], out = [], base = job.ids.map(function (id, i) { return [id, (job.ord && job.ord[i]) || '0123']; });
    for (var f = 0; f < n; f++) {
      var r = U.rng(parseInt(job.id, 36) % 1e9 + f * 97), list = f ? U.shuffle(base, r).map(function (x) { return [x[0], U.shuffle([0, 1, 2, 3], r).join('')]; }) : base;
      out.push({ name: L[f], items: list.map(function (x) { var q = Bank.byId[x[0]], od = x[1].split('').map(Number); return { id: q.id, ord: x[1], q: q.q, o: od.map(function (k) { return q.o[k]; }), a: od.indexOf(q.a), i: q.i }; }) });
    }
    return out;
  }
  function make() {
    var o = O(), st = { style: o.style, color: o.color, name: App.S.prof.name };
    if (job.kind === 'plan') return Paper.plan(App.S.plan, st, Plan);
    if (job.kind === 'report') return Paper.report(App.stats(), st, Bank);
    var F = forms(o), sub = U.count(job.ids.length, 'q') + (job.lim ? '، المدة ' + (job.lim === 120 ? 'ساعتان' : U.count(job.lim, 'min')) : '');
    var d = Paper.exam({ title: job.title, sub: sub, style: o.style, color: o.color, cols: o.cols, size: [11, 12, 13.5][o.size] - (o.cols === 2 ? 0.5 : 0), num: numOn(o), key: o.key, sheet: o.sheet, teacher: o.teacher, school: o.school, dims: Bank.tree.img, forms: F, fields: o.fields ? [['الاسم', 3], ['الشعبة', 1], ['التاريخ', 1.4], ['العلامة', 1]] : null });
    d.forms = F; return d;
  }

  function refresh() {
    var my = ++seq, box = document.getElementById('pvm'); if (box) box.textContent = 'نجهّز المعاينة…';
    return loadRes().then(function () { return new Promise(function (r) { setTimeout(r, 20); }); }).then(function () { if (my !== seq || App.view !== 'pdf') return; doc = make(); pg = Math.min(pg, doc.pages.length - 1); return paint(my); }).catch(function (e) { if (window.console) console.error(e); var b = document.getElementById('pvm'); if (b) b.textContent = 'تعذّر تجهيز الملف. أعد فتح الصفحة.'; });
  }
  function paint(my) {
    var cv = document.getElementById('pvc'); if (!cv || !doc) return; var ops = doc.pages[pg].ops, bw = O().style === 'bw', ks = {}; ops.forEach(function (o) { if (o[0] === 'i') ks[o[1]] = 1; }); ks = Object.keys(ks);
    return Promise.all(ks.map(function (k) { return img(k).catch(function () { return null; }); })).then(function (L) {
      if (my !== seq) return; var im = {}; ks.forEach(function (k, i) { im[k] = L[i] && bw ? gray(L[i], k) : L[i]; });
      var w = Math.min(cv.parentNode.clientWidth - 28, 420), dpr = Math.min(3, window.devicePixelRatio || 1), s = Math.max(1.5, w * dpr / Pdf.W); cv.width = Math.round(Pdf.W * s); cv.height = Math.round(Pdf.H * s);
      var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.scale(s, s); Pdf.draw(x, ops, doc.stamps, im);
      document.getElementById('pvm').textContent = 'صفحة ' + (pg + 1) + ' من ' + doc.pages.length; document.getElementById('pvp').disabled = pg === 0; document.getElementById('pvn').disabled = pg >= doc.pages.length - 1;
    });
  }

  V.pdf = {
    html: function () {
      job = job || App.S.misc.job; if (!job || (job.kind === 'plan' && !App.S.plan) || (job.kind === 'exam' && job.ids.some(function (id) { return !Bank.byId[id]; }))) { App.go('test', null, true); return false; }
      return UI.top('ملف PDF بحجم A4', 'test') + '<main class="wrap"><div class="pdf"><div class="pv"><canvas id="pvc" width="595" height="842" role="img" aria-label="معاينة الصفحة"></canvas><div class="nv"><button class="ib" id="pvp" data-a="pvp" aria-label="الصفحة السابقة">' + ic('back') + '</button><span id="pvm" class="sm" role="status">نجهّز المعاينة…</span><button class="ib" id="pvn" data-a="pvn" aria-label="الصفحة التالية">' + ic('next') + '</button></div></div><div id="po">' + opts() + '</div></div></main>';
    },
    after: function () { refresh(); },
    leave: function () { seq++; doc = null; gcache = {}; }
  };
  function opts() {
    var o = O(), ex = job.kind === 'exam', C = Paper.COLORS, forced = !o.num && numOn(o);
    var h = '<div class="acts"><button class="btn grow" data-a="psave">' + ic('pdf') + 'احفظ PDF</button>' + (Platform.share ? '<button class="btn gh" data-a="pshare">' + ic('share') + 'شارك</button>' : '') + '</div>' + (Platform.save ? '' : '<p class="note" style="margin-top:12px" id="nosave">حفظ الملفات غير متاح من هذا الرابط. افتح التطبيق أو الموقع لحفظ PDF.</p>') +
      '<div class="field"><h3>التنسيق</h3>' + UI.seg('po_style', o.style, [['deco', 'ملوّن مزخرف'], ['calm', 'ملوّن هادئ'], ['bw', 'أبيض وأسود']]) + '</div>' +
      (o.style !== 'bw' ? '<div class="field"><h3>اللون</h3><div class="cl">' + Object.keys(C).map(function (k) { return '<button data-a="po_color" data-v="' + k + '" aria-pressed="' + (o.color === k) + '" aria-label="' + C[k].name + '" title="' + C[k].name + '" style="background:' + C[k].main + '"></button>'; }).join('') + '</div></div>' : '');
    if (!ex) return h;
    return h + (job.sel ? '<div class="field"><h3>عدد الأسئلة</h3><div class="chips">' + counts().map(function (n) { return '<button class="chip" data-a="po_n" data-v="' + n + '" aria-pressed="' + (job.ids.length === n) + '">' + (n === avail() ? 'كلها: ' + n : n) + '</button>'; }).join('') + '</div><button class="lk" data-a="po_mix">' + ic('redo') + '<span style="margin-right:7px">أسئلة أخرى بالعدد نفسه</span></button></div>' : '') +
      '<div class="field"><label class="lab" for="ptl">العنوان</label><input class="inp" id="ptl" data-c="po_title" maxlength="70" value="' + esc(job.title) + '"></div>' +
      '<div class="field"><h3>الأعمدة</h3>' + UI.seg('po_cols', o.cols, [[1, 'عمود واحد'], [2, 'عمودان (ورق أقل)']]) + '</div><div class="field"><h3>حجم الخط</h3>' + UI.seg('po_size', o.size, [[0, 'صغير'], [1, 'عادي'], [2, 'كبير']]) + '</div>' +
      '<div class="field"><h3>الإجابات</h3>' + UI.seg('po_key', o.key, [['none', 'دون إجابات'], ['page', 'صفحة مستقلة'], ['mark', 'مظللة على السؤال']]) + '</div>' +
      '<div class="field" style="margin-top:14px">' + UI.sw('po_num', numOn(o), 'رقّم الأسئلة', forced ? 'لازم مع ورقة الإجابة أو صفحة الإجابات' : '') + UI.sw('po_sheet', o.sheet, 'أضف ورقة إجابة للتظليل', 'مثل ورقة الامتحان') + UI.sw('po_fields', o.fields, 'خانات الاسم والشعبة والتاريخ والعلامة') + '</div>' +
      '<div class="field"><h3>عدد النماذج</h3>' + UI.seg('po_forms', o.forms, [[1, 'نموذج واحد'], [2, '2'], [3, '3'], [4, '4']]) + '<p class="mut sm" style="margin-top:6px">كل نموذج بترتيب مختلف للأسئلة والخيارات.</p></div>' +
      '<div class="two" style="margin-top:22px"><div><label class="lab" for="ptc">اسم المعلم</label><input class="inp" id="ptc" data-c="po_teacher" maxlength="50" value="' + esc(o.teacher) + '"></div><div><label class="lab" for="psc">المدرسة</label><input class="inp" id="psc" data-c="po_school" maxlength="50" value="' + esc(o.school) + '"></div></div>';
  }
  function avail() { return Bank.find(job.sel, App.ctx()).length; }
  function counts() { var a = avail(), L = [10, 20, 40, 60, 100].filter(function (n) { return n < a; }); if (L.indexOf(job.ids.length) < 0 && job.ids.length < a) L.push(job.ids.length); L.sort(function (x, y) { return x - y; }); if (a <= 400) L.push(a); return L; }
  function set(k, v) { var o = O(); o[k] = v; App.save('misc'); var y = window.pageYOffset; document.getElementById('po').innerHTML = opts(); window.scrollTo(0, y); refresh(); }
  ['style', 'color', 'key'].forEach(function (k) { UI.act('po_' + k, function (t) { set(k, t.getAttribute('data-v')); }); });
  ['cols', 'size', 'forms'].forEach(function (k) { UI.act('po_' + k, function (t) { set(k, +t.getAttribute('data-v')); }); });
  ['sheet', 'fields'].forEach(function (k) { UI.act('po_' + k, function () { set(k, !O()[k]); }); });
  UI.act('po_num', function () { var o = O(); if (!o.num && numOn(o)) return UI.toast('الترقيم لازم حتى تطابق ورقة الإجابة وصفحة الإجابات'); set('num', !o.num); });
  UI.act('po_teacher', function (t) { set('teacher', t.value.trim()); }); UI.act('po_school', function (t) { set('school', t.value.trim()); });
  UI.act('po_title', function (t) { job.title = t.value.trim() || 'أسئلة في الأحياء'; App.S.misc.job = job; App.save('misc'); refresh(); });
  function redraw(n) { job.ids = Picker.spread(Bank.find(job.sel, App.ctx()), n, Date.now(), App.ctx()); job.ord = null; job.id = U.uid(); App.S.misc.job = job; App.save('misc'); pg = 0; document.getElementById('po').innerHTML = opts(); refresh(); }
  UI.act('po_n', function (t) { redraw(+t.getAttribute('data-v')); }); UI.act('po_mix', function () { redraw(job.ids.length); });
  UI.act('pvp', function () { if (pg > 0) { pg--; paint(seq); } }); UI.act('pvn', function () { if (doc && pg < doc.pages.length - 1) { pg++; paint(seq); } });

  function bytesOf(cv, q) { return new Promise(function (ok) { var s = atob(cv.toDataURL('image/jpeg', q).split(',')[1]), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); ok(u); }); }
  function build() {
    return loadRes().then(function (fonts) {
      if (!doc) doc = make(); var bw = O().style === 'bw', ks = {}, images = {}; doc.pages.forEach(function (p) { p.ops.forEach(function (o) { if (o[0] === 'i') ks[o[1]] = 1; }); }); ks = Object.keys(ks);
      var i = 0, step = function () {
        if (i >= ks.length) return Promise.resolve(); var k = ks[i++];
        if (i % 5 === 0) UI.toast('نجهّز الصور: ' + i + ' من ' + ks.length);
        return img(k).then(function (im) {
          var c; if (bw) c = gray(im, k); else { c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); }
          return bytesOf(c, 0.86).then(function (d) { images[k] = { data: d, w: c.width, h: c.height }; });
        }).then(step);
      };
      return step().then(function () { return Pdf.build({ pages: doc.pages, stamps: doc.stamps, title: doc.title, fonts: fonts, images: images }); });
    });
  }
  App.buildPdf = function () { return build(); };
  function keep() {
    if (job.kind !== 'exam' || !numOn(O())) return; var m = App.S.misc; m.papers = (m.papers || []).filter(function (p) { return p.job !== job.id; });
    doc.forms.forEach(function (F) { m.papers.push({ id: U.uid() + F.items.length, job: job.id, t: Date.now(), ttl: job.title, form: doc.forms.length > 1 ? F.name : '', q: F.items.map(function (q) { return [q.id, q.ord]; }) }); });
    m.papers = m.papers.slice(-24); App.save('misc');
  }
  var busy = false;
  function out(how) {
    if (busy) return; busy = true; var b = document.querySelector('[data-a=psave]'); if (b) b.disabled = true; UI.toast('نجهّز الملف…');
    build().then(function (u) { return Platform.file(u, job.title.replace(/[^\u0600-\u06ffA-Za-z0-9 ]/g, '').trim().replace(/ +/g, '_') + '.pdf', 'application/pdf', how); }).then(function (r) { if (!r.ok) return UI.toast(r.msg); keep(); if (how === 'share') return;
        var m = r.msg + (numOn(O()) && job.kind === 'exam' ? '. بعد حلها صحّحها من «سجلي».' : ''); if (!r.id) return UI.toast(m);
        UI.dialog('<h2>الملف جاهز</h2><p class="mut">' + esc(m) + '</p><div class="acts"><button class="btn grow" data-r="open">افتح الملف</button><button class="btn gh grow" data-r="share">شاركه</button></div>').then(function (x) { if (x) Platform.again(r.id, x === 'share').then(function (z) { if (!z.ok) UI.toast(z.msg); }); }); })
      .catch(function (e) { if (window.console) console.error(e); UI.toast('تعذّر إنشاء الملف. قلّل عدد الأسئلة وأعد المحاولة.'); }).then(function () { busy = false; var z = document.querySelector('[data-a=psave]'); if (z) z.disabled = false; });
  }
  UI.act('psave', function () { out('save'); }); UI.act('pshare', function () { out('share'); });
  document.addEventListener('platform', function () { if (App.view === 'pdf' && Platform.save) { var n = document.getElementById('nosave'); if (n) n.remove(); } });
})();
