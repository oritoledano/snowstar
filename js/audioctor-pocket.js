/* ═══════════ Audioctor on iPhone, as a scene (2026-12-10) ═══════════════════════════════════════════════════════
   apps/audioctor.html #iphone. Ori: "as you scroll it moves the Cure slider to 68% and then Boost to 75%; if someone
   stops on it, they can try it themselves, with Dalit's video."
     · the scroll, while the section is pinned: Cure 0 → 68 %, then Boost's tube rises out of the thumb to 75 %;
     · the visitor, any time: Play with sound (Dalit Nemirovsky's lecture, media/audioctor/ab/lecture*), drag the slider,
       hold it still for Boost (as on the phone: CureSlider.swift), drag up or down on the tube. Once touched, the scroll
       no longer moves it.
   The sound: the page's Before and After of that clip, crossfaded by the slider (the app's one wet/dry slider), and
   Boost as the app builds it (mobile/Audioctor/Engine/Boost.swift: a high shelf at 6 kHz up to +6 dB, the voice's body
   up a little, a compressor up to 3:1, the gain pushed into a limiter at -1 dB), here on the whole After. */
(function () {
  'use strict';
  const sec = document.getElementById('iphone');
  if (!sec) return;
  const $ = (s) => sec.querySelector(s);
  const pin = $('.pocket-pin'), phone = $('.pk-phone'), video = $('.pk-video'), playBtn = $('.pk-play'), muteBtn = $('.pk-mute');
  const track = $('.pk-track'), fill = $('.pk-fill'), thumb = $('.pk-thumb'), pct = $('#pkPct'), bv = $('#pkBv');
  const tube = $('.pk-tube'), liq = $('.pk-liq'), tlbl = $('.pk-tlbl'), tv = $('#pkTv'), lava = $('.pk-lava'), hint = $('.pk-hint');
  const steps = [...sec.querySelectorAll('.pk-steps li')];
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ramp = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
  const ease = (u) => u * u * (3 - 2 * u);
  const CURE = .68, BOOST = .75;                     // where the scroll leaves them (Ori)

  let wet = 0, boost = 0, tubeUp = false, user = false, raf = 0, top = 64, narrow = false, on = false;

  // bubbles in Boost's liquid
  for (let i = 0; i < 7; i++) {
    const b = document.createElement('i');
    b.style.cssText = `--x:${8 + Math.random() * 22}px;--s:${4 + Math.random() * 6}px;--d:${1.6 + Math.random() * 1.6}s;--dl:${-Math.random() * 3}s`;
    liq.appendChild(b);
  }

  function render() {
    const w = (wet * 100).toFixed(2) + '%';
    fill.style.width = w; thumb.style.left = w; tube.style.left = w; tlbl.style.left = w; halo.style.left = w;
    track.style.setProperty('--v', wet.toFixed(3));
    pct.textContent = Math.round(wet * 100) + ' %';
    track.setAttribute('aria-valuenow', Math.round(wet * 100));
    const hot = boost > .005;
    fill.classList.toggle('hot', hot); thumb.classList.toggle('hot', hot);
    tube.classList.toggle('up', tubeUp || hot);
    liq.style.height = 'calc(' + (boost * 100).toFixed(1) + '% - ' + (boost * 6).toFixed(1) + 'px)';
    tv.textContent = Math.round(boost * 100) + ' %';
    bv.textContent = hot ? 'BOOST ' + Math.round(boost * 100) : '';
    bv.style.opacity = hot ? 1 : 0;
    lava.style.opacity = (boost * .95).toFixed(3);
    tube.setAttribute('aria-valuenow', Math.round(boost * 100));
    hint.classList.toggle('on', !hot && !tubeUp && wet >= .5 && user);
    steps.forEach((li) => li.classList.toggle('on', li.dataset.k === 'cure' ? wet > .02 : boost > .02));
    sound();
  }

  /* ── the thumb's magic, as the iPhone app draws it (CureSlider.swift magic()): the Mac flask's eleven bubbles rising
     off the thumb (x from its centre, size, seconds a rise, sway, phase) and six gold glints round it (angle, distance,
     size, seconds a twinkle, phase), in the app's points, made as much bigger as this thumb is (46 against 34) ── */
  const magicCv = $('.pk-magic'), halo = $('.pk-halo');
  const BUB = [[-4, 6, 2.24, 3.4, 1.08], [9, 4, 1.5, .2, 1.51], [7, 3, 1.79, -4.2, 1.29], [10, 7, 1.35, 5.8, 2.32], [2, 6, 2.02, 1.4, 2],
    [-15, 3, 1.51, -3, .07], [-3, 5, 1.95, -3.6, .56], [-9, 3, 2.03, -.6, .67], [13, 3, 2.08, -2.2, .55], [-9, 3, 2.35, 4.2, 0], [-9, 3, 1.92, -4.8, .26]];
  const GLINTS = [[.3, 30, 5, 1.7, 0], [1.4, 27, 3.5, 2.3, .4], [2.5, 32, 4.5, 1.9, .7], [3.5, 29, 3, 2.6, .2], [4.4, 33, 5.5, 2.1, .55], [5.5, 28, 3.5, 1.6, .85]];
  const RING = ['#ff5c8a', '#ffd38a', '#c8f23a', '#3fd6c6', '#9b7bff'], SZ = 46 / 34;
  let magicOn = false, mraf = 0;
  const star = (g, x, y, r, col) => {
    const k = r * .22; g.beginPath(); g.moveTo(x, y - r);
    g.quadraticCurveTo(x + k, y - k, x + r, y); g.quadraticCurveTo(x + k, y + k, x, y + r);
    g.quadraticCurveTo(x - k, y + k, x - r, y); g.quadraticCurveTo(x - k, y - k, x, y - r);
    g.closePath(); g.fillStyle = col; g.fill();
  };
  function magic(now) {
    mraf = 0;
    if (!magicOn || !magicCv) return;
    const W = magicCv.clientWidth, H = magicCv.clientHeight, k = 2;
    if (magicCv.width !== W * k) { magicCv.width = W * k; magicCv.height = H * k; }
    const g = magicCv.getContext('2d'), t = now / 1000;
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    const cx = 40 + wet * (W - 80), cy = 118, top = cy - 15 + 3;     // the thumb's centre and top, in the canvas
    BUB.forEach(([bx, bs, bd, bw, bt], i) => {
      const p0 = ((t + bt) / bd) % 1, p = p0 * p0 * .6 + p0 * .4;
      let dx, dy, sc, al;
      if (p < .15) { const q = p / .15; dx = bw * q * .2; dy = -9 * q; sc = .6 + .08 * q; al = .9 * q; }
      else if (p < .7) { const q = (p - .15) / .55; dx = bw * (.2 + .8 * q); dy = -9 - 41 * q; sc = .68 + .32 * q; al = .9 - .05 * q; }
      else if (p < .88) { const q = (p - .7) / .18; dx = bw * (1 - 2 * q); dy = -50 - 6 * q; sc = 1 + .3 * q; al = .85 - .4 * q; }
      else { const q = (p - .88) / .12; dx = -bw * (1 - q); dy = -56 - 4 * q; sc = 1.3 + .3 * q; al = .45 * (1 - q); }
      const r = bs * sc * .8 * SZ, x = cx + (bx + dx) * SZ, y = top + dy;   // the app's rise (dy * 1.15 over a shorter panel)
      const a = al * (.75 + .25 * wet), gr = g.createRadialGradient(x - r * .3, y - r * .3, 0, x - r * .3, y - r * .3, r * 1.2);
      gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.5, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.globalAlpha = a * .55; g.strokeStyle = RING[i % 5]; g.lineWidth = .7; g.stroke();
    });
    const spin = t * .25;
    GLINTS.forEach(([a0, gr, gs, gd, gp]) => {
      const kk = Math.sin(2 * Math.PI * (t / gd + gp));
      if (kk <= 0) return;
      const a = a0 + spin, x = cx + Math.cos(a) * gr * 1.25 * SZ, y = cy + Math.sin(a) * gr * .75 * SZ, r = gs * 1.35 * (.6 + .4 * kk) * SZ;
      g.globalAlpha = kk ** 3 * (.55 + .3 * wet + (drag ? .25 : 0));
      star(g, x, y, r, '#ffd38a'); star(g, x, y, r * .45, '#fff');
    });
    g.globalAlpha = 1;
    mraf = requestAnimationFrame(magic);
  }
  const magicRun = (on) => { magicOn = on && !reduce; if (magicOn && !mraf) mraf = requestAnimationFrame(magic); };

  /* ── the scroll ── */
  function layout() {
    const nav = document.querySelector('header.nav');
    top = nav ? Math.round(nav.getBoundingClientRect().height) : 64;
    sec.style.setProperty('--pk-top', top + 'px');
    narrow = innerWidth < 820;
    // on a phone, pinned: the phone under the title, whole (the copy's lead, steps and keys are hidden while pinned)
    const copy = sec.querySelector('.pocket-copy');
    const avail = (on ? innerHeight - top : innerHeight) - (narrow && on && copy ? copy.offsetHeight + 36 : narrow ? 150 : 70);
    phone.style.setProperty('--pk-s', clamp(Math.min(avail / 844, (innerWidth - 28) / 390), .5, 1).toFixed(3));
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function tick() {
    raf = 0;
    const run = sec.offsetHeight - pin.offsetHeight;
    const p = clamp((top - sec.getBoundingClientRect().top) / Math.max(1, run), 0, 1);
    sec.classList.toggle('pk-yours', p > .86 || user);
    if (user) return;
    wet = CURE * ease(ramp(p, .06, .42));
    boost = BOOST * ease(ramp(p, .52, .8));
    tubeUp = p > .47 && p < .97;
    render();
  }

  /* ── the visitor's own hand: drag; hold still for Boost; drag on the tube ── */
  let drag = null, holdT = 0;
  const atX = (e) => { const r = track.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1); };
  track.addEventListener('pointerdown', (e) => {
    if (tube.contains(e.target)) return;
    user = true; sec.classList.add('pk-yours');
    track.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, boost: false };
    wet = atX(e); tubeUp = false; render();
    clearTimeout(holdT);
    holdT = setTimeout(() => { if (drag) { drag.boost = true; drag.y = drag.y; drag.b0 = boost; tubeUp = true; render(); } }, 450);
  });
  track.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (drag.boost) { boost = clamp(drag.b0 + (drag.y - e.clientY) / (180 * (+getComputedStyle(phone).getPropertyValue('--pk-s') || 1)), 0, 1); render(); return; }
    if (Math.abs(e.clientX - drag.x) > 4) { clearTimeout(holdT); drag.x = -1e9; }
    wet = atX(e); render();
  });
  const up = () => { clearTimeout(holdT); if (drag && !drag.boost) tubeUp = false; drag = null; render(); };
  track.addEventListener('pointerup', up); track.addEventListener('pointercancel', up);
  // the tube itself: a touch puts Boost where it lands, a drag moves it
  let tdrag = false;
  const atY = (e) => { const r = tube.getBoundingClientRect(); return clamp((r.bottom - e.clientY) / r.height, 0, 1); };
  tube.addEventListener('pointerdown', (e) => { e.stopPropagation(); user = true; tdrag = true; tube.setPointerCapture(e.pointerId); boost = atY(e); render(); });
  tube.addEventListener('pointermove', (e) => { if (tdrag) { boost = atY(e); render(); } });
  tube.addEventListener('pointerup', () => { tdrag = false; });
  track.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? .02 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -.02 : 0;
    if (!d) return;
    e.preventDefault(); user = true;
    if (e.shiftKey) { boost = clamp(boost + d, 0, 1); tubeUp = true; } else wet = clamp(wet + d, 0, 1);
    render();
  });

  /* ── the sound: Before and After, in step with the picture ── */
  let ctx = null, bufs = null, srcs = null, g = null, t0 = 0, playing = false, loading = false, sync = 0;
  const dB = (v) => Math.pow(10, v / 20);
  async function load() {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    const get = (u) => fetch(u).then((r) => r.arrayBuffer()).then((a) => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no)));
    bufs = await Promise.all([get('../media/audioctor/ab/lecture-before.m4a'), get('../media/audioctor/ab/lecture-after.m4a')]);
    g = { before: ctx.createGain(), after: ctx.createGain(), shelf: ctx.createBiquadFilter(), body: ctx.createBiquadFilter(),
      comp: ctx.createDynamicsCompressor(), drive: ctx.createGain(), lim: ctx.createDynamicsCompressor(), out: ctx.createGain() };
    g.shelf.type = 'highshelf'; g.shelf.frequency.value = 6000;
    g.body.type = 'peaking'; g.body.frequency.value = 150; g.body.Q.value = .8;
    g.comp.threshold.value = -30; g.comp.knee.value = 6; g.comp.attack.value = .005; g.comp.release.value = .12;
    g.lim.threshold.value = -1; g.lim.knee.value = 0; g.lim.ratio.value = 20; g.lim.attack.value = .001; g.lim.release.value = .06;
    g.before.connect(g.shelf); g.after.connect(g.shelf);
    g.shelf.connect(g.body); g.body.connect(g.comp); g.comp.connect(g.drive); g.drive.connect(g.lim); g.lim.connect(g.out); g.out.connect(ctx.destination);
  }
  function sound() {
    if (!g) return;
    const t = ctx.currentTime, k = .03;
    g.before.gain.setTargetAtTime(Math.cos(wet * Math.PI / 2), t, k);
    g.after.gain.setTargetAtTime(Math.sin(wet * Math.PI / 2), t, k);
    g.shelf.gain.setTargetAtTime(6 * boost, t, k);
    g.body.gain.setTargetAtTime(2.5 * boost, t, k);
    g.comp.ratio.setTargetAtTime(1 + 2 * boost, t, k);
    g.drive.gain.setTargetAtTime(dB(7 * boost), t, k);
  }
  function start() {
    const dur = bufs[1].duration, at = (video.currentTime || 0) % dur;
    srcs = bufs.map((b, i) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(i ? g.after : g.before); s.start(0, at); return s; });
    t0 = ctx.currentTime - at; playing = true;
    sec.classList.add('pk-sound');
    video.play().catch(() => {});
    sound();
    const keep = () => {                                   // the picture follows the sound
      if (!playing) return;
      const pos = (ctx.currentTime - t0) % dur;
      if (Math.abs(video.currentTime - pos) > .12 && Math.abs(video.currentTime - pos) < dur - .12) video.currentTime = pos;
      sync = requestAnimationFrame(keep);
    };
    keep();
  }
  function stop() {
    playing = false; cancelAnimationFrame(sync);
    if (srcs) srcs.forEach((s) => { try { s.stop(); } catch {} });
    srcs = null; sec.classList.remove('pk-sound');
  }
  playBtn.addEventListener('click', async () => {
    if (loading) return;
    if (!ctx) { loading = true; playBtn.querySelector('span').textContent = 'Loading…'; try { await load(); } catch { loading = false; playBtn.querySelector('span').textContent = 'Play with sound'; return; } loading = false; }
    if (ctx.state === 'suspended') await ctx.resume();
    playBtn.querySelector('span').textContent = 'Play with sound';
    start();
  });
  muteBtn.addEventListener('click', stop);
  // the picture plays, silent, while the phone is on screen; the sound stops when the visitor leaves it
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => es.forEach((e) => {
    magicRun(e.isIntersecting);
    if (e.isIntersecting) { if (!reduce) video.play().catch(() => {}); } else { video.pause(); if (playing) stop(); }
  }), { threshold: .25 }).observe(phone);

  /* ── every film on the page that plays only while it is on screen (video[data-inview]: the platform cards, the
     Advanced Tools): no download before it is near, no decoding when it is gone ── */
  const films = document.querySelectorAll('video[data-inview]');
  if (films.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting && !reduce) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
    }), { rootMargin: '200px 0px', threshold: .15 });
    films.forEach((v) => io.observe(v));
  }

  /* ── go ── */
  if (reduce) { wet = CURE; boost = BOOST; tubeUp = true; user = true; layout(); render(); sec.classList.add('pk-yours'); return; }
  on = true;
  sec.classList.add('pk-on');
  layout(); render(); tick();
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => { layout(); ask(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layout(); ask(); });   // the title's height, in its own font
})();
