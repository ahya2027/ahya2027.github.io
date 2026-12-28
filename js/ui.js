/* عناصر الواجهة المشتركة: أيقونات، نوافذ، رسائل، توجيه الأحداث */
(function (root) {
  'use strict';
  var UI = {}, esc = U.esc;
  var P = {
    home: '<path d="M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z"/>',
    test: '<path d="M5 3.5h14v17H5z"/><circle cx="9" cy="9" r="1.7"/><circle cx="9" cy="15" r="1.7" fill="currentColor"/><path d="M13 9h3M13 15h3"/>',
    weak: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 1.8v4M12 18.2v4M1.8 12h4M18.2 12h4"/>',
    plan: '<path d="M4 6h16v14H4zM4 10.5h16M8 3.5V8M16 3.5V8"/><path d="m9 15.2 2 2 4-4"/>',
    log: '<path d="M4 20h16M7 16.5v-4M12 16.5v-9M17 16.5v-6"/>',
    gear: '<path d="M4 7h9M18.5 7H20M4 17h1.5M11 17h9"/><circle cx="15.8" cy="7" r="2.7"/><circle cx="8.2" cy="17" r="2.7"/>',
    back: '<path d="M9 5l7 7-7 7"/>', next: '<path d="M15 5l-7 7 7 7"/>', down: '<path d="m6 9 6 6 6-6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    flag: '<path d="M6 21V4h11l-2.2 4L17 12H6"/>', grid: '<circle cx="6" cy="7" r="2.2"/><circle cx="12" cy="7" r="2.2"/><circle cx="18" cy="7" r="2.2" fill="currentColor"/><circle cx="6" cy="16" r="2.2"/><circle cx="12" cy="16" r="2.2" fill="currentColor"/><circle cx="18" cy="16" r="2.2"/>',
    pdf: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M12 10.5v6M9.4 14 12 16.6 14.6 14"/>', share: '<circle cx="6" cy="12" r="2.4"/><circle cx="17.5" cy="6" r="2.4"/><circle cx="17.5" cy="18" r="2.4"/><path d="m8.2 10.9 7.1-3.7M8.2 13.1l7.1 3.7"/>',
    clock: '<circle cx="12" cy="12.5" r="8"/><path d="M12 8v4.8l3 1.7M9.5 2.5h5"/>', bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 21h4"/>', zoom: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5.5 5.5M10.5 8v5M8 10.5h5"/>',
    swap: '<path d="M5 8h13l-3.5-3.5M19 16H6l3.5 3.5"/>', blank: '<circle cx="12" cy="12" r="8" stroke-dasharray="3 3.3"/>', bolt: '<path d="M13 3 5.5 13.5H12L11 21l7.5-10.5H12z"/>', tired: '<path d="M4 7l5 5 3-3 8 8M20 12v5h-5"/>', book: '<path d="M12 6.5C10 4.8 7 4.5 4 5v13.5c3-.5 6-.2 8 1.5 2-1.7 5-2 8-1.5V5c-3-.5-6-.2-8 1.5zM12 6.5V20"/>',
    inst: '<path d="M7 2.8h10v18.4H7z"/><path d="M12 6.8v6.6M9.2 10.8 12 13.6l2.8-2.8M10.8 17.8h2.4"/>', up: '<path d="M8.2 9.5H5.5v11h13v-11h-2.7M12 14.5V3.2M8.4 6.6 12 3l3.6 3.6"/>', dots: '<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="3.4"/>',
    trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>', edit: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z"/>', redo: '<path d="M19 12a7 7 0 1 1-2.2-5.1M17.5 3v4.5H13"/>', send: '<path d="M4 12 20 4l-4.5 16-4-6.5z"/>', star: '<path d="M12 3.5l2.5 5.6 6 .6-4.5 4 1.3 6L12 16.6 6.7 19.7l1.3-6-4.5-4 6-.6z"/>'
  };
  UI.ic = function (n, l) { return '<svg class="i" viewBox="0 0 24 24"' + (l ? ' role="img" aria-label="' + esc(l) + '"' : ' aria-hidden="true"') + '>' + P[n] + '</svg>'; };
  UI.logo = '<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="7.5" cy="7.5" r="5.5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="22.5" cy="7.5" r="6.6" fill="var(--badf)"/><circle cx="7.5" cy="22.5" r="6.6" fill="var(--pri)"/><circle cx="22.5" cy="22.5" r="5.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
  /* خربشة قلم الرصاص داخل الدائرة */
  UI.scrib = '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M3 21 11 5l1 25L19 3l1 31 6-28 1 25 7-19"/></svg>';

  UI.on = {}; UI.act = function (n, f) { UI.on[n] = f; };
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-a]') : null; if (!t || t.disabled) return;
    var f = UI.on[t.getAttribute('data-a')]; if (f) { if (t.tagName === 'A') e.preventDefault(); f(t, e); }
  });
  document.addEventListener('change', function (e) { var n = e.target.getAttribute && e.target.getAttribute('data-c'); if (n && UI.on[n]) UI.on[n](e.target, e); });
  document.addEventListener('input', function (e) { var n = e.target.getAttribute && e.target.getAttribute('data-i'); if (n && UI.on[n]) UI.on[n](e.target, e); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab') document.body.classList.add('kbd'); if (e.key === 'Escape' && UI.open) UI.close(); });
  document.addEventListener('pointerdown', function () { document.body.classList.remove('kbd'); });

  UI.toast = function (m) { var t = document.getElementById('toast'); t.innerHTML = '<div role="status">' + esc(m) + '</div>'; clearTimeout(UI.tt); UI.tt = setTimeout(function () { t.innerHTML = ''; }, 3800); };

  /* نافذة: html الداخل، وتعيد وعدًا بقيمة data-r للزر المضغوط */
  UI.dialog = function (html, opt) {
    UI.close(true); document.getElementById('toast').innerHTML = ''; opt = opt || {}; var back = document.activeElement;
    var o = document.createElement('div'); o.className = 'ov'; o.innerHTML = '<div class="dlg" role="dialog" aria-modal="true" tabindex="-1">' + (opt.x === false ? '' : '<button class="ib cls" data-r="" aria-label="إغلاق">' + UI.ic('x') + '</button>') + html + '</div>';
    document.body.appendChild(o); UI.open = o; o.firstChild.focus();
    return new Promise(function (res) {
      UI.close = function (v) {
        if (UI.open !== o) return; UI.open = null; UI.close = function () {}; o.remove();
        try { if (back && back.focus && document.contains(back)) back.focus(); } catch (e) {}
        res(typeof v === 'string' ? v : '');
      };
      o.addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (b) UI.close(b.getAttribute('data-r') || ''); else if (e.target === o && opt.x !== false) UI.close(''); });
    });
  };
  UI.AUTHOR = 'سهيل أحمد رمضان الكحلوت';
  UI.close = function () {};
  UI.ask = function (h, p, yes, no, danger) {
    return UI.dialog('<h2>' + esc(h) + '</h2><p class="mut">' + esc(p) + '</p><div class="acts"><button class="btn grow' + (danger ? ' dn' : '') + '" data-r="y">' + esc(yes) + '</button><button class="btn gh grow" data-r="">' + esc(no || 'إلغاء') + '</button></div>', { x: false }).then(function (r) { return r === 'y'; });
  };

  /* أجزاء متكررة */
  UI.top = function (t, back, extra) { return '<header class="top"><div class="wrap">' + (back ? '<button class="ib" data-a="back" data-to="' + (back === true ? '' : back) + '" aria-label="رجوع">' + UI.ic('back') + '</button>' : '') + '<h1 tabindex="-1">' + esc(t) + '</h1>' + (extra || '') + '</div></header>'; };
  UI.bb = function (x) { return '<span class="bb' + (x && x.n ? ' s' + x.state + (x.sure ? ' sure' : '') : '') + '"></span>'; };
  UI.STATE = ['لم تُختبر بعد', 'تحتاج علاجًا', 'تحتاج مراجعة', 'متقنة'];
  UI.legend = '<div class="legend"><span><i class="bb s3 sure"></i>متقنة</span><span><i class="bb s2 sure"></i>تحتاج مراجعة</span><span><i class="bb s1 sure"></i>تحتاج علاجًا</span><span><i class="bb s1"></i>مؤشر أولي</span><span><i class="bb"></i>لم تُختبر</span></div>';
  UI.bar = function (name, x, attrs) {
    var v = x.n ? x.ok / x.n : 0, c = !x.n ? 0 : v < 0.6 ? 1 : v < 0.8 ? 2 : 3;
    return '<' + (attrs ? 'button ' + attrs : 'div') + ' class="br"><span class="h"><b>' + esc(name) + '</b><span>' + (x.n ? x.ok + ' من ' + x.n + '، ' + U.pct(v) : 'لا توجد إجابات') + '</span></span><span class="tr" style="display:block"><i class="f' + c + '" style="width:' + Math.round(v * 100) + '%"></i></span></' + (attrs ? 'button' : 'div') + '>';
  };
  UI.seg = function (name, cur, list) { return '<div class="seg" role="group">' + list.map(function (o) { return '<button data-a="' + name + '" data-v="' + o[0] + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; };
  UI.sw = function (name, on, t, sub) { return '<button class="sw" role="switch" data-a="' + name + '" aria-checked="' + !!on + '"><span>' + esc(t) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><i></i></button>'; };
  UI.txt = function (s) { return esc(U.nb(s)); };
  UI.fig = function (i, eager) { var d = Bank.tree.img[i] || [800, 500]; return '<button class="fig" data-a="zoom" data-i="' + i + '" aria-label="تكبير الشكل"><img src="' + UI.src(i) + '" width="' + d[0] + '" height="' + d[1] + '" alt="الشكل التابع للسؤال"' + (eager ? '' : ' loading="lazy"') + ' style="max-width:calc(46vh * ' + (d[0] / d[1]).toFixed(3) + ')"><span class="z">' + UI.ic('zoom') + '</span></button>'; };
  UI.src = function (i) { return (root.AHYA_INLINE && root.AHYA_INLINE['img/' + i + '.webp']) || 'img/' + i + '.webp'; };
  UI.act('zoom', function (t) {
    var z = document.createElement('div'); z.className = 'zoom'; z.innerHTML = '<img src="' + UI.src(t.getAttribute('data-i')) + '" alt=""><button class="ib" aria-label="إغلاق">' + UI.ic('x') + '</button>';
    document.body.appendChild(z); UI.zoomed = z; var im = z.firstChild, big = window.innerWidth > 900; if (big) im.style.width = 'auto'; z.onclick = function () { z.remove(); UI.zoomed = null; }; im.onclick = function (e) { e.stopPropagation(); im.style.width = im.style.width === '100%' ? '' : '100%'; };
  });

  /* نمط التطريز المستعمل في رأس الصفحة وفي ملفات PDF */
  UI.stitch = function (main, acc) {
    var c = 4, u = 22, A = '', B = '';
    Paper.motif().forEach(function (q) { var r = '<path d="M' + (q[0] * c) + ' ' + (q[1] * c) + 'h3.5v3.5h-3.5z"/>'; if (q[2] === 2) B += r; else A += r; });
    return "url(\"data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + u * c + ' ' + 19 * c + '"><g fill="' + main + '">' + A + '</g><g fill="' + acc + '">' + B + '</g></svg>') + "\")";
  };
  root.UI = UI;
})(window);
