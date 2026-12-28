/* تشغيل التطبيق */
(function () {
  'use strict';
  window.AHYA_VERSION = '1.0.5';
  var s = document.createElement('style');
  s.textContent = '.stitch{background-image:' + UI.stitch('#4bb3a2', '#f2a3ba') + '}.qt{font-size:var(--qz,19.5px)}.op .t{font-size:calc(var(--qz,19.5px) - 1px)}';
  document.head.appendChild(s);
  App.boot();
  /* العمل دون إنترنت على الموقع المنشور */
  if (Platform.kind === 'web' && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    /* نزلت نسخة أحدث في الخلفية: نعرضها فورًا إن كان الطالب ما زال في الشاشة الأولى أو الرئيسية */
    var had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () { var go = had && (App.view === 'start' || App.view === 'home') && !UI.open && !Platform.install.busy; had = true; if (go) location.reload(); });
    if (/[?&]u=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
    navigator.serviceWorker.register('sw.js').catch(function () {});
    /* النسخة المثبّتة: نطلب ألا يمسح المتصفح نتائج الطالب عند امتلاء الذاكرة */
    if (Platform.install.inside() && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    /* تنزيل الصور في الخلفية لتعمل الأسئلة دون إنترنت، إلا مع توفير البيانات */
    var net = navigator.connection || {};
    if (!net.saveData && !/2g/.test(net.effectiveType || '')) setTimeout(function () {
      navigator.serviceWorker.ready.then(function (r) { if (r.active && Bank.tree) r.active.postMessage({ warm: Object.keys(Bank.tree.img).map(function (i) { return 'img/' + i + '.webp'; }) }); });
    }, 8000);
  }
})();
