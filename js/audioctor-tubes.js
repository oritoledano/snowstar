/* The iPhone app's effect tubes on a canvas: a port of its own drawing code (mobile/Audioctor/App/EffectTubes.swift,
   BladeTube, SpaceTube.sky, TapeTube.film, CureBall's liquid), so the page's tubes move as the app's do. Points are the
   app's: H is 56, W what the glass is long. AudioctorTubes.draw(ctx, id, kind, W, H, level, t).
   When the app's drawing changes, change it here (contracts/registry.json, "audioctor-effects-stage"). */
window.AudioctorTubes = (function () {
  'use strict';
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, exp = Math.exp, pow = Math.pow, floor = Math.floor;
  var mod = function (a, b) { return a - b * floor(a / b); };
  var rnd = function (i, k) { var s = sin((i * 127 + k * 311) * 12.9898) * 43758.5453; return s - floor(s); };
  var C = { pink: [255, 92, 138], gold: [255, 211, 138], teal: [63, 214, 198], violet: [155, 123, 255], ember: [255, 69, 31], lavaTop: [255, 158, 51], lime: [200, 242, 58],
    mist: [190, 236, 240], depth: [4, 16, 24], silver: [205, 212, 220], oxide: [84, 44, 24], blush: [255, 178, 205], nebula: [150, 92, 235], starlight: [255, 240, 214], night: [28, 14, 66],
    steel: [158, 189, 214], ice: [143, 242, 255], deep: [13, 41, 61], white: [255, 255, 255], black: [0, 0, 0] };
  var rgb = function (r, g, b) { return [r * 255, g * 255, b * 255]; };
  var a = function (c, o) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (o == null ? 1 : max(0, min(1, o))) + ')'; };

  /* colour, the glass's dark, where the demo rests */
  var FX = {
    focus: { color: C.teal, dark: [3, 10, 12], sweet: 1 },
    voice: { color: C.ice, dark: [3, 10, 16], sweet: 1 },
    space: { color: C.nebula, dark: [3, 3, 9], sweet: 1 },
    dryer: { color: rgb(1, .74, .5), dark: [13, 6, 3], sweet: 1 },
    tape: { color: C.silver, dark: [10, 8, 7], sweet: 1 },
    tunnel: { color: C.mist, dark: [3, 9, 14], sweet: .85 },
    echo: { color: C.lime, dark: [8, 11, 3], sweet: .75 },
    phone: { color: rgb(.4, .92, .62), dark: [4, 13, 9], sweet: 1 },
    megaphone: { color: rgb(1, .52, .34), dark: [16, 6, 4], sweet: 1 },
    radio: { color: rgb(1, .72, .36), dark: [17, 9, 4], sweet: 1 },
    cassette: { color: C.pink, dark: [14, 8, 11], sweet: 1 },
    underwater: { color: rgb(.36, .8, 1), dark: [2, 8, 18], sweet: 1 },
    door: { color: C.violet, dark: [8, 5, 14], sweet: 1 },
    thought: { color: rgb(.86, .79, 1), dark: [9, 7, 18], sweet: 1 },
    slow: { color: rgb(.55, .86, 1), dark: [4, 9, 15], sweet: 1 },
    demon: { color: rgb(1, .34, .28), dark: [13, 3, 4], sweet: 1 }
  };

  function FXD(ctx, W, H, L, t, kind) {
    var X = W * L, on = L > .003;
    var fill = function (s) { ctx.fillStyle = s; ctx.fill(); }, rect = function (x, y, w, h, s) { if (w <= 0 || h <= 0) return; ctx.fillStyle = s; ctx.fillRect(x, y, w, h); };
    var stroke = function (s, w, cap) { ctx.strokeStyle = s; ctx.lineWidth = w || 1; ctx.lineCap = cap ? 'round' : 'butt'; ctx.lineJoin = 'round'; ctx.stroke(); };
    var dot = function (x, y, r) { ctx.beginPath(); ctx.arc(x, y, max(0, r), 0, 2 * PI); };
    var rr = function (x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, max(0, w), max(0, h), r); };
    var seg = function (x0, y0, x1, y1) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); };
    var across = function (stops, x0, x1) { var g = ctx.createLinearGradient(x0, 0, x1, 0); stops.forEach(function (s) { g.addColorStop(max(0, min(1, s[0])), s[1]); }); return g; };
    var down = function (stops, y0, y1) { var g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { g.addColorStop(max(0, min(1, s[0])), s[1]); }); return g; };
    var loud = function (x) { return .18 + .82 * abs(sin(x * .019 - t * .7)) * (.6 + .4 * sin(x * .051 - t * 1.9)); };
    var voice = function (x) { return loud(x) * (.55 * sin(x * .17 - t * 4.4) + .4 * sin(x * .43 - t * 7.1) + .28 * sin(x * .97 - t * 11)); };
    var line = function (x0, x1, step, y) { ctx.beginPath(); if (x1 <= x0) return; ctx.moveTo(x0, y(x0)); for (var x = x0 + step; x < x1; x += step) ctx.lineTo(x, y(x)); };
    var plain = function (from, o) { line(from, W, 1.5, function (x) { return H / 2 + .33 * H * voice(x); }); stroke(a(C.white, o == null ? .3 : o), 1); };
    var body = function (swing, speed) { ctx.beginPath(); ctx.moveTo(0, 0); for (var y = 0; y <= H + 2; y += 3) { var w = swing * sin(y * .16 + t * speed) + .55 * swing * sin(y * .37 - t * speed * 1.5); ctx.lineTo(max(0, X + w * min(1, L * 14)), y); } ctx.lineTo(0, H + 2); ctx.closePath(); };
    var clip = function (path, draw) { ctx.save(); path(); ctx.clip(); draw(); ctx.restore(); };
    var left = function () { ctx.beginPath(); ctx.rect(0, 0, X, H); };
    var glow = function (c, r) { ctx.shadowColor = a(c, 1); ctx.shadowBlur = r * 2; }, dull = function () { ctx.shadowBlur = 0; };
    var arch = function (x, y, w, h) { var r = w / 2; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.arc(x + r, y + r, r, PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); };

    var fx = {};

    fx.dryer = function () {
      var wet = rgb(.55, .78, .95), warm = rgb(1, .74, .5), hot = rgb(1, .45, .22);
      for (var k = 5; k >= 1; k--) (function (k) { line(X, W, 2, function (x) { return H / 2 + .33 * H * voice(x - 17 * k) * (1 - .1 * k); }); stroke(a(wet, .42 - .065 * k), 1.2 + .5 * k); })(k);
      plain(X, .6); if (!on) return;
      body(3, 2.6); fill(across([[0, a(hot, .75)], [.5, a(hot, .34)], [.9, a(warm, .3)], [1, a(warm, .75)]], 0, max(40, X)));
      clip(function () { body(3, 2.6); }, function () {
        for (var i = 0; i < 9; i++) (function (i) { var u = mod(t * (.32 + .1 * rnd(i, 3)) + rnd(i, 1), 1), y = H * (.1 + .8 * rnd(i, 2)), x = (X + 60) * u - 40;
          line(x, x + 34, 3, function (q) { return y + 2.2 * sin(q * .13 - t * 5 + i); }); stroke(a(C.white, .32 * sin(u * PI)), 1.6, 1); })(i);
        line(0, X, 1.5, function (x) { return H / 2 + .33 * H * voice(x); }); stroke(a(C.white, .95), 2, 1);
      });
    };

    fx.underwater = function () {
      plain(X); if (!on) return;
      if (kind === 1) {
        var bw = 25, bh = H / 4;
        clip(left, function () {
          rect(0, 0, X, H, a(rgb(.13, .06, .07)));
          for (var r = 0; r < 4; r++) for (var k = -1; k <= floor(W / bw) + 1; k++) {
            var x = k * bw + (r % 2 ? bw / 2 : 0), y = r * bh, mid = x + bw / 2; if (x > X) break;
            var hit = max(0, sin(mid * .035 - t * 2.4)) * loud(mid) * (1 - abs(r - 1.5) / 3), tint = .85 + .3 * rnd(k + 40, r + 3);
            rr(x + 1, y + 1, bw - 2, bh - 2, 1.8); fill(a(rgb(.55 * tint, .2 * tint, .2 * tint))); fill(a(C.gold, .55 * hit * hit));
          }
          line(0, X, 1.5, function (x) { return H / 2 + .2 * H * loud(x) * sin(x * .07 - t * 2.4); }); stroke(a(C.white, .55), 1.6, 1);
        });
        rect(X - 1.5, 0, 3, H, a(rgb(.95, .7, .55))); return;
      }
      var deep = rgb(.02, .1, .32), blue = rgb(.05, .36, .72), aqua = rgb(.36, .84, 1);
      body(2.4, 1.7); fill(across([[0, a(deep)], [.55, a(blue)], [.93, a(aqua)], [1, '#fff']], 0, max(40, X)));
      clip(function () { body(2.4, 1.7); }, function () {
        var i, x;
        for (i = 0; i < 6; i++) { x = W * (i + .4) / 6 + 12 * sin(t * .5 + i * 1.7); var w = 9 + 7 * sin(t * .8 + i); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x + w - 26, H); ctx.lineTo(x - 34, H); ctx.closePath(); fill(down([[0, a(C.white, .2)], [1, a(C.white, 0)]], 0, H)); }
        line(0, X, 1.5, function (x) { return H / 2 + .3 * H * loud(x) * sin(x * .06 - t * 2); }); stroke(a(C.white, .85), 2, 1);
        for (i = 0; i < 3; i++) { var k = mod(t * (.035 + .02 * rnd(i, 3)) + rnd(i, 5), 1); x = -14 + (W + 28) * k; var y = H * (.24 + .5 * rnd(i, 7)) + 3 * sin(t * 1.3 + i * 2), s = 5 + 2.5 * rnd(i, 9), tail = 1.6 * sin(t * 9 + i);
          ctx.beginPath(); ctx.ellipse(x, y, s, s * .52, 0, 0, 2 * PI); ctx.moveTo(x - s * .8, y); ctx.lineTo(x - s * 1.8, y - s * .6 + tail); ctx.lineTo(x - s * 1.8, y + s * .6 + tail); ctx.closePath(); fill(a(i === 1 ? C.pink : C.gold, .9)); dot(x + s * .5, y - s * .12, .9); fill(a(deep)); }
        for (i = 0; i < floor(10 + 26 * L); i++) { var q = mod(t * (.25 + .35 * rnd(i, 11)) + rnd(i, 13), 1), r = .9 + 2.4 * rnd(i, 17); dot(X * rnd(i, 19) + 3 * sin(t * 2.4 + i), H + 4 - (H + 8) * q, r); fill(a(C.white, .14)); stroke(a(C.white, .65), .7); }
      });
    };

    fx.echo = function () {
      var color = C.lime, i, x, r;
      if (kind === 1) {
        var beat = mod(t / 1.5, 1), n = 5; plain(X); if (!on) return;
        rect(0, 0, X, H, across([[0, a(color, .3)], [1, a(color, .04)]], 0, max(20, X)));
        for (i = 0; i < n; i++) { var f = i / n; x = 22 + (X - 30) * f; var age = beat - f * .45; if (!(x > 0 && (X > 24 || i === 0))) continue;
          var lit = age > 0 ? exp(-age * 7) : 0, tall = H * (.72 - .44 * f), w = 5.5 - 3 * f; rr(x - w / 2, H / 2 - tall / 2, w, tall, w / 2); fill(a(i ? color : C.white, (.32 + .68 * lit) * (1 - .5 * f)));
          if (lit > .03) { dot(x, H / 2, 6 + 40 * age); stroke(a(color, lit * (.8 - .5 * f)), 1.6 - f); } }
        rect(X - 1, 0, 2, H, a(C.white, .8)); return;
      }
      rect(0, 0, X, H, across([[0, a(color, .05)], [1, a(color, .3)]], 0, max(20, X)));
      if (!on) { plain(0); return; } plain(X);
      var far = max(30, X), hop = 34, yy = function (x) { var u = mod(x / hop, 2); return 8 + (H - 16) * (u < 1 ? u : 2 - u); };
      for (var b = 0; b < 2; b++) { var k = mod(t / 2.8 + b / 2, 1); x = far * k;
        for (var g = 16; g >= 0; g--) { var gx = x - g * 5; if (gx < 0) continue; var z = 1 - g / 17; dot(gx, yy(gx), 1.2 + 4.6 * z * (1 - .45 * k)); fill(a(g ? color : C.white, (g ? .5 * z * z : 1) * (1 - .6 * k))); }
        for (var m = 1; m * hop < x; m++) { var hx = m * hop, old = (x - hx) / 60; if (old < 1) { dot(hx, m % 2 ? H - 2 : 2, 3 + 17 * old); stroke(a(color, .75 * (1 - old)), 1.4); } } }
      rect(X - 1, 0, 2, H, a(C.white, .8));
    };

    fx.radio = function () {
      var amber = FX.radio.color, i, x;
      if (kind === 1) {
        var cx = W * .5, cy = H * 3.1;
        for (i = 0; i < 15; i++) { dot(cx, cy + .5 * sin(t * 3.5 + i), cy - 3 - i * 4); stroke(a(C.white, i % 4 ? .08 : .17), .9); }
        for (i = 0; i < 3; i++) { var q = mod(t * .9 + i * 2.1 + PI, 6.28) - PI, an = -PI / 2 + q * .35; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, cy, an - .05, an + .05); ctx.closePath(); fill(a(amber, .12)); }
        if (!on) { plain(0); return; }
        rect(0, 0, X, H, across([[0, a(amber, .42)], [1, a(amber, .14)]], 0, max(20, X)));
        for (i = 0; i < floor(5 + 16 * L); i++) { var n = floor(t * 7) + i * 29; dot(X * rnd(i, n % 211), H * rnd(i + 50, n % 197), .5 + rnd(i, 7)); fill(a(C.white, .7)); }
        var ny = H * .6 + 1.6 * sin(t * 3.5); seg(X + 46, -8, X + 9, ny - 13); stroke('#ccc', 3, 1);
        ctx.save(); ctx.translate(X + 5, ny - 9); ctx.rotate(-50 * PI / 180); rr(-8, -4, 16, 8, 2); fill('#f2f2f2'); ctx.restore();
        dot(X, ny, 2); fill(a(amber)); dot(X, ny, 6); fill(a(amber, .35)); plain(X + 40, .2); return;
      }
      rect(0, 0, W, H, across([[0, a(amber, .1 + .4 * L)], [max(.02, L), a(amber, .08 + .3 * L)], [min(1, L + .14), a(amber, 0)]], 0, W));
      for (x = 16, i = 0; x < W - 8; x += 7, i++) rect(x, 8, i % 5 ? .8 : 1.2, i % 5 ? 6 : 12, a(C.gold, i % 5 ? .4 : .8));
      ctx.font = '700 8.5px ui-rounded,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ['55', '60', '70', '80', '100', '120', '160'].forEach(function (s, k) { var at = 34 + (W - 68) * k / 6; ctx.fillStyle = a(C.gold, at < X ? .95 : .4); ctx.fillText(s, at, 27); });
      var y0 = H * .74, hiss = floor(t * 24); line(X, W, 1.5, function (x) { return y0 + .17 * H * voice(x); }); stroke(a(C.white, .28), 1); if (!on) return;
      line(0, X, 2, function (x) { var v = max(-.5, min(.5, voice(x) * 1.5)); return y0 + H * (.19 * v + .1 * (rnd(floor(x) + hiss * 13, 3) - .5)); }); stroke(a(amber), 1.2);
      glow(C.ember, 5); rect(X - 1.1, 3, 2.2, H - 6, a(rgb(1, .36, .2))); dull();
    };

    fx.cassette = function () {
      var y0 = H / 2, i, k;
      if (kind === 1) {
        plain(X); if (!on) return;
        clip(left, function () {
          rect(0, 0, X, H, across([[0, a(rgb(.07, .05, .3))], [1, a(rgb(.32, .05, .4))]], 0, max(20, X)));
          var off = 1.4 + 2.6 * L, jump = rnd(floor(t * 3), 5) > .75 ? 3 : 0; ctx.globalCompositeOperation = 'lighter';
          [[-off, rgb(1, .1, .35)], [0, rgb(.1, .85, .5)], [off, rgb(.15, .35, 1)]].forEach(function (p) { line(0, X, 2, function (x) { return H / 2 + .3 * H * voice(x - p[0] * 1.6) + jump * sin(x * .4); }); stroke(a(p[1]), 2.2); });
          ctx.globalCompositeOperation = 'source-over'; for (var y = 0; y < H; y += 2.6) rect(0, y, X, 1, 'rgba(0,0,0,.32)');
          var by = H * (1.15 - 1.3 * mod(t * .23, 1));
          for (i = 0; i < floor(X / 5); i++) { var n = floor(t * 26) + i * 17; rect(X * rnd(i, n % 211), by + 7 * rnd(i + 9, n % 193), 3 + 15 * rnd(i, n % 199), 1.1, a(C.white, .35 + .5 * rnd(i, 5))); }
          if (X > 78) { ctx.font = '800 10px ui-monospace,Menlo,monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = a(C.white, .9); ctx.fillText('PLAY ▶', 18, 14); }
        });
        rect(X - 1, 0, 2, H, a(C.white, .85)); return;
      }
      if (on) [C.pink, rgb(1, .55, .35), C.gold, C.teal].forEach(function (c, i) { var h = H * .62 / 4; rect(0, H * .19 + i * h, X, h, across([[0, a(c, .4)], [1, a(c, .95)]], 0, max(20, X))); });
      rect(X, H * .19, W - X, H * .62, a(C.white, .05));
      var p = 44, q = W - 44, s = 15 + 11 * (1 - L), e = 15 + 11 * L, spin = t * 1.8 + .05 * sin(t * 5);
      [[p, s], [q, e]].forEach(function (o) { var x = o[0], r = o[1]; dot(x, y0, r); fill(a(rgb(.16, .09, .08))); for (k = 0; k < 3; k++) { dot(x, y0, r - 2 - k * 3); stroke(a(C.white, .09), .8); }
        dot(x, y0, 11); fill('#ededed'); dot(x, y0, 6.4); fill(a(FX.cassette.dark)); for (k = 0; k < 6; k++) { var u = spin + k * PI / 3; seg(x + cos(u) * 4.4, y0 + sin(u) * 4.4, x + cos(u) * 8, y0 + sin(u) * 8); stroke('#ededed', 2, 1); } });
      [[H - 5, 0], [5, 1.7]].forEach(function (o) { line(p, q, 6, function (x) { return o[0] + .9 * L * sin(x * .09 + t * 7 + o[1]); }); stroke(a(rgb(.42, .24, .18)), 2.4); });
      if (!on) return; line(p + 30, min(X, q - 30), 1.5, function (x) { return y0 + .16 * H * voice(x) + 1.4 * sin(t * 2.6 + x * .02); }); stroke(a(C.white, .9), 1.3); rect(X - 1, 0, 2, H, a(C.white, .85));
    };

    fx.phone = function () {
      var green = FX.phone.color, walkie = kind === 1, x; plain(X); if (!on) return;
      rect(0, 0, X, H, across([[0, a(green, .08)], [1, a(green, .3)]], 0, max(20, X))); var step = 5, sent = mod(t / 2.6, 1);
      for (x = 3; x < X - 3; x += step) { var v = max(-1, min(1, Math.round(voice(x) * 6) / 4)), talk = !walkie || sin(x * .03 - t * 1.1) > -.45; if (!talk) v = 0;
        var h = max(2, abs(v) * H * .62), lit = .5 + .5 * exp(-pow((x / W - sent * 1.3) * 7, 2)); rr(x, H / 2 - h / 2, step - 1.8, h, 1); fill(a(green, lit));
        if (walkie && !talk && rnd(floor(x) + floor(t * 22) * 7, 3) > .45) { var n = H * .32 * rnd(floor(x) + floor(t * 22), 9); rect(x, H / 2 - n / 2, 1.5, n, a(C.white, .35)); } }
      if (walkie) { x = max(14, X - 4); glow(green, 5); rr(x - 8, H * .32, 16, H * .8, 3); fill('#ebebeb'); seg(x + 4.5, H * .32, x + 4.5, 3); stroke('#ebebeb', 2.6, 1); dull(); for (var i = 0; i < 3; i++) rect(x - 5, H * .66 + i * 4, 10, 1.6, a(FX.phone.dark)); dot(x - 4, H * .45, 2); fill(sin(t * 6) > 0 ? a(C.ember) : '#590d05'); return; }
      var s = 15; ctx.save(); ctx.translate(max(15, X - 2), H / 2); ctx.rotate((-45 + 7 * sin(t * 34) * max(0, sin(t * 2.1))) * PI / 180); glow(green, 5);
      ctx.beginPath(); ctx.moveTo(-s * .72, s * .12); ctx.quadraticCurveTo(0, -s * .62, s * .72, s * .12); stroke('#fff', s * .36, 1); [-.98, .42].forEach(function (q) { rr(q * s, -s * .02, s * .56, s * .5, s * .14); fill('#fff'); }); dull(); ctx.restore();
    };

    fx.megaphone = function () {
      var hot = FX.megaphone.color, far = kind === 1; plain(X + 10, .22); if (!on) return;
      rect(0, 0, X, H, across([[0, a(hot, .06)], [1, a(hot, .32)]], 0, max(20, X))); var k = .7 + 2.3 * L;
      line(0, X - 12, 1.5, function (x) { return H / 2 + H * max(-.36, min(.36, .33 * k * voice(x))); }); stroke(a(hot), 1.8);
      var push = 1 + .07 * sin(t * 9) * loud(X), x = max(20, X - 6), n = far ? 5 : 3;
      for (var i = 0; i < n; i++) { var f = mod(t * (far ? .42 : .85) + i / n, 1); ctx.beginPath(); ctx.arc(x + 2, H / 2, 8 + f * (far ? 92 : 44), -46 * PI / 180, 46 * PI / 180); stroke(a(far && i % 2 ? C.gold : hot, (1 - f) * (.35 + .6 * L)), 2.4 - 1.4 * f, 1); }
      ctx.save(); ctx.translate(x, H / 2); ctx.scale(push, push);
      (far ? [[-10.5, .62], [10.5, .62]] : [[0, 1]]).forEach(function (o) { ctx.save(); ctx.translate(0, o[0]); ctx.scale(o[1], o[1]); ctx.beginPath(); ctx.moveTo(-20, -5); ctx.lineTo(4, -15); ctx.lineTo(4, 15); ctx.lineTo(-20, 5); ctx.closePath(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 6; fill(down([[0, '#fff'], [1, a(rgb(1, .82, .74))]], -15, 15)); dull();
        ctx.beginPath(); ctx.ellipse(4, 0, 4, 15, 0, 0, 2 * PI); fill(a(hot)); if (!far) { seg(-14, 7, -11, 16); stroke('#fff', 4, 1); } ctx.restore(); }); ctx.restore();
    };

    fx.door = function () {
      var i, x;
      if (kind === 1) {
        var color = C.violet; plain(X + 10, .2); if (!on) return; rect(0, 0, X, H, across([[0, a(color, .06)], [1, a(color, .34)]], 0, max(20, X)));
        for (i = 0; i < floor(X / 6); i++) { x = 4 + 6 * i; var h = 2 + 11 * abs(sin(x * .9 - t * 9)) * loud(x); rr(x, H / 2 - h / 2, 1.7, h, .8); fill(a(i % 3 ? color : C.white, .75)); }
        [[-9, 1], [10, -1]].forEach(function (o) { var x = max(13, X - 2), y = H / 2 + o[0] + 1.2 * sin(t * 2 + o[0]); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 26, y + o[1] * 13, x + 64, H / 2 + 2 * sin(t)); stroke(a(C.white, .7), 1.6);
          dot(x, y, 7); fill('#fff'); dot(x - 2.4, y, 3.6); fill(a(rgb(.25, .2, .4))); var f = mod(t * 1.6 + o[0], 1); dot(x, y, 8 + 9 * f); stroke(a(color, .7 * (1 - f)), 1); }); return;
      }
      rect(X, 0, W - X, H, across([[0, a(C.violet, .34 * L)], [.4, a(C.violet, 0)]], X, W + 1)); plain(X + 12, .16); if (!on) return;
      var beat = exp(-3.2 * mod(t * 2.05, 1));
      clip(left, function () {
        rect(0, 0, X, H, a(rgb(.1 + .1 * beat, .03, .2 + .12 * beat))); ctx.globalCompositeOperation = 'lighter'; var lights = [C.pink, C.teal, C.gold, C.violet, C.lime];
        for (i = 0; i < 7; i++) { x = W * (i + .5) / 7; var an = .6 * sin(t * (.9 + .2 * (i % 3)) + i * 1.9); ctx.beginPath(); ctx.moveTo(x, -6); ctx.lineTo(x + 80 * sin(an - .13), 80); ctx.lineTo(x + 80 * sin(an + .13), 80); ctx.closePath(); fill(down([[0, a(lights[i % 5], .4 + .5 * beat)], [1, a(lights[i % 5], 0)]], 0, H * 1.1)); }
        ctx.globalCompositeOperation = 'source-over';
        for (i = 0; i < floor(W / 15); i++) { x = 8 + 15 * i + 3 * rnd(i, 3); var y = H - 9 - 5 * rnd(i, 5) - 4 * beat * (.5 + rnd(i, 7)), r = 5 + 1.6 * rnd(i, 9); dot(x, y, r); fill('rgba(0,0,0,.82)'); rr(x - r * 1.5, y + r * .8, r * 3, 24, r); fill('rgba(0,0,0,.82)'); }
      });
      var dx = max(2, X - 9); rect(dx, 0, 13, H, across([[0, a(rgb(.36, .25, .5))], [1, a(rgb(.2, .13, .32))]], dx, dx + 13)); rect(dx - 1, 0, 2, H, a(C.white, .35 + .6 * beat)); dot(dx + 9, H * .54, 2.3); fill(a(C.gold));
    };

    fx.thought = function () {
      var lilac = FX.thought.color, i; plain(X + 24, .2);
      for (i = 0; i < 26; i++) { dot(W * rnd(i, 3), H * rnd(i, 5), .5 + .7 * rnd(i, 7)); fill(a(C.white, .15 + .4 * max(0, sin(t * (.8 + rnd(i, 9)) + i)))); } if (!on) return;
      var n = max(1, floor(X / 15)); for (var pass = 0; pass < 2; pass++) for (i = 0; i <= n; i++) { var x = X * i / n - 5, r = H * (.31 + .08 * rnd(i, 11)) * min(1, L * 9 + .2) + 1.5 * sin(t * 1.1 + i * 1.3) - (pass ? 3 : 0), y = H * (i % 2 ? .66 : .35) + 1.5 * sin(t * .8 + i); if (r > 0) { dot(x, y, r); fill(pass ? a(rgb(.55, .45, .85)) : a(lilac, .55)); } }
      line(6, max(6, X - 14), 1.5, function (x) { return H / 2 + .17 * H * loud(x) * sin(x * .12 - t * 2.2); }); stroke(a(C.white, .95), 2, 1);
      for (i = 0; i < 3; i++) { var k = mod(t * .5 + i / 3, 1); dot(X + 30 - 22 * k, H * (.78 - .2 * k), 1.6 + 4 * k); fill(a(lilac, sin(k * PI))); }
    };

    fx.slow = function () {
      var ice = FX.slow.color, i, x; plain(X); if (!on) return;
      if (kind === 1) {
        rect(0, 0, X, H, across([[0, a(ice, .36)], [1, a(ice, .06)]], 0, max(20, X)));
        var u = mod(t / 3.4, 1), run = .42, v = min(1, max(0, (u - run) / .4)), gone = (u < run ? u : run + .4 * (v - v * v / 2)) * 5.6, speed = u < run ? 1 : max(0, 1 - v), fade = u > .9 ? (1 - u) / .1 : min(1, u / .06), k = .16 + .5 * speed;
        line(0, X, 1.5, function (x) { return H / 2 + .3 * H * (.25 + .75 * speed) * loud(x) * sin(x * k * .55 - gone * 5); }); stroke(a(C.white, .35 + .65 * speed * fade), 1.8, 1);
        x = max(21, X - 8); dot(x, H / 2, 20); fill('#171a1f'); stroke('#fff', 2.2); for (i = 0; i < 3; i++) { var g = gone * 2.6 + i * 2 * PI / 3; dot(x + cos(g) * 11, H / 2 + sin(g) * 11, 5); fill(a(ice, .35 + .65 * speed)); } dot(x, H / 2, 3.4); fill('#fff'); return;
      }
      rect(0, 0, X, H, across([[0, a(ice, .4)], [1, a(ice, .06)]], 0, max(20, X))); var turn = t * 1.1;
      line(0, X, 1.5, function (x) { var p = 46 * Math.log(1 + 5 * x / max(1, X)); return H / 2 + .31 * H * (.5 + .5 * abs(sin(p * .1 - turn * .5))) * sin(p * .6 - turn); }); stroke('#fff', 2, 1);
      for (i = 0; i < 11; i++) { var f = mod(t * .1 + i / 11, 1), show = min(1, f * 8, (1 - f) * 4), y = H * (.14 + .72 * rnd(i, 3)); x = X * (1 - pow(1 - f, 2.2)); seg(x - 26 * (1 - f) - 3, y, x, y); stroke(a(ice, .75 * show), 1.6, 1); }
      x = max(17, X - 3); var an = t * (1.6 - 1.35 * L); dot(x, H / 2, 13); fill(a(FX.slow.dark)); stroke('#fff', 2.2); seg(x, H / 2, x + cos(an) * 8.6, H / 2 + sin(an) * 8.6); stroke(a(ice), 2.4, 1); dot(x, H / 2, 1.8); fill('#fff');
    };

    fx.demon = function () {
      var i, x, y;
      if (kind === 1) {
        var red = FX.demon.color, cell = 7, rows = floor(H / cell), st = Math.round(t * 7) / 7;
        for (i = 0; i < floor(W / cell); i++) { x = i * cell + 2; var lit = x < X, q = floor(x / 21) * 21, high = abs(sin(q * .05 - st * 2.2)) * .5 + .5 * abs(sin(q * .13 + st * 3.1));
          for (var r = 0; r < rows; r++) { var far = abs(r - (rows - 1) / 2) / (rows / 2), up = lit && far < high; rr(x, r * cell + 1.2, cell - 1.8, cell - 1.8, 1); fill(up ? a(far > .6 ? C.gold : red, .95) : a(C.white, lit ? .09 : .045)); } }
        if (!on) return; x = max(24, X - 24); y = H / 2; rr(x - 23, y - 14, 46, 28, 9); fill(down([[0, '#f2f2f2'], [1, '#949494']], y - 14, y + 14)); rr(x - 18, y - 6, 36, 11, 5.5); fill('#1a0305'); glow(red, 5); rr(x + 11 * sin(t * 2.3) - 5.5, y - 3.4, 11, 5.8, 2.9); fill(a(rgb(1, .45, .4))); dull(); return;
      }
      plain(X); if (!on) return;
      var front = function (y) { var u = y / H; return X - 6 + (9 * sin(u * 9 + t * 5.2) + 6 * sin(u * 17 - t * 7.7) + 4 * sin(u * 31 + t * 11)) * min(1, L * 8); };
      [[0, [[0, a(rgb(.2, 0, .13))], [.55, a(rgb(.72, .03, .08))], [1, a(C.ember)]]], [17, [[0, a(rgb(.32, 0, .16))], [.7, a(C.ember)], [1, a(C.lavaTop)]]], [31, [[0, a(C.lavaTop, 0)], [.75, a(C.lavaTop, .7)], [1, a(rgb(1, .95, .6))]]]].forEach(function (o) {
        ctx.beginPath(); ctx.moveTo(0, 0); for (var y = 0; y <= H; y += 2) ctx.lineTo(max(0, front(y + o[0] * .7) - o[0] * (.6 + .4 * sin(t * 3 + y * .2))), y); ctx.lineTo(0, H); ctx.closePath(); fill(across(o[1], 0, max(30, X))); });
      clip(left, function () { line(0, X, 1.5, function (x) { return H / 2 + .34 * H * loud(x) * sin(x * .055 - t * 2.6) + 2.4 * sin(x * .32 - t * 9); }); stroke('rgba(0,0,0,.55)', 2.6, 1); });
      for (i = 0; i < floor(8 + 18 * L); i++) { var f = mod(t * (.5 + .6 * rnd(i, 3)) + rnd(i, 5), 1); dot(X * rnd(i, 7) + 26 * f, H * rnd(i, 9) - 8 * f, 1.5 * (1 - f)); fill(a(C.gold, 1 - f)); }
      if (X <= 46) return; x = X - 40; y = H * .55; var wink = sin(t * .9) > .985 ? .12 : 1;
      [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.moveTo(x + s * 5, y - 9); ctx.quadraticCurveTo(x + s * 17, y - 11, x + s * 17, y - 23); ctx.quadraticCurveTo(x + s * 21, y - 9, x + s * 12, y - 5); ctx.closePath(); fill('#29000d'); ctx.beginPath(); ctx.moveTo(x + s * 3.4, y + 1.5); ctx.lineTo(x + s * 13, y - 4.5 * wink); ctx.quadraticCurveTo(x + s * 11, y + 5 * wink, x + s * 3.4, y + 1.5); ctx.closePath(); fill('#fff5b3'); });
    };

    fx.tunnel = function () {
      var end = W - 40, y0 = H * .57, n = 9 + floor(5 * L) + floor(max(0, W - 346) / 60), step = mod(t * .16, 1), i;
      for (i = 0; i <= n; i++) { var k = (i + step) / (n + 1), z = pow(1 - k, 1.7), h = H * (.24 + 1.5 * z), w = h * .66, x = end - (end + 30) * pow(1 - k, 1.25), bx = x - w / 2, by = y0 - h * .56, show = min(1, k * 6, (1 - k) * 7);
        arch(bx, by, w, h); fill(a(C.depth, .42)); stroke(down([[0, a(C.mist)], [.5, a(C.teal)], [1, a(C.violet)]], by, by + h), .8 + 1.6 * z); if (show < 1) { arch(bx - 1, by - 1, w + 2, h + 2); fill(a(C.depth, .6 * (1 - show))); } }
      var lh = 21, lw = 12, ly = y0 - lh * .55, my = ly + lh / 2, g = ctx.createRadialGradient(end, my, 2, end, my, 32); g.addColorStop(0, a(C.mist, .7)); g.addColorStop(.5, a(C.teal, .18)); g.addColorStop(1, a(C.teal, 0)); dot(end, my, 32); fill(g);
      arch(end - lw / 2, ly, lw, lh); fill(down([[0, '#fff'], [1, a(C.mist)]], ly, ly + lh)); var sway = .5 * sin(t * 1.3); dot(end + sway, ly + lh - 8.5, 1.6); fill(a(C.depth)); rr(end - 2 + sway, ly + lh - 7, 4, 7, 1.6); fill(a(C.depth)); if (!on) return;
      for (i = 0; i < 4; i++) { var f = mod(t * .22 + i / 4, 1); dot(end, my, 6 + f * W * .55); stroke(a(C.white, .4 * (1 - f) * L), 1); }
      body(4, .9); fill(across([[0, a(C.violet, .55)], [.75, a(C.teal, .42)], [1, a(C.mist, .72)]], 0, max(40, X)));
      clip(function () { body(4, .9); }, function () { for (i = 0; i < 12; i++) { var x = mod(W * 1.3 * rnd(i, 3) + t * (5 + 7 * rnd(i, 5)), W * 1.3) - W * .15, y = H * rnd(i, 7), r = 9 + 14 * rnd(i, 11), q = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.5); q.addColorStop(0, a(C.white, .2)); q.addColorStop(1, a(C.white, 0)); ctx.save(); ctx.translate(x, y); ctx.scale(1.2, .5); dot(0, 0, r * 1.5); fill(q); ctx.restore(); } });
    };

    /* the film, running through the glass from its open end; its reels behind it */
    fx.tape = function () {
      var i, x;
      [[W * .17, 1], [W * .83, -1]].forEach(function (o) { var r = H * .46, c = t * o[1] * .7; ctx.save(); ctx.globalAlpha = .32; dot(o[0], H / 2, r); stroke('#e8e2d4', 1.8); for (i = 0; i < 5; i++) { dot(o[0] + cos(c + i * 1.2566) * r * .58, H / 2 + sin(c + i * 1.2566) * r * .58, r * .24); stroke('#e8e2d4', 1.4); } dot(o[0], H / 2, r * .14); fill('#e8e2d4'); ctx.restore(); });
      if (!on) { plain(0, .22); return; }
      clip(left, function () {
        rect(0, 0, X, H, across([[0, a(C.oxide)], [.6, a(C.gold, .85)], [.88, a(C.silver)], [1, '#fff']], min(0, X - 60), X));
        var edge = max(7, H * .17), pitch = 13, run = mod(t * 26, pitch), jump = L * .8 * sin(t * 6.7) * sin(t * 2.3); rect(0, 0, W, edge, 'rgba(0,0,0,.5)'); rect(0, H - edge, W, edge, 'rgba(0,0,0,.5)');
        ctx.beginPath(); for (i = -1; i <= W / pitch + 1; i++) { x = i * pitch + run + jump; ctx.roundRect(x, edge * .24, pitch * .5, edge * .52, 1.4); ctx.roundRect(x, H - edge * .76, pitch * .5, edge * .52, 1.4); } fill(a(C.white, .82));
        var far = mod(t * 26, 40); for (i = -1; i <= W / 40 + 1; i++) rect(i * 40 + far + jump, edge, 2.4, H - 2 * edge, 'rgba(0,0,0,.55)');
        for (i = 0; i < 5; i++) { var n = floor(t * 3.1 + i * 7); if (rnd(i, 200 + n % 97) < .25 + .5 * L) rect(0, edge + (H - 2 * edge) * rnd(i, 300 + n % 89), W, .8, i % 2 ? 'rgba(0,0,0,.35)' : a(C.white, .35)); }
        for (i = 0; i < floor((4 + 16 * L) * max(1, W / 170)); i++) { var m = floor(t * 9) + i * 31; dot(X * rnd(i + 40, m % 197), edge + (H - 2 * edge) * rnd(i, m % 211), .5 + 1.1 * rnd(i, 9)); fill(i % 3 ? 'rgba(0,0,0,.6)' : a(C.white, .6)); }
        rect(0, 0, W, H, 'rgba(0,0,0,' + .09 * L * (.5 + .5 * sin(t * 31) * sin(t * 13)) + ')');
      });
      rect(X - 1.6, 0, 1.6, H, a(C.white, .9));
    };

    /* the way to one star: the sky lying down, the star at the far end */
    fx.space = function () {
      var more = max(1, W * H / 7480), star = { x: W * .8, y: H * .52 }, near = exp(2 * L), i;
      for (i = 0; i < floor(64 * more); i++) { var k = pow(near, .35 + .9 * rnd(i, 21)), y = star.y + (H * (rnd(i, 3) * 1.1 - .05) - star.y) * k, x = star.x + (W * rnd(i, 7) - star.x) * k; if (x < -2 || x > W + 2 || y < -2 || y > H + 2) continue;
        dot(x, y, min(1.5, (.35 + .55 * rnd(i, 11)) * (.8 + .2 * k))); fill(a(i % 5 ? (i % 3 ? C.white : C.starlight) : C.blush, .35 + .6 * (.55 + .45 * sin(t * (1 + 2 * rnd(i, 13)) + i)))); }
      if (on) { var path = function () { ctx.beginPath(); ctx.moveTo(0, 0); for (var j = 0; j <= 14; j++) { var y = H * j / 14; ctx.lineTo(X + 2.4 * sin(y * .2 + t * 1.7) + 1.3 * sin(y * .47 - t * 2.6), y); } ctx.lineTo(0, H); ctx.closePath(); };
        path(); fill(across([[0, a(C.night)], [.55, a(C.nebula)], [.86, a(C.blush)], [1, a(C.starlight)]], min(0, X - 60), X + 2));
        clip(path, function () { for (i = 0; i < floor((12 + 34 * L) * more); i++) { var f = mod(t * (.06 + .1 * rnd(i, 31)) + rnd(i, 17), 1); dot(f * X, H * (.06 + .88 * rnd(i, 19)) + 2.5 * sin(t * .9 + i), .4 + .8 * rnd(i, 23)); fill(a(C.white, (.35 + .6 * rnd(i, 29)) * min(1, (1 - f) * 6) * (.6 + .4 * sin(t * 3 + i * 2)))); } }); }
      else plain(0, .16);
      var r = 1.5 + 11.5 * pow(L, 1.5), gl = (r * 3.2 + 3) * (1 + .05 * sin(t * 2.2)), g = ctx.createRadialGradient(star.x, star.y, r * .5, star.x, star.y, gl); g.addColorStop(0, a(C.starlight, .85)); g.addColorStop(.5, a(C.blush, .28)); g.addColorStop(1, a(C.blush, 0)); dot(star.x, star.y, gl); fill(g);
      for (i = 0; i < 4; i++) { var l = r + 5 + 4 * L, v = i * PI / 2; seg(star.x, star.y, star.x + cos(v) * l, star.y + sin(v) * l); stroke(a(C.white, .75 - .45 * L), .9, 1); }
      g = ctx.createRadialGradient(star.x, star.y, r * .2, star.x, star.y, r); g.addColorStop(0, '#fff'); g.addColorStop(1, a(C.starlight)); dot(star.x, star.y, r); fill(g);
    };

    /* the knife: what it has cut is bright and smooth, what is ahead of it dim and rough */
    fx.voice = function () {
      var cut = X, open = min(1, L * 12, (1 - L) * 12), cols = floor(W / 8.9), i;
      rect(0, 0, cut, H, across([[0, a(rgb(.01, .05, .09))], [1, a(C.deep)]], 0, max(40, cut))); rect(cut, 0, W - cut, H, '#0a0a0b');
      for (i = 0; i < cols; i++) { var k = i / (cols - 1), x0 = 9 + k * (W - 18), done = x0 < cut, lng = 4.5 * pow(15, k), high = 1.4 + 2.2 * k, sp = 2.6 - 1.7 * k; ctx.beginPath();
        for (var y = 0; y <= H; y += 1.5) { var q = sin(y / lng * 2 * PI + t * sp) * high * (.75 + .25 * sin(t * 1.3 + i)); if (!done) q = q * .7 + (rnd(floor(y) * 7 + i * 131 + floor(t * 9) * 17, 3) - .5) * 2.6; var px = x0 + q + (done ? 0 : 3 * open); y ? ctx.lineTo(px, y) : ctx.moveTo(px, y); }
        if (!done) stroke(a(C.white, .2), .8); else { var c = k < .5 ? C.ice : C.lime; stroke(a(c, .22), 3.2); stroke(a(c, .95), 1.2); } }
    };
    fx.focus = function () { plain(0, .5); };
    fx.knifeOver = function () {                      /* drawn over the glass: its handle above, its point out below */
      var x = max(5, min(W - 3, X)), h = 11, l = H + 13; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 6; ctx.translate(x, 0); ctx.rotate(PI / 2 + 3 * PI / 180);
      var edge = function () { ctx.moveTo(-2, h * .5); ctx.lineTo(-2 + l * .55, h * .5); ctx.quadraticCurveTo(-2 + l * .88, h * .42, -2 + l, -h * .5); };
      ctx.beginPath(); edge(); ctx.lineTo(-2, -h * .5); ctx.closePath(); fill(down([[0, a(rgb(.25, .34, .43))], [.58, a(C.steel)], [.78, a(C.ice)], [1, '#fff']], -h * .5, h * .5)); dull(); ctx.beginPath(); edge(); stroke('#fff', .9, 1);
      rr(-20, -4.5, 19, 9, 3.8); fill(down([[0, a(rgb(.36, .4, .5))], [1, a(rgb(.08, .1, .15))]], -4.5, 4.5)); stroke(a(C.white, .35), .6); [-14, -7.5].forEach(function (q) { dot(q, 0, 1.2); fill(a(C.ice)); }); rect(-2.4, -5.6, 2.2, 11.2, a(C.steel));
      var run = mod(t / 2.6, 1); if (run < .75) { var gx = -2 + l * .9 * run, g = ctx.createRadialGradient(gx, h * .5, 0, gx, h * .5, 9); g.addColorStop(0, '#fff'); g.addColorStop(.5, a(C.ice, .5)); g.addColorStop(1, a(C.ice, 0)); ctx.globalCompositeOperation = 'lighter'; dot(gx, h * .5, 9); fill(g); } ctx.restore();
      if (L > .02 && L < .99) for (var i = 0; i < 9; i++) { var f = mod(t * (.8 + .5 * rnd(i, 41)) + rnd(i, 43), 1); dot(x + 5 + f * (1.5 - f) * 17, H * (.1 + .85 * rnd(i, 47)) + (rnd(i, 53) - .3) * 16 * f, 1.3 * (1 - f)); fill(a(i % 3 ? C.ice : C.lime, 1 - f)); }
    };
    return fx;
  }

  function draw(ctx, id, kind, W, H, L, t) {
    var f = FX[id], fx = FXD(ctx, W, H, L, t, kind || 0), g;
    ctx.save(); ctx.beginPath(); ctx.roundRect(0, 0, W, H, H / 2); ctx.fillStyle = a(f.dark); ctx.fill(); ctx.clip(); fx[id](); ctx.restore();
    g = ctx.createLinearGradient(0, 4, 0, 4 + H * .42); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.beginPath(); ctx.roundRect(7, 4, W - 14, H * .42, H * .21); ctx.fillStyle = g; ctx.fill();
    g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(1, a(f.color, .4 + .5 * L)); ctx.beginPath(); ctx.roundRect(.75, .75, W - 1.5, H - 1.5, H / 2); ctx.strokeStyle = g; ctx.lineWidth = 1.5; ctx.stroke();
    if (id === 'voice') fx.knifeOver();
  }
  return { FX: FX, C: C, css: a, rnd: rnd, draw: draw };
})();
