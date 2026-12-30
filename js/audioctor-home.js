/* ═══════════ Audioctor's page, 2026-12-30: the row of brands (#brandTrack) and the platforms (#loud) ═══════════
   The brands are Mutra's own row (js/mutra-page.js, clientMarquee): /api/logos, edited by the owner, with the same fallback.
   The platforms: Ori, "a section that shows how it is made ready to air on every platform". One film stands in four places; under each,
   the app's own tube on its side, -26 to -6 LUFS (the iPhone app's Export page, App/ExportPage.swift: the signs, the colours, the scale), filled
   to where that platform's sound goes (Engine/Master.swift, Platform). media/audioctor/fx/loud.m4a holds the film's mix at each of them, measured
   (tools/audioctor/loud-media.py); a press plays that one, and pressing another moves to it at the same moment of the film. */
(function () {
  'use strict';
  const track = document.getElementById('brandTrack');
  if (track) {
    const put = (list) => { const once = list.map((l) => { const i = new Image(); i.src = /^(https?:|\/)/.test(l.url) ? l.url : '../' + l.url; i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; if (l.tone === 'mixed') i.dataset.tone = 'mixed'; return i; }); track.replaceChildren(...once, ...once.map((i) => i.cloneNode())); };
    fetch('/api/logos').then((r) => { if (!r.ok || r.status === 204) throw 0; return r.json(); }).then((d) => { if (!d.logos || !d.logos.length) throw 0; put(d.logos); })
      .catch(() => put([10, 2, 7, 4, 23, 19, 20, 21, 12, 1, 17, 3, 14, 6, 8, 11, 18, 16, 5, 31, 0, 9, 24, 29, 22, 30, 32, 27, 13, 26, 25, 28, 15].map((n) => ({ url: 'assets/clients/logo' + String(n).padStart(2, '0') + '.png', tone: n === 2 || n === 19 ? 'mixed' : '' }))));
  }

  const S = window.AudioctorSound, sec = document.getElementById('loud'); if (!S || !sec) return;
  const { Sound, Loop, follow, DIR, GAP, V, clamp, reduce } = S, LEN = 4, PI = Math.PI;
  const YT = 'M22.5 6.5s-.2-1.6-.9-2.3c-.9-.9-1.9-.9-2.3-1C16.3 3 12 3 12 3s-4.300 0-7.300.2c-.4 0-1.400.1-2.300 1-.7.7-.9 2.300-.9 2.300S1.300 8.400 1.300 10.300v1.400c0 1.900.2 3.800.2 3.800s.2 1.600.9 2.300c.9.9 2 .9 2.500 1 1.800.2 7.100.2 7.100.2s4.300 0 7.300-.2c.4 0 1.400-.1 2.300-1 .7-.7.9-2.300.9-2.300s.2-1.900.2-3.800v-1.400c0-1.900-.2-3.800-.2-3.800zM9.700 14.900V8.600l6 3.100z';
  const TT = 'M16.6 2c.4 2.3 1.900 4 4.400 4.200v3.100c-1.500.1-2.900-.4-4.400-1.300v6.600c0 4.500-3.600 7.400-7.600 6.200C6.100 20 4.400 17 5.400 14c.9-2.700 3.700-4.200 6.400-3.500v3.300c-1.200-.4-2.600.3-3 1.500-.4 1.200.3 2.600 1.500 3 1.200.4 2.500-.3 2.900-1.500.1-.3.1-.6.1-1V2h3.300z';
  const FB = 'M13.5 21v-8h2.700l.4-3.200h-3V7.700c0-.9.3-1.600 1.600-1.600h1.600V3.200C16.500 3.100 15.500 3 14.400 3c-2.300 0-3.900 1.400-3.900 4v2.800H8v3.200h2.500V21z';
  const svg = (x) => '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' + x + '</svg>', p = (d, f, m) => '<path fill="' + f + '" fill-rule="evenodd" d="' + d + '"' + (m ? ' transform="translate(' + m + ')"' : '') + '/>';
  const AT = [
    { id: 'tiktok', name: 'TikTok', part: 1, key: 'tiktok', c: ['#25f4ee', '#1b8f9e', '#fe2c55'], sign: svg(p(TT, '#25f4ee', '-.9 -.7') + p(TT, '#fe2c55', '.9 .7') + p(TT, '#fff')) },
    { id: 'meta', name: 'Instagram & Facebook', part: 2, key: 'quiet', c: ['#ffb25a', '#f0467e', '#7a4bff'], sign: '<span class="two">' + svg('<rect x="3" y="3" width="18" height="18" rx="5" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="4" stroke="#fff" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.3" fill="#fff"/>') + svg(p(FB, '#fff')) + '</span>' },
    { id: 'youtube', name: 'YouTube Shorts', part: 2, key: 'quiet', c: ['#ff7a6a', '#ff3b34', '#9d1220'], sign: svg(p(YT, '#fff')) },
    { id: 'all', name: 'Anywhere', part: 0, key: 'anywhere', c: ['#bcd84a', '#f2bd5a', '#f186b8', '#9f86f4'], sign: svg('<g stroke="#fff" stroke-width="1.700"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M4.700 7h14.600M4.700 17h14.600"/></g>') }
  ];
  const row = sec.querySelector('.ld-row'), hear = sec.querySelector('.ld-hear'), said = hear.querySelector('span');
  const film = document.createElement('video'); Object.assign(film, { muted: true, loop: true, playsInline: true, preload: 'none' });
  let told = null, now = 0, mine = false, on = false, seen = false, raf = 0, last = 0, turned = 0, loop = null, outs = null, busy = 0;
  AT.forEach((a, i) => {
    const b = a.b = document.createElement('button'); b.type = 'button'; b.className = 'ld-card'; b.style.setProperty('--a', a.c[0]); b.style.setProperty('--b', a.c[1]); if (a.c[2]) b.style.setProperty('--g', 'linear-gradient(135deg,' + a.c.join(',') + ')');
    b.innerHTML = '<span class="ld-film" style="background-image:url(' + DIR + 'voice.jpg' + V + ')"><canvas></canvas><span class="ld-sign">' + a.sign + '</span></span><span class="ld-name"></span><span class="ld-num">…</span><canvas class="ld-tube"></canvas>'; b.querySelector('.ld-name').textContent = a.name;
    [a.cv, a.tv] = b.querySelectorAll('canvas'); a.num = b.querySelector('.ld-num'); a.g = a.cv.getContext('2d'); a.t = a.tv.getContext('2d'); a.at = -19; a.bub = [];
    b.addEventListener('click', () => { mine = true; if (on && now === i) return hush(); pick(i); play(); }); row.appendChild(b);
  });
  hear.addEventListener('click', () => { mine = true; on ? hush() : play(); });

  const aim = (a) => (told ? told[a.key].lufs : -19);
  function pick(i) { now = i; turned = performance.now(); AT.forEach((a, k) => { a.b.classList.toggle('now', k === i); a.b.setAttribute('aria-pressed', String(on && k === i)); }); if (outs) { const t = Sound.ctx.currentTime; outs.forEach((o, k) => o.gain.setTargetAtTime(k === AT[i].part ? 1 : 0, t, .03)); } }
  function show() { row.classList.toggle('on', on); hear.setAttribute('aria-pressed', String(on)); said.textContent = on ? 'Sound on' : 'Hear the difference'; }
  const me = { hush };
  async function play() {
    const c = Sound.open(); Sound.take(me); on = true; pick(now); show(); const n = ++busy;
    if (!outs) { outs = [0, 1, 2].map(() => { const g = c.createGain(); g.gain.value = 0; g.connect(c.destination); return g; }); loop = new Loop('loud', LEN, 3, outs); pick(now); }
    try { await loop.start(film.currentTime || 0); if (n !== busy || !on) loop.stop(); } catch (e) { if (n === busy) hush(); }
  }
  function hush() { busy++; on = false; if (loop) loop.stop(); Sound.drop(me); show(); pick(now); }

  /* what fills a tube: the platform's colours, first to last */
  const ink = (g, a, x0, y0, x1, y1) => { const q = g.createLinearGradient(x0, y0, x1, y1); a.c.forEach((c, i) => q.addColorStop(i / (a.c.length - 1), c)); return q; };
  function size() { AT.forEach((a) => { const d = Math.min(2, devicePixelRatio || 1), r = a.cv.getBoundingClientRect(), q = a.tv.getBoundingClientRect(); a.W = r.width; a.H = r.height; a.cv.width = a.W * d; a.cv.height = a.H * d; a.g.setTransform(d, 0, 0, d, 0, 0); a.w = q.width; a.h = q.height; a.tv.width = a.w * d; a.tv.height = a.h * d; a.t.setTransform(d, 0, 0, d, 0, 0); }); }
  function draw(ms) {
    raf = requestAnimationFrame(draw); const dt = Math.min(.1, (ms - last) / 1000 || 0), t = ms / 1000; last = ms; if (!told) return;
    if (on && loop && loop.on) follow(film, loop.at(), LEN);
    if (!mine && !reduce && ms - turned > 3400) pick((now + 1) % AT.length);
    const u = (film.currentTime % LEN) / LEN, i = Math.min(119, u * 120 | 0);
    AT.forEach((a, k) => {
      a.at += (aim(a) - a.at) * (reduce ? 1 : 1 - Math.exp(-dt * (ms - a.from < 0 ? 0 : 3))); const s = told[a.key].shape, m = told.anywhere.shape, r = clamp((a.at + 19) / ((aim(a) + 19) || 1), 0, 1), v = (n) => (aim(a) > -18.9 ? m[n] + (s[n] - m[n]) * r : m[n]), loud = seen ? v(i) : 0;
      a.num.textContent = '\u2212' + Math.abs(a.at).toFixed(0) + ' LUFS'; wave(a, v, u, k === now); tube(a, t, dt, loud);
    });
  }
  /* the film, and across its foot the sound that leaves with it, the limiter's line over it */
  function wave(a, v, u, lit) {
    const g = a.g, W = a.W, H = a.H; if (film.readyState > 1) { const w = film.videoWidth, h = film.videoHeight, z = Math.max(W / w, H / h); g.drawImage(film, (W - w * z) / 2, (H - h * z) * .85, w * z, h * z); } else g.clearRect(0, 0, W, H);
    let q = g.createLinearGradient(0, H * .42, 0, H); q.addColorStop(0, 'rgba(5,5,4,0)'); q.addColorStop(.6, 'rgba(5,5,4,.72)'); q.addColorStop(1, 'rgba(5,5,4,.92)'); g.fillStyle = q; g.fillRect(0, H * .42, W, H * .58);
    const n = 40, x0 = 14, w = (W - 2 * x0) / n, y = H * .76, top = H * .145; g.strokeStyle = 'rgba(255,255,255,.28)'; g.setLineDash([3, 4]); g.lineWidth = 1; [y - top, y + top].forEach((q) => { g.beginPath(); g.moveTo(x0, q); g.lineTo(W - x0, q); g.stroke(); }); g.setLineDash([]);
    const c = ink(g, a, x0, 0, W - x0, 0); for (let i = 0; i < n; i++) { const p = Math.max(v(i * 3), v(i * 3 + 1), v(i * 3 + 2)) / .89, h = Math.max(1.2, top * Math.min(1, p)); g.globalAlpha = (i + .5) / n < u ? 1 : lit ? .5 : .38; g.fillStyle = c; g.beginPath(); g.roundRect(x0 + i * w + w * .18, y - h, w * .64, 2 * h, w * .32); g.fill(); } g.globalAlpha = 1;
  }
  /* ExportPage.swift, LoudTube: -26 to -6 LUFS along a tube on its side */
  function tube(a, t, dt, loud) {
    const g = a.t, W = a.w, H = a.h, X = W * clamp((a.at + 26) / 20, .1, .94); g.clearRect(0, 0, W, H); const glass = () => { g.beginPath(); g.roundRect(1, 1, W - 2, H - 2, H / 2 - 1); };
    glass(); g.fillStyle = '#08060d'; g.fill(); g.save(); g.clip(); g.textAlign = 'center'; g.font = '500 9px ui-monospace,Menlo,monospace';
    for (let db = -24; db <= -8; db += 2) { const x = W * (db + 26) / 20, long = db % 6 === 0; g.fillStyle = 'rgba(255,255,255,' + (long ? .4 : .2) + ')'; g.fillRect(x, H - (long ? 13 : 8), 1, long ? 13 : 8); if (long) { g.fillStyle = 'rgba(255,255,255,.46)'; g.fillText('\u2212' + -db, x, H - 18); } }
    g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 16; i++) { const y = H * i / 16; g.lineTo(X + (reduce ? 0 : (1.8 + 6 * loud) * Math.sin(y * .13 + t * 3.1) + 1.2 * Math.sin(y * .31 - t * 4.3)), y); } g.lineTo(0, H); g.closePath(); g.fillStyle = ink(g, a, 0, 0, Math.max(40, X), H * .5); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.stroke(); g.clip();
    if (!reduce && a.bub.length < 16 && Math.random() < dt * (2 + 26 * loud)) a.bub.push({ x: 8 + Math.random() * Math.max(4, X - 18), y: H + 3, r: 1.4 + Math.random() * 3.2, w: Math.random() * 6 });
    a.bub = a.bub.filter((b) => (b.y -= dt * (16 + 40 * loud + 3 * b.r)) > -4 && b.x < X - 4); a.bub.forEach((b) => { g.beginPath(); g.arc(b.x + Math.sin(b.w + t * 4) * 1.4, b.y, b.r, 0, 2 * PI); g.fillStyle = 'rgba(255,255,255,.2)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = .8; g.stroke(); });
    g.restore(); let q = g.createLinearGradient(0, 4, 0, H * .46); q.addColorStop(0, 'rgba(255,255,255,.24)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.roundRect(7, 4, W - 14, H * .42, H * .21); g.fill();
    glass(); q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, 'rgba(255,255,255,.42)'); q.addColorStop(1, a.c[1]); g.strokeStyle = q; g.lineWidth = 1.5; g.stroke();
  }
  pick(0); show();
  new IntersectionObserver((es) => es.forEach((e) => {
    seen = e.isIntersecting; cancelAnimationFrame(raf);
    if (!seen) { film.pause(); if (on) hush(); return; }
    if (!told) { film.src = DIR + 'voice.mp4' + V; fetch(DIR + 'loud.json' + V).then((r) => r.json()).then((j) => { const n = performance.now(); AT.forEach((a, i) => { a.at = -19; a.from = n + 350 + 260 * i; }); told = j; }).catch(() => {}); }
    size(); last = turned = performance.now(); raf = requestAnimationFrame(draw); if (!reduce) film.play().catch(() => {}); else film.preload = 'auto';
  }), { threshold: .12 }).observe(sec);
  addEventListener('resize', () => { if (seen) size(); });
})();

/* On a phone the computer's app is a link to keep: share it, or mail it to yourself (#abMail, in #desktop) */
(function () {
  const mail = document.getElementById('abMail');
  if (mail) mail.addEventListener('click', (e) => { if (navigator.share) { e.preventDefault(); navigator.share({ title: 'Audioctor for my computer', url: mail.dataset.url }).catch(() => {}); } });
})();
