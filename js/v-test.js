/* إنشاء اختبار: وحدة أو فصل أو درس أو مهارة، ونوع الأسئلة ومستواها */
(function () {
  'use strict';
  var esc = U.esc, ic = UI.ic, V = App.V, T;

  function def() { return { keys: [], kinds: [], levels: [], src: 'all', n: 20, mode: 'train', time: 0 }; }
  function B() { var m = App.S.misc; m.b = Object.assign(def(), m.b || {}); var ok = {}; Bank.allKeys(App.branch()).forEach(function (k) { ok[k] = 1; }); m.b.keys = m.b.keys.filter(function (k) { return ok[k]; }); return m.b; }
  function pool(b, over) { return Bank.find(Object.assign({}, b, over || {}), App.ctx()); }
  function keysOf(ls) { var o = []; ls.forEach(function (l) { T.lessons[l].sk.forEach(function (s, i) { o.push(l + '.' + i); }); }); return o; }
  function state(ks, on) { var c = 0; ks.forEach(function (k) { if (on[k]) c++; }); return !c ? 'false' : c === ks.length ? 'true' : 'mixed'; }
  function allowed(ls) { var a = Bank.lessons(App.branch()); return ls.filter(function (l) { return a.indexOf(l) >= 0; }); }

  function node(cls, id, name, ks, on, sub, exp, open) {
    return '<div class="tn ' + cls + '"><button class="cb" role="checkbox" aria-checked="' + state(ks, on) + '" data-a="tcheck" data-id="' + id + '" aria-label="' + esc(name) + '"><span class="bx"></span></button>' +
      '<button class="nm" data-a="' + (exp ? 'topen' : 'tcheck') + '" data-id="' + id + '">' + esc(name) + (sub ? '<small>' + sub + '</small>' : '') + '</button>' + (exp ? '<button class="ex" data-a="topen" data-id="' + id + '" aria-expanded="' + !!open + '" aria-label="عرض التفاصيل">' + ic('down') + '</button>' : '') + '</div>';
  }
  function tree(b) {
    var on = {}, O = V.test.open; b.keys.forEach(function (k) { on[k] = 1; });
    return '<ul class="tree pn">' + T.units.map(function (u, ui) {
      var ul = allowed([].concat.apply([], u.ch.map(function (c) { return c.ls; }))), uo = O['u' + ui] !== false;
      return '<li>' + node('u', 'u' + ui, u.name + ': ' + u.title, keysOf(ul), on, '', true, uo) + (uo ? u.ch.map(function (c, ci) {
        var cl = allowed(c.ls), id = 'c' + ui + '_' + ci; if (!cl.length) return '';
        var body = cl.map(function (l) {
          var L = T.lessons[l], lo = O['l' + l];
          return node('l', 'l' + l, L.name, keysOf([l]), on, 'ص ' + L.pages, true, lo) + (lo ? L.sk.map(function (s, i) { return node('s', 's' + l + '.' + i, s.n, [l + '.' + i], on, '', false); }).join('') : '');
        }).join('');
        return c.ls.length > 1 ? node('c', id, 'فصل ' + c.name, keysOf(cl), on, '', false) + body : body;
      }).join('') : '') + '</li>';
    }).join('') + '</ul>';
  }
  function ksOf(id) {
    if (id[0] === 'u') return keysOf(allowed([].concat.apply([], T.units[+id.slice(1)].ch.map(function (c) { return c.ls; }))));
    if (id[0] === 'c') { var a = id.slice(1).split('_'); return keysOf(allowed(T.units[+a[0]].ch[+a[1]].ls)); }
    if (id[0] === 'l') return keysOf([+id.slice(1)]);
    return [id.slice(1)];
  }

  function opts(b) {
    var any = b.keys.length, kc = {}, lc = {}; pool(b, { kinds: [] }).forEach(function (q) { kc[q.k] = (kc[q.k] || 0) + 1; }); pool(b, { levels: [] }).forEach(function (q) { lc[q.v] = (lc[q.v] || 0) + 1; });
    var chip = function (a, v, on, t, c) { return '<button class="chip" data-a="' + a + '" data-v="' + v + '" aria-pressed="' + on + '"' + (any && !c && !on ? ' disabled' : '') + '>' + esc(t) + (any ? '<em>' + (c || 0) + '</em>' : '') + '</button>'; };
    return '<div class="field"><h3>نوع الأسئلة</h3><div class="chips"><button class="chip" data-a="tkind" data-v="" aria-pressed="' + !b.kinds.length + '">كل الأنواع</button>' + T.kinds.map(function (n, i) { return chip('tkind', i, b.kinds.indexOf(i) >= 0, n, kc[i]); }).join('') + '</div></div>' +
      '<div class="field"><h3>المستوى</h3><div class="chips"><button class="chip" data-a="tlev" data-v="" aria-pressed="' + !b.levels.length + '">كل المستويات</button>' + T.levels.map(function (n, i) { return chip('tlev', i, b.levels.indexOf(i) >= 0, n, lc[i]); }).join('') + '</div></div>' +
      '<div class="field"><h3>الأسئلة التي تدخل</h3>' + UI.seg('tsrc', b.src, [['all', 'كلها'], ['new', 'لم تظهر لي'], ['wrong', 'أخطأت فيها']]) + '</div>' +
      '<div class="field"><h3>عدد الأسئلة</h3><div style="display:flex;align-items:center;flex-wrap:wrap"><div class="step" style="margin:4px 0 4px 12px"><button data-a="tn" data-v="5" aria-label="زيادة">' + ic('plus') + '</button><output>' + b.n + '</output><button data-a="tn" data-v="-5" aria-label="إنقاص">' + ic('minus') + '</button></div><div class="chips" style="margin:0">' + [10, 20, 40, 60].map(function (n) { return '<button class="chip" data-a="tset" data-v="' + n + '" aria-pressed="' + (b.n === n) + '">' + n + '</button>'; }).join('') + '</div></div></div>' +
      '<div class="field"><h3>طريقة الحل</h3>' + UI.seg('tmode', b.mode, [['train', 'تدريب: الإجابة بعد كل سؤال'], ['exam', 'امتحان: الإجابات في النهاية']]) + '</div>' +
      (b.mode === 'exam' ? '<div class="field"><h3>الوقت</h3>' + UI.seg('ttime', b.time, [[0, 'دون وقت'], [2, 'دقيقتان للسؤال'], [3, '3 دقائق للسؤال']]) + '<p class="mut sm" style="margin-top:7px">3 دقائق للسؤال هو معدل امتحان 2027.</p></div>' : '');
  }
  function bar(b) {
    var c = b.keys.length ? pool(b).length : 0, n = Math.min(c, b.n);
    return '<div class="wrap"><div class="g">' + (!b.keys.length ? 'اختر درسًا أو أكثر' : c ? '<b>' + U.count(n, 'q') + '</b><br><span class="mut sm">من ' + c + ' متاحة</span>' : 'لا أسئلة بهذه الشروط') + '</div><button class="btn gh sm" data-a="tpdf"' + (c ? '' : ' disabled') + '>PDF</button><button class="btn sm" data-a="tgo"' + (c ? '' : ' disabled') + '>ابدأ الاختبار</button></div>';
  }
  function upd(parts) { var b = B(); App.save('misc'); if (parts.indexOf('t') >= 0) document.getElementById('tree').innerHTML = tree(b); document.getElementById('topt').innerHTML = opts(b); document.getElementById('tbar').innerHTML = bar(b); }

  V.test = {
    cls: 'haste', open: {}, def: def,
    html: function () {
      T = Bank.tree; var b = B(), many = b.keys.length === Bank.allKeys(App.branch()).length;
      return UI.top('اختبار') + '<main class="wrap"><section><ul class="pn rows"><li><button class="rowb" data-a="mock">' + ic('clock') + '<span class="g"><b>امتحان تجريبي بنظام 2027</b><span>40 سؤالًا في ساعتين من كل الدروس</span></span><span class="e">' + ic('next') + '</span></button></li><li><button class="rowb" data-a="diag">' + ic('weak') + '<span class="g"><b>اختبار تشخيصي</b><span>سؤالان من كل درس، دون وقت</span></span><span class="e">' + ic('next') + '</span></button></li></ul></section>' +
        '<section><div class="sh"><h2>اختبار على اختيارك</h2><button class="lk nw" data-a="tall">' + (many ? 'ألغِ التحديد' : 'حدد كل الدروس') + '</button></div><p class="lead" style="margin:-4px 0 12px">حدد وحدة أو فصلًا أو درسًا، أو افتح الدرس وحدد مهارة منه.</p><div id="tree">' + tree(b) + '</div><div id="topt">' + opts(b) + '</div></section></main><div class="bar" id="tbar">' + bar(b) + '</div>';
    }
  };
  UI.act('tcheck', function (t) {
    var b = B(), ks = ksOf(t.getAttribute('data-id')), on = {}; b.keys.forEach(function (k) { on[k] = 1; });
    var full = state(ks, on) === 'true'; ks.forEach(function (k) { if (full) delete on[k]; else on[k] = 1; });
    b.keys = Bank.keys.filter(function (k) { return on[k]; }); upd('t'); refocus(t);
  });
  UI.act('topen', function (t) { var id = t.getAttribute('data-id'), O = V.test.open; O[id] = id[0] === 'u' ? O[id] === false : !O[id]; upd('t'); refocus(t); });
  function refocus(t) { if (!document.body.classList.contains('kbd')) return; var e = document.querySelector('#tree [data-a="' + t.getAttribute('data-a') + '"][data-id="' + t.getAttribute('data-id') + '"]'); if (e) e.focus(); }
  UI.act('tall', function (t) { var b = B(), a = Bank.allKeys(App.branch()); b.keys = b.keys.length === a.length ? [] : a; t.textContent = b.keys.length ? 'ألغِ التحديد' : 'حدد كل الدروس'; upd('t'); });
  function tog(arr, v) { var i = arr.indexOf(v); if (i < 0) arr.push(v); else arr.splice(i, 1); }
  UI.act('tkind', function (t) { var b = B(), v = t.getAttribute('data-v'); if (v === '') b.kinds = []; else tog(b.kinds, +v); upd(''); });
  UI.act('tlev', function (t) { var b = B(), v = t.getAttribute('data-v'); if (v === '') b.levels = []; else tog(b.levels, +v); upd(''); });
  UI.act('tsrc', function (t) { B().src = t.getAttribute('data-v'); upd(''); });
  UI.act('tmode', function (t) { B().mode = t.getAttribute('data-v'); upd(''); });
  UI.act('ttime', function (t) { B().time = +t.getAttribute('data-v'); upd(''); });
  UI.act('tn', function (t) { var b = B(); b.n = U.clamp(b.n + +t.getAttribute('data-v'), 5, 200); upd(''); });
  UI.act('tset', function (t) { B().n = +t.getAttribute('data-v'); upd(''); });

  /* اسم الاختبار من الدروس المختارة */
  App.titleOf = function (keys) {
    var by = {}, T = Bank.tree; keys.forEach(function (k) { var l = +k.split('.')[0]; (by[l] = by[l] || []).push(k); }); var ls = Object.keys(by).map(Number);
    if (keys.length === 1) return Bank.skill(keys[0]).n;
    if (keys.length === Bank.allKeys(App.branch()).length) return 'كل الدروس';
    if (ls.length === 1) return T.lessons[ls[0]].name;
    var hit = null; T.units.forEach(function (u) { var a = allowed([].concat.apply([], u.ch.map(function (c) { return c.ls; }))); if (a.length === ls.length && a.every(function (l) { return by[l] && by[l].length === T.lessons[l].sk.length; })) hit = u.name; u.ch.forEach(function (c) { var d = allowed(c.ls); if (d.length > 1 && d.length === ls.length && d.every(function (l) { return by[l] && by[l].length === T.lessons[l].sk.length; })) hit = 'فصل ' + c.name; }); });
    if (hit) return hit; if (ls.length === 2) return T.lessons[ls[0]].name + ' و' + T.lessons[ls[1]].name;
    return 'اختبار من ' + U.count(ls.length, 'lesson', true);
  };
  function chosen(b) { var ids = Picker.spread(pool(b), b.n, Date.now(), App.ctx()), t = App.titleOf(b.keys); if (b.kinds.length === 1 && b.keys.length > 1) t += ': ' + Bank.tree.kinds[b.kinds[0]]; return { ids: ids, ttl: t }; }
  UI.act('tgo', function () { var b = B(), c = chosen(b); App.start({ m: 'custom', ttl: c.ttl, mode: b.mode, lim: b.mode === 'exam' ? b.time * 60 * c.ids.length : 0, ids: c.ids }); });
  UI.act('tpdf', function () { var b = B(), c = chosen(b); App.pdf({ kind: 'exam', title: c.ttl, ids: c.ids, sel: { keys: b.keys, kinds: b.kinds, levels: b.levels, src: b.src } }); });
  UI.act('mock', function () {
    var g = App.branch(); App.confirmNew(function () {
      UI.dialog('<h2>امتحان تجريبي بنظام 2027</h2><p class="mut">40 سؤالًا بأربعة خيارات، والوقت ساعتان. تستطيع ترك سؤال والعودة إليه من ورقة الإجابة، ويُحفظ تقدمك إن أُغلق التطبيق.</p><p class="mut sm" style="margin-top:8px">توزيع الأسئلة على الدروس تقديري حسب حجم كل درس في الرزمة.</p><div class="acts"><button class="btn grow" data-r="go">ابدأ الآن</button><button class="btn gh grow" data-r="pdf">احفظه PDF</button></div>').then(function (r) {
        if (!r) return; var ids = Picker.mock(g, Date.now(), App.ctx());
        if (r === 'pdf') App.pdf({ kind: 'exam', title: 'امتحان تجريبي في الأحياء', ids: ids, mock: true, lim: 120 }); else App.start({ m: 'mock', ttl: 'امتحان تجريبي', mode: 'exam', lim: Picker.MOCK_MIN * 60, ids: ids }, true);
      });
    });
  });
})();
