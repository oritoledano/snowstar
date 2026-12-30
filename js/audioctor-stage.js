/* ═══════════ The effects stage (#effects), and the player it shares with the phone (js/audioctor-phone.js) ═══════════
   Ori, 2026-12-30: "we made effect films the app shows on the question mark; make a demo with all the features". Sixteen
   films in a row; the one in the middle plays, its tube under it is the app's own (js/audioctor-tubes.js) and moves the
   app's own sound: every film has one m4a with its plain sound and its sound with the effect, one after the other
   (tools/audioctor/fx-media.py), looped together and faded by the tube.
   Until a visitor touches it, it shows itself: the film plain, the tube rises, two rounds, the next one. No sound plays
   before a press. */
(function () {
  'use strict';
  const T = window.AudioctorTubes, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mod = (a, b) => ((a % b) + b) % b;
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const DIR = '../media/audioctor/fx/', GAP = .25, V = '?v=2';

  /* ── one player for the page: the picture is silent, its sounds loop on the audio clock, the picture follows ── */
  const Sound = {
    ctx: null, now: null, cache: {},
    open() { if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; this.ctx = new AC(); } if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (e) {} if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; },
    get(name) { return this.cache[name] || (this.cache[name] = fetch(DIR + name + '.m4a' + V).then((r) => { if (!r.ok) throw new Error(name); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => this.open().decodeAudioData(b, ok, no))).catch((e) => { delete this.cache[name]; throw e; })); },
    /* one sound on the page: another player starts, the one before it stops */
    take(who) { if (this.now && this.now !== who) this.now.hush(); this.now = who; },
    drop(who) { if (this.now === who) this.now = null; }
  };

  /* a film's sounds: part i is on a gain of its own, all of them the same moment of the film */
  class Loop {
    constructor(name, len, parts, outs) { this.name = name; this.len = len; this.n = parts; this.outs = outs; this.srcs = null; }
    async start(at) {
      const c = Sound.open(), buf = await Sound.get(this.name); this.stop();
      const t = c.currentTime + .03; at = mod(at || 0, this.len);
      this.srcs = this.outs.slice(0, this.n).map((out, i) => { const s = c.createBufferSource(), a = GAP + i * (this.len + GAP); s.buffer = buf; s.loop = true; s.loopStart = a; s.loopEnd = a + this.len; s.connect(out); s.start(t, a + at); return s; });
      this.t0 = t - at;
    }
    stop() { if (this.srcs) this.srcs.forEach((s) => { try { s.stop(); s.disconnect(); } catch (e) {} }); this.srcs = null; }
    get on() { return !!this.srcs; }
    at() { return mod(Sound.ctx.currentTime - (Sound.ctx.outputLatency || 0) - this.t0, this.len); }
  }
  /* keeps a silent picture on the sound's time: a nudge of its pace when it is a little off, a jump when it is far */
  function follow(v, pos, len) {
    if (!v || v.seeking || v.readyState < 2) return; let d = v.currentTime - pos; if (d > len / 2) d -= len; if (d < -len / 2) d += len;
    if (Math.abs(d) > .16) { v.currentTime = Math.min(len - .02, pos); v.playbackRate = 1; } else v.playbackRate = Math.abs(d) > .03 ? 1 - clamp(d, -.08, .08) : 1;
    if (v.paused) v.play().catch(() => {});
  }

  /* a row of films that goes round: the middle one plays, a press on any other brings it there, a drag swipes. Shared with the
     before-and-after row (js/audioctor-cure.js). o: at() which is in the middle, go(i) a hand moved it, middle() a press on the middle one */
  function Row(row, cards, o) {
    let drag = 0, moved = false, from = null, down = null;
    function place() {
      const n = cards.length, at = o.at(), wide = row.clientWidth, w = cards[at].offsetWidth || 300, last = Math.min(4, (n - 1) >> 1);
      cards.forEach((c, i) => {
        let d = i - at; if (d > n / 2) d -= n; if (d < -n / 2) d += n; const a = Math.abs(d), s = Math.sign(d);
        const x = s * (a === 0 ? 0 : w * (.5 + .36) + (a - 1) * w * .56 + Math.min(40, wide * .02)), far = a > last;
        c.style.transform = 'translate(-50%,-50%) translate3d(' + (x + drag) + 'px,0,' + (-a * 90) + 'px) rotateY(' + (-s * Math.min(1, a) * 26) + 'deg) scale(' + (a ? .84 - .04 * (a - 1) : 1) + ')';
        c.style.zIndex = 20 - a; c.style.opacity = far ? 0 : 1; c.style.pointerEvents = far ? 'none' : ''; c.tabIndex = a ? -1 : 0; c.classList.toggle('now', !a); c.style.setProperty('--dim', (a ? .28 + .15 * a : 0).toFixed(2));
      });
    }
    row.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; moved = false; down = e.target.closest('.fx-card'); });
    /* a press on any film brings it to the middle: the one that was under the finger, also when the row was still moving */
    row.addEventListener('click', (e) => { const c = down || e.target.closest('.fx-card'); down = null; if (moved || !c) return; const i = cards.indexOf(c); if (i !== o.at()) o.go(i); else o.middle(); });
    addEventListener('pointermove', (e) => { if (!from) return; const dx = e.clientX - from.x; if (!moved && Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(e.clientY - from.y)) { moved = true; row.classList.add('dragging'); } if (moved) { drag = dx * .8; place(); } });
    const end = () => { if (!from) return; const d = drag; from = null; drag = 0; row.classList.remove('dragging'); if (moved) { const w = cards[o.at()].offsetWidth * .5; o.go(o.at() - (Math.abs(d) > 40 ? Math.sign(d) * Math.max(1, Math.round(Math.abs(d) / w)) : 0)); setTimeout(() => { moved = false; }, 0); } };
    addEventListener('pointerup', end); addEventListener('pointercancel', end); addEventListener('resize', place);
    o.prev.addEventListener('click', () => o.go(o.at() - 1)); o.next.addEventListener('click', () => o.go(o.at() + 1));
    row.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); o.go(o.at() + d); cards[o.at()].focus({ preventScroll: true }); } });
    return place;
  }
  window.AudioctorSound = { Sound, Loop, Row, follow, DIR, GAP, V, clamp, mod, reduce };

  /* every film on the page that plays only while it is on screen (video[data-inview]: the Advanced Tools) */
  const seenFilms = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting && !reduce) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause(); }), { rootMargin: '200px 0px', threshold: .15 });
  document.querySelectorAll('video[data-inview]').forEach((v) => seenFilms.observe(v));

  const sec = document.getElementById('effects'); if (!sec || !T) return;
  const $ = (s) => sec.querySelector(s);

  /* id, name, what it does (the app's own line), its kinds, how long its film is, the words said in it */
  const FX = [
    ['underwater', 'Underwater', 'Heard from under the water. Or through a wall.', ['Underwater', 'Wall'], 4.2],
    ['focus', 'Focus', 'Tap whoever should be heard. The other one goes quiet.', null, 4.2],
    ['demon', 'Demon', 'Three voices in one, from below. Or a robot.', ['Demon', 'Robot'], 4.1],
    ['radio', 'Radio', 'An old set, its static and its hum. Or a record under the needle.', ['Radio', 'Vinyl'], 4.4],
    ['voice', 'Knife', 'Cuts the voice free and rebuilds it, from the highs down.', null, 4.0],
    ['phone', 'Phone', 'The other end of the line. Or a walkie-talkie.', ['Phone', 'Walkie'], 3.6],
    ['tunnel', 'Tunnel', 'Somebody lost, far inside. The deeper, the further.', null, 3.0],
    ['cassette', 'Cassette', 'A tape played too many times. Or a home video.', ['Cassette', 'VHS'], 4.15],
    ['space', 'Space', 'Takes the room off the voice: stairs, a bathroom, a hall.', null, 4.2],
    ['megaphone', 'Megaphone', 'Too loud for its horn. Or a stadium\u2019s speakers.', ['Megaphone', 'PA'], 4.2],
    ['thought', 'Thought', 'What they think and do not say.', null, 3.6],
    ['door', 'Next Door', 'The party behind the door. Or somebody else\u2019s earbuds.', ['Next Door', 'Earbuds'], 4.4],
    ['tape', 'Tape', 'Reel to reel, as the old films sound.', null, 3.1],
    ['slow', 'Slow-Mo', 'The sound pulled long on a moment. Or a tape that stops dead.', ['Slow-Mo', 'Tape Stop'], 3.8],
    ['echo', 'Echo', 'Ping-Pong goes from side to side. Slapback answers once, fast.', ['Ping-Pong', 'Slapback'], 3.3],
    ['dryer', 'Dryer', 'Dries echoes, repeats and the sound of the room off the voice.', null, 4.2]
  ].map(([id, name, line, kinds, len]) => ({ id, name, line, kinds, len, film: id === 'dryer' ? 'space' : id, ...T.FX[id] }));
  window.AudioctorSound.FX = FX;
  /* who is where in Focus's film: the middle of each face, a share of the picture (the app's own reading of it) */
  const FACES = [{ x: 28, y: 43.5, name: 'Her' }, { x: 72, y: 43, name: 'Him' }];

  /* ── the row of films ── */
  const row = $('.fx-row'), strip = $('.fx-strip'), tube = $('.fx-tube'), cv = tube.querySelector('canvas'), g = cv.getContext('2d');
  const nameEl = $('.fx-name'), lineEl = $('.fx-line'), kindsEl = $('.fx-kinds'), pct = $('.fx-pct'), soundBtn = $('.fx-sound'), soundTx = soundBtn.querySelector('span');
  const cards = FX.map((f, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-card'; b.setAttribute('aria-label', f.name); b.style.setProperty('--c', T.css(f.color));
    b.innerHTML = '<img alt="" loading="lazy" decoding="async" src="' + DIR + f.film + '.jpg' + V + '"><i class="fx-tag" aria-hidden="true"></i>'; b.querySelector('.fx-tag').textContent = f.name;
    row.appendChild(b); return b;
  });
  const chips = FX.map((f, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-chip'; b.style.setProperty('--c', T.css(f.color)); b.style.backgroundImage = 'url(' + DIR + f.film + '.jpg' + V + ')';
    const s = document.createElement('span'); s.textContent = f.name; b.appendChild(s); b.addEventListener('click', () => go(i, true)); strip.appendChild(b); return b;
  });
  const video = document.createElement('video'); Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto' }); video.setAttribute('aria-hidden', 'true'); video.className = 'fx-video';
  const faces = document.createElement('div'); faces.className = 'fx-faces';
  FACES.forEach((p, i) => { const b = document.createElement('span'); b.className = 'fx-face'; b.setAttribute('role', 'button'); b.tabIndex = 0; b.setAttribute('aria-label', 'Hear only ' + (i ? 'him' : 'her')); b.style.left = p.x + '%'; b.style.top = p.y + '%'; b.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M4 26V14A10 10 0 0 1 14 4h12M74 4h12a10 10 0 0 1 10 10v12M96 74v12a10 10 0 0 1-10 10H74M26 96H14A10 10 0 0 1 4 86V74"/></svg>';
    const pick = (e) => { e.stopPropagation(); e.preventDefault(); mine(); solo = solo === i + 1 ? 0 : i + 1; paint(); }; b.addEventListener('click', pick); b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') pick(e); }); faces.appendChild(b); });

  let at = 0, kind = 0, level = 0, solo = 0, seen = false, user = false, held = false, on = false, raf = 0, loop = null, gains = null, round = 0, last = 0, busy = 0;
  const cur = () => FX[at];

  const place = window.AudioctorSound.Row(row, cards, { at: () => at, go: (i) => go(i, true), middle: () => { if (cur().id !== 'focus') toggle(); }, prev: $('.fx-prev'), next: $('.fx-next') });
  let rise = 0;

  function go(i, byHand) {
    if (byHand) mine();
    rise = byHand && !reduce ? performance.now() + (on ? 1300 : 500) : 0; at = mod(i, FX.length); kind = 0; solo = 0; round = 0; last = 0; level = byHand && reduce ? FX[at].sweet : 0; const f = cur(); auto = 0;
    sec.style.setProperty('--c', T.css(f.color)); sec.style.setProperty('--c2', T.css(f.color, .22));
    nameEl.textContent = f.name; lineEl.textContent = f.line; kindsEl.textContent = '';
    if (f.kinds) f.kinds.forEach((k, j) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.setAttribute('aria-pressed', j === 0); b.addEventListener('click', () => { mine(); if (level < .05) rise = 0; kind = j; [...kindsEl.children].forEach((x, y) => x.setAttribute('aria-pressed', y === j)); if (level < .05) level = f.sweet; paint(); }); kindsEl.appendChild(b); });
    sec.classList.toggle('fx-isfocus', f.id === 'focus'); chips.forEach((c, j) => { c.classList.toggle('on', j === at); if (j === at) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
    const c = chips[at]; if (seen) strip.scrollTo({ left: c.offsetLeft - strip.clientWidth / 2 + c.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
    video.poster = DIR + f.film + '.jpg' + V; const src = DIR + f.film + '.mp4' + V; if (!video.src.endsWith(src.slice(2)) && seen) { video.src = src; } else if (seen) video.currentTime = 0;
    cards[at].appendChild(video); cards[at].appendChild(faces); if (seen && !reduce) video.play().catch(() => {});
    place(); paint(); if (on) play();
  }

  /* ── the tube, and what it does to the sound ── */
  function paint() {
    const f = cur(), foc = f.id === 'focus'; pct.textContent = foc ? (solo ? FACES[solo - 1].name + ' alone' : 'Both') : level < .003 ? 'Plain' : Math.round(level * 100) + ' %';
    tube.setAttribute('aria-valuenow', Math.round(level * 100)); tube.setAttribute('aria-valuetext', pct.textContent); sec.classList.toggle('fx-wet', foc ? solo > 0 : level > .02);
    [...faces.children].forEach((x, i) => { x.classList.toggle('on', solo === i + 1); x.classList.toggle('off', solo > 0 && solo !== i + 1); });
    if (gains) { const t = Sound.ctx.currentTime, w = f.id === 'slow' ? (level > .3 ? 1 : level / .3) : level, k = foc ? [solo ? 0 : 1, solo === 1 ? 1 : 0, solo === 2 ? 1 : 0] : [1 - w, kind ? 0 : w, kind ? w : 0]; gains.forEach((x, i) => x.gain.setTargetAtTime(k[i], t, .035)); }
  }
  let W = 0, k = 1, dpr = 1;
  function size() { const r = tube.getBoundingClientRect(), pad = 20; dpr = Math.min(2, window.devicePixelRatio || 1); k = r.height / 56; W = r.width / k; cv.width = Math.round(r.width * dpr); cv.height = Math.round((r.height + 2 * pad) * dpr); cv.style.height = r.height + 2 * pad + 'px'; cv.style.top = -pad + 'px'; g.setTransform(dpr * k, 0, 0, dpr * k, 0, pad * dpr); }
  function drawTube(t) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.restore(); if (cur().id === 'focus') return drawFocus(t); T.draw(g, cur().id, kind, W, 56, level, t); }
  /* Focus has two lines of its own: hers and his, the one that is not heard going flat */
  let quiet = [0, 0];
  function drawFocus(t) {
    const c = [T.C.gold, T.C.teal], H = 56; g.save(); g.beginPath(); g.roundRect(0, 0, W, H, 28); g.fillStyle = 'rgb(3,10,12)'; g.fill(); g.clip();
    [0, 1].forEach((i) => { const to = solo && solo !== i + 1 ? 1 : 0; quiet[i] += (to - quiet[i]) * .12; const v = 1 - .93 * quiet[i]; g.beginPath();
      for (let x = 0; x <= W; x += 1.5) { const u = x / W, talk = .25 + .75 * Math.pow(Math.abs(Math.sin(u * 9 + i * 1.7 - t * .8)), 1.4), y = H * (i ? .64 : .36) + H * .2 * v * talk * (.6 * Math.sin(x * .19 - t * 5 + i * 9) + .4 * Math.sin(x * .47 - t * 8.3)); x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = T.css(c[i], .95 - .7 * quiet[i]); g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(); }); g.restore();
    const q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, 'rgba(255,255,255,.42)'); q.addColorStop(1, T.css(T.C.teal, .7)); g.beginPath(); g.roundRect(.75, .75, W - 1.5, H - 1.5, 27); g.strokeStyle = q; g.lineWidth = 1.5; g.stroke();
  }

  /* the app's card shows the film plain, then with the effect. Here the tube does it: it rises as the second round starts */
  let auto = 0;
  function frame(ms) {
    raf = requestAnimationFrame(frame); const t = ms / 1000, f = cur();
    if (on && loop && loop.on) follow(video, loop.at(), f.len);
    if (!user && !reduce) {
      const p = on && loop && loop.on ? loop.at() : video.currentTime || 0; if (p < last - .5) round++; last = p;
      /* heard, each round is a whole one: plain, the effect, its other kind; in silence it goes twice as fast */
      const n = on ? round : round + (round || p > 1.1 ? 1 : 0) , kinds = f.id === 'focus' || f.kinds ? 3 : 2;
      if (n >= kinds) return go(at + 1);
      if (f.id === 'focus') { if (n !== solo) { solo = n; paint(); } }
      else { if (f.kinds && n === 2 && !kind) { kind = 1; [...kindsEl.children].forEach((x, y) => x.setAttribute('aria-pressed', y === 1)); } auto += ((n ? 1 : 0) - auto) * .06; const L = f.sweet * auto; if (Math.abs(L - level) > .002) { level = L; paint(); } }
    }
    if (user && rise && ms > rise && f.id !== 'focus') { level += (f.sweet - level) * .055; if (f.sweet - level < .004) { level = f.sweet; rise = 0; } paint(); }
    drawTube(t);
  }

  /* a hand on it: it stops showing itself */
  function mine() { if (user) return; user = true; sec.classList.add('fx-yours'); }

  /* ── sound ── */
  async function play() {
    const c = Sound.open(); if (!gains) { gains = [0, 1, 2].map(() => { const x = c.createGain(); x.gain.value = 0; x.connect(c.destination); return x; }); }
    Sound.take(api); on = true; if (!user) { round = last = auto = level = kind = solo = 0; [...kindsEl.children].forEach((x, y) => x.setAttribute('aria-pressed', y === 0)); video.currentTime = 0; } const f = cur(), me = ++busy; sec.classList.add('fx-loading', 'fx-on'); soundTx.textContent = 'Sound on'; soundBtn.setAttribute('aria-pressed', 'true');
    if (loop) loop.stop(); const l = loop = new Loop(f.id, f.len, f.id === 'focus' ? 3 : f.kinds ? 3 : 2, gains);
    try { await l.start(video.currentTime || 0); } catch (e) { if (me === busy) hush(); return; }
    if (me !== busy || !on) { l.stop(); return; } sec.classList.remove('fx-loading'); paint(); if (!reduce || user) video.play().catch(() => {});
  }
  function hush() { on = false; busy++; if (loop) loop.stop(); loop = null; video.playbackRate = 1; sec.classList.remove('fx-on', 'fx-loading'); soundTx.textContent = 'Hear it'; soundBtn.setAttribute('aria-pressed', 'false'); Sound.drop(api); }
  const toggle = () => (on ? hush() : play()), api = { hush };
  soundBtn.addEventListener('click', toggle);

  /* ── the hand on the tube: its ends hold it, as the app's do ── */
  const lv = (e) => { const r = tube.getBoundingClientRect(), v = (e.clientX - r.left - 14) / (r.width - 28); return v < .065 ? 0 : v > .965 ? 1 : v; };
  tube.addEventListener('pointerdown', (e) => { if (cur().id === 'focus') { mine(); const r = tube.getBoundingClientRect(); solo = mod(solo + 1, 3); paint(); return; } mine(); rise = 0; held = true; tube.setPointerCapture(e.pointerId); level = lv(e); paint(); if (!on) play(); });
  tube.addEventListener('pointermove', (e) => { if (held) { level = lv(e); paint(); } });
  ['pointerup', 'pointercancel'].forEach((n) => tube.addEventListener(n, () => { held = false; }));
  tube.addEventListener('keydown', (e) => { const d = { ArrowRight: .05, ArrowUp: .05, ArrowLeft: -.05, ArrowDown: -.05 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); mine(); rise = 0; if (cur().id === 'focus') solo = mod(solo + (d > 0 ? 1 : -1), 3); else level = clamp(level + d, 0, 1); paint(); });

  /* only while it is on screen */
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { const first = !seen; seen = true; size(); if (first) go(at, user); cancelAnimationFrame(raf); if (reduce) { level = cur().sweet; paint(); } raf = requestAnimationFrame(frame); if (!reduce) video.play().catch(() => {}); }
    else { cancelAnimationFrame(raf); raf = 0; video.pause(); if (on) hush(); }
  }), { threshold: .2 }).observe($('.fx-stage'));
  addEventListener('resize', size);
  window.AudioctorSound.stage = { open(id) { go(FX.findIndex((f) => f.id === id), true); sec.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); } };
  go(0);
})();
