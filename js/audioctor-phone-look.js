/* The iPhone app's own drawing, for the phone in #iphone (js/audioctor-phone.js loads this): its icons, its lava, the cure's
   ball, the Lab's flask and tubes, the sliders and the loudness tube. Ported line by line from mobile/Audioctor/App
   (ToolIcons, EffectIcons, ToolsMenu, LavaGPU, CureBall, Flask, LabMixer, EditTools, ExportPage), in the app's points.
   When the app's drawing changes, change it here. */
window.AudioctorLook = (function () {
  'use strict';
  const T = window.AudioctorTubes, C = Object.assign({}, T.C, { flaskViolet: [130, 113, 197], flaskRose: [205, 114, 166], ink: [243, 237, 220], hot: [255, 92, 138] }), css = T.css, rnd = T.rnd;
  const { PI, sin, cos, abs, max, min, pow, exp, floor } = Math, mod = (a, b) => a - b * floor(a / b), clamp = (v, a, b) => min(b, max(a, v));
  const RING = [C.pink, C.gold, C.lime, C.teal, C.violet, C.pink];
  const hex = (h) => [h >> 16, (h >> 8) & 255, h & 255];
  const star = (x, y, r) => { const k = r * .22, p = new Path2D(); p.moveTo(x, y - r); p.quadraticCurveTo(x + k, y - k, x + r, y); p.quadraticCurveTo(x + k, y + k, x, y + r); p.quadraticCurveTo(x - k, y + k, x - r, y); p.quadraticCurveTo(x - k, y - k, x, y - r); p.closePath(); return p; };
  const ring = (x, y, r) => { const p = new Path2D(); p.arc(x, y, max(.01, r), 0, 2 * PI); return p; };
  const oval = (x, y, w, h) => { const p = new Path2D(); p.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * PI); return p; };
  const box = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r || 0); return p; };
  const way = (...q) => { const p = new Path2D(); q.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); return p; };
  const fade = (g, x0, y0, x1, y1, ...stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => (Array.isArray(s) ? l.addColorStop(s[0], s[1]) : l.addColorStop(i / (stops.length - 1), s))); return l; };

  /* ── the icons, on a grid of 30 by 30, a pen of 2: S strokes, F fills, both at a part of the colour's strength ── */
  let g, col = '#fff', base = 1;
  const S = (p, o = 1, w = 2, dash) => { g.globalAlpha = base * o; g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; if (dash) g.setLineDash(dash); g.stroke(p); if (dash) g.setLineDash([]); g.globalAlpha = base; };
  const F = (p, o = 1) => { g.globalAlpha = base * o; g.fillStyle = col; g.fill(p); g.globalAlpha = base; };
  const at = (x, y, a, fn, k) => { g.save(); g.translate(x, y); g.rotate(a); if (k) g.scale(k, k); fn(); g.restore(); };
  const arch = (x, y, w, h) => { const q = w / 2, p = new Path2D(); p.moveTo(x, y + h); p.lineTo(x, y + q); p.arc(x + q, y + q, q, PI, 0); p.lineTo(x + w, y + h); p.closePath(); return p; };
  function knife(x, y, w) {
    g.save(); g.translate(x + w / 2, y + w / 2); g.rotate(-PI / 4); g.translate(-w * .6, 0);
    const l = w * .78, h = w * .27, a = w * .42, e = new Path2D(); e.moveTo(a, -h / 2); e.lineTo(a + l * .55, -h / 2); e.quadraticCurveTo(a + l * .88, -h * .42, a + l, h / 2); e.lineTo(a, h / 2); e.closePath();
    g.fillStyle = fade(g, 0, -h / 2, 0, h / 2, '#dff6ff', '#8fc4dc', '#4f86a0'); g.fill(e); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = max(.4, w * .02); g.stroke(e);
    const hh = w * .19; g.fillStyle = fade(g, 0, -hh / 2, 0, hh / 2, '#4a4e58', '#22242b', '#121318'); g.fill(box(0, -hh / 2, a, hh, hh * .35)); g.fillStyle = 'rgba(255,255,255,.55)'; [.25, .6].forEach((k) => g.fill(ring(a * k, 0, w * .02))); g.restore();
  }
  function galaxy(x, y, w, t) {
    const mx = x + w / 2, my = y + w / 2, R = w / 2, turn = -t * .5, sl = -.45, q = (a, d) => { const u = cos(a) * d, v = sin(a) * d * .62; return [mx + u * cos(sl) - v * sin(sl), my + u * sin(sl) + v * cos(sl)]; }, neb = [140, 107, 255];
    let r = g.createRadialGradient(mx, my, 0, mx, my, R); r.addColorStop(0, css(neb, .55)); r.addColorStop(1, css(neb, 0)); g.fillStyle = r; g.fill(ring(mx, my, R));
    for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 16; i++) { const k = i / 15, [px, py] = q(turn + arm * PI + k * 3.9, R * (.16 + .84 * k)); g.fillStyle = css(k < .35 ? [255, 235, 189] : k < .7 ? [245, 148, 219] : neb, .95 - .35 * k); g.fill(ring(px, py, R * (.24 - .14 * k))); }
    const c = R * .42; r = g.createRadialGradient(mx, my, 0, mx, my, c); r.addColorStop(0, '#fff'); r.addColorStop(.5, 'rgb(255,235,189)'); r.addColorStop(1, 'rgba(255,235,189,0)'); g.fillStyle = r; g.fill(ring(mx, my, c));
  }
  const turned = (t) => { const u = mod(t, 3.4); return [u, u > 3 ? 1 - (u - 3) / .4 : 1]; };
  const ICON = {
    edit(t) { const u = mod(t / 2.2, 1), open = .2 + .24 * abs(sin(u * 3 * PI)), x = 13 + 2.5 * sin(u * 2 * PI); S(way([21, 15], [29, 15]), .45, 1.6, [2, 3.2]); [-1, 1].forEach((s) => at(x, 15, s * open, () => { S(way([-4.4, 0], [12, 0])); S(ring(-7.4, 0, 3)); })); },
    lab(t) {
      const top = 13 + 2.4 * sin(t * 1.5), b = new Path2D(); b.moveTo(9, 28); for (let i = 0; i <= 6; i++) { const x = 9 + 2 * i; b.lineTo(x, top + .9 * sin(x * .7 + t * 4)); } b.lineTo(21, 28); b.closePath();
      g.save(); g.clip(box(11.3, 5.8, 7.4, 19.4, 4)); F(b, .55); for (let i = 0; i < 3; i++) { const f = mod(t * .7 + i / 3, 1); F(ring(13 + 2 * i + sin(t * 3 + i) * .6, 25 - f * (25 - top), 1), 1 - .6 * f); } g.restore(); S(box(9.5, 4, 11, 23, 5.5)); S(way([7, 4], [23, 4]));
    },
    subs(t, still) { const [u, o] = still ? [1, 1] : turned(t), n = (d) => clamp(floor((u - d) / .058), 0, 6) / 6, a = n(.1), b = n(.35); S(box(2, 5, 26, 20, 3), .5); if (a) S(way([7, 14], [7 + 16 * a, 14]), o); if (b) S(way([9, 19], [9 + 12 * b, 19]), o); },
    dyn(t) { const y = (x) => 15 + 6.4 * sin(x * .42 + .5) * cos(t * 2.1 + x * .09) + 1.8 * sin(x * .9 - t * 1.3); S(way(...Array.from({ length: 27 }, (_, i) => [2 + i, y(2 + i)])), .6); [6.5, 15, 23.5].forEach((x) => F(ring(x, y(x), 3))); },
    fx(t) { [[12, 16.5, 9.5], [23, 7.5, 5], [23.5, 23, 4]].forEach(([x, y, r], i) => { const k = .72 + .28 * sin(t * 3.1 - i * 2.1); F(star(x, y, r * k), .5 + .5 * k); }); },
    lib(t) { [4, 10].forEach((x, i) => { const y = i ? 8.5 : 5.5; S(box(x, y, 5, i ? 16.5 : 19.5, 1.2)); S(way([x + 2.5, y + 4], [x + 2.5, y + 7]), .6, 1.7); }); at(17.4, 25, (-16 + 5 * sin(t * 2.1)) * PI / 180, () => { S(box(.4, -18.6, 5, 18.4, 1.2)); F(ring(2.9, -5, 1.2)); }); S(way([2.6, 27.4], [27.4, 27.4]), .5); },
    spec(t, still) {
      const [u, o] = still ? [1, 1] : turned(t), k = 1 - pow(1 - clamp((u - .1) / .6, 0, 1), 3), c = new Path2D(); S(way([3, 5], [3, 25], [27, 25]), .4); c.moveTo(7, 21); c.bezierCurveTo(10, 15, 12, 11, 15, 13); c.bezierCurveTo(18, 15, 19, 20, 24, 10); S(c, .75);
      g.save(); g.lineDashOffset = 0; if (k > 0) S(box(12, 8, 9, 9, 1.5), o, 2, [36 * k, 40]); g.restore();
    },
    focus(t) {
      const u = mod(t / 3, 1), ease = (a) => { a = clamp(a, 0, 1); return a * a * (3 - 2 * a); }, k = u < .5 ? ease((u - .36) / .14) : 1 - ease((u - .86) / .14);
      [8.5, 21.5].forEach((x, i) => { const o = .35 + .65 * (i ? k : 1 - k), b = new Path2D(); F(ring(x, 12.3, 2.9), o); b.moveTo(x - 4.6, 22.4); b.quadraticCurveTo(x - 4.6, 16.6, x, 16.6); b.quadraticCurveTo(x + 4.6, 16.6, x + 4.6, 22.4); b.closePath(); F(b, o); });
      const m = 8.5 + 13 * k, r = 1.4 * sin(k * PI), x0 = m - 7.2 - r, x1 = m + 7.2 + r, y0 = 5.4 - r, y1 = 25 + r, p = new Path2D(); [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]].forEach(([x, y, a, b]) => { p.moveTo(x + a * 4, y); p.quadraticCurveTo(x, y, x, y + b * 4); }); S(p);
    },
    voice(t) { const u = mod(t / 1.8, 1), cut = u < .35 ? sin(u / .35 * PI) : 0; [5, 9, 6, 11, 7].forEach((h, i) => S(way([5 + 5 * i, 25 - h * .5 - cut * .6], [5 + 5 * i, 25 + h * .2 + cut * .6]), .5)); g.save(); g.translate(15, 10 + 5.5 * cut); g.rotate((-8 + 14 * cut) * PI / 180); g.translate(-15, -10); knife(4, -2, 22); g.restore(); },
    space(t) { galaxy(1, 1, 28, t * 1.6); },
    dryer(t) {
      g.save(); g.translate(18.5, 12); g.rotate(2.5 * sin(t * 2.4) * PI / 180); g.translate(-18.5, -12); const p = new Path2D(); p.moveTo(10.5, 8.4); p.lineTo(19, 5.2); p.arc(20.4, 12, 6.9, -101 * PI / 180, 101 * PI / 180); p.lineTo(10.5, 15.6); p.closePath(); S(p); S(way([17.4, 19], [19, 27], [23.4, 27], [22.6, 18.8])); F(ring(20.4, 12, 1.7), .85); g.restore();
      for (let i = 0; i < 3; i++) { const u = mod(t * 1.1 + i * .33, 1), y = 8.4 + 3.6 * i, x = 8 - 6 * u, q = new Path2D(); q.moveTo(x, y); q.quadraticCurveTo(x - 1.7, y - 1.2, x - 3.4, y + .6 * sin(t * 5 + i)); S(q, .9 * sin(u * PI), 1.7); }
    },
    tape(t) { [8.6, 21.4].forEach((x) => { S(ring(x, 12, 6.4)); for (let i = 0; i < 3; i++) { const a = t * 2.2 + i * 2 * PI / 3; F(ring(x + cos(a) * 3.1, 12 + sin(a) * 3.1, 1.15), .8); } }); S(way([2.6, 14], [9, 25], [21, 25], [27.4, 14]), .55, 1.6); },
    tunnel(t) { const st = mod(t * .45, 1); S(arch(3, 3.5, 24, 23)); for (let i = 0; i < 3; i++) { const k = (i + st) / 3, z = .16 + .74 * k * k, w = 24 * z, h = 23 * z; S(arch(15 - w / 2, 19 - h * .62, w, h), .9 * sin(k * PI), 1.6); } F(ring(15, 17.8, 1.4)); },
    underwater(t) { [[1, 8.5], [.45, 14]].forEach(([k, y0]) => S(way(...Array.from({ length: 27 }, (_, i) => [2 + i, y0 + 1.9 * sin((2 + i) * .46 + t * 2.4 + (k < 1 ? 1.6 : 0))])), k)); for (let i = 0; i < 3; i++) { const f = mod(t * .55 + i / 3, 1); S(ring(8.5 + 6.5 * i + sin(t * 3 + i), 27 - 11 * f, 1.3 + 1.1 * (i % 2)), sin(f * PI), 1.7); } },
    echo(t) { S(way([3, 5], [3, 25]), .55); S(way([27, 5], [27, 25]), .55); for (let j = 4; j >= 0; j--) { const u = t * 1.15 + 4 - j * .13, v = mod(u, 2), k = v < 1 ? v : 2 - v; F(ring(7 + 16 * k, 15 + 6 * sin(u * 1.7), 3 - .4 * j), pow(.55, j)); } },
    radio(t) { S(box(3, 10.5, 24, 15, 3.2)); S(way([8, 10], [20, 3.4])); S(ring(9.6, 18, 3.4), .8, 1.7); S(way([16, 15.4], [23.4, 15.4]), .45, 1.7); const x = 19.7 + 3.4 * sin(t * 1.4); S(way([x, 13.6], [x, 17.3])); for (let i = 0; i < 3; i++) F(ring(17 + 3 * i, 21.6, .95), .4 + .6 * max(0, sin(t * 7 + i * 2))); },
    cassette(t) { S(box(2.4, 6, 25.2, 18.4, 3)); [9.8, 20.2].forEach((x) => { S(ring(x, 14, 3.5), 1, 1.7); for (let k = 0; k < 3; k++) { const a = t * 2.4 + k * 2.094; S(way([x + cos(a) * 1.1, 14 + sin(a) * 1.1], [x + cos(a) * 3, 14 + sin(a) * 3]), 1, 1.2); } }); S(way([9, 24], [11, 20.4], [19, 20.4], [21, 24]), .7, 1.7); },
    phone(t) { const u = mod(t / 1.8, 1), sh = u < .45 ? sin(u * 90) * .13 : 0; at(13, 17, -.79 + sh, () => { const p = new Path2D(); p.moveTo(-7.4, 1); p.quadraticCurveTo(0, -6, 7.4, 1); S(p, 1, 3.6); [-10.4, 4.6].forEach((x) => F(box(x, -.4, 5.8, 5.2, 1.6))); }); for (let i = 0; i < 2; i++) { const a = new Path2D(); a.arc(17, 12.6, 5.6 + 4 * i, -78 * PI / 180, -8 * PI / 180); S(a, u < .45 ? (floor(u * 12) % 2 === i ? 1 : .4) : .25, 1.7); } },
    megaphone(t) { at(11, 15, -12 * PI / 180, () => { const p = way([-8, -3.4], [-3, -3.4], [7, -8.4], [7, 8.4], [-3, 3.4], [-8, 3.4]); p.closePath(); S(p); S(way([-5.4, 4], [-3.8, 10])); for (let i = 0; i < 2; i++) { const f = mod(t * 1.3 + i / 2, 1), a = new Path2D(); a.arc(6, 0, 5 + 8 * f, -36 * PI / 180, 36 * PI / 180); S(a, 1 - f, 1.7); } }, 1 + .05 * sin(t * 11)); },
    door(t) { const x1 = 5 + 13 * (.62 + .14 * sin(t * 1.6)), p = way([5, 4], [x1, 7], [x1, 28.4], [5, 26]); S(way([5, 26], [5, 4], [19, 4], [19, 26]), .5); p.closePath(); S(p); F(ring(x1 - 2.8, 17.4, 1.2)); for (let i = 0; i < 2; i++) { const f = mod(t * .6 + i / 2, 1), x = 20.5 + 6 * f, y = 14 - 5 * f + 1.4 * sin(t * 4 + i), o = sin(f * PI); F(oval(x - 1.9, y - 1.4, 3.8, 2.9), o); S(way([x + 1.6, y], [x + 1.6, y - 5]), o, 1.3); } },
    thought(t) { const b = .5 * sin(t * 1.7), p = way(...Array.from({ length: 85 }, (_, i) => { const a = i / 84 * 2 * PI + .3, r = .8 + .24 * abs(sin(3.5 * a)) + .02 * b; return [15.4 + 11.6 * r * cos(a), 12.4 - b + 8.8 * r * sin(a)]; })); p.closePath(); S(p); for (let i = 0; i < 3; i++) F(ring(11.2 + 4.2 * i, 12.4 - b, 1.25), .3 + .7 * max(0, sin(t * 3 - i * .9))); F(ring(8, 24, 1.9)); F(ring(4.6, 27.6, 1.2), .75); },
    slow(t) { const u = mod(t / 3.2, 1), a = -PI / 2 + 4 * PI * (1 - pow(1 - u, 2.6)), h = (b) => way([15, 17], [15 + cos(b) * 6.2, 17 + sin(b) * 6.2]); S(ring(15, 17, 9.8)); S(way([12.4, 3], [17.6, 3])); S(way([15, 3], [15, 7])); S(way([23, 7.6], [24.8, 9.4])); for (let j = 1; j < 5; j++) S(h(a - .2 * j * pow(1 - u, 1.4)), .32 / j); S(h(a)); },
    demon(t) {
      const w = sin(t * 1.3) > .97 ? .15 : 1, y = .6 * sin(t * 2), f = new Path2D(), q = (a, b, x, z) => f.quadraticCurveTo(a, b + y, x, z + y); f.moveTo(6.2, 13 + y); q(6.4, 23.4, 15, 27.4); q(23.6, 23.4, 23.8, 13); q(27.4, 8, 25.6, 3); q(23.4, 7.6, 18.6, 8.4); f.lineTo(11.4, 8.4 + y); q(6.6, 7.6, 4.4, 3); q(2.6, 8, 6.2, 13); f.closePath(); S(f);
      [-1, 1].forEach((s) => { const e = new Path2D(); e.moveTo(15 + s * 1.9, 16.4 + y); e.lineTo(15 + s * 6, 16.4 - 2.8 * w + y); e.quadraticCurveTo(15 + s * 5.4, 16.4 + 2.4 * w + y, 15 + s * 1.9, 16.4 + y); e.closePath(); F(e); }); S(way([11.6, 21.6 + y], [13.4, 22.8 + y], [15, 21.7 + y], [16.6, 22.8 + y], [18.4, 21.6 + y]), 1, 1.4);
    },
    note(t) { g.save(); g.translate(15, 15 + .9 * sin(t * 4.2)); g.rotate(5 * sin(t * 2.1) * PI / 180); g.translate(-15, -15); S(way([10.5, 23], [10.5, 7.5], [24, 4.5], [24, 20])); S(way([10.5, 12], [24, 9]), .7); [[7.4, 23], [20.9, 20]].forEach(([x, y]) => F(oval(x - 3.6, y - 2.8, 7.2, 5.6))); g.restore(); },
    burst(t) { const u = mod(t / 1.1, 1), k = .84 + .2 * exp(-u * 5), p = way(...Array.from({ length: 18 }, (_, i) => { const a = i * PI / 9 - .2, r = (i % 2 ? 7.4 : 12.6 + 1.3 * sin(i * 2.4)) * k; return [15 + cos(a) * r, 15 + sin(a) * r]; })); p.closePath(); S(p); S(way([15, 11], [15, 16]), 1, 2.6); F(ring(15, 19.6, 1.5)); },
    knife() { knife(3, 3, 24); }
  };
  /* one icon into its own little canvas; t = null: still, as the app keeps every icon but the open tool's */
  function icon(ctx, name, size, color, t) { g = ctx; col = color; base = 1; g.clearRect(0, 0, size, size); g.save(); g.scale(size / 30, size / 30); ICON[name](t == null ? .4 : t, t == null); g.restore(); }

  /* ── what the app takes from the system's symbols, drawn here ── */
  const SF = {
    pause: '<rect x="5.300" y="3" width="4.900" height="18" rx="1" fill="currentColor" stroke="none"/><rect x="13.800" y="3" width="4.900" height="18" rx="1" fill="currentColor" stroke="none"/>', play: '<path d="M6.500 4.200v15.600c0 .9.900 1.300 1.600.9l12.600-7.700c.7-.4.7-1.500 0-1.900L8.100 3.300c-.7-.4-1.600 0-1.600.9z" fill="currentColor" stroke="none"/>',
    undo: '<path d="M8.300 14.600L3.600 9.900l4.700-4.700M4 9.900h10.700a5 5 0 0 1 0 10h-3.200"/>', redo: '<path d="M15.700 14.600l4.700-4.700-4.700-4.700M20 9.900H9.300a5 5 0 0 0 0 10h3.200"/>', help: '<circle cx="12" cy="12" r="9.600"/><path d="M9.300 9.300a2.750 2.750 0 1 1 4.200 2.500c-.9.6-1.500 1-1.500 2.100"/><circle cx="12" cy="16.800" r=".8" fill="currentColor"/>',
    down: '<path d="M4 8l8 8 8-8" stroke-width="3"/>', share: '<path d="M8.500 9.300H6.200v11.200h11.600V9.300h-2.300M12 15V2.800M8.300 6.300L12 2.600l3.700 3.700"/>', grow: '<path d="M4 10.500V4h6.500M4.300 4.300l6.700 6.700M20 13.500V20h-6.500M19.700 19.700L13 13" stroke-width="2.300"/>',
    turn: '<rect x="5" y="7.500" width="14" height="9.500" rx="1.500"/><path d="M15.500 2.500c3 .2 5 2.200 5.200 5M18.800 5.800l1.900 1.900 1.700-2M8.500 22c-3-.2-5-2.200-5.200-5M5.200 18.700l-1.900-1.900-1.700 2" stroke-width="1.700"/>',
    cut: '<circle cx="5.200" cy="7" r="2.900"/><circle cx="5.200" cy="17" r="2.900"/><path d="M7.800 8.500L22 16.600M7.800 15.500L22 7.400"/>', speed: '<circle cx="12" cy="12" r="9.600"/><path d="M12 13.300l3.200-5.300" stroke-width="2.200"/><circle cx="12" cy="13.300" r="1.600" fill="currentColor"/><path d="M12 5.400v.1M7.400 7.300l.1.100M5.500 11.900h.1M7.200 16.500l.1-.1M16.800 16.500l-.1-.1M18.400 11.900h.1" stroke-width="1.800"/>',
    left: '<path d="M20.500 12H4M10.500 5.300L3.800 12l6.700 6.700"/>', right: '<path d="M3.500 12H20M13.500 5.300l6.700 6.700-6.700 6.700"/>', bin: '<path d="M4 6h16M9 5.800V3.300h6v2.500M5.800 6l1 14.700h10.400l1-14.700M9.700 9.500l.4 7.700M14.300 9.500l-.4 7.700" stroke-width="1.700"/>',
    speaker: '<path d="M3 9.300v5.400h3.600l4.900 4.300V5L6.600 9.300z"/><path d="M14.700 9a4.500 4.500 0 0 1 0 6M17.400 6.600a8 8 0 0 1 0 10.800"/>', vol: '<path d="M3 9.300v5.400h3.600l4.900 4.300V5L6.600 9.300z" fill="currentColor" stroke-width="1.200"/><path d="M14.700 9a4.500 4.500 0 0 1 0 6M17.400 6.600a8 8 0 0 1 0 10.800"/>', mute: '<path d="M3 9.300v5.400h3.600l4.900 4.300V5L6.600 9.300z" fill="currentColor" stroke-width="1.200"/><path d="M15 9.300l5.400 5.400M20.400 9.300L15 14.700"/>',
    ears: '<path d="M4 15.500v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="13.800" width="4.200" height="6.600" rx="1.800" fill="currentColor"/><rect x="16.800" y="13.800" width="4.200" height="6.600" rx="1.800" fill="currentColor"/>', plus: '<path d="M12 4.500v15M4.500 12h15" stroke-width="2.800"/>', near: '<circle cx="10.300" cy="10.300" r="7"/><path d="M15.600 15.600l5.200 5.200" stroke-width="3"/><path d="M10.300 7.300v6M7.300 10.300h6"/>', far: '<circle cx="10.300" cy="10.300" r="7"/><path d="M15.600 15.600l5.200 5.200" stroke-width="3"/><path d="M7.300 10.300h6"/>',
    power: '<path d="M12 3v8.500M7 5.700a8.300 8.300 0 1 0 10 0" stroke-width="2.300"/>', wand: '<path d="M4 20.500L14.500 10" stroke-width="3"/><path d="M16.500 8l1.500-1.500" stroke-width="3"/><path d="M8 3l.7 2 2 .7-2 .7L8 8.400l-.7-2-2-.7 2-.7zM19.500 12.500l.6 1.700 1.700.6-1.700.6-.6 1.700-.6-1.700-1.700-.6 1.700-.6zM20 1.800l.5 1.400 1.400.5-1.400.5-.5 1.400-.5-1.400-1.400-.5 1.400-.5z" fill="currentColor" stroke="none"/>', flat: '<path d="M4.700 9.500A8.300 8.300 0 1 0 12 4H7.500M10.500.800L7.200 4l3.300 3.200"/>',
    ear: '<path d="M7 9.500a5.300 5.300 0 0 1 10.600 0c0 4-3.300 4.700-4 7.700-.5 2.300-1.700 3.600-3.600 3.600-2 0-3.300-1.400-3.300-3.300"/><path d="M9.800 10.300a2.600 2.600 0 0 1 5.100-.6c0 1.800-2.700 2-2.500 4.300" stroke-width="1.700"/>', drop: '<path d="M13 8.500l2.700 2.700M4 20l1-3.300 8.700-8.700 2.500 2.500-8.700 8.700zM14 6.800l1.800-1.800a2.300 2.300 0 0 1 3.300 3.300l-1.800 1.800" /><path d="M12.300 6.300l5.500 5.500" stroke-width="2.600"/>',
    iphone: '<rect x="4" y="1.500" width="12.500" height="21" rx="2.500"/><path d="M8.700 4h3" stroke-width="1.500"/><circle cx="17.500" cy="17.500" r="6.300" fill="#c8f23a" stroke="#0b0a08" stroke-width="1.500"/><path d="M17.500 14.600v5.800M14.600 17.500h5.800" stroke="#0b0a08" stroke-width="1.800"/>', loop: '<path d="M4 11V9.500a3 3 0 0 1 3-3h12M16 3l3.500 3.500L16 10M20 13v1.500a3 3 0 0 1-3 3H5M8 14l-3.500 3.500L8 21"/>', next: '<path d="M5 4.500v15L16.500 12zM19.300 4.500v15"/>', slope: '<path d="M20 4v16H3.500z"/>', duck: '<path d="M2.500 10v4M6 7v10M9.500 4v16M13 8v8" stroke-width="2.200"/><circle cx="19" cy="12.500" r="2.300" fill="currentColor" stroke="none"/><path d="M14.800 21a4.200 4.200 0 0 1 8.400 0z" fill="currentColor" stroke="none"/>',
    man: '<circle cx="12" cy="12" r="10.300" stroke-width="1.300"/><circle cx="12" cy="9.700" r="3.700" fill="currentColor" stroke="none"/><path d="M5 18.700a7.500 6 0 0 1 14 0 10 10 0 0 1-14 0z" fill="currentColor" stroke="none"/>', x: '<path d="M5 5l14 14M19 5L5 19" stroke-width="2.600"/>', globe: '<circle cx="12" cy="12" r="9.600"/><path d="M2.400 12h19.200M12 2.400c-6 6-6 13.200 0 19.200 6-6 6-13.200 0-19.200zM4 6.800c4.500 2.300 11.500 2.300 16 0M4 17.200c4.500-2.300 11.500-2.300 16 0" stroke-width="1.700"/>',
    note: '<path d="M9 18V5.500l10-2V16"/><ellipse cx="6.500" cy="18.200" rx="3" ry="2.400" fill="currentColor"/><ellipse cx="16.500" cy="16.200" rx="3" ry="2.400" fill="currentColor"/>', updown: '<path d="M7 9l5-5.500L17 9M7 15l5 5.500L17 15"/>', tick: '<path d="M4 12.800l5.300 5.400L20 6.500" stroke-width="3"/>', link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>', lt: '<path d="M15 4.500L7.500 12l7.500 7.500" stroke-width="3"/>', gt: '<path d="M9 4.500l7.500 7.500L9 19.500" stroke-width="3"/>', magnet: '<path d="M4.500 20v-8a7.500 7.500 0 0 1 15 0v8h-4.600v-8a2.900 2.900 0 0 0-5.800 0v8z" fill="currentColor" stroke="none"/><path d="M4.500 16.300h4.600M14.900 16.300h4.600" stroke="#0b0a08" stroke-width="1.400" stroke-linecap="butt"/>'
  };
  const sf = (n, w) => '<svg viewBox="0 0 24 24" width="' + (w || 20) + '" height="' + (w || 20) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SF[n] + '</svg>';
  const YT = 'M22.500 6.500s-.2-1.600-.9-2.300c-.9-.9-1.900-.9-2.300-1C16.300 3 12 3 12 3h0s-4.300 0-7.300.2c-.4 0-1.400.1-2.300 1-.7.7-.9 2.300-.9 2.300S1.300 8.400 1.300 10.300v1.400c0 1.900.2 3.800.2 3.800s.2 1.600.9 2.300c.9.9 2 .9 2.500 1 1.800.2 7.100.2 7.100.2s4.300 0 7.300-.2c.4 0 1.400-.1 2.300-1 .7-.7.9-2.300.9-2.300s.2-1.900.2-3.800v-1.400c0-1.900-.2-3.800-.2-3.800zM9.700 14.900V8.600l6 3.100z';
  const TT = 'M16.600 2c.4 2.300 1.900 4 4.400 4.200v3.100c-1.500.1-2.900-.4-4.400-1.300v6.600c0 4.500-3.600 7.400-7.600 6.200C6.100 20 4.400 17 5.400 14c.9-2.700 3.700-4.200 6.400-3.500v3.300c-1.200-.4-2.600.3-3 1.500-.4 1.200.3 2.600 1.500 3 1.200.4 2.500-.3 2.900-1.500.1-.3.100-.6.100-1V2h3.300z';
  const FB = 'M13.500 21v-8h2.700l.4-3.200h-3V7.700c0-.9.3-1.600 1.600-1.600h1.600V3.200C16.500 3.100 15.500 3 14.400 3c-2.300 0-3.900 1.400-3.900 4v2.800H8v3.200h2.500V21z', svg = (w, s) => '<svg viewBox="0 0 24 24" width="' + w + '" height="' + w + '" aria-hidden="true">' + s + '</svg>';
  const LOGO = { all: sf('globe', 30), tiktok: svg(30, '<path fill="#25f4ee" transform="translate(-.9 -.7)" d="' + TT + '"/><path fill="#fe2c55" transform="translate(.9 .7)" d="' + TT + '"/><path fill="#fff" d="' + TT + '"/>'), meta: svg(21, '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="#fff" stroke-width="2"/><circle cx="17.400" cy="6.600" r="1.300" fill="#fff"/>') + svg(21, '<path fill="#fff" d="' + FB + '"/>'), youtube: svg(30, '<path fill="#fff" fill-rule="evenodd" d="' + YT + '"/>') };

  /* ── the lava (LavaGPU.swift's shader). One small WebGL canvas, copied to where it is wanted; without WebGL, soft blobs ── */
  let GL; const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;uniform vec2 size;uniform float t,bt,radius,flow,scale,zoom,spin,tall;
