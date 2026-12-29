var V='ahya-38df111e96',KEEP={img:'ahya-img-0dd0449e12',guide:'ahya-guide-9d068086af'},CORE=["./", "app.js", "css/app.css", "data/bank.json", "data/shape.json", "data/tree.json", "fonts/BioNaskh-Bold.ttf", "fonts/BioNaskh-Bold.woff2", "fonts/BioNaskh-Regular.ttf", "fonts/BioNaskh-Regular.woff2", "fonts/BioReadex-Bold.ttf", "fonts/BioReadex-Bold.woff2", "fonts/BioReadex-Regular.ttf", "fonts/BioReadex-Regular.woff2", "fonts/BioTitle.woff2", "icon-192.png", "icon.svg", "index.html", "les/1.webp", "les/10.webp", "les/11.webp", "les/12.webp", "les/13.webp", "les/14.webp", "les/2.webp", "les/3.webp", "les/4.webp", "les/5.webp", "les/6.webp", "les/7.webp", "les/8.webp", "les/9.webp", "les/flower.webp", "les/flower2.webp", "les/fly.webp", "les/pigeon.webp", "les/skull.webp", "manifest.webmanifest"];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(V).then(function(c){
    return CORE.reduce(function(p,u){return p.then(function(){return c.match(u).then(function(r){return r||c.add(new Request(u,{cache:'no-cache'}));});});},Promise.resolve());
  }).then(function(){return self.skipWaiting();}));
});
/* النسخ الثلاث الأولى لا تجدّد الصفحة المفتوحة بنفسها، فنفتح لها النسخة الجديدة */
var FIRST=['ahya-97a13da709','ahya-6ada497de8','ahya-cf95c909f1'];
self.addEventListener('activate',function(e){
  var first=false;
  e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n.indexOf('ahya-')===0&&n!==V&&n!==KEEP.img&&n!==KEEP.guide;}).map(function(n){if(FIRST.indexOf(n)>=0)first=true;return caches.delete(n);}));}).then(function(){return self.clients.claim();}).then(function(){
    if(first)self.clients.matchAll({type:'window'}).then(function(c){c.forEach(function(w){w.navigate('./?u=1').catch(function(){});});});
  }));
});
function box(u){var m=/\/(img|guide)\/[^\/]+$/.exec(new URL(u,location.href).pathname);return m?KEEP[m[1]]:V;}
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  var q=e.request.mode==='navigate'?'./index.html':e.request;
  e.respondWith(caches.match(q,{ignoreSearch:true}).then(function(r){
    return r||fetch(e.request).then(function(n){if(n.ok){var c=n.clone();caches.open(box(e.request.url)).then(function(x){return x.put(e.request,c);}).catch(function(){});}return n;});
  }));
});
self.addEventListener('message',function(e){
  if(!e.data||!e.data.warm)return;
  e.waitUntil(e.data.warm.reduce(function(p,u){return p.then(function(){return caches.open(box(u)).then(function(c){return c.match(u).then(function(r){return r||c.add(u);});}).catch(function(){});});},Promise.resolve()));
});
