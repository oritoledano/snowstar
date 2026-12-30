/* ═══════════ Before and after (#video, "Designed for Content Creators") ═══════════
   Ori, 2026-12-30: "simpler and nicer, maybe like the effects' row". Eight real videos in one row, the middle one playing, and one
   control under it for all of them: the app's own Cure ball (js/audioctor-phone-look.js, from App/CureBall.swift). On the left the
   sound is as recorded and the picture is dull; rolled to the right it is Audioctor's, and the colour comes back.
   Until a visitor touches it, it shows itself in silence: before, the ball rolls, after, the next one. Sound only after a press.
   Media: media/audioctor/ab/<id>.mp4 (no sound), <id>-before.m4a and <id>-after.m4a (the same moment, the same loudness, -16 LUFS), <id>.jpg.
   It took the place of js/audioctor-ab.js, eight phones with a switch each. */
(function () {
  'use strict';
  const S = window.AudioctorSound, L = window.AudioctorLook, sec = document.getElementById('video'); if (!S || !L || !sec) return;
  const { Sound, Row, follow, clamp, mod, reduce } = S, $ = (q) => sec.querySelector(q), M = '../media/audioctor/ab/', V = '?v=6';
  const EX = [
    ['reel', 'Shahak Shapira', 'Hero or villain?'],
    ['lecture', 'Dalit Nemirovsky', 'A lecture, filmed from the back row'],
    ['onsite', 'KAYMA', 'ONSITELOVER, live at Jaffa Port'],
    ['matan', 'Matan Hakimi', 'In the garage, with the bike'],
    ['i24', 'KAYMA', 'In the studio at i24 News'],
    ['roy', 'Roy Rieck', 'On the bike, by the sea'],
    ['primal', 'Primal Video', 'Fix Bad Audio! How to Remove Wind Noise!'],
    ['nelly', 'Nelly Tagar', 'Stand-up, live on stage']
  ];
  const row = $('.fx-row'), nameEl = $('.ba-name'), capEl = $('.ba-cap'), ball = $('.ba-ball'), cv = ball.querySelector('canvas'), g = cv.getContext('2d');
  const bBefore = $('[data-side="before"]'), bAfter = $('[data-side="after"]'), hear = $('.fx-sound'), hearTx = hear.querySelector('span');
  const cards = EX.map(([id, name]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-card'; b.setAttribute('aria-label', name);
    b.innerHTML = '<img alt="" loading="lazy" decoding="async" src="' + M + id + '.jpg' + V + '"><i class="fx-tag" aria-hidden="true"></i>'; b.querySelector('.fx-tag').textContent = name; row.appendChild(b); return b;
  });
  const video = document.createElement('video'); Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto' }); video.setAttribute('aria-hidden', 'true'); video.className = 'fx-video';
  let at = 0, seen = false, user = false, on = false, after = false, raf = 0, busy = 0, since = 0, turned = false, srcs = null, gains = null, t0 = 0, len = 0, peaks = null, now = 0;
  const bufs = {}; fetch(M + 'peaks.json' + V).then((r) => r.json()).then((p) => { peaks = p; }).catch(() => {});

  /* ── the ball: it rolls on a spring, as the app's ── */
  const roll = { from: 0, to: 0, at: -9, held: null, hit: -9, right: true, owed: false };
  const where = () => {
    if (roll.held != null) return { x: roll.held, press: 0, speed: 0 }; const t = now - roll.at, w = 12, z = .58; if (t > 1.6) return { x: roll.to, press: 0, speed: 0 };
    const wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * t), k = z * w / wd, d = roll.from - roll.to, x = roll.to + d * e * (Math.cos(wd * t) + k * Math.sin(wd * t)), v = -d * e * (w * w / wd) * Math.sin(wd * t), over = x > 1 ? x - 1 : x < 0 ? -x : 0;
    if (over && roll.owed) { roll.owed = false; roll.hit = now; roll.right = x > .5; } return { x: clamp(x, 0, 1), press: Math.min(1, over * 5), speed: v };
  };
  function side(isAfter, instant) {
    const x = where().x; after = isAfter; roll.held = null; roll.from = x; roll.to = after ? 1 : 0; roll.owed = !instant && Math.abs(x - roll.to) > .25; roll.at = instant || reduce ? -9 : now;
    bBefore.setAttribute('aria-pressed', !after); bAfter.setAttribute('aria-pressed', after); ball.setAttribute('aria-checked', after); mix(instant ? .005 : .1); ask();
  }
  const mix = (k) => { if (!gains) return; const t = Sound.ctx.currentTime; gains.forEach((n, i) => n.gain.setTargetAtTime((i === 1) === after ? 1 : 0, t, k)); };

  /* ── the row ── */
  const place = Row(row, cards, { at: () => at, go: (i) => go(i, true), middle: () => toggle(), prev: $('.fx-prev'), next: $('.fx-next') });
  function go(i, byHand) {
    if (byHand) user = true; at = mod(i, EX.length); const [id, name, cap] = EX[at]; nameEl.textContent = name; capEl.textContent = cap; turned = false; since = now;
    if (seen) { video.poster = M + id + '.jpg' + V; const src = M + id + '.mp4' + V; if (!video.src.endsWith(src.slice(2))) video.src = src; }
    cards[at].appendChild(video); if (seen && !reduce) video.play().catch(() => {});
    side(reduce, reduce); place(); if (on) play();
  }

  /* ── the sound: before and after start together, the ball only says which is heard ── */
  const get = (id) => bufs[id] || (bufs[id] = Promise.all(['before', 'after'].map((k) => fetch(M + id + '-' + k + '.m4a' + V).then((r) => { if (!r.ok) throw new Error(id); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => Sound.open().decodeAudioData(b, ok, no))))).catch((e) => { delete bufs[id]; throw e; }));
  const stop = () => { if (srcs) srcs.forEach((s) => { try { s.stop(); s.disconnect(); } catch (e) {} }); srcs = null; };
  async function play() {
    const c = Sound.open(), me = ++busy; Sound.take(api); on = true; stop(); sec.classList.add('fx-on', 'fx-loading'); hearTx.textContent = 'Sound on'; hear.setAttribute('aria-pressed', 'true');
    if (!gains) gains = [0, 1].map(() => { const n = c.createGain(); n.gain.value = 0; n.connect(c.destination); return n; });
    let two; try { two = await get(EX[at][0]); } catch (e) { if (me === busy) hush(); return; } if (me !== busy || !on) return;
    len = Math.min(two[0].duration, two[1].duration); if (video.duration) len = Math.min(len, video.duration); const t = c.currentTime + .04, from = !turned && !after ? 0 : (video.currentTime || 0) % len;
    srcs = two.map((b, i) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0; s.loopEnd = len; s.connect(gains[i]); s.start(t, from); return s; }); t0 = t - from; since = now;
    sec.classList.remove('fx-loading'); mix(.005); video.play().catch(() => {}); ask();
  }
  function hush() { on = false; busy++; stop(); video.playbackRate = 1; sec.classList.remove('fx-on', 'fx-loading'); hearTx.textContent = 'Hear it'; hear.setAttribute('aria-pressed', 'false'); Sound.drop(api); if (reduce) video.pause(); }
  const toggle = () => { user = true; on ? hush() : play(); }, api = { hush }, pos = () => mod(Sound.ctx.currentTime - (Sound.ctx.outputLatency || 0) - t0, len);
  hear.addEventListener('click', toggle);

  /* ── a hand on the ball, or on the words beside it ── */
  const hand = (v) => { user = turned = true; side(v); if (!on) play(); };
  bBefore.addEventListener('click', () => hand(false)); bAfter.addEventListener('click', () => hand(true));
  { let from = null; const W = () => ball.clientWidth - 54 * ball.clientHeight / 54;
    ball.addEventListener('pointerdown', (e) => { from = { x: e.clientX, p: where().x, moved: false }; ball.setPointerCapture(e.pointerId); });
    ball.addEventListener('pointermove', (e) => { if (!from) return; const d = e.clientX - from.x; if (!from.moved && Math.abs(d) < 6) return; from.moved = user = turned = true; roll.held = clamp(from.p + d / W(), 0, 1); const a = roll.held > .5; if (a !== after) { after = a; mix(.05); } ask(); });
    const up = () => { if (!from) return; const m = from.moved; from = null; hand(m ? roll.held > .5 : !after); }; ball.addEventListener('pointerup', up); ball.addEventListener('pointercancel', up);
    ball.addEventListener('keydown', (e) => { const v = { ArrowRight: true, ArrowUp: true, ArrowLeft: false, ArrowDown: false, ' ': !after, Enter: !after }[e.key]; if (v === undefined) return; e.preventDefault(); hand(v); }); }

  /* ── every frame ── */
  let scale = 1, dpr = 1; const PAD = 60;
  function size() { const h = ball.clientHeight; scale = h / 54; dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round((ball.clientWidth + 32 * scale) * dpr); cv.height = Math.round((h + (PAD + 28) * scale) * dpr); cv.style.width = ball.clientWidth + 32 * scale + 'px'; cv.style.height = h + (PAD + 28) * scale + 'px'; cv.style.left = -16 * scale + 'px'; cv.style.top = -PAD * scale + 'px'; }
  const ask = () => { if (!raf && seen) raf = requestAnimationFrame(frame); };
  function frame(ms) {
    raf = 0; now = ms / 1000; if (!since) since = now;
    const playing = on && srcs; if (playing) follow(video, pos(), len);
    /* before, then after by itself: in silence for everyone, with sound once for each film; then the next one, until a hand is on it */
    if (!reduce && !turned && now - since > (on ? 2.6 : 1.8) && (playing || !on)) { turned = true; side(true); }
    if (!reduce && !user && !on && now - since > 6.2) go(at + 1);
    const s = where(), p = peaks && peaks[EX[at][0]], q = playing && p ? p[after ? 'after' : 'before'][Math.min(299, Math.floor(pos() / len * 300))] || 0 : 0;
    sec.style.setProperty('--p', s.x.toFixed(3));
    g.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.translate(16, PAD);
    L.ball(g, ball.clientWidth / scale, { p: s.x, press: s.press, speed: s.speed, held: roll.held != null, right: roll.to > .5, loud: reduce ? 0 : q * .8, t: reduce ? 40 : now, hit: now - roll.hit, hitRight: roll.right, still: reduce });
    if (vis && !reduce) ask();
  }
  let vis = false;
  new IntersectionObserver((es) => es.forEach((e) => {
    vis = e.isIntersecting;
    if (vis) { const first = !seen; seen = true; size(); if (first) go(at); since = now = performance.now() / 1000; ask(); if (!reduce) video.play().catch(() => {}); }
    else { video.pause(); if (on) hush(); }
  }), { threshold: .2 }).observe($('.fx-stage'));
  addEventListener('resize', () => { size(); ask(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && on) hush(); });
  go(0); size();
})();
