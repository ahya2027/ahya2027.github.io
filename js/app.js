/* نواة التطبيق: الحالة، التنقل، التشغيل */
(function (root) {
  'use strict';
  var App = { V: {}, S: null, view: 'home', arg: null }, esc = U.esc, ic = UI.ic;
  var DEF = { name: '', branch: '', theme: 'auto', fs: 1 };

  App.load = function () {
    var S = App.S = { prof: Object.assign({}, DEF, Store.get('prof', {})), att: Store.get('att', []), box: Store.get('box', {}), plan: Store.get('plan', null), misc: Store.get('misc', {}), cur: Store.get('cur', null) };
    if (!Array.isArray(S.att)) S.att = [];
    App.dirty();
  };
  App.save = function (k) { if (!Store.set(k, App.S[k]) && Store.ok) UI.toast('ذاكرة المتصفح ممتلئة. احفظ نسخة احتياطية من الإعدادات واحذف الاختبارات القديمة.'); if (k === 'att' || k === 'prof') App.dirty(); };
  App.dirty = function () { App._st = null; App._seen = null; };
  App.branch = function () { return App.S.prof.branch || 'sci'; };
  App.stats = function () { return App._st || (App._st = Stats.build(App.S.att, App.branch())); };
  App.seen = function () { return App._seen || (App._seen = Stats.seen(App.S.att)); };
  App.ctx = function () { return { seen: App.seen(), box: App.S.box }; };
  App.due = function () { return Stats.due(App.S.box, U.ymd(), App.branch()); };
  App.info = function () { var s = App.stats(), e = {}; Object.keys(s.lesson).forEach(function (l) { e[l] = s.lesson[l].n ? s.lesson[l].est : 0.55; }); return { est: e, has: s.n > 0 }; };

  /* التنقل بعلامة بسيطة في العنوان: #home، #lesson-3 */
  App.go = function (v, arg, rep) {
    var h = '#' + v + (arg != null && arg !== '' ? '-' + arg : '');
    if (location.hash === h) return App.render();
    if (rep) location.replace(h); else { App.depth = (App.depth || 0) + 1; location.hash = h; }
  };
  App.back = function (to) {
    if (App.depth > 0) { App.depth--; history.back(); } else App.go(to || 'home', null, true);
  };
  UI.act('back', function (t) { App.back(t.getAttribute('data-to')); });
  UI.act('go', function (t) { App.go(t.getAttribute('data-to'), t.getAttribute('data-arg')); });

  var TABS = [['home', 'الرئيسية', 'home'], ['test', 'اختبار', 'test'], ['weak', 'نقاط الضعف', 'weak'], ['plan', 'الخطة', 'plan'], ['log', 'سجلي', 'log']];
  var PARENT = { lesson: 'home', result: 'log', review: 'log', pdf: 'test', prefs: '', planedit: 'plan', paper: 'log' };
  App.render = function (keep) {
    var h = (location.hash || '#home').slice(1), k = h.indexOf('-'), v = k < 0 ? h : h.slice(0, k), arg = k < 0 ? null : h.slice(k + 1);
    if (!App.S.prof.branch) v = 'start'; else if (!App.V[v] || v === 'start') { v = 'home'; arg = null; }
    if (App.V[App.view] && App.V[App.view].leave && (App.view !== v || App.arg !== arg)) App.V[App.view].leave();
    var same = App.view === v && App.arg === arg && App.shown, y = window.pageYOffset; App.view = v; App.arg = arg; App.shown = true;
    var V = App.V[v], full = V.full, root_ = document.getElementById('app'), html = V.html(arg);
    if (html === false) return;
    root_.className = (V.cls || '') + (full ? ' full' : ''); root_.style.paddingBottom = ''; root_.innerHTML = html;
    var nav = document.getElementById('nav'); nav.hidden = !!full;
    if (!full) nav.innerHTML = TABS.map(function (t) { var on = v === t[0] || PARENT[v] === t[0]; return '<a href="#' + t[0] + '"' + (on ? ' aria-current="page"' : '') + '>' + ic(t[2]) + '<span>' + t[1] + '</span>' + (t[0] === 'weak' && App.due().length ? '<i class="dot" title="أسئلة حان وقت إعادتها"></i>' : '') + '</a>'; }).join('');
    if (V.after) V.after(arg);
    window.scrollTo(0, keep || same ? y : 0);
    if (!same) { var f = root_.querySelector('h1[tabindex]'); if (f) f.focus({ preventScroll: true }); }
  };
  window.addEventListener('hashchange', function () { UI.close(); App.render(); });

  App.theme = function () {
    var t = App.S.prof.theme, r = document.documentElement, host = App.hostTheme;
    var d = t === 'dark' || (t === 'auto' && (host ? host === 'dark' : window.matchMedia && matchMedia('(prefers-color-scheme:dark)').matches));
    App.setting = true; r.setAttribute('data-theme', d ? 'dark' : 'light'); App.setting = false;
    document.body.style.fontSize = [15.5, 16.5, 18.5][App.S.prof.fs] + 'px'; r.style.setProperty('--qz', [18, 19.5, 22.5][App.S.prof.fs] + 'px'); Platform.theme(d);
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = d ? '#10201c' : '#f2f7f5';
  };

  /* زر الرجوع في أندرويد: true = تمت معالجته */
  root.AhyaBack = function () {
    if (UI.zoomed) { UI.zoomed.remove(); UI.zoomed = null; return true; }
    if (UI.open) { UI.close(); return true; }
    if (App.view === 'exam') { App.V.exam.quit(); return true; }
    if (App.view === 'home' || App.view === 'start') return false;
    App.back('home'); return true;
  };
  root.AhyaOpen = function (v) { if (App.S && App.S.prof.branch) App.go(v); };

  App.fetch = function (path, type) {
    var I = root.AHYA_INLINE;
    if (I && I[path] != null) {
      if (type === 'json') return Promise.resolve(typeof I[path] === 'string' ? JSON.parse(I[path]) : I[path]);
      var s = atob(I[path].replace(/^data:[^,]+,/, '')), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return Promise.resolve(u);
    }
    return fetch(path).then(function (r) { if (!r.ok) throw new Error(path + ' ' + r.status); return type === 'json' ? r.json() : r.arrayBuffer().then(function (b) { return new Uint8Array(b); }); });
  };

  App.boot = function () {
    App.load();
    var host = document.documentElement.getAttribute('data-theme'); if (host) App.hostTheme = host;
    App.theme();
    new MutationObserver(function () { if (App.setting) return; var h = document.documentElement.getAttribute('data-theme'); if (h !== App.hostTheme && (h === 'dark' || h === 'light')) { App.hostTheme = h; if (App.S.prof.theme === 'auto') return; App.theme(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (window.matchMedia) { var mm = matchMedia('(prefers-color-scheme:dark)'), ch = function () { if (App.S.prof.theme === 'auto' && !App.hostTheme) App.theme(); }; if (mm.addEventListener) mm.addEventListener('change', ch); else if (mm.addListener) mm.addListener(ch); }
    Promise.all([App.fetch('data/tree.json', 'json'), App.fetch('data/bank.json', 'json')]).then(function (r) {
      Bank.init(r[0], r[1]);
      if (App.S.cur && (!App.S.cur.q || App.S.cur.q.some(function (x) { return !Bank.byId[x[0]]; }))) { App.S.cur = null; App.save('cur'); }
      App.ready = true; if (App.S.plan) App.sync(); App.render();
    }).catch(function (e) {
      document.getElementById('app').innerHTML = '<div class="boot"><h1>لم تُحمَّل الأسئلة</h1><p class="lead">' + (location.protocol === 'file:' ? 'افتح ملف «أحياء 2027» الجاهز للعمل دون إنترنت، أو ارفع مجلد الموقع كاملًا على استضافة.' : 'تأكد من الاتصال ثم أعد المحاولة.') + '</p><p><button class="btn" style="margin-top:14px" onclick="location.reload()">أعد المحاولة</button></p></div>'; if (window.console) console.error(e);
    });
  };
  /* إرسال مواعيد الخطة إلى تذكيرات الهاتف */
  App.sync = function () { var p = App.S.plan; if (!Platform.notify.on) return; if (p && p.cfg.remind && Platform.notify.allowed()) Platform.notify.set(Plan.reminders(p, Date.now(), 60)); else Platform.notify.clear(); };
  root.App = App;
})(window);
