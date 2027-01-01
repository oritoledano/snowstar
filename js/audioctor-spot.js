/* ═══════════ Audioctor's spotlight hero (2026-12-09) ═══════════════════════════════════════════════════════
   apps/audioctor.html #lab. The app's window stands in a spotlight, playing (window.mp4: its cylinders rising and
   falling, the Cure key's halo turning; the flask's smoke over it). As soon as the page scrolls, while the section is pinned:
     1. (2026-12-10: the cylinders' scroll fill is out, Ori: the film's own cylinders, as the page had them)
     2. the copy goes, the window comes to the middle, tilts back and comes apart into its pieces in 3D;
     3. the five steps of the chain light one at a time, each lifting its own piece (Listen: the waveform; Separate: the
        cylinders; Cure: the deck's keys; Balance: the strips; Export: the export plate);
     4. the pieces close again into one window, and the page goes on.
   Each piece is a canvas drawn from the one film by the boxes in layers.json (audioctor/app/art/site-layers.js
   measures them in the app's own page), frame by frame while the window is apart, so the pieces keep playing; a new
   shot of the app moves them with it. No layers.json or no script: the plain hero (apps/audioctor-spot.css without
   .spot-on), the film playing. Reduced motion: its first frame, still. */
(function () {
  'use strict';
  const sec = document.querySelector('.hero-spot');
  if (!sec) return;
  const pin = sec.querySelector('.spot-pin'), copy = sec.querySelector('.spot-copy'), win = document.getElementById('spotWin');
  const K = document.getElementById('spotK'), img = document.getElementById('spotImg'), chainBox = sec.querySelector('.spot-chain');
  const base = img.querySelector('.spot-base'), brew = img.querySelector('.spot-brew');
  const steps = [...sec.querySelectorAll('#spotChain li')];
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W = 1280, H = 720 + 28;                     // the window's picture and its title bar
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ramp = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
  const ease = (u) => u * u * (3 - 2 * u);
  const FX = 1.5;                                   // the film's px per window px (1920 x 1080 for 1280 x 720)

  if (reduce) { base.removeAttribute('autoplay'); base.pause(); base.preload = 'metadata'; return; }
  // a phone in Low Power Mode refuses autoplay: the poster stays, and a first touch starts it
  const go = () => { const r = base.play(); if (r && r.catch) r.catch(() => {}); };
  go(); addEventListener('touchstart', go, { once: true, passive: true });

  let built = false, raf = 0, k = 1, y0 = 0, y1 = 0, side = 0, drop = 0, shrink = .3, narrow = false, top = 64, apart = false, vfc = 0;
  const pieces = [];

  fetch('../media/audioctor/lab/layers.json?v=4').then((r) => (r.ok ? r.json() : null)).then((L) => { if (L && L.tubes && L.deck) build(L); }).catch(() => {});

  const place = (el, b) => { el.style.left = b[0] + 'px'; el.style.top = b[1] + 'px'; el.style.width = b[2] + 'px'; el.style.height = b[3] + 'px'; };
  function piece(name, b, z) {
    b = b.map(Math.round);
    const el = document.createElement('canvas');
    el.className = 'spot-layer'; place(el, b);
    el.width = Math.round(b[2] * FX); el.height = Math.round(b[3] * FX);
    img.appendChild(el);
    const p = { name, el, b, z, g: el.getContext('2d') }; pieces.push(p); return p;
  }
  // every piece, from the film's current frame
  function paint() {
    if (base.readyState < 2) return;
    pieces.forEach((pc) => pc.g.drawImage(base, pc.b[0] * FX, pc.b[1] * FX, pc.b[2] * FX, pc.b[3] * FX, 0, 0, pc.el.width, pc.el.height));
  }
  // while the window is apart, a paint for every frame the film shows
  function run() {
    vfc = 0;
    if (!apart) return;
    paint();
    vfc = base.requestVideoFrameCallback ? base.requestVideoFrameCallback(run) : requestAnimationFrame(run);
  }

  function build(L) {
    const sc = L.scope, dk = L.deck, glass = L.tubes.map((t) => t.glass).filter(Boolean);
    const x0 = dk[0], x1 = dk[0] + dk[2];
    const benchTop = Math.round(sc[1] + sc[3] + 2), benchBot = Math.round(Math.max(...glass.map((b) => b[1] + b[3])) + 2);
    const m = L.mods || [], split = m.length > 3 ? Math.round(m[m.length - 2][0] - 1) : Math.round(x0 + dk[2] * .67);
    piece('rail', L.rail, 20);
    piece('cure', [x0, dk[1], split - x0, dk[3]], 60);
    piece('export', [split, dk[1], x1 - split, dk[3]], 60);
    piece('strips', [x0, benchBot, dk[2], dk[1] - benchBot], 115);
    piece('bench', [x0, benchTop, dk[2], benchBot - benchTop], 175);
    piece('scope', [sc[0] - 5, sc[1] - 5, sc[2] + 10, benchTop - sc[1] + 3], 245);
    built = true;
    sec.classList.add('spot-on');
    layout(); tick();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', () => { layout(); ask(); });
    // the copy grows when Ori's stored words and the fonts arrive: the window keeps its place under it
    if (window.ResizeObserver) new ResizeObserver(() => { layout(); ask(); }).observe(copy);
  }

  function layout() {
    const nav = document.querySelector('header.nav');
    top = nav ? Math.round(nav.getBoundingClientRect().height) : 64;
    sec.style.setProperty('--spot-top', top + 'px');
    narrow = innerWidth < 820;
    sec.style.height = (narrow ? 300 : 340) + 'vh';
    const vh = pin.clientHeight, vw = innerWidth;
    k = Math.min((narrow ? .94 : .84) * vw / W, (narrow ? .5 : .74) * vh / H, 1);
    y0 = copy.offsetTop + copy.offsetHeight + (narrow ? 18 : 30);       // under the copy, as the page opens
    y1 = Math.max(12, (vh - H * k) / 2 - (narrow ? vh * .08 : 0));      // the middle, once the copy has gone
    side = narrow ? -vw * .08 : Math.min(170, vw * .12);              // room on the right for the five steps; on a phone, tilted, its left corner swings out
    shrink = narrow ? .04 : .24;
    drop = narrow ? -(y1 - Math.max(12, vh * .2)) : vh * .07;           // on a phone it stands high, the step under it
  }

  const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function tick() {
    raf = 0;
    if (!built) return;
    const way = sec.offsetHeight - pin.offsetHeight;
    const p = clamp((top - sec.getBoundingClientRect().top) / Math.max(1, way), 0, 1);

    // 2. the copy goes, the window comes to the middle, tilts and comes apart from the first scroll; 4. and closes again
    const c = ease(ramp(p, .005, .13));
    copy.style.opacity = (1 - c).toFixed(3);
    copy.style.transform = 'translateY(' + (-46 * c).toFixed(1) + 'px)';
    copy.style.visibility = c > .995 ? 'hidden' : '';
    const e = ease(ramp(p, .01, .24)) * (1 - ease(ramp(p, .88, .98)));
    const y = y0 + (y1 - y0) * ease(ramp(p, .02, .24));       // it rises as the copy goes
    // apart, the window is smaller and a little lower (tilted back, its pieces stand up out of it), and steps aside for the list
    win.style.transform = 'translate(calc(-50% - ' + (side * e).toFixed(1) + 'px),' + (y + drop * e).toFixed(1) + 'px) scale(' + (k * (1 - shrink * e)).toFixed(4) + ')';
    K.style.transform = e > 0 ? 'rotateX(' + (54 * e).toFixed(2) + 'deg) rotateZ(' + (-28 * e).toFixed(2) + 'deg)' : '';
    const wasApart = apart;
    apart = e > .02;
    sec.classList.toggle('spot-x', apart);
    if (apart && !wasApart) { paint(); if (!vfc) run(); }
    base.style.filter = e > 0 ? 'brightness(' + (1 - .62 * e).toFixed(3) + ')' : '';
    if (brew) brew.style.opacity = (1 - ease(ramp(e, 0, .5))).toFixed(3);   // the smoke clears as the window comes apart

    // 3. the steps, one piece each
    const on = e > .6 ? Math.min(steps.length - 1, Math.floor(ramp(p, .27, .87) * steps.length)) : -1;
    const lit = on >= 0 ? steps[on].dataset.layer : '';
    pieces.forEach((pc) => {
      const up = pc.name === lit ? 45 : 0;
      pc.el.style.transform = e > 0 ? 'translateZ(' + ((pc.z + up) * e).toFixed(1) + 'px)' : '';
      pc.el.classList.toggle('on', !!lit && pc.name === lit);
      pc.el.classList.toggle('dim', !!lit && pc.name !== lit);
    });
    steps.forEach((li, i) => li.classList.toggle('on', i === on));
    const ce = ease(ramp(e, .35, .9));
    chainBox.style.opacity = ce.toFixed(3);
    chainBox.classList.toggle('show', ce > .5);
  }
})();
