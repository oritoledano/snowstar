/* ═══════════ Audioctor: under the glass (2026-12-10) ═════════════════════════════════════════════════════════════
   apps/audioctor.html #tech. The lips stage: Matan Hakimi's clip (media/audioctor/ab/matan.mp4, on this page since
   2026-11-16) drawn into a canvas, and over it what the app's lip reading sees in it, frame by frame
   (media/audioctor/tech/lips.json, written by audioctor/app/art/lips-track.swift + lips-data.mjs): the face, the lips'
   outline, how open the mouth is, each opening counted, and under them the mouth and the voice as two lines. Three
   instruments under it, drawn: every sound apart, syllable by syllable (the same clip's voice), loudness measured.
   Everything runs only while on screen; with reduced motion each shows one still frame. */
(function () {
  'use strict';
  const sec = document.getElementById('tech');
  if (!sec) return;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LIME = '#c8f23a', PINK = '#ff5c8a', GOLD = '#ffd38a', VIOLET = '#9b7bff', INK = 'rgba(243,237,220,';
  const MONO = '600 {s}px ui-monospace, "SF Mono", Menlo, monospace', COND = '700 {s}px "Barlow Condensed", system-ui, sans-serif';
  const font = (f, s) => f.replace('{s}', s);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fit = (c) => { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); const w = Math.round(r.width * d), h = Math.round(r.height * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return d; };

  /* ── the lips stage ── */
  const cam = document.getElementById('techCam'), cv = cam.querySelector('canvas'), video = cam.querySelector('video'), g = cv.getContext('2d');
  const rd = { face: document.getElementById('trFace'), open: document.getElementById('trOpen'), opens: document.getElementById('trOpens'), syl: document.getElementById('trSyl') };
  let D = null, crop = null;
  fetch('../media/audioctor/tech/lips.json?v=1').then((r) => (r.ok ? r.json() : null)).then((j) => {
    if (!j) return;
    D = j;
    // the picture cut round the face: every frame's face fits, at 4:5
    const fs = j.f.filter((f) => f[1]);
    const x0 = Math.min(...fs.map((f) => f[1][0])), x1 = Math.max(...fs.map((f) => f[1][0] + f[1][2]));
    const y0 = Math.min(...fs.map((f) => f[1][1])), y1 = Math.max(...fs.map((f) => f[1][1] + f[1][3]));
    const W = j.w, H = j.h, cx = (x0 + x1) / 2 * W, cy = (y0 + y1) / 2 * H;
    let cw = Math.max((x1 - x0) * W * 1.8, W * .5), ch = cw * 5 / 4;
    if (ch > H) { ch = H; cw = ch * 4 / 5; }
    crop = { x: clamp(cx - cw / 2, 0, W - cw), y: clamp(cy - ch * .42, 0, H - ch), w: cw, h: ch };
    if (reduce) { video.addEventListener('seeked', () => draw(), { once: true }); video.preload = 'auto'; video.currentTime = 4; }
  }).catch(() => {});

  function frameAt(t) {
    const i = clamp(Math.round(t * D.fps), 0, D.f.length - 1);
    return [i, D.f[i]];
  }
  function draw() {
    if (!D || !crop || video.readyState < 2) return;
    const d = fit(cv), W = cv.width, H = cv.height, sx = W / crop.w, sy = H / crop.h;
    const P = (x, y) => [(x * D.w - crop.x) * sx, (y * D.h - crop.y) * sy];
    g.drawImage(video, crop.x, crop.y, crop.w, crop.h, 0, 0, W, H);
    // the instrument's look: darker, a fine grid
    g.fillStyle = 'rgba(5,8,3,.38)'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(200,242,58,.06)'; g.lineWidth = 1;
    for (let x = 0; x < W; x += 24 * d) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += 24 * d) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const t = video.currentTime, [i, f] = frameAt(t);
    const tag = (x, y, text, col, right) => {
      g.font = font(COND, 11 * d); const tw = g.measureText(text).width + 12 * d;
      const X = right ? x - tw : x;
      g.fillStyle = col; g.fillRect(X, y - 17 * d, tw, 17 * d);
      g.fillStyle = '#0b0b0a'; g.fillText(text, X + 6 * d, y - 5 * d);
    };
    if (f[1]) {
      // the face: corner brackets
      const [fx, fy] = P(f[1][0], f[1][1]), fw = f[1][2] * D.w * sx, fh = f[1][3] * D.h * sy, k = Math.min(fw, fh) * .18;
      g.strokeStyle = LIME; g.lineWidth = 2 * d; g.shadowColor = LIME; g.shadowBlur = 8 * d;
      [[fx, fy, 1, 1], [fx + fw, fy, -1, 1], [fx, fy + fh, 1, -1], [fx + fw, fy + fh, -1, -1]].forEach(([x, y, a, b]) => {
        g.beginPath(); g.moveTo(x + a * k, y); g.lineTo(x, y); g.lineTo(x, y + b * k); g.stroke();
      });
      g.shadowBlur = 0;
      tag(fx, fy - 4 * d, 'FACE 01 · TRACKING', LIME);
      if (f[2]) {
        // the lips: their outline and points, their box and its number
        const pts = f[2].map(([x, y]) => P(x, y));
        g.beginPath(); pts.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
        g.fillStyle = 'rgba(255,92,138,.16)'; g.fill();
        g.strokeStyle = PINK; g.lineWidth = 1.6 * d; g.stroke();
        g.fillStyle = '#fff'; pts.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 1.8 * d, 0, 7); g.fill(); });
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        const bx = Math.min(...xs) - 10 * d, by = Math.min(...ys) - 10 * d, bw = Math.max(...xs) - Math.min(...xs) + 20 * d, bh = Math.max(...ys) - Math.min(...ys) + 20 * d;
        g.strokeStyle = GOLD; g.lineWidth = 1.4 * d; g.setLineDash([5 * d, 4 * d]); g.strokeRect(bx, by, bw, bh); g.setLineDash([]);
        // a leader out to the side, and the mouth's number
        const lx = bx + bw + 26 * d, ly = by + bh / 2;
        g.beginPath(); g.moveTo(bx + bw, ly); g.lineTo(lx, ly); g.strokeStyle = GOLD; g.stroke();
        tag(lx, ly + 8 * d, 'MOUTH 01 · ' + (f[3] * 100).toFixed(1), GOLD);
      }
    } else tag(14 * d, 40 * d, 'SEARCHING…', 'rgba(243,237,220,.7)');
    // the top line: live, the time, the frame
    g.font = font(MONO, 11 * d); g.fillStyle = INK + '.85)';
    const blink = Math.floor(performance.now() / 500) % 2;
    g.fillStyle = blink ? '#ff4d4d' : 'rgba(255,77,77,.35)'; g.beginPath(); g.arc(18 * d, 20 * d, 4.5 * d, 0, 7); g.fill();
    g.fillStyle = INK + '.85)'; g.fillText('LIPS · ' + t.toFixed(2).padStart(5, '0') + ' s · FRAME ' + String(i).padStart(3, '0'), 30 * d, 24 * d);
    // the strip under: the last 4 s of the mouth (lime) and the voice (pink), each opening a tick with its number
    const gh = 74 * d, gy = H - gh - 12 * d, gx = 12 * d, gw = W - 24 * d, span = 4, n0 = t - span;
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(gx, gy, gw, gh);
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.strokeRect(gx, gy, gw, gh);
    const X = (tt) => gx + (tt - n0) / span * gw;
    const line = (k, col, scale) => {
      g.beginPath(); let first = true;
      for (let j = Math.max(0, Math.floor(n0 * D.fps)); j <= i; j++) {
        const fr = D.f[j]; const x = X(fr[0]), y = gy + gh - 8 * d - clamp(fr[k] * scale, 0, 1) * (gh - 20 * d);
        if (first) { g.moveTo(x, y); first = false; } else g.lineTo(x, y);
      }
      g.strokeStyle = col; g.lineWidth = 1.8 * d; g.shadowColor = col; g.shadowBlur = 6 * d; g.stroke(); g.shadowBlur = 0;
    };
    line(4, PINK, 1); line(3, LIME, 8);
    let opens = 0;
    D.mouthPeaks.forEach((pt) => {
      if (pt > t) return; opens++;
      if (pt < n0) return;
      const x = X(pt); g.strokeStyle = 'rgba(200,242,58,.5)'; g.beginPath(); g.moveTo(x, gy + 14 * d); g.lineTo(x, gy + gh); g.stroke();
      g.font = font(MONO, 9 * d); g.fillStyle = LIME; g.fillText(String(opens).padStart(2, '0'), x + 3 * d, gy + 12 * d);
    });
    g.font = font(COND, 10 * d); g.fillStyle = LIME; g.fillText('MOUTH', gx + gw - 92 * d, gy + gh - 8 * d); g.fillStyle = PINK; g.fillText('VOICE', gx + gw - 46 * d, gy + gh - 8 * d);
    const syl = D.voicePeaks.filter((pt) => pt <= t).length;
    if (rd.face) rd.face.textContent = f[1] ? '01' : '—';
    if (rd.open) rd.open.textContent = f[1] ? (f[3] * 100).toFixed(1) : '—';
    if (rd.opens) rd.opens.textContent = String(opens).padStart(2, '0');
    if (rd.syl) rd.syl.textContent = String(syl).padStart(2, '0');
  }

  /* ── three instruments ── */
  const seps = document.getElementById('tmSep'), syls = document.getElementById('tmSyl'), louds = document.getElementById('tmLoud');
  const LANES = [['VOICE', LIME], ['MUSIC', VIOLET], ['ROOM', GOLD], ['NOISE', PINK]];
  const wave = (k, x, t) => {          // each sound's own shape
    if (k === 0) return Math.sin(x * 9 + t * 3) * (.5 + .5 * Math.sin(x * 2.3 - t * 1.7)) * (Math.sin(x * 23 + t * 5) * .4 + .6);
    if (k === 1) return Math.sin(x * 4 + t * 2) * .6 + Math.sin(x * 13 - t * 4) * .25;
    if (k === 2) return Math.sin(x * 3 - t * .8) * .35 + Math.sin(x * 37 + t * 9) * .08;
    return (Math.sin(x * 97 + t * 31) * Math.sin(x * 61 - t * 17)) * .3;
  };
  function drawSep(t) {
    const c = seps, d = fit(c), q = c.getContext('2d'), W = c.width, H = c.height;
    q.clearRect(0, 0, W, H);
    const L = 6, u = (t % L) / L;
    const apart = clamp(Math.min((u - .12) / .25, (1 - u - .05) / .2), 0, 1), e = apart * apart * (3 - 2 * apart);
    const lh = H / 4.6;
    LANES.forEach(([name, col], k) => {
      const yc = H / 2 + e * ((k - 1.5) * lh * 1.05);
      q.beginPath();
      for (let x = 0; x <= W; x += 2 * d) {
        const xx = x / W; const sum = e < 1 ? LANES.reduce((s, _, j) => s + wave(j, xx, t), 0) / 2.4 : 0;
        const v = wave(k, xx, t) * e + sum * (1 - e);
        const y = yc + v * lh * (.42 + .3 * (1 - e));
        x ? q.lineTo(x, y) : q.moveTo(x, y);
      }
      q.strokeStyle = e > .02 ? col : INK + '.8)'; q.globalAlpha = e > .02 ? 1 : (k ? 0 : 1); q.lineWidth = 1.6 * d; q.stroke(); q.globalAlpha = 1;
      if (e > .3) { q.globalAlpha = e; q.font = font(COND, 10 * d); q.fillStyle = col; q.fillText(String(k + 1).padStart(2, '0') + ' ' + name, 8 * d, yc - lh * .36); q.globalAlpha = 1; }
    });
    q.font = font(MONO, 9.5 * d); q.fillStyle = INK + '.5)'; q.fillText(e > .5 ? 'APART · 4 PARTS' : 'THE FILE, WHOLE', W - 118 * d, H - 10 * d);
  }
  function drawSyl(t) {
    const c = syls, d = fit(c), q = c.getContext('2d'), W = c.width, H = c.height;
    q.clearRect(0, 0, W, H);
    if (!D) return;
    const dur = D.f.length / D.fps, span = 2.6, now = (t % dur), n0 = now - span * .7, X = (tt) => (tt - n0) / span * W;
    const mid = H * .55;
    // the voice's loudness as a mirrored wave
    q.beginPath();
    for (let j = 0; j < D.f.length; j++) { const x = X(D.f[j][0]); if (x < -4 || x > W + 4) continue; const a = D.f[j][4] * H * .36; q.moveTo(x, mid - a); q.lineTo(x, mid + a); }
    q.strokeStyle = 'rgba(255,92,138,.75)'; q.lineWidth = 2.2 * d; q.stroke();
    // each syllable heard: a box and its number
    D.voicePeaks.forEach((pt, n) => {
      const x = X(pt); if (x < -40 || x > W + 40) return;
      const on = pt <= now;
      q.strokeStyle = on ? LIME : 'rgba(243,237,220,.25)'; q.lineWidth = 1.2 * d; q.strokeRect(x - 7 * d, mid - H * .3, 14 * d, H * .6);
      q.font = font(MONO, 9 * d); q.fillStyle = on ? LIME : INK + '.35)'; q.fillText(String(n + 1).padStart(2, '0'), x - 6 * d, mid - H * .3 - 5 * d - (n % 2) * 11 * d);
    });
    q.strokeStyle = 'rgba(255,255,255,.5)'; q.beginPath(); q.moveTo(X(now), 8 * d); q.lineTo(X(now), H - 8 * d); q.stroke();
    q.font = font(MONO, 9.5 * d); q.fillStyle = INK + '.5)'; q.fillText('SYLLABLES ' + String(D.voicePeaks.filter((p) => p <= now).length).padStart(2, '0'), 8 * d, H - 10 * d);
  }
  const TARGETS = [['AS IS', null], ['YOUTUBE', -14], ['TIKTOK', -14], ['META', -14], ['X', -14]];
  function drawLoud(t) {
    const c = louds, d = fit(c), q = c.getContext('2d'), W = c.width, H = c.height;
    q.clearRect(0, 0, W, H);
    const L = 6, u = (t % L) / L, from = -23.4, to = -14;
    const meas = clamp(u / .35, 0, 1), set = clamp((u - .45) / .25, 0, 1) * (1 - clamp((u - .92) / .08, 0, 1));
    const now = from + (to - from) * (set * set * (3 - 2 * set));
    // the scale, -36 to 0 LUFS
    const x0 = 16 * d, x1 = W - 16 * d, y = H * .5, X = (v) => x0 + (v + 36) / 36 * (x1 - x0);
    q.strokeStyle = 'rgba(255,255,255,.14)'; q.lineWidth = 8 * d; q.lineCap = 'round'; q.beginPath(); q.moveTo(x0, y); q.lineTo(x1, y); q.stroke();
    const gr = q.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, VIOLET); gr.addColorStop(.6, PINK); gr.addColorStop(.85, GOLD); gr.addColorStop(1, LIME);
    q.strokeStyle = gr; q.beginPath(); q.moveTo(x0, y); q.lineTo(x0 + (X(now) - x0) * Math.max(meas, set > 0 ? 1 : 0), y); q.stroke(); q.lineCap = 'butt';
    for (let v = -36; v <= 0; v += 6) { q.fillStyle = INK + '.35)'; q.font = font(MONO, 8.5 * d); q.fillText(String(v), X(v) - 7 * d, y + 22 * d); }
    q.strokeStyle = LIME; q.lineWidth = 1.5 * d; q.setLineDash([3 * d, 3 * d]); q.beginPath(); q.moveTo(X(-14), y - 18 * d); q.lineTo(X(-14), y + 10 * d); q.stroke(); q.setLineDash([]);
    q.font = font(COND, 10 * d); q.fillStyle = LIME; q.fillText('−14', X(-14) - 8 * d, y - 22 * d);
    q.font = font(MONO, 22 * d); q.fillStyle = '#f3eddc'; q.fillText((meas < 1 ? (from - 12 * (1 - meas)) : now).toFixed(1) + ' LUFS', 16 * d, 34 * d);
    const tgt = TARGETS[1 + Math.floor((t / L)) % 4][0];
    q.font = font(COND, 11 * d); q.fillStyle = set > 0 ? LIME : INK + '.5)';
    q.fillText(meas < 1 ? 'MEASURING THE WHOLE FILE…' : set > 0 ? 'SET FOR ' + tgt + ' · ' + (now - from >= 0 ? '+' : '') + (now - from).toFixed(1) + ' dB' : 'MEASURED', 16 * d, H - 14 * d);
  }

  /* ── run while on screen ── */
  let live = false, raf = 0;
  const t0 = performance.now();
  function frame() {
    raf = 0; if (!live) return;
    const t = (performance.now() - t0) / 1000;
    draw(); drawSep(t); drawSyl(D ? video.currentTime : t); drawLoud(t);
    raf = requestAnimationFrame(frame);
  }
  if (reduce) { const once = () => { drawSep(2.6); drawSyl(4); drawLoud(4.6); }; setTimeout(once, 800); addEventListener('resize', once); return; }
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => es.forEach((e) => {
    live = e.isIntersecting;
    if (live) { video.preload = 'auto'; video.play().catch(() => {}); if (!raf) raf = requestAnimationFrame(frame); } else video.pause();
  }), { rootMargin: '100px 0px', threshold: .05 }).observe(sec);
})();
