/* ما يختلف بين التطبيق والموقع: حفظ الملفات، المشاركة، التذكيرات */
(function (root) {
  'use strict';
  var A = root.AhyaAndroid || null, L = root.AhyaLink || null;
  var P = { kind: A ? 'android' : L ? 'link' : root.location.protocol === 'file:' ? 'file' : 'web', save: true, share: !!A };

  /* نسخة المعاينة برابط: الحفظ يتاح بعد أن تجهز (js/link.js) */
  if (L) { P.save = false; L.ready.then(function (ok) { P.save = ok; document.dispatchEvent(new Event('platform')); }); }

  function b64(u) { var s = ''; for (var i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return root.btoa(s); }
  var wait = {}; root.AhyaCb = function (id, ok, msg) { if (wait[id]) { wait[id](ok, msg); delete wait[id]; } };

  /* يحفظ الملف ويعيد {ok, msg}. how = 'save' | 'share' */
  P.file = function (bytes, name, mime, how) {
    if (typeof bytes === 'string') bytes = new TextEncoder().encode(bytes);
    if (A) return new Promise(function (res) {
      var id = 'f' + Date.now(), step = 393216; wait[id] = function (ok, msg) { res({ ok: ok, msg: msg, id: id }); };
      A.fileStart(id, name, mime);
      for (var i = 0; i < bytes.length; i += step) A.filePart(id, b64(bytes.subarray(i, i + step)));
      A.fileEnd(id, how || 'save');
    });
    if (L) return L.save(bytes, name, mime);
    return new Promise(function (res) {
      var u = URL.createObjectURL(new Blob([bytes], { type: mime })), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 60000); res({ ok: true, msg: 'نزل الملف إلى مجلد التنزيلات' });
    });
  };

  /* فتح الملف الذي حُفظ للتو أو مشاركته (أندرويد) */
  P.again = function (id, share) { return new Promise(function (res) { wait[id] = function (ok, msg) { res({ ok: ok, msg: msg }); }; A.again(id, share); }); };

  P.copy = function (t) {
    if (A) { A.copy(t); return Promise.resolve(true); }
    if (root.navigator.clipboard && root.navigator.clipboard.writeText) return root.navigator.clipboard.writeText(t).then(function () { return true; }, old);
    return Promise.resolve(old());
    function old() { var e = document.createElement('textarea'); e.value = t; document.body.appendChild(e); e.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (x) {} e.remove(); return ok; }
  };

  /* تذكيرات أندرويد: تعمل والتطبيق مغلق */
  P.notify = {
    on: !!A,
    allowed: function () { return A ? A.canNotify() : false; },
    ask: function () { return new Promise(function (res) { if (!A) return res(false); wait.perm = function (ok) { res(ok); }; A.askNotify(); }); },
    set: function (list) { if (A) A.setReminders(JSON.stringify(list)); },
    clear: function () { if (A) A.setReminders('[]'); }
  };
  /* تثبيت الموقع على شاشة الجهاز. المتصفح يعطينا نافذة التثبيت أحيانًا (ask)، وإلا نشرح الخطوات */
  var ask = null, ua = root.navigator.userAgent || '', ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && root.navigator.maxTouchPoints > 1);
  var tell = function () { document.dispatchEvent(new Event('install')); }, mode = function (m) { return !!root.matchMedia && root.matchMedia('(display-mode:' + m + ')').matches; };
  P.install = {
    ios: ios, phone: ios || /Android/.test(ua), busy: false,
    inside: function () { return root.navigator.standalone === true || mode('standalone') || mode('minimal-ui'); },
    can: function () { return P.kind === 'web' && !P.install.busy && !P.install.inside(); },
    ready: function () { return !!ask; },
    /* هل يعطي هذا المتصفح نافذة تثبيت أصلًا؟ */
    hopeful: 'onbeforeinstallprompt' in root,
    /* yes أو no من نافذة المتصفح، أو نوع الشرح: app داخل تطبيق آخر، ios، menu، other متصفح لا يثبّت */
    run: function () {
      if (ask) { var e = ask; ask = null; P.install.busy = true; e.prompt(); return e.userChoice.then(function (c) { var y = c.outcome === 'accepted'; P.install.busy = y; return y ? 'yes' : 'no'; }); }
      return Promise.resolve(/; wv\)|FBAN|FBAV|FB_IAB|Instagram/.test(ua) || (ios && !/Safari\//.test(ua)) ? 'app' : ios ? 'ios' : P.install.phone || P.install.hopeful ? 'menu' : 'other');
    }
  };
  if (P.kind === 'web') {
    root.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ask = e; tell(); });
    root.addEventListener('appinstalled', function () { ask = null; });
  }
  P.theme = function (dark) { if (A) A.bars(dark); };
  P.exit = function () { if (A) A.exit(); };
  root.Platform = P;
})(window);
