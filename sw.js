/* يخزّن التطبيق ليعمل دون إنترنت */
var V = 'ahya-71a69e30ed', IMG = 'ahya-img-0dd0449e12', CORE = ["./", "css/app.css", "data/bank.json", "data/shape.json", "data/tree.json", "fonts/BioNaskh-Bold.ttf", "fonts/BioNaskh-Bold.woff2", "fonts/BioNaskh-Regular.ttf", "fonts/BioNaskh-Regular.woff2", "fonts/BioReadex-Bold.ttf", "fonts/BioReadex-Bold.woff2", "fonts/BioReadex-Regular.ttf", "fonts/BioReadex-Regular.woff2", "icon-192.png", "icon.svg", "index.html", "js/app.js", "js/bank.js", "js/main.js", "js/paper.js", "js/pdf.js", "js/picker.js", "js/plan.js", "js/platform.js", "js/shaper.js", "js/site.js", "js/stats.js", "js/store.js", "js/ui.js", "js/util.js", "js/v-exam.js", "js/v-home.js", "js/v-log.js", "js/v-pdf.js", "js/v-plan.js", "js/v-result.js", "js/v-test.js", "manifest.webmanifest", "vendor/bidi.js", "vendor/fflate.js"];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) {
    return CORE.reduce(function (p, u) { return p.then(function () { return c.match(u).then(function (r) { return r || c.add(new Request(u, { cache: 'no-cache' })); }); }); }, Promise.resolve());
  }).then(function () { return self.skipWaiting(); }));
});
/* النسخ الثلاث الأولى لا تجدّد الصفحة المفتوحة بنفسها، فنفتح لها النسخة الجديدة */
var FIRST = ['ahya-97a13da709', 'ahya-6ada497de8', 'ahya-cf95c909f1'];
self.addEventListener('activate', function (e) {
  var first = false;
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf('ahya-') === 0 && n !== V && n !== IMG; }).map(function (n) { if (FIRST.indexOf(n) >= 0) first = true; return caches.delete(n); })); }).then(function () { return self.clients.claim(); }).then(function () {
    if (first) self.clients.matchAll({ type: 'window' }).then(function (c) { c.forEach(function (w) { w.navigate('./?u=1').catch(function () {}); }); });
  }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  var q = e.request.mode === 'navigate' ? './index.html' : e.request;
  e.respondWith(caches.match(q, { ignoreSearch: true }).then(function (r) {
    return r || fetch(e.request).then(function (n) { if (n.ok) { var c = n.clone(); caches.open(/\/img\//.test(u.pathname) ? IMG : V).then(function (x) { x.put(e.request, c); }); } return n; });
  }));
});
self.addEventListener('message', function (e) {
  if (!e.data || !e.data.warm) return;
  e.waitUntil(caches.open(IMG).then(function (c) { return e.data.warm.reduce(function (p, u) { return p.then(function () { return c.match(u).then(function (r) { return r || c.add(u); }).catch(function () {}); }); }, Promise.resolve()); }));
});
