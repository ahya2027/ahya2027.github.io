/* تنسيق صفحات A4: ورقة الأسئلة، ورقة الإجابة، المفتاح، الخطة، تقرير نقاط الضعف */
(function (root) {
  'use strict';
  var U = root.U || require('./util.js'), S = root.Shape || require('./shaper.js');
  var W = 595.28, H = 841.89, NR = 'BioNaskh-Regular', NB = 'BioNaskh-Bold', MR = 'BioReadex-Regular', MB = 'BioReadex-Bold';
  var Paper = { W: W, H: H, LET: ['أ', 'ب', 'ج', 'د'] };

  Paper.COLORS = {
    green: { name: 'أخضر', main: '#0a6b5e', dark: '#07463e', tint: '#e6f3f0', line: '#a9d0c8', acc: '#c5365f' },
    blue: { name: 'أزرق', main: '#1d5c9e', dark: '#143f6d', tint: '#e7eff8', line: '#b0cbe6', acc: '#c07a12' },
    rose: { name: 'وردي', main: '#b12f58', dark: '#741d39', tint: '#fbeaf0', line: '#e6b5c5', acc: '#0a6b5e' },
    amber: { name: 'كهرماني', main: '#9c5c08', dark: '#653b05', tint: '#fbf2e2', line: '#e3c896', acc: '#1d5c9e' },
    violet: { name: 'بنفسجي', main: '#633a96', dark: '#402562', tint: '#f1ecf8', line: '#cbbbe2', acc: '#b9780f' }
  };
  var INK = '#1b2422', BW = { main: '#000000', dark: '#000000', tint: '#f1f1f1', line: '#9a9a9a', acc: '#000000' };

  function Page(ctx) { this.ops = []; this.c = ctx; }
  Page.prototype = {
    rect: function (x, y, w, h, o) { this.ops.push(['r', x, y, w, h, o]); },
    line: function (x1, y1, x2, y2, o) { this.ops.push(['l', x1, y1, x2, y2, o]); },
    circle: function (x, y, r, o) { this.ops.push(['c', x, y, r, o]); },
    /* سطر واحد، يصغر تلقائيًا إن زاد عن max */
    text: function (s, f, z, x, y, o) {
      s = String(s); if (!s.trim()) return 0; o = o || {};
      if (o.max) { var w = S.width(s, f, z); if (w > o.max) z = Math.max(z * 0.55, z * o.max / w); }
      var P = S.wrap(s, f, z, 1e6); if (!P.lines.length) return 0;
      this.ops.push(['t', P, P.lines[0], x, y, { c: o.c || INK, al: o.al || 'r' }]); return P.lines[0].w;
    },
    para: function (P, x, y, lead, o) { var me = this; P.lines.forEach(function (L, i) { me.ops.push(['t', P, L, x, y + i * lead, { c: (o && o.c) || INK, al: (o && o.al) || 'r' }]); }); return P.lines.length * lead; }
  };

  /* ---------- زخرفة التطريز ---------- */
  function star(dx, dy) {
    var a = Math.abs(dx), b = Math.abs(dy), inside = a + b <= 6 || (a <= 4 && b <= 4); if (!inside) return 0;
    if (a + b <= 1) return 2;
    if (a === b && a <= 3) return 1;
    if ((a === 0 && b >= 3) || (b === 0 && a >= 3)) return 2;
    if (a + b === 3 || a + b === 2) return 0;
    var inner = a + b <= 5 && !(a <= 4 && b <= 4 && a + b > 5);
    if (a === 4 || b === 4) return a + b >= 6 || a + b <= 5 ? 1 : 1;
    return inner ? 0 : 1;
  }
  function diamond(dx, dy, r) { var d = Math.abs(dx) + Math.abs(dy); return d === r ? 1 : d <= 1 ? 2 : 0; }
  function band(cell, n, main, acc) {
    /* وحدة عرضها 22 خلية: نجمة ثم معيّن، بين خطين متعرجين */
    var A = [], B = [], put = function (x, y, c) { (c === 2 ? B : A).push([x * cell + cell * 0.06, y * cell + cell * 0.06, cell * 0.88]); };
    for (var x = 0; x < n; x++) {
      var m = x % 4; put(x, 0, 1); if (m < 2) put(x, 1, 1); if (m < 2) put(x, 17, 1); put(x, 18, 1);
      for (var y = 3; y <= 15; y++) {
        var u = ((x - Math.floor(n / 2)) % 22 + 22 + 6) % 22, c = u <= 12 ? star(u - 6, y - 9) : diamond(u - 17, y - 9, 3); if (c) put(x, y, c);
      }
    }
    return [['sq', A, { f: main }], ['sq', B, { f: acc }]];
  }
  /* وحدة النمط (22×19 خلية) لاستعمالها في رأس التطبيق */
  Paper.motif = function () {
    var o = []; for (var x = 0; x < 22; x++) {
      var m = x % 4; o.push([x, 0, 1], [x, 18, 1]); if (m < 2) o.push([x, 1, 1], [x, 17, 1]);
      for (var y = 3; y <= 15; y++) { var c = x <= 12 ? star(x - 6, y - 9) : diamond(x - 17, y - 9, 3); if (c) o.push([x, y, c]); }
    } return o;
  };
  function slim(cell, n, main, acc) {
    var A = [], B = [], put = function (x, y, c) { (c === 2 ? B : A).push([x * cell + cell * 0.06, y * cell + cell * 0.06, cell * 0.88]); };
    for (var x = 0; x < n; x++) for (var y = 0; y < 7; y++) { var u = ((x - Math.floor(n / 2)) % 8 + 12) % 8, d = Math.abs(u - 4) + Math.abs(y - 3); if (d === 3) put(x, y, 1); else if (d <= 1) put(x, y, 2); }
    return [['sq', A, { f: main }], ['sq', B, { f: acc }]];
  }

  /* ---------- إطار الصفحة ---------- */
  function newCtx(spec) {
    var bw = spec.style === 'bw', C = bw ? BW : Paper.COLORS[spec.color] || Paper.COLORS.green;
    var c = { spec: spec, C: C, bw: bw, deco: spec.style === 'deco', pages: [], stamps: {}, M: 40 };
    if (c.deco) {
      var cw = 1.62, n = Math.floor((W - 2 * 28) / cw); c.bw0 = n * cw; c.bx = (W - c.bw0) / 2; c.bandH = 19 * cw;
      c.stamps.TB = { ops: band(cw, n, C.main, C.acc) };
      var sc = 1.62, m = Math.floor((W - 2 * 28) / sc); c.stamps.TS = { ops: slim(sc, m, C.main, C.acc) }; c.slimH = 7 * sc;
    }
    return c;
  }
  function addPage(c, first) {
    var p = new Page(c); c.pages.push(p);
    if (c.deco) {
      if (first) p.ops.push(['x', 'TB', c.bx, 22]); else p.ops.push(['x', 'TS', c.bx, 24]);
      p.ops.push(['x', 'TS', c.bx, H - 24 - c.slimH]);
      var y0 = first ? 22 + c.bandH + 5 : 24 + c.slimH + 5, y1 = H - 24 - c.slimH - 5;
      [c.bx + 1, c.bx + 4].forEach(function (x, i) { p.line(x, y0, x, y1, { s: i ? c.C.line : c.C.main, lw: i ? 0.5 : 1.2 }); p.line(W - x, y0, W - x, y1, { s: i ? c.C.line : c.C.main, lw: i ? 0.5 : 1.2 }); });
      p.top = y0; p.bot = y1 - 24;
    } else { p.top = 34; p.bot = H - 52; }
    return p;
  }
  function footers(c, from, label) {
    var n = c.pages.length;
    c.pages.forEach(function (p, i) {
      if (p.nofoot) return; var y = c.deco ? H - 24 - c.slimH - 12 : H - 28, C = c.C;
      if (!c.deco) p.line(c.M, y - 13, W - c.M, y - 13, { s: C.line, lw: 0.6 });
      p.text('صفحة ' + (i + 1) + ' من ' + n, MR, 9, W / 2, y, { al: 'c', c: C.dark });
      if (c.spec.teacher) p.text(c.spec.teacher, MR, 9, W - c.M - 4, y, { c: C.dark, max: 190 });
      if (c.spec.school) p.text(c.spec.school, MR, 9, c.M + 4, y, { al: 'l', c: C.dark, max: 190 });
    });
  }

  /* عنوان الصفحة الأولى */
  function header(c, p, title, sub, fields) {
    var C = c.C, y = p.top, r = W - c.M, l = c.M, w = r - l;
    if (c.deco) {
      var tw = Math.min(w - 40, Math.max(230, S.width(title, MB, 20) + 56)), x = (W - tw) / 2; y += 8;
      p.rect(x, y, tw, 38, { f: C.main, rad: 6 }); p.rect(x + 3, y + 3, tw - 6, 32, { s: '#ffffff', lw: 0.7, rad: 4 });
      p.text(title, MB, 20, W / 2, y + 26, { al: 'c', c: '#ffffff', max: tw - 24 }); y += 38;
      if (sub) { p.text(sub, MR, 11, W / 2, y + 17, { al: 'c', c: C.dark, max: w }); y += 20; }
      y += 8;
    } else if (c.bw) {
      var h = sub ? 52 : 36; p.rect(l, y, w, h, { s: '#000000', lw: 1.1 }); p.text(title, MB, 18, W / 2, y + 24, { al: 'c', max: w - 30 });
      if (sub) p.text(sub, MR, 11, W / 2, y + 42, { al: 'c', max: w - 30 }); y += h + 8;
    } else {
      p.rect(r - 5, y + 2, 5, sub ? 42 : 26, { f: C.main }); p.text(title, MB, 22, r - 14, y + 22, { c: C.dark, max: w - 20 });
      if (sub) p.text(sub, MR, 11.5, r - 14, y + 41, { c: C.main, max: w - 20 }); y += (sub ? 48 : 32) + 4;
    }
    if (fields && fields.length) {
      var gap = 14, tot = U.sum(fields.map(function (f) { return f[1]; })), fx = r, avail = w - gap * (fields.length - 1);
      y += 13;
      fields.forEach(function (f) {
        var fw = avail * f[1] / tot, lw = p.text(f[0], MB, 10.5, fx, y, { c: C.dark });
        p.line(fx - lw - 5, y + 2, fx - fw, y + 2, { s: c.bw ? '#000000' : C.main, lw: 0.6, dash: [1.2, 2] }); fx -= fw + gap;
      });
      y += 10;
    }
    if (!c.deco) { y += 4; p.line(l, y, r, y, { s: c.bw ? '#000000' : C.main, lw: c.bw ? 0.8 : 1.2 }); } else { y += 3; p.line(l, y, r, y, { s: C.line, lw: 0.8 }); }
    return y + 12;
  }

  /* ---------- كتلة السؤال ---------- */
  function qBlock(c, q, cw, no) {
    var sp = c.spec, z = sp.size || 12, lead = z * 1.62, mk = sp.num ? 24 : 15, tw = cw - mk, C = c.C, b = { q: q, no: no, tw: tw, mk: mk, z: z, lead: lead };
    b.st = S.wrap(U.nb(q.q), NB, z, tw); b.h = b.st.lines.length * lead + 1;
    if (q.i) {
      var d = sp.dims[q.i] || [800, 500], mw = Math.min(tw * 0.94, sp.cols === 2 ? 224 : 292), mh = sp.cols === 2 ? 150 : 172, k = Math.min(mw / d[0], mh / d[1]); b.iw = d[0] * k; b.ih = d[1] * k; b.iy = b.h + 3; b.h = b.iy + b.ih + 7;
    }
    b.oy = b.h + 2;
    var ws = q.o.map(function (o) { return S.width(o, NR, z); }), max = Math.max.apply(null, ws), lab = 19, n = max + lab + 8 <= tw / 4 ? 4 : max + lab + 8 <= tw / 2 ? 2 : 1;
    b.n = n; b.op = q.o.map(function (o) { return S.wrap(U.nb(o), NR, z, n === 1 ? tw - lab : 1e6); }); b.rows = [];
    for (var i = 0; i < 4; i += n) { var hh = Math.max.apply(null, b.op.slice(i, i + n).map(function (P) { return P.lines.length * lead * 0.98; })); b.rows.push(hh); }
    b.h = b.oy + U.sum(b.rows) + 2; b.gap = sp.cols === 2 ? 9 : 11;
    b.draw = function (p, right, y) {
      var base = y + z * 1.12, r2 = right - mk, col = INK, main = C.main;
      if (sp.num) {
        if (c.bw) p.text(no + '.', MB, z * 0.98, right, base, {});
        else { p.rect(right - 20, y + 1.5, 20, z * 1.35, { f: C.tint, rad: 4 }); p.text(String(no), MB, z * 0.92, right - 10, base - 0.4, { al: 'c', c: C.dark, max: 18 }); }
      } else if (c.deco) { var cx = right - 5, cy = y + z * 0.82, s = 1.5; var A = [], B = []; for (var dx = -3; dx <= 3; dx++) for (var dy = -3; dy <= 3; dy++) { var m = Math.abs(dx) + Math.abs(dy); if (m === 3) A.push([cx + dx * s - s / 2, cy + dy * s - s / 2, s * 0.9]); else if (m <= 1) B.push([cx + dx * s - s / 2, cy + dy * s - s / 2, s * 0.9]); } p.ops.push(['sq', A, { f: main }], ['sq', B, { f: C.acc }]); }
      else if (c.bw) p.rect(right - 7, y + z * 0.55, 5, 5, { f: '#000000' });
      else p.circle(right - 4.5, y + z * 0.82, 3.1, { f: main });
      p.para(b.st, r2, base, lead, { c: col });
      if (q.i) { p.rect(r2 - tw / 2 - b.iw / 2 - 3, y + b.iy - 3, b.iw + 6, b.ih + 6, { s: c.bw ? '#8a8a8a' : C.line, f: '#ffffff', lw: 0.6, rad: c.bw ? 0 : 4 }); p.ops.push(['i', q.i, r2 - tw / 2 - b.iw / 2, y + b.iy, b.iw, b.ih]); }
      var oy = y + b.oy, cwid = tw / n;
      q.o.forEach(function (o, i) {
        var row = Math.floor(i / n), cl = i % n, ox = r2 - cl * cwid, yy = oy + U.sum(b.rows.slice(0, row)), on = sp.key === 'mark' && i === q.a, R = z * 0.54;
        p.circle(ox - 7, yy + z * 0.8, R, on ? { f: c.bw ? '#000000' : main } : { s: c.bw ? '#000000' : main, lw: 0.7 });
        p.text(Paper.LET[i], MB, z * 0.72, ox - 7, yy + z * 1.03, { al: 'c', c: on ? '#ffffff' : c.bw ? '#000000' : C.dark });
        p.para(b.op[i], ox - 19, yy + z * 1.12, lead * 0.98, {});
      });
    };
    return b;
  }

  /* spec: {title,sub,fields,teacher,school,style,color,cols,size,num,key:'none|page|mark',sheet,dims,
            forms:[{name,items:[{id,q,o,a,i}]}]} */
  Paper.exam = function (spec) {
    var c = newCtx(spec), cols = spec.cols === 2 ? 2 : 1, many = spec.forms.length > 1, GUT = 22;
    spec.forms.forEach(function (F, fi) {
      var p = addPage(c, true), y0 = header(c, p, spec.title + (many ? '، نموذج ' + F.name : ''), spec.sub, spec.fields), y = y0, col = 0, cw = (W - 2 * c.M - (cols - 1) * GUT) / cols, startY = y0;
      var rightOf = function (k) { return W - c.M - k * (cw + GUT); };
      var sep = function (pg, a) { if (cols === 2) pg.ops.push(['l', W / 2, a, W / 2, pg.bot - 2, { s: c.bw ? '#b5b5b5' : c.C.line, lw: 0.6 }]); };
      sep(p, startY - 2);
      /* إن لم يتسع السؤال التالي لما بقي من العمود نقدّم سؤالًا قريبًا يتسع له، حتى لا يبقى فراغ كبير */
      var todo = F.items.slice(), order = [];
      while (todo.length) {
        var pick = -1, b = null;
        for (var t = 0; t < Math.min(todo.length, 9); t++) { b = qBlock(c, todo[t], cw, order.length + 1); if (y + b.h <= p.bot || y <= startY + 1) { pick = t; break; } }
        if (pick < 0) { if (++col >= cols) { col = 0; p = addPage(c, false); startY = p.top + 10; sep(p, startY - 2); } y = startY; continue; }
        order.push(todo.splice(pick, 1)[0]);
        b.draw(p, rightOf(col), y); y += b.h + b.gap;
        if (cols === 1 && y < p.bot - 30) p.line(c.M + 30, y - b.gap * 0.42, W - c.M - 30, y - b.gap * 0.42, { s: c.bw ? '#d6d6d6' : c.C.tint, lw: 0.7 });
      }
      F.items = order;
      if (spec.sheet) sheet(c, F, many);
    });
    if (spec.key === 'page') spec.forms.forEach(function (F) { keyPage(c, F, many); });
    footers(c);
    return { pages: c.pages, stamps: c.stamps, title: spec.title };
  };

  /* ورقة إجابة بدوائر للتظليل */
  function sheet(c, F, many) {
    var p = addPage(c, true), n = F.items.length, C = c.C, y = header(c, p, 'ورقة الإجابة' + (many ? '، نموذج ' + F.name : ''), c.spec.title, c.spec.fields && c.spec.fields.length ? c.spec.fields : [['الاسم', 3], ['الشعبة', 1], ['التاريخ', 1.4]]);
    p.text('ظلّل دائرة واحدة لكل سؤال تظليلًا كاملًا بقلم رصاص.', MR, 10.5, W - c.M, y + 4, { c: INK }); y += 18;
    var cols = n <= 60 ? 4 : 5, avail = p.bot - y - 4, per = Math.ceil(n / cols), rh = Math.min(30, avail / Math.max(per, 1)), cw = (W - 2 * c.M) / cols, R = Math.min(7.2, rh * 0.36);
    if (per * 14 > avail) { per = Math.floor(avail / 14); rh = 14; R = 5; }
    F.items.slice(0, per * cols).forEach(function (q, i) {
      var k = Math.floor(i / per), r = i % per, x = W - c.M - k * cw, yy = y + r * rh + rh / 2;
      if (r % 2 === 0) p.rect(x - cw + 5, yy - rh / 2, cw - 8, rh, { f: c.bw ? '#f3f3f3' : C.tint });
      p.rect(x - 6.5, yy - 2, 3.5, 4, { f: '#000000' });
      p.text(String(i + 1), MB, 10.5, x - 20, yy + 3.7, { al: 'c', c: c.bw ? '#000000' : C.dark });
      for (var j = 0; j < 4; j++) { var ox = x - 40 - j * (cw - 48) / 4; p.circle(ox, yy, R, { f: '#ffffff', s: c.bw ? '#000000' : C.main, lw: 0.8 }); p.text(Paper.LET[j], MR, R * 1.25, ox, yy + R * 0.42, { al: 'c', c: c.bw ? '#555555' : C.main }); }
    });
  }

  function keyPage(c, F, many) {
    var p = addPage(c, true), C = c.C, y = header(c, p, 'مفتاح الإجابة' + (many ? '، نموذج ' + F.name : ''), c.spec.title, null), n = F.items.length, i0 = 0;
    while (i0 < n) {
      var cols = 6, cw = (W - 2 * c.M) / cols, rh = 21, cap = Math.floor((p.bot - y) / rh), take = Math.min(n - i0, cap * cols), per = Math.min(cap, Math.max(Math.ceil(take / cols), Math.min(10, take)));
      for (var i = 0; i < take; i++) {
        var k = Math.floor(i / per), r = i % per, x = W - c.M - k * cw, yy = y + r * rh + rh / 2;
        if (r % 2 === 0) p.rect(x - cw + 4, yy - rh / 2, cw - 6, rh, { f: c.bw ? '#f3f3f3' : C.tint });
        p.text(String(i0 + i + 1), MB, 11, x - 22, yy + 4, { al: 'c', c: C.dark });
        p.circle(x - 56, yy, 7.4, { f: c.bw ? '#000000' : C.main }); p.text(Paper.LET[F.items[i0 + i].a], MB, 9.5, x - 56, yy + 3.2, { al: 'c', c: '#ffffff' });
      }
      i0 += take; if (i0 < n) { p = addPage(c, false); y = p.top + 10; }
    }
  }

  /* ---------- الخطة الدراسية ---------- */
  Paper.plan = function (plan, o, Plan) {
    var spec = { style: o.style, color: o.color, teacher: '', school: '' }, c = newCtx(spec), C = c.C, p = addPage(c, true), pr = Plan.progress(plan);
    var y = header(c, p, 'خطة دراسة الأحياء', (o.name ? o.name + '، ' : '') + 'من ' + U.dateWords(plan.days[0].d) + ' إلى الامتحان في ' + U.dateWords(plan.cfg.exam, true), null), r = W - c.M, l = c.M, wk = -1;
    plan.days.forEach(function (d) {
      var w = Math.floor(U.diffDays(plan.cfg.start, d.d) / 7), h = Math.max(38, d.t.length * 17 + 11), need = h + (w !== wk ? 28 : 0);
      if (y + need > p.bot) { p = addPage(c, false); y = p.top + 8; }
      if (w !== wk) { wk = w; y += 4; p.rect(l, y, r - l, 20, { f: c.bw ? '#e9e9e9' : C.main, rad: c.bw ? 0 : 3 }); p.text('الأسبوع ' + (w + 1), MB, 11.5, r - 8, y + 14, { c: c.bw ? '#000000' : '#ffffff' }); y += 24; }
      p.text(U.dayName(d.d), MB, 11, r - 4, y + 14, { c: C.dark }); p.text(U.dateWords(d.d), MR, 9.5, r - 4, y + 27, { c: '#555555' });
      d.t.forEach(function (t, i) {
        var yy = y + 5 + i * 17, x = r - 104, s = Plan.sub(t); p.rect(x - 9.5, yy, 9.5, 9.5, { s: c.bw ? '#000000' : C.main, lw: 0.9, rad: 1.5, f: t.done ? (c.bw ? '#000000' : C.main) : '#ffffff' });
        var a = p.text(Plan.title(t), MB, 11, x - 16, yy + 9, { max: 215 }); if (s) p.text(s, MR, 10, x - 16 - a - 8, yy + 9, { c: '#444444', max: 380 - 16 - a - 60 });
        p.text(U.count(t.m, 'min'), MR, 10, l + 4, yy + 9, { al: 'l', c: '#444444' });
      });
      y += h; p.line(l, y - 3, r, y - 3, { s: c.bw ? '#cccccc' : C.line, lw: 0.6 });
    });
    footers(c); return { pages: c.pages, stamps: c.stamps, title: 'خطة دراسة الأحياء' };
  };

  /* ---------- تقرير المستوى ونقاط الضعف ---------- */
  Paper.report = function (st, o, Bank) {
    var c = newCtx({ style: o.style, color: o.color }), C = c.C, p = addPage(c, true), r = W - c.M, l = c.M, T = Bank.tree;
    var y = header(c, p, 'تقرير المستوى في الأحياء', (o.name ? o.name + '، ' : '') + U.dateWords(U.ymd(), true) + '، ' + U.count(st.tests, 'test') + '، ' + U.count(st.n, 'ans'), null);
    var head = function (t) { if (y + 60 > p.bot) { p = addPage(c, false); y = p.top + 10; } p.text(t, MB, 14, r, y + 12, { c: C.dark }); y += 24; };
    var bar = function (name, x, right) {
      if (y + 18 > p.bot) { p = addPage(c, false); y = p.top + 10; }
      p.text(name, MR, 11, r, y + 10, { max: 190 }); var bx = r - 200, bw = 200, v = x.n ? x.ok / x.n : 0;
      p.rect(bx - bw, y + 3, bw, 8, { f: c.bw ? '#e6e6e6' : C.tint, rad: 2 }); if (v > 0) p.rect(bx - bw * v, y + 3, bw * v, 8, { f: c.bw ? '#333333' : v < 0.6 ? '#c5365f' : v < 0.8 ? '#c17d0c' : '#00826b', rad: 2 });
      p.text(x.n ? Math.round(v * 100) + '%' : 'لا توجد إجابات', MB, 10.5, bx - bw - 10, y + 10.5, { c: INK }); if (x.n) p.text(x.ok + ' من ' + x.n, MR, 10, l, y + 10.5, { al: 'l', c: '#555555' }); y += 18.5;
    };
    head('مستوى الدروس'); Object.keys(st.lesson).forEach(function (k) { bar(T.lessons[k].name, st.lesson[k]); });
    y += 10; head('مستوى أنواع الأسئلة'); T.kinds.forEach(function (k, i) { bar(k, st.kind[i]); });
    y += 10; head('مهارات تحتاج علاجًا');
    if (!st.weak.length) { p.text('لا توجد مهارات ضعيفة في الاختبارات المسجلة.', MR, 11, r, y + 10); y += 20; }
    var room = Math.max(6, Math.floor((p.bot - y) / 18.5));
    st.weak.filter(function (w) { return w.n >= 2; }).concat(st.weak.filter(function (w) { return w.n < 2; })).slice(0, Math.min(16, room)).forEach(function (w) {
      if (y + 18 > p.bot + 2) { p = addPage(c, false); y = p.top + 10; }
      var s = Bank.skill(w.key); p.circle(r - 4, y + 7, 3.6, { f: c.bw ? '#000000' : w.state === 1 ? '#c5365f' : '#c17d0c' }); p.text(s.n, MB, 11, r - 14, y + 11, { max: 200 });
      p.text(T.lessons[w.l].name, MR, 10, r - 225, y + 11, { c: '#444444', max: 150 }); p.text('الرزمة ص ' + s.p, MR, 10, r - 385, y + 11, { c: '#444444', max: 80 }); p.text(w.ok + ' من ' + w.n, MR, 10, l, y + 11, { al: 'l', c: '#444444' }); y += 18.5;
    });
    footers(c); return { pages: c.pages, stamps: c.stamps, title: 'تقرير المستوى في الأحياء' };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Paper;
  root.Paper = Paper;
})(typeof window !== 'undefined' ? window : globalThis);