float hash2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),u.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),u.x),u.y);}
float f4(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
float f3(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
vec3 ramp(float v){v=clamp(v,0.,1.)*4.;vec3 a=vec3(.45,.40,.75),b=vec3(.72,.47,.78),c=vec3(.92,.54,.66),d=vec3(.93,.71,.55),e=vec3(.91,.85,.62);return v<1.?mix(a,b,v):v<2.?mix(b,c,v-1.):v<3.?mix(c,d,v-2.):mix(d,e,v-3.);}
vec3 liquid(vec2 p,float t){vec2 q=vec2(f4(p+.03*t),f4(p+vec2(5.2,1.3)-.025*t));vec2 r=vec2(f4(p+2.2*q+vec2(1.7,9.2)+.04*t),f4(p+2.2*q+vec2(8.3,2.8)-.03*t));vec2 w=p+2.4*r;float b=smoothstep(.25,.75,f4(w)),g=pow(1.-abs(2.*f3(w*4.+.05*t)-1.),3.),v=.06+.88*clamp(.86*b+.14*g,0.,1.);return ramp(v)+pow(max(v-.88,0.)*8.,2.)*vec3(1.,.97,.9)*.08;}
vec2 rot(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
void main(){vec2 pos=vec2(gl_FragCoord.x,tall-gl_FragCoord.y)/scale,c=size*.5,d=pos-c;float dist=length(d),ang=atan(d.y,d.x),k=165.*zoom;vec3 col;
if(flow<.01)col=liquid(d/k+vec2(3.1,7.7),t);else{float turn=.28*bt+.9*exp(-dist/(size.x*.45));vec2 dr=rot(d,-turn-spin);float pa=fract(.5+bt*.11),pb=fract(pa+.5),wa=1.-abs(2.*pa-1.);col=liquid(dr*exp2(pa-.5)/k+vec2(3.1,7.7),t)*wa+liquid(dr*exp2(pb-.5)/k+vec2(3.1,7.7),t)*(1.-wa);}
float corner=length(c);col*=1.-.25*smoothstep(.4,1.,dist/corner);float wob=sin(3.*ang+t*1.3)*.5+sin(5.*ang-t*.9)*.3+sin(2.*ang+t*.6)*.2,edge=radius+wob*(2.5*zoom+.035*min(radius,corner)),ins=1.-smoothstep(edge-1.2,edge+1.2,dist);
col+=smoothstep(edge-16.*zoom,edge,dist)*ins*vec3(1.,.55,.75)*.22;float glow=(1.-ins)*exp(-max(dist-edge,0.)/(13.*zoom))*.55;gl_FragColor=vec4(col*ins+vec3(1.,.42,.62)*glow,clamp(ins+glow,0.,1.));}`;
  function start() {
    const c = document.createElement('canvas'), x = c.getContext('webgl', { premultipliedAlpha: true, antialias: false }); if (!x) return (GL = null); c.width = 700; c.height = 148;
    const sh = (k, s) => { const o = x.createShader(k); x.shaderSource(o, s); x.compileShader(o); return o; }, p = x.createProgram(); x.attachShader(p, sh(x.VERTEX_SHADER, VS)); x.attachShader(p, sh(x.FRAGMENT_SHADER, FS)); x.linkProgram(p); if (!x.getProgramParameter(p, x.LINK_STATUS)) return (GL = null);
    x.useProgram(p); x.bindBuffer(x.ARRAY_BUFFER, x.createBuffer()); x.bufferData(x.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), x.STATIC_DRAW); x.enableVertexAttribArray(0); x.bindAttribLocation(p, 0, 'p'); const a = x.getAttribLocation(p, 'p'); x.enableVertexAttribArray(a); x.vertexAttribPointer(a, 2, x.FLOAT, false, 0, 0);
    const u = {}; ['size', 't', 'bt', 'radius', 'flow', 'scale', 'zoom', 'spin', 'tall'].forEach((n) => (u[n] = x.getUniformLocation(p, n))); c.addEventListener('webglcontextlost', () => (GL = null)); return (GL = { c, x, u });
  }
  function lava(ctx, X, Y, w, h, o) {
    if (GL === undefined) start(); const k = 2;
    if (!GL) { for (let i = 0; i < 9; i++) { const c = [C.flaskViolet, C.flaskRose, C.pink, C.gold][i % 4], bx = X + mod(rnd(i, 3) * w + o.t * 8, w), by = Y + h * (.5 + .4 * sin(o.t * .6 + i * 2)), r = h * .8, q = ctx.createRadialGradient(bx, by, 0, bx, by, r); q.addColorStop(0, css(c, .9)); q.addColorStop(1, css(c, 0)); ctx.fillStyle = q; ctx.fillRect(X, Y, w, h); } return; }
    const { c, x, u } = GL, W = Math.round(w * k), H = Math.round(h * k); x.viewport(0, c.height - H, W, H); x.enable(x.SCISSOR_TEST); x.scissor(0, c.height - H, W, H); x.clearColor(0, 0, 0, 0); x.clear(x.COLOR_BUFFER_BIT);
    x.uniform2f(u.size, w, h); x.uniform1f(u.t, mod(o.t, 1200)); x.uniform1f(u.bt, mod(o.bt || 0, 1200)); x.uniform1f(u.radius, o.radius || 1e5); x.uniform1f(u.flow, o.flow || 0); x.uniform1f(u.scale, k); x.uniform1f(u.zoom, o.zoom); x.uniform1f(u.spin, o.spin || 0); x.uniform1f(u.tall, c.height);
    x.drawArrays(x.TRIANGLES, 0, 3); ctx.drawImage(c, 0, 0, W, H, X, Y, w, h);
  }

  /* bubbles that rise as hard as the sound that moves them (Flask.swift, Fizz) */
  class Fizz {
    constructor() { this.all = []; this.loud = 0; this.owed = 0; }
    step(dt, to, x0, x1, foot, top, k = 1, most = 60) { this.loud += (to - this.loud) * (1 - exp(-dt / (to > this.loud ? .035 : .28))); this.owed += dt * (1.4 + 24 * this.loud * this.loud) * k; while (this.owed >= 1) { this.owed--; if (this.all.length < most) this.all.push({ x: x0 + Math.random() * (x1 - x0), y: foot, r: k * (.8 + Math.random() * (1 + 1.6 * this.loud)), v: k * (16 + Math.random() * 22), w: Math.random() * 6.28 }); } this.all.forEach((b) => { b.v += dt * k * (30 + 70 * this.loud); b.y -= dt * b.v; }); this.all = this.all.filter((b) => b.y - b.r >= top); }
  }
  const share = (v) => (v < 1e-4 ? 0 : clamp((20 * Math.log10(v) + 50) / 36, 0, 1));

  /* ── the cure's ball (CureBall.swift): W 326 long, 54 high; the drawing starts 16 before it and 92 over it ── */
  const BALL = 46;
  const bubble = (c, x, y, r, tint, a) => { if (a < .01 || r < .2) return; c.globalAlpha = min(1, a); const q = c.createRadialGradient(x - r * .3, y - r * .3, 0, x - r * .3, y - r * .3, r * 1.2); q.addColorStop(0, '#fff'); q.addColorStop(.5, css(tint, .55)); q.addColorStop(1, css(tint, .16)); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); c.strokeStyle = css(tint, .9); c.lineWidth = 1; c.stroke(); c.globalAlpha = 1; };
  const OWN = [C.gold, C.pink, C.flaskRose];
  function ball(c, W, s) { /* s: {p, press, speed, held, right, loud, t, hit, hitRight, still} */
    const { p, t } = s, H = 54, y = H / 2, x = 4 + BALL / 2 + (W - 8 - BALL) * p, loud = s.loud * p, R = BALL / 2;
    c.save(); c.beginPath(); c.roundRect(0, 0, W, H, H / 2); c.fillStyle = fade(c, 0, 0, 0, H, 'rgba(0,0,0,.72)', 'rgba(0,0,0,.42)'); c.fill(); c.restore();
    if (p > .004) { const h = H - 4; c.save(); c.globalAlpha = min(1, p * 5); c.beginPath(); c.roundRect(2, 2, max(h, x + R - 1), h, h / 2); c.clip(); lava(c, 2, 2, W - 4, h, { t: t * 1.2, zoom: .42 });
      for (let i = 0; i < 20; i++) { const f = mod(t * (.2 + .22 * rnd(i, 61)) + rnd(i, 63), 1), r = 1.2 + 2.8 * rnd(i, 65); c.beginPath(); c.arc(2 + (W - 4) * (.03 + .94 * rnd(i, 67)) + 3 * sin(t * 1.4 + i), 2 + h * (1.08 - 1.16 * f), r, 0, 2 * PI); c.strokeStyle = 'rgba(255,255,255,' + .6 * (1 - f) + ')'; c.lineWidth = .9; c.stroke(); }
      c.fillStyle = fade(c, 0, 2, 0, H - 2, 'rgba(0,0,0,.34)', 'rgba(0,0,0,.08)', 'rgba(0,0,0,.3)'); c.fillRect(0, 0, W, H); c.restore(); }
    c.beginPath(); c.roundRect(.5, .5, W - 1, H - 1, H / 2); c.strokeStyle = fade(c, 0, 0, 0, H, 'rgba(255,255,255,.26)', 'rgba(255,255,255,.05)', 'rgba(255,255,255,.14)'); c.lineWidth = 1; c.stroke();
    { const n = Math.round(p * 100), right = p < .5, pc = p > .985 || p < .02 ? '' : n + '%', w = p < .02 ? 'ORIGINAL' : 'CURED'; c.save(); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 10; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = SILK(15); c.letterSpacing = '2.4px'; const wide = c.measureText(w).width; c.font = MONO(13); c.letterSpacing = '0px'; const pw = pc ? 7 + c.measureText(pc).width : 0, x0 = right ? W - 21 - wide - pw : 21; c.font = SILK(15); c.letterSpacing = '2.4px'; c.fillText(w, x0, y + 1); if (pc) { c.font = MONO(13); c.letterSpacing = '0px'; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText(pc, x0 + wide + 7, y + 1); } c.restore(); }
    /* the halo: the potion's colours, one turn in 4 s, breathing */
    if (p > .01) { const br = s.still ? .6 : .54 + .16 * cos(t * PI), r = R + 8 + 6 * loud; c.save(); c.globalAlpha = .42 * p; let q = c.createRadialGradient(x, y, R * .6, x, y, R + 22); q.addColorStop(0, css(C.gold)); q.addColorStop(.45, css(C.gold, .8)); q.addColorStop(1, css(C.gold, 0)); c.fillStyle = q; c.fillRect(x - 50, y - 50, 100, 100); c.globalAlpha = min(1, (br + .3 * loud) * p); if (c.createConicGradient) { if ('filter' in c) c.filter = 'blur(6px)'; const a = c.createConicGradient(mod(t / 4, 1) * 2 * PI, x, y); RING.forEach((k, i) => a.addColorStop(i / 5, css(k))); c.fillStyle = a; c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); c.filter = 'none'; } c.restore(); }
    if (!s.still && p > .02) {
      for (let i = 0; i < 7; i++) { const f = mod(t / (1.5 + 1.1 * rnd(i, 21)) + rnd(i, 23), 1), fd = f < .2 ? f / .2 : (1 - f) / .8; bubble(c, x + (rnd(i, 27) - .5) * 26 + sin(t * 2 + i * 1.7) * 2 * f, y - R + 5 - (10 + 8 * loud) * f, (1.3 + 1.7 * rnd(i, 25)) * (1 + .3 * loud), OWN[i % 3], fd * p * (i < 3 ? .5 : loud * .75)); }
      for (let i = 0; i < 3; i++) { const k = sin(2 * PI * (t / (2.4 + rnd(i, 31)) + rnd(i, 33))); if (k <= 0) continue; const a = i * 2.1 + t * .25, d = 25 + 3 * rnd(i, 35); c.globalAlpha = pow(k, 3) * p * .8; c.fillStyle = '#fff'; c.fill(star(x + cos(a) * d, y + sin(a) * d * .72, (2.2 + 1.6 * rnd(i, 37)) * (.6 + .4 * k))); } c.globalAlpha = 1;
    }
    if (s.hit >= 0 && s.hit < 1.15) { /* where it hit the glass */
      const T1 = s.hit, rt = s.hitRight, hx = rt ? W - 4 - R : 4 + R, back = rt ? -1 : 1; if (rt && T1 < .5) { const k = T1 / .5; c.beginPath(); c.arc(hx, y, R + 40 * (1 - pow(1 - k, 3)), 0, 2 * PI); c.strokeStyle = css(C.gold, .8 * (1 - k)); c.lineWidth = 3 * (1 - k) + .5; c.stroke(); }
      for (let i = 0; i < (rt ? 16 : 8); i++) { const life = .65 + .5 * rnd(i, 41); if (T1 >= life) continue; const up = -PI / 2 + back * (.15 + 1.25 * rnd(i, 43)) * (i % 4 ? 1 : -.35), v = (rt ? 60 : 45) + 90 * rnd(i, 45), cx = hx + cos(up) * (18 + v * T1), cy = y + sin(up) * (18 + v * T1) + 210 * T1 * T1, fd = min(1, (life - T1) / .3); if (rt && i % 3 === 0) { const r = 2.5 + 3 * rnd(i, 47); c.globalAlpha = fd; c.fillStyle = css(OWN[i % 3]); c.fill(star(cx, cy, r)); c.fillStyle = '#fff'; c.fill(star(cx, cy, r * .45)); c.globalAlpha = 1; } else bubble(c, cx, cy, 1.4 + 2.4 * rnd(i, 49), rt ? OWN[i % 3] : C.white, fd * (rt ? 1 : .6)); }
    }
    const v = abs(s.speed), kx = (1 - .3 * s.press + min(.22, v * .03)) * (s.held ? 1.08 : 1) * (1 + .05 * loud), ky = (1 + .2 * s.press - min(.14, v * .02)) * (s.held ? 1.08 : 1) * (1 + .05 * loud);
    c.save(); c.translate(x + (s.right ? 7 : -7) * s.press, y); c.scale(kx, ky); lava(c, -36, -36, 72, 72, { t: t * (.5 + .9 * p), bt: t, radius: R, flow: 1, zoom: .24, spin: x / R });
    const grey = max(0, 1 - p * 2.4) * .92; if (grey) { c.globalAlpha = grey; const q = c.createRadialGradient(-7, -10, 1, -7, -10, BALL * .8); q.addColorStop(0, '#9e9e9e'); q.addColorStop(.5, '#5c5c5c'); q.addColorStop(1, '#333'); c.fillStyle = q; c.beginPath(); c.arc(0, 0, R + .5, 0, 2 * PI); c.fill(); c.globalAlpha = 1; }
    c.fillStyle = fade(c, 0, -20.5, 0, -6.5, 'rgba(255,255,255,.72)', 'rgba(255,255,255,0)'); c.beginPath(); c.ellipse(-3.7, -13.3, 12, 6.9, 0, 0, 2 * PI); c.fill(); c.beginPath(); c.arc(0, 0, R - .5, 0, 2 * PI); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.stroke(); c.restore();
  }

  /* ── the fonts on canvas ── */
  const SILK = (n) => '600 ' + n + 'px "Avenir Next Condensed","AvenirNextCondensed-DemiBold","Barlow Condensed",sans-serif', MONO = (n, w) => (w || 600) + ' ' + n + 'px ui-monospace,"SF Mono",Menlo,monospace', SYS = (n, w) => (w || 600) + ' ' + n + 'px -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,sans-serif';

  /* ── the Lab's flask (Flask.swift), in a box of 176 by 200, its neck `up` longer ── */
  const MARKS = [[-1, 66], [-6, 96], [-12, 124], [-24, 160], [-48, 184]], LAVA = [[44, 176, 16, 0xf186b8, 5], [136, 174, 15, 0x8f7cf2, 6.5], [88, 186, 14, 0xf5c45a, 4.4], [30, 160, 10, 0xc8f23a, 7], [104, 120, 13, 0xf186b8, 5.6], [70, 100, 11, 0x9f86f4, 6.1]];
  const yOf = (db) => { if (db >= -1) return 66; for (let i = 1; i < MARKS.length; i++) { const [a, ya] = MARKS[i - 1], [b, yb] = MARKS[i]; if (db >= b) return ya + (yb - ya) * (db - a) / (b - a); } return 184; };
  const dbOf = (y) => { if (y <= 66) return -1; for (let i = 1; i < MARKS.length; i++) { const [a, ya] = MARKS[i - 1], [b, yb] = MARKS[i]; if (y <= yb) return a + (b - a) * (y - ya) / (yb - ya); } return -48; };
  const wallL = (y) => (y <= 60 ? 69 : y <= 82 ? 69 - (y - 60) / 22 * 6 : 63 - (y - 82) * 43 / 89), wallR = (y) => (y <= 60 ? 110 : y <= 80 ? 110 + (y - 60) / 20 * 6 : 116 + (y - 80) * 43 / 90);
  class Flask {
    constructor() { this.level = 150; this.foam = 0; this.fizz = new Fizz(); }
    draw(c, k, up, o) { /* o: {db: the level that leaves, taken: dB off, master, t, dt, held, still} */
      const top0 = o.db == null ? 150 : yOf(o.db), t = o.still ? 0 : o.t; this.level += (top0 - this.level) * (1 - exp(-o.dt / (top0 < this.level ? .035 : .3))); const gr = clamp(o.taken || 0, 0, 12); this.foam += (gr - this.foam) * (1 - exp(-o.dt / (gr > this.foam ? .03 : .25))); this.fizz.step(o.dt, o.db == null ? 0 : clamp((o.db + 40) / 39, 0, 1), 30, 146, 188, this.level); const top = this.level, L = this.fizz.loud;
      const glass = new Path2D(`M66 ${18 - up}V60Q66 70 60 80L17 170Q11 183 21 190Q26 194 34 194H142Q150 194 155 190Q165 183 159 170L116 80Q110 70 110 60V${18 - up}`), ins = new Path2D(`M69 ${22 - up}V60Q69 71 63 82L20 171Q15 182 23 187Q27 190 34 190H142Q149 190 153 187Q161 182 156 171L113 82Q107 71 107 60V${22 - up}Z`);
      c.save(); c.scale(k, k); c.translate(0, up); c.fillStyle = 'rgba(0,0,0,.5)'; c.fill(oval(8, 192.6, 160, 6.8)); c.fillStyle = 'rgba(0,0,0,.42)'; c.fill(ins); c.save(); c.clip(ins);
      const b = new Path2D(); b.moveTo(0, 200); for (let i = 0; i <= 22; i++) { const x = i * 8; b.lineTo(x, top + (o.still ? 0 : (1.1 + 2.2 * L) * sin(x * .09 + t * (2 + 3 * L)))); } b.lineTo(176, 200); b.closePath(); c.fillStyle = fade(c, 12, top, 164, top + 50, [0, '#bcd84a'], [.3, '#f2bd5a'], [.62, '#f186b8'], [1, '#9f86f4']); c.fill(b); c.save(); c.clip(b);
      LAVA.forEach(([x, y, r, h, s], i) => { const px = x + 9 * sin(t * 2 * PI / s + i), py = y - 7 * (1 + cos(t * 2 * PI / (s * 1.3) + i * 2)), q = c.createRadialGradient(px, py, r * .35, px, py, r + 8), cc = hex(h); q.addColorStop(0, css(cc, .85)); q.addColorStop(1, css(cc, 0)); c.fillStyle = q; c.fillRect(px - r - 8, py - r - 8, 2 * r + 16, 2 * r + 16); });
      const hot = min(1, this.foam / 3); if (hot > .02) { c.fillStyle = fade(c, 0, top, 0, top + 16, 'rgba(255,59,47,' + .95 * hot + ')', 'rgba(255,59,47,0)'); c.fillRect(0, top - 2, 176, 18); }
      this.fizz.all.forEach((q) => { const x = q.x + sin(q.w + t * 4) * 1.2; if (x < wallL(q.y) + 2 || x > wallR(q.y) - 2) return; c.beginPath(); c.arc(x, q.y, q.r, 0, 2 * PI); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = .7; c.stroke(); }); c.restore(); c.fillStyle = 'rgba(255,255,255,.32)'; c.fill(oval(14, top - 2.6, 148, 5.2));
      const high = this.foam / 12 * (42 + up * .7); if (high > .4) { c.fillStyle = fade(c, 0, 66 - high, 0, 69, '#ff8a6a', '#ff3b2f', '#b3121a'); c.fillRect(60, 66 - high, 56, high + 3); for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fill(ring(70 + 36 * rnd(i, 5), 66 - high * (.15 + .85 * rnd(i, 9)) + 1.4 * sin(t * 6 + i), 1.6 + 2.2 * rnd(i, 7))); } } c.restore();
      c.textBaseline = 'middle'; c.textAlign = 'left'; [-3, -6, -9, -12, -18, -24].forEach((d) => { const y = yOf(d), x = wallL(y) + 5, big = [-6, -12, -24].includes(d); c.fillStyle = 'rgba(255,255,255,' + (big ? .75 : .45) + ')'; c.fillRect(x, y - .7, big ? 14 : 7, 1.4); if (big) { c.font = MONO(11); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillText(String(d).replace('-', '−'), x + 18, y + .5); } });
      c.fillStyle = '#ff5a4a'; c.fillRect(71, 65.2, 34, 1.6); c.font = '700 11.5px ui-rounded,-apple-system,Inter,sans-serif'; c.textAlign = 'center'; c.fillStyle = this.foam > .6 ? 'rgba(255,255,255,.75)' : 'rgba(255,138,122,.75)'; c.fillText('LIMIT', 88, 55.5); c.textAlign = 'left';
      c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2.2; c.stroke(glass); const rim = box(61, 12.5 - up, 54, 6.5, 3); c.fillStyle = 'rgba(255,255,255,.3)'; c.fill(rim); c.lineWidth = 1; c.stroke(rim); [[`M70 ${24 - up}V58`, 2.4, .35], ['M150 168L126 118', 3, .16], ['M23 191.5H153', 1.4, .45]].forEach(([d, w, a]) => { c.strokeStyle = 'rgba(255,255,255,' + a + ')'; c.lineWidth = w; c.stroke(new Path2D(d)); });
      const gy = yOf(-1 - o.master), gx = wallR(gy) + 4; if (o.master > .05) { c.strokeStyle = 'rgba(200,242,58,.75)'; c.lineWidth = 1.2; c.setLineDash([3, 3]); c.stroke(way([wallL(gy), gy], [gx, gy])); c.setLineDash([]); }
      c.save(); c.shadowColor = 'rgba(200,242,58,' + (o.held ? .8 : .35) + ')'; c.shadowBlur = o.held ? 12 : 6; c.fillStyle = fade(c, 0, gy - 9, 0, gy + 9, '#eaff9c', '#c8f23a', '#7f9f16'); c.fill(box(gx, gy - 9, 13, 18, 4)); c.restore(); c.fillStyle = 'rgba(29,42,0,.7)'; [-1, 0, 1].forEach((i) => c.fillRect(gx + 3, gy + i * 4 - .6, 7, 1.2));
      if (!o.held) for (let i = 0; i < 2; i++) { const y = gy + 14 + i * 5.5; c.strokeStyle = 'rgba(200,242,58,' + (o.still ? .5 : .25 + .55 * max(0, sin(t * 3 - i * .9))) + ')'; c.lineWidth = 1.8; c.stroke(way([gx + 2.8, y], [gx + 6.5, y + 3.4], [gx + 10.2, y])); }
      if (this.foam > .1) { c.save(); c.shadowColor = '#000'; c.shadowBlur = 4; c.font = MONO(14); c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('−' + this.foam.toFixed(1), 88, 36 - up * .3); c.restore(); } c.restore();
    }
  }

  /* ── a tube of the Lab (LabMixer.swift, Cylinder): w wide, 172 high ── */
  function tube(c, w, o) { /* o: {level, color, home, t, dt, loud, fizz, still} */
    const iw = min(32, w / 2), x = (w - iw) / 2, y = 20, h = 138, b = y + h, z = o.fizz; if (!o.still) z.step(o.dt, o.level > .005 ? o.loud : 0, x + 4, x + iw - 4, b, b - h * o.level, .9, 26);
    const gl = box(x - 4, y - 4, iw + 8, h + 12, 7); c.fillStyle = 'rgba(0,0,0,.45)'; c.fill(gl); const lh = h * o.level;
    if (lh > .5) { const top = b - lh, s = new Path2D(), l = new Path2D(); for (let i = 0; i <= 16; i++) { const px = x + iw * i / 16, py = top + (o.still ? 0 : (.7 + 1.9 * z.loud) * (1 + sin(px * .17 + o.t * 4))); i ? (s.lineTo(px, py), l.lineTo(px, py)) : (s.moveTo(px, py), l.moveTo(px, py)); } l.lineTo(x + iw, b); l.lineTo(x, b); l.closePath(); c.fillStyle = fade(c, 0, top, 0, b, css(o.color), css(o.color, .55)); c.fill(l); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2.4; c.stroke(s); z.all.forEach((q) => { if (q.y <= top) return; c.beginPath(); c.arc(q.x + sin(q.w + o.t * 4), q.y, q.r, 0, 2 * PI); c.fillStyle = 'rgba(255,255,255,.22)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = .7; c.stroke(); }); }
    for (let k = 0; k <= 10; k++) { c.fillStyle = 'rgba(255,255,255,' + (k % 5 ? .35 : .6) + ')'; c.fillRect(x - 1, b - h * k / 10 - .5, k % 5 ? 5 : 10, 1); } c.fillStyle = '#c8f23a'; c.fillRect(x + iw - 9, b - h * o.home - .8, 10, 1.6);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2; c.stroke(gl); c.fillStyle = 'rgba(255,255,255,.28)'; c.fill(box(x - 8, y - 8, iw + 16, 5, 2.5)); c.fillStyle = 'rgba(255,255,255,.22)'; c.fill(box(x - 10, b + 8, iw + 20, 5, 2.5)); c.fillStyle = 'rgba(255,255,255,.18)'; c.fill(box(x + 3, y + 4, 3, h - 10, 1.5));
  }

  /* ── a slider: a glass tube on its side (EditTools.swift, TubeSlider), 24 high ── */
  function slider(c, W, v, colors, home, t, still) {
    const H = 24; c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(0,0,0,.5)'; c.fill(box(1, 1, W - 2, H - 2, 11)); const x0 = 4, w = W - 8, y0 = 4, h = 16, x = x0 + w * v;
    if (v > .004) { c.save(); c.clip(box(x0, y0, w, h, 8)); const l = new Path2D(); l.moveTo(x0, y0); for (let i = 0; i <= 6; i++) { const y = y0 + h * i / 6; l.lineTo(x + (still ? 0 : 1.4 * sin(y * .5 + t * 3)), y); } l.lineTo(x0, y0 + h); l.closePath(); c.fillStyle = colors.length > 1 ? fade(c, x0, 0, x0 + w, 0, ...colors.map((k) => css(k))) : fade(c, x0, 0, x0 + w, 0, css(colors[0], .6), css(colors[0])); c.fill(l);
      if (!still) for (let i = 0; i < 7; i++) { const f = mod(t * (.1 + .08 * rnd(i, 21)) + rnd(i, 23), 1); c.beginPath(); c.arc(x0 + f * (x - x0), y0 + h * (.25 + .5 * rnd(i, 25)) + 1.5 * sin(t * 2 + i), 1 + 1.6 * rnd(i, 27), 0, 2 * PI); c.strokeStyle = 'rgba(255,255,255,' + .55 * sin(f * PI) + ')'; c.lineWidth = .8; c.stroke(); } c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x - 1.5, y0, 3, h); c.restore(); }
    if (home != null) { c.fillStyle = 'rgba(255,255,255,' + (abs(v - home) < .001 ? .95 : .4) + ')'; c.fillRect(x0 + w * home - .75, y0 + 3, 1.5, h - 6); }
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fill(box(9, 4, W - 18, 3, 1.5)); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1; c.stroke(box(1, 1, W - 2, H - 2, 11));
  }

  /* ── how loud it leaves, −26 to −6 (ExportPage.swift, LoudTube), 56 high ── */
  class Loud {
    constructor() { this.x = .15; this.fizz = new Fizz(); }
    draw(c, W, at, colors, loud, t, dt, still) {
      const H = 56, to = clamp((at + 26) / 20, .1, .94); this.x += (to - this.x) * (still ? 1 : 1 - exp(-dt * 5)); const X = W * this.x, z = this.fizz; if (!still) z.step(dt, loud, 6, max(8, X - 10), H + 3, -3, 1.1); const gl = box(0, 0, W, H, 28); c.save(); c.shadowColor = css(colors[1], .4); c.shadowBlur = 28; c.fillStyle = 'rgb(8,6,13)'; c.fill(gl); c.restore(); c.save(); c.clip(gl);
      for (let d = -24; d <= -8; d += 2) { const x = W * (d + 26) / 20, long = d % 6 === 0; c.fillStyle = 'rgba(255,255,255,' + (long ? .4 : .2) + ')'; c.fillRect(x, H - (long ? 13 : 8), 1, long ? 13 : 8); if (long) { c.font = MONO(9); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(255,255,255,.42)'; c.fillText('−' + -d, x, H - 20); } } c.textAlign = 'left';
      const b = new Path2D(); b.moveTo(0, 0); for (let i = 0; i <= 16; i++) { const y = H * i / 16; b.lineTo(X + (still ? 0 : (1.8 + 6 * z.loud) * sin(y * .13 + t * 3.1) + 1.2 * sin(y * .31 - t * 4.3)), y); } b.lineTo(0, H); b.closePath(); c.fillStyle = fade(c, 0, 0, max(40, X), H / 2, ...colors.map((k) => css(k))); c.fill(b); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.stroke(b); c.clip(b);
      z.all.forEach((q) => { c.beginPath(); c.arc(q.x + sin(q.w + t * 4) * 1.4, q.y, q.r, 0, 2 * PI); c.fillStyle = 'rgba(255,255,255,.2)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = .8; c.stroke(); }); c.restore();
      c.fillStyle = fade(c, 0, 4, 0, 27.5, 'rgba(255,255,255,.24)', 'rgba(255,255,255,0)'); c.fill(box(7, 4, W - 14, 23.5, 11.7)); c.strokeStyle = fade(c, 0, 0, W, H, 'rgba(255,255,255,.42)', css(colors[1], .75)); c.lineWidth = 1.5; c.stroke(box(.75, .75, W - 1.5, H - 1.5, 27.2));
    }
  }
  const PLATES = { all: [0xbcd84a, 0xf2bd5a, 0xf186b8, 0x9f86f4].map(hex), tiktok: [0x25f4ee, 0x1b8f9e, 0xfe2c55].map(hex), meta: [0xffb25a, 0xf0467e, 0x7a4bff].map(hex), youtube: [0xff7a6a, 0xff3b34, 0x9d1220].map(hex) };
  return { C, RING, icon, ICON, sf, LOGO, PLATES, ball, Flask, dbOf, yOf, tube, slider, Loud, Fizz, share, star, box, ring, way, fade, SILK, MONO, SYS };
})();
