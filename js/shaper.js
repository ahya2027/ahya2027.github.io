/* تشكيل النص العربي وتقسيمه إلى أسطر داخل ملف PDF، دون الاعتماد على المتصفح.
   جداول الأشكال (shape.json) محسوبة مسبقًا من الخط نفسه. */
(function (root) {
  'use strict';
  var S = { F: null, bidi: null };
  S.init = function (tables, bidiFactory) { S.F = tables; S.bidi = bidiFactory(); cache = {}; return S; };

  var cache = {};
  var RIGHT = 'اأإآٱدذرزوؤةى', NONE = 'ء', ALEF = 'اأإآ';
  function isMark(c) { return (c >= '\u064b' && c <= '\u0652') || c === '\u0670'; }
  function isAr(c) { return (c >= '\u0621' && c <= '\u063a') || (c >= '\u0640' && c <= '\u064a') || c === '\u067e' || c === '\u0686' || c === '\u06a4' || c === '\u06af'; }
  function isZero(c) { return c === '\u200e' || c === '\u200f' || c === '\u200c' || c === '\u200d' || (c >= '\u202a' && c <= '\u202e') || (c >= '\u2066' && c <= '\u2069'); }
  S.isAr = isAr;

  /* يقسم النص إلى عناقيد: كل عنقود = [بداية، نهاية، بيانات الرسم] */
  S.clusters = function (s, font) {
    var ck = font + '\u0001' + s; if (cache[ck]) return cache[ck];
    var F = S.F[font], out = [], ids = [], n = s.length, i = 0, joined = false;
    while (i < n) {
      var c = s[i];
      if (isZero(c)) { out.push([i, i + 1, [0]]); if (c === '\u200c') joined = false; i++; continue; }
      if (!isAr(c)) {
        var g = F.la[c] || (c === '\t' || c === '\n' ? F.la[' '] : null);
        out.push([i, i + 1, g ? [g[0], g[1], 0, 0] : [0]]); joined = false; i++; continue;
      }
      var j = i + 1, m1 = ''; while (j < n && isMark(s[j])) m1 += s[j++];
      if (m1.length > 1 && m1.indexOf('\u0651') > 0) m1 = '\u0651' + m1.replace('\u0651', '');
      var after = s[j], form, key, data;
      if (c === 'ل' && after && ALEF.indexOf(after) >= 0) {
        var k = j + 1, m2 = ''; while (k < n && isMark(s[k])) m2 += s[k++];
        if (m2.indexOf('\u0651') > 0) m2 = '\u0651' + m2.replace('\u0651', '');
        data = F.ar[(joined ? 1 : 0) + 'ل' + m1 + after + m2] || F.ar[(joined ? 1 : 0) + 'ل' + after + m2] || F.ar[(joined ? 1 : 0) + 'ل' + after];
        ids[out.length] = [(joined ? 1 : 0) + 'ل' + after, '']; out.push([i, k, data]); joined = false; i = k; continue;
      }
      var canPrev = joined && NONE.indexOf(c) < 0;
      var canNext = RIGHT.indexOf(c) < 0 && NONE.indexOf(c) < 0 && after && isAr(after) && NONE.indexOf(after) < 0;
      form = canPrev ? (canNext ? 2 : 1) : (canNext ? 3 : 0);
      if (form === 0 && c === 'ه' && !(i > 0 && (isAr(s[i - 1]) || isMark(s[i - 1])))) form = 4;
      key = form + c;
      data = F.ar[key + m1] || F.ar[key + m1.slice(0, 1)] || F.ar[key] || [0];
      ids[out.length] = [key, m1]; out.push([i, j, data]); joined = canNext; i = j;
    }
    if (F.alt) alternates(F, out, ids);
    return (cache[ck] = out);
  };

  /* بعض الحروف لها شكل ثانٍ حتى لا تتزاحم النقاط مع الحرف المجاور، بقواعد الخط نفسه */
  function alternates(F, out, ids) {
    function has(L, x) { return !L || (x && L.indexOf(x[0]) >= 0); }
    F.alt.forEach(function (rules) {
      for (var i = 0; i < out.length; i++) for (var r = 0; ids[i] && r < rules.length; r++) {
        var R = rules[r], d; if (!has(R[1], ids[i]) || !has(R[0], ids[i - 1]) || !has(R[2], ids[i + 1])) continue;
        ids[i][0] = 'w' + ids[i][0]; d = F.ar[ids[i][0] + ids[i][1]] || F.ar[ids[i][0]]; if (d) out[i][2] = d; break;
      }
    });
  }

  S.width = function (s, font, size) {
    var c = S.clusters(s, font), w = 0; for (var i = 0; i < c.length; i++) w += c[i][2][0];
    return w * size / S.F[font].upem;
  };

  /* فقرة: مستويات الاتجاه للنص كاملًا، ثم الأسطر حسب العرض المتاح */
  S.wrap = function (s, font, size, maxW) {
    s = String(s).replace(/[ \t\r\n]+/g, ' ').replace(/^ | $/g, '');
    var lv = S.bidi.getEmbeddingLevels(s, 'rtl'), cl = S.clusters(s, font), k = size / S.F[font].upem, max = maxW / k + 0.01;
    var lines = [], a = 0, w = 0, sp = -1, wsp = 0, i;
    for (i = 0; i < cl.length; i++) {
      var ch = s[cl[i][0]], cw = cl[i][2][0];
      if (w + cw > max && ch !== ' ' && w > 0) {
        if (sp >= 0) { lines.push({ a: a, b: cl[sp][0], w: wsp * k }); a = cl[sp][1]; w = 0; for (var j = sp + 1; j < i; j++) w += cl[j][2][0]; }
        else { lines.push({ a: a, b: cl[i][0], w: w * k }); a = cl[i][0]; w = 0; }
        sp = -1;
      }
      if (ch === ' ') { sp = i; wsp = w; }
      w += cw;
    }
    if (a < s.length) lines.push({ a: a, b: s.length, w: w * k });
    return { s: s, lv: lv, font: font, size: size, lines: lines };
  };

  /* ترتيب السطر بصريًا من اليسار إلى اليمين: مقاطع [{s,rtl,x,w,a,b}] بوحدات الخط */
  S.runs = function (P, L) {
    var n = L.b - L.a, idx = [], i, levels = P.lv.levels;
    for (i = 0; i < n; i++) idx.push(L.a + i);
    S.bidi.getReorderSegments(P.s, P.lv, L.a, L.b - 1).forEach(function (seg) {
      var x = seg[0] - L.a, y = seg[1] - L.a; while (x < y) { var t = idx[x]; idx[x] = idx[y]; idx[y] = t; x++; y--; }
    });
    var out = [], cur = null;
    idx.forEach(function (p) {
      var rtl = levels[p] % 2 === 1;
      if (cur && cur.rtl === rtl && (rtl ? p === cur.a - 1 : p === cur.b)) { if (rtl) cur.a = p; else cur.b = p + 1; }
      else { cur = { rtl: rtl, a: p, b: p + 1 }; out.push(cur); }
    });
    return out;
  };

  /* رموز الرسم للسطر: [[gid,x,y],…] بوحدات الخط، والعرض الكلي */
  S.glyphs = function (P, L) {
    var F = S.F[P.font], x = 0, G = [], all = S.clusters(P.s, P.font), st = {};
    all.forEach(function (c) { st[c[0]] = c; });
    S.runs(P, L).forEach(function (r) {
      var list = []; for (var p = r.a; p < r.b; p++) if (st[p]) list.push(st[p]);
      if (r.rtl) list.reverse();
      list.forEach(function (c) {
        var d = c[2], ch = P.s[c[0]];
        if (r.rtl && d.length === 4 && !isAr(ch)) { var m = S.bidi.getMirroredCharacter(ch); if (m && F.la[m]) d = [F.la[m][0], F.la[m][1], 0, 0]; }
        for (var q = 1; q < d.length; q += 3) G.push([d[q], x + d[q + 1], d[q + 2]]);
        x += d[0];
      });
    });
    return { w: x, g: G };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = S;
  root.Shape = S;
})(typeof window !== 'undefined' ? window : globalThis);
