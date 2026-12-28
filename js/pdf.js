/* كاتب PDF بخطوط مضمّنة ونص متجهي، ورسّام معاينة على canvas للأوامر نفسها.
   أوامر الصفحة: r مستطيل، l خط، c دائرة، p مسار، t سطر نص، i صورة، x ختم زخرفي مكرر */
(function (root) {
  'use strict';
  var Pdf = { W: 595.28, H: 841.89 };

  function num(x) { var s = (Math.round(x * 100) / 100).toString(); return s === '-0' ? '0' : s; }
  function rgb(h) { return [1, 3, 5].map(function (i) { return num(parseInt(h.substr(i, 2), 16) / 255); }).join(' '); }
  function hex4(n) { return ('000' + n.toString(16)).slice(-4); }
  function utf16(s) { var o = 'FEFF'; for (var i = 0; i < s.length; i++) o += hex4(s.charCodeAt(i)).toUpperCase(); return o; }
  function latin(s) { var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; }

  var K = 0.5522847;
  function circ(x, y, r) {
    var k = K * r; return [num(x + r), num(y), 'm', num(x + r), num(y + k), num(x + k), num(y + r), num(x), num(y + r), 'c', num(x - k), num(y + r), num(x - r), num(y + k), num(x - r), num(y), 'c',
      num(x - r), num(y - k), num(x - k), num(y - r), num(x), num(y - r), 'c', num(x + k), num(y - r), num(x + r), num(y - k), num(x + r), num(y), 'c h'].join(' ');
  }
  function rrect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); var k = r * (1 - K), X = x + w, Y = y + h, n = num;
    return [n(x + r), n(y), 'm', n(X - r), n(y), 'l', n(X - k), n(y), n(X), n(y + k), n(X), n(y + r), 'c', n(X), n(Y - r), 'l', n(X), n(Y - k), n(X - k), n(Y), n(X - r), n(Y), 'c',
      n(x + r), n(Y), 'l', n(x + k), n(Y), n(x), n(Y - k), n(x), n(Y - r), 'c', n(x), n(y + r), 'l', n(x), n(y + k), n(x + k), n(y), n(x + r), n(y), 'c h'].join(' ');
  }
  function paint(o) { return o.f && o.s ? 'B' : o.f ? 'f' : o.s ? 'S' : 'n'; }
  function setup(o) { return (o.f ? rgb(o.f) + ' rg ' : '') + (o.s ? rgb(o.s) + ' RG ' + num(o.lw || 0.6) + ' w ' + (o.dash ? '[' + o.dash.join(' ') + '] 0 d ' : '[] 0 d ') : ''); }

  /* ops → نص أوامر PDF، بارتفاع صفحة H لقلب المحور الرأسي */
  function stream(ops, H, used) {
    var out = [];
    ops.forEach(function (o) {
      var a, k = o[0];
      if (k === 'r') { a = o[5]; out.push(setup(a) + (a.rad ? rrect(o[1], H - o[2] - o[4], o[3], o[4], a.rad) : [num(o[1]), num(H - o[2] - o[4]), num(o[3]), num(o[4]), 're'].join(' ')) + ' ' + paint(a)); }
      else if (k === 'l') { a = o[5]; out.push(setup(a) + num(o[1]) + ' ' + num(H - o[2]) + ' m ' + num(o[3]) + ' ' + num(H - o[4]) + ' l S'); }
      else if (k === 'c') { a = o[4]; out.push(setup(a) + circ(o[1], H - o[2], o[3]) + ' ' + paint(a)); }
      else if (k === 'p') { a = o[2]; out.push(setup(a) + o[1].map(function (c) { var n = []; for (var i = 1; i < c.length; i += 2) n.push(num(c[i]), num(H - c[i + 1])); return n.join(' ') + (n.length ? ' ' : '') + c[0]; }).join(' ') + ' ' + paint(a)); }
      else if (k === 'sq') { a = o[2]; out.push(rgb(a.f) + ' rg ' + o[1].map(function (c) { return num(c[0]) + ' ' + num(H - c[1] - c[2]) + ' ' + num(c[2]) + ' ' + num(c[2]) + ' re'; }).join(' ') + ' f'); }
      else if (k === 'i') { used.img[o[1]] = 1; out.push('q ' + num(o[4]) + ' 0 0 ' + num(o[5]) + ' ' + num(o[2]) + ' ' + num(H - o[3] - o[5]) + ' cm /' + imgName(o[1]) + ' Do Q'); }
      else if (k === 'x') { used.st[o[1]] = 1; out.push('q 1 0 0 1 ' + num(o[2]) + ' ' + num(-o[3]) + ' cm /' + o[1] + ' Do Q'); }
      else if (k === 't') out.push(text(o, H, used));
    });
    return out.join('\n');
  }
  function imgName(k) { return 'I' + k.replace(/[^A-Za-z0-9]/g, ''); }

  function text(o, H, used) {
    var P = o[1], L = o[2], x = o[3], y = o[4], a = o[5], S = root.Shape, F = S.F[P.font], up = F.upem, z = P.size, g = S.glyphs(P, L), w = g.w * z / up;
    if (a.al === 'r') x -= w; else if (a.al === 'c') x -= w / 2;
    used.font[P.font] = 1;
    var s = '/Span<</ActualText<' + utf16(P.s.slice(L.a, L.b).replace(/[\u200e\u200f]/g, '')) + '>>>BDC BT ' + rgb(a.c || '#000000') + ' rg /' + fontName(P.font) + ' ' + num(z) + ' Tf 1 0 0 1 ' + num(x) + ' ' + num(H - y) + ' Tm ';
    var pen = 0, rise = 0, buf = '', arr = [], fl = function () { if (buf) { arr.push('<' + buf + '>'); buf = ''; } }, end = function () { fl(); if (arr.length) s += '[' + arr.join('') + ']TJ '; arr = []; };
    g.g.forEach(function (q) {
      if (q[2] !== rise) { end(); rise = q[2]; s += num(rise * z / up) + ' Ts '; }
      if (Math.abs(q[1] - pen) > 0.5) { fl(); arr.push(num(-(q[1] - pen) * 1000 / up)); pen = q[1]; }
      buf += hex4(q[0]); used.gid[P.font] = used.gid[P.font] || {}; used.gid[P.font][q[0]] = 1; pen += F.adv[q[0]];
    });
    end(); if (rise) s += '0 Ts ';
    return s + 'ET EMC';
  }
  function fontName(f) { return 'F' + f.replace(/[^A-Za-z]/g, ''); }

  /* doc = {pages:[{ops}], stamps:{id:{ops,w,h}}, title, fonts:{name:Uint8Array}, images:{key:{data,w,h}}, W, H} */
  Pdf.build = function (doc) {
    var W = doc.W || Pdf.W, H = doc.H || Pdf.H, z = root.fflate, used = { img: {}, st: {}, font: {}, gid: {} };
    var parts = [], off = [0], pos = 0, objs = 0;
    var push = function (u) { if (typeof u === 'string') u = latin(u); parts.push(u); pos += u.length; };
    var alloc = function () { return ++objs; };
    var obj = function (id, body, data) {
      off[id] = pos; push(id + ' 0 obj\n');
      if (data) { push(body.replace(/>>$/, '/Length ' + data.length + '>>') + '\nstream\n'); push(data); push('\nendstream\nendobj\n'); } else push(body + '\nendobj\n');
    };
    var flate = function (str) { return z.zlibSync(typeof str === 'string' ? latin(str) : str, { level: 6 }); };
    push('%PDF-1.5\n%\u00e2\u00e3\u00cf\u00d3\n');
    var cat = alloc(), pagesId = alloc(), info = alloc(), res = alloc();
    var streams = doc.pages.map(function (p) { return stream(p.ops, H, used); });
    var stamps = {}, more = Object.keys(used.st);
    more.forEach(function (id) { stamps[id] = stream(doc.stamps[id].ops, H, used); });
    var pids = streams.map(function (s) {
      var c = alloc(), p = alloc(); obj(c, '<</Filter/FlateDecode>>', flate(s));
      obj(p, '<</Type/Page/Parent ' + pagesId + ' 0 R/MediaBox[0 0 ' + num(W) + ' ' + num(H) + ']/Resources ' + res + ' 0 R/Contents ' + c + ' 0 R>>'); return p;
    });
    obj(pagesId, '<</Type/Pages/Count ' + pids.length + '/Kids[' + pids.map(function (p) { return p + ' 0 R'; }).join(' ') + ']>>');
    var fr = '', xr = '';
    Object.keys(used.font).forEach(function (f) {
      var F = root.Shape.F[f], a = alloc(), d = alloc(), fd = alloc(), ff = alloc(), tu = alloc(), nm = 'BIOAAA+' + f, sc = 1000 / F.upem;
      obj(ff, '<</Filter/FlateDecode/Length1 ' + doc.fonts[f].length + '>>', flate(doc.fonts[f]));
      obj(fd, '<</Type/FontDescriptor/FontName/' + nm + '/Flags 4/FontBBox[' + F.bbox.map(function (v) { return Math.round(v * sc); }).join(' ') + ']/ItalicAngle 0/Ascent ' + Math.round(F.asc * sc) + '/Descent ' + Math.round(F.desc * sc) + '/CapHeight ' + Math.round((F.cap || 700) * sc) + '/StemV 80/FontFile2 ' + ff + ' 0 R>>');
      obj(d, '<</Type/Font/Subtype/CIDFontType2/BaseFont/' + nm + '/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ' + fd + ' 0 R/CIDToGIDMap/Identity/DW 0/W[0[' + F.adv.map(function (v) { return num(v * sc); }).join(' ') + ']]>>');
      obj(tu, '<</Filter/FlateDecode>>', flate(toUni(F, used.gid[f])));
      obj(a, '<</Type/Font/Subtype/Type0/BaseFont/' + nm + '/Encoding/Identity-H/DescendantFonts[' + d + ' 0 R]/ToUnicode ' + tu + ' 0 R>>');
      fr += '/' + fontName(f) + ' ' + a + ' 0 R';
    });
    Object.keys(used.img).forEach(function (k) {
      var im = doc.images[k], i = alloc();
      obj(i, '<</Type/XObject/Subtype/Image/Width ' + im.w + '/Height ' + im.h + '/ColorSpace/Device' + (im.gray ? 'Gray' : 'RGB') + '/BitsPerComponent 8/Filter/DCTDecode>>', im.data); xr += '/' + imgName(k) + ' ' + i + ' 0 R';
    });
    Object.keys(stamps).forEach(function (id) { var i = alloc(); obj(i, '<</Type/XObject/Subtype/Form/BBox[0 0 ' + num(W) + ' ' + num(H) + ']/Resources<<>>/Filter/FlateDecode>>', flate(stamps[id])); xr += '/' + id + ' ' + i + ' 0 R'; });
    obj(res, '<</ProcSet[/PDF/Text/ImageC/ImageB]/Font<<' + fr + '>>/XObject<<' + xr + '>>>>');
    var d = new Date(), p2 = function (x) { return (x < 10 ? '0' : '') + x; };
    obj(info, '<</Title<' + utf16(doc.title || '') + '>/Creator<' + utf16('أحياء 2027') + '>/CreationDate(D:' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds()) + ')>>');
    obj(cat, '<</Type/Catalog/Pages ' + pagesId + ' 0 R/ViewerPreferences<</Direction/R2L/DisplayDocTitle true>>/Lang(ar)>>');
    var x0 = pos; push('xref\n0 ' + (objs + 1) + '\n0000000000 65535 f \n');
    for (var i = 1; i <= objs; i++) push(('000000000' + off[i]).slice(-10) + ' 00000 n \n');
    push('trailer\n<</Size ' + (objs + 1) + '/Root ' + cat + ' 0 R/Info ' + info + ' 0 R>>\nstartxref\n' + x0 + '\n%%EOF\n');
    var out = new Uint8Array(pos), q = 0; parts.forEach(function (u) { out.set(u, q); q += u.length; });
    return out;
  };

  function toUni(F, gids) {
    if (!F.rev) {
      F.rev = {}; Object.keys(F.la).forEach(function (c) { F.rev[F.la[c][1]] = c; });
      Object.keys(F.ar).forEach(function (k) { var d = F.ar[k], c = k.slice(1); if (c.length === 1 && d.length === 4 && !F.rev[d[1]]) F.rev[d[1]] = c; });
    }
    var L = Object.keys(gids).filter(function (g) { return F.rev[g]; }).map(function (g) { return '<' + hex4(+g) + '><' + utf16(F.rev[g]).slice(4) + '>'; }), s = '';
    for (var i = 0; i < L.length; i += 100) { var c = L.slice(i, i + 100); s += c.length + ' beginbfchar\n' + c.join('\n') + '\nendbfchar\n'; }
    return '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo<</Registry(Adobe)/Ordering(UCS)/Supplement 0>>def /CMapName/Adobe-Identity-UCS def /CMapType 2 def 1 begincodespacerange <0000><FFFF> endcodespacerange\n' + s + 'endcmap CMapName currentdict /CMap defineresource pop end end';
  }

  /* معاينة الصفحة على canvas. images[key] = عنصر قابل للرسم */
  var FACE = { 'BioNaskh-Regular': '400 {z}px BioNaskh', 'BioNaskh-Bold': '700 {z}px BioNaskh', 'BioReadex-Regular': '400 {z}px BioReadex', 'BioReadex-Bold': '700 {z}px BioReadex' };
  Pdf.draw = function (ctx, ops, stamps, images) {
    var style = function (a) { if (a.f) { ctx.fillStyle = a.f; } if (a.s) { ctx.strokeStyle = a.s; ctx.lineWidth = a.lw || 0.6; ctx.setLineDash(a.dash || []); } };
    var fin = function (a) { if (a.f) ctx.fill(); if (a.s) ctx.stroke(); };
    ops.forEach(function (o) {
      var k = o[0], a;
      if (k === 'r') {
        a = o[5]; style(a); ctx.beginPath(); var x = o[1], y = o[2], w = o[3], h = o[4], r = Math.min(a.rad || 0, w / 2, h / 2);
        if (r) { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); } else ctx.rect(x, y, w, h);
        fin(a);
      } else if (k === 'l') { a = o[5]; style(a); ctx.beginPath(); ctx.moveTo(o[1], o[2]); ctx.lineTo(o[3], o[4]); ctx.stroke(); }
      else if (k === 'c') { a = o[4]; style(a); ctx.beginPath(); ctx.arc(o[1], o[2], o[3], 0, 6.2832); fin(a); }
      else if (k === 'p') { a = o[2]; style(a); ctx.beginPath(); o[1].forEach(function (c) { if (c[0] === 'm') ctx.moveTo(c[1], c[2]); else if (c[0] === 'l') ctx.lineTo(c[1], c[2]); else if (c[0] === 'c') ctx.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]); else ctx.closePath(); }); fin(a); }
      else if (k === 'sq') { ctx.fillStyle = o[2].f; o[1].forEach(function (c) { ctx.fillRect(c[0], c[1], c[2], c[2]); }); }
      else if (k === 'i') { var im = images && images[o[1]]; if (im) ctx.drawImage(im, o[2], o[3], o[4], o[5]); else { ctx.fillStyle = '#e8ecea'; ctx.fillRect(o[2], o[3], o[4], o[5]); } }
      else if (k === 'x') { ctx.save(); ctx.translate(o[2], o[3]); Pdf.draw(ctx, stamps[o[1]].ops, stamps, images); ctx.restore(); }
      else if (k === 't') {
        var S = root.Shape, P = o[1], L = o[2], F = S.F[P.font], u = P.size / F.upem, w0 = S.glyphs(P, L).w * u, px = o[3]; a = o[5];
        if (a.al === 'r') px -= w0; else if (a.al === 'c') px -= w0 / 2;
        ctx.fillStyle = a.c || '#000'; ctx.font = FACE[P.font].replace('{z}', P.size); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        S.runs(P, L).forEach(function (r) { var s = P.s.slice(r.a, r.b), wr = S.width(s, P.font, P.size); ctx.direction = r.rtl ? 'rtl' : 'ltr'; ctx.fillText(s, px, o[4]); px += wr; });
      }
    });
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Pdf;
  root.Pdf = Pdf;
})(typeof window !== 'undefined' ? window : globalThis);
