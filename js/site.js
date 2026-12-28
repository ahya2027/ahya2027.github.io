/* الموقع المنشور: تثبيته على شاشة الجهاز ومشاركة رابطه */
(function (root) {
  'use strict';
  var I = Platform.install, ic = UI.ic, web = Platform.kind === 'web', Site = root.Site = {};
  function title() { return 'ثبّت التطبيق على ' + (I.phone ? 'جوالك' : 'جهازك'); }
  function link() { return new URL('./', location.href).href; }

  /* شريط الشاشة الرئيسية: يختفي بعد التثبيت أو بزر الإخفاء */
  function bar() { return I.can() && !App.S.misc.noinst ? '<div class="inst">' + ic('inst') + '<b>' + title() + '</b><button class="btn sm" data-a="install">تثبيت</button><button class="ib" data-a="noinst" aria-label="إخفاء">' + ic('x') + '</button></div>' : ''; }
  Site.bar = function () { return web ? '<div id="inst">' + bar() + '</div>' : ''; };

  /* زر الشاشة الأولى */
  function big() { return I.can() ? '<button class="btn" data-a="install">' + ic('inst') + 'تثبيت التطبيق</button>' : ''; }
  Site.hero = function () { return web ? '<div class="acts" id="insth">' + big() + '</div>' : ''; };

  /* صفحة الإعدادات */
  function row() { return I.can() ? '<button class="rowb" data-a="install">' + ic('inst') + '<span class="g"><b>' + title() + '</b><span>أيقونة على الشاشة، ويفتح دون إنترنت</span></span><span class="e">' + ic('next') + '</span></button>' : ''; }
  Site.rows = function () {
    return web ? '<section><h2 style="margin-bottom:10px">التثبيت والمشاركة</h2><ul class="pn rows"><li id="instp">' + row() + '</li><li><button class="rowb" data-a="sharesite">' + ic('share') + '<span class="g"><b>شارك التطبيق</b><span>أرسل الرابط لزملائك</span></span><span class="e">' + ic('next') + '</span></button></li></ul></section>' : '';
  };
  function fill() { [['inst', bar], ['instp', row], ['insth', big]].forEach(function (x) { var e = document.getElementById(x[0]); if (e) e.innerHTML = x[1](); }); }
  /* وصل زر التثبيت من المتصفح: إن كانت نافذة الشرح مفتوحة نضعه مكان الخطوات */
  document.addEventListener('install', function () { fill(); var n = document.getElementById('instnow'); if (n && I.ready()) n.innerHTML = '<p class="mut">التطبيق جاهز للتثبيت.</p><div class="acts"><button class="btn grow" data-a="install">' + ic('inst') + 'ثبّت الآن</button></div>'; });
  if (web) root.addEventListener('appinstalled', function () { App.S.misc.noinst = 1; App.save('misc'); fill(); UI.toast('ثُبّت أحياء 2027 على ' + (I.phone ? 'جوالك' : 'جهازك')); });
  UI.act('noinst', function () { App.S.misc.noinst = 1; App.save('misc'); fill(); UI.toast('تجد التثبيت في الإعدادات متى أردت'); });

  function steps(a) { return '<ol class="steps">' + a.map(function (s) { return '<li><span>' + s + '</span></li>'; }).join('') + '</ol>'; }
  UI.act('install', function () {
    I.run().then(function (r) {
      if (r === 'yes' || r === 'no') { if (document.getElementById('instnow')) UI.close(''); fill(); if (r === 'yes') UI.toast('يُثبَّت التطبيق الآن، وستجده على شاشة ' + (I.phone ? 'جوالك' : 'جهازك')); return; }
      var to = I.ios ? 'Safari' : r === 'other' ? 'Chrome أو Edge' : 'Chrome';
      if (r === 'app' || r === 'other') return UI.dialog('<h2>افتح الرابط في ' + to + '</h2><p class="mut">' + (r === 'app' ? 'الصفحة مفتوحة الآن داخل تطبيق آخر، والتثبيت يعمل من المتصفح فقط.' : 'هذا المتصفح لا يثبّت التطبيقات.') + ' انسخ الرابط والصقه في ' + to + '.</p><div class="acts"><button class="btn grow" data-r="y">انسخ الرابط</button></div>').then(function (y) { if (y) copy(); });
      var old = App.S.att.length || App.S.plan;
      UI.dialog('<h2>' + title() + '</h2>' + (r === 'ios' ? steps(['اضغط زر المشاركة ' + ic('up') + ' في المتصفح. إن لم يظهر، فافتح قائمة الصفحة بجانب العنوان أولًا.', 'انزل في القائمة واضغط «إضافة إلى الشاشة الرئيسية».', 'اضغط «إضافة».']) +
        '<p class="note g">' + (old ? 'نتائجك في المتصفح لا تنتقل إلى التطبيق المثبّت. احفظ نسخة احتياطية من الإعدادات، ثم استرجعها داخله.' : 'ثبّته قبل أن تبدأ الحل، فنتائجك في المتصفح لا تنتقل إليه.') + '</p>' :
        '<div id="instnow">' + (I.hopeful ? '<p class="note g" id="instw">قد يظهر زر التثبيت هنا خلال نصف دقيقة. وتستطيع التثبيت الآن بهذه الخطوات:</p>' : '') + (I.phone ? steps(['افتح قائمة المتصفح ' + ic('dots') + ' من أعلى الشاشة أو أسفلها.', 'اضغط «الإضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».', 'اضغط «تثبيت».']) :
          steps(['اضغط أيقونة التثبيت في طرف شريط العنوان أعلى المتصفح.', 'اضغط «تثبيت».'])) + '<p class="mut sm">إن لم تجد الخيار، فقد يكون التطبيق مثبّتًا على ' + (I.phone ? 'جوالك' : 'جهازك') + '.</p></div>') + (r === 'ios' ? '<div class="acts"><button class="btn grow" data-r="">تم</button></div>' : ''));
      /* لا نترك وعد الانتظار ظاهرًا إن لم يرسل المتصفح الزر */
      setTimeout(function () { var w = document.getElementById('instw'); if (w) w.remove(); }, 45000);
    });
  });

  function copy() { var u = link(); return Platform.copy(u).then(function (ok) { UI.toast(ok ? 'نُسخ رابط التطبيق' : 'رابط التطبيق: ' + u); }); }
  UI.act('sharesite', function () {
    if (!navigator.share) return copy();
    navigator.share({ title: 'أحياء 2027', text: 'تطبيق أحياء 2027، ' + UI.AUTHOR, url: link() }).catch(function (e) { if (!e || e.name !== 'AbortError') copy(); });
  });
})(window);
